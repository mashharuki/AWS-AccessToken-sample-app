# 技術的な実装詳細

## 認証フロー詳細

### JWT構造
```typescript
// Access Token (15分有効)
{
  sub: "user-id",           // ユーザーID
  username: "demo",         // ユーザー名
  sid: "session-id",        // セッションID (新規追加)
  iat: 1234567890,          // 発行時刻
  exp: 1234568790           // 有効期限
}

// Refresh Token (7日有効)
{
  sub: "user-id",
  username: "demo",
  sid: "session-id",
  jti: "refresh-token-id",  // トークンID
  iat: 1234567890,
  exp: 1235172690
}
```

### DynamoDB テーブル設計

#### UsersTable
```typescript
{
  userId: string (PK),           // UUID
  username: string (GSI PK),     // ユニーク制約 (username-index)
  passwordHash: string,          // bcrypt hash
  createdAt: number,             // Unix timestamp
  updatedAt: number
}

// Username uniqueness constraint record
{
  userId: "USERNAME#demo",       // Composite key for uniqueness
  type: "unique_constraint",
  actualUserId: "user-id",
  createdAt: number
}
```

#### SessionsTable
```typescript
{
  sessionId: string (PK),        // UUID
  userId: string (SK),           // User ID
  issuedAt: number,              // Unix timestamp
  expiresAt: number,             // Unix timestamp (TTL)
}
```

#### RefreshTokensTable
```typescript
{
  tokenId: string (PK),          // UUID (from JWT jti)
  userId: string (SK),           // User ID
  issuedAt: number,
  expiresAt: number,             // TTL
  revokedAt?: number             // Optional (for logout)
}
```

#### CsrfTokensTable
```typescript
{
  csrfTokenId: string (PK),      // UUID
  sessionId: string (SK),        // Session ID
  issuedAt: number,
  expiresAt: number              // TTL (aligned with refresh token)
}
```

### CSRF保護の実装
1. ログイン/サインアップ時に CSRF Token を発行 (レスポンスに含める)
2. フロントエンドは CSRF Token を state に保存
3. 非GETリクエスト時に X-CSRF-Token ヘッダーで送信
4. バックエンドは CSRF Token を検証 (csrfTokenId + sessionId)

### パスワードハッシュ化
```typescript
// signup
const passwordHash = await bcrypt.hash(password, 10);

// login
const isValid = await bcrypt.compare(password, user.passwordHash);
```

### Lambda bundling の問題と解決策

#### 問題1: bcryptjs named export エラー
```
Error: Named export 'compare' not found. The requested module 'bcryptjs' is a CommonJS module
```
**原因**: bcryptjs は CommonJS module で、ESM の named export をサポートしていない。

**解決策**: default import を使用
```typescript
// ❌ NG
import { hash, compare } from "bcryptjs";

// ✅ OK
import bcrypt from "bcryptjs";
const hash = await bcrypt.hash(password, 10);
const isValid = await bcrypt.compare(password, hash);
```

#### 問題2: @smithy/smithy-client not found
```
Error: Cannot find module '@smithy/smithy-client'
Require stack: /var/task/node_modules/@aws-sdk/lib-dynamodb/dist-cjs/index.js
```
**原因**: Lambda bundling 時の npm install が shallow install になっており、@smithy/* の推移依存が含まれていない。

**解決策1**: @smithy/smithy-client を直接依存に追加
```bash
pnpm --filter backend add @smithy/smithy-client
```

**解決策2**: npm install に --install-strategy=hoisted を指定
```typescript
// cdk-stack.ts
execSync("npm install --omit=dev --install-strategy=hoisted", {
  cwd: outputDir,
  stdio: "inherit",
});
```

#### 問題3: Lambda handler path エラー
```
Error: Cannot find module 'dist/lambda.handler'
```
**原因**: TypeScript の outDir 設定が不一致で、dist/ の構成が期待と異なる。

**解決策**: tsconfig.json を修正
```json
{
  "compilerOptions": {
    "rootDir": "src",
    "outDir": "./dist"
  },
  "include": ["src"],
  "exclude": ["node_modules"]
}
```

これにより `src/lambda.ts` → `dist/lambda.js` となり、handler path は `dist/lambda.handler`。

## テスト実装の詳細

### Backend: in-memory DynamoDB mock
```typescript
// setup.ts
const tableStore = new Map<string, Map<string, Record<string, unknown>>>();

const send = async (command: unknown) => {
  if (command instanceof QueryCommand) {
    // GSI username-index lookup
    // ...
  }
  if (command instanceof PutCommand) {
    // Conditional put (attribute_not_exists check)
    // ...
  }
  if (command instanceof UpdateCommand) {
    // Conditional update
    // ...
  }
  // ...
};

vi.mock("../lib/dynamodb.js", () => ({
  docClient: { send },
}));
```

### Frontend: MemoryRouter for Link components
```typescript
// login-form.test.tsx
import { MemoryRouter } from "react-router-dom";

const renderWithRouter = (ui: React.ReactElement) =>
  render(<MemoryRouter>{ui}</MemoryRouter>);

it("should render signup link", () => {
  renderWithRouter(<LoginForm />);
  expect(screen.getByText("アカウント作成")).toBeInTheDocument();
});
```

### URL assertions with expect.stringContaining
```typescript
// auth-context.test.tsx
expect(fetch).toHaveBeenCalledWith(
  expect.stringContaining("/auth/refresh"),
  expect.objectContaining({
    credentials: "include",
  })
);
```

## API Gateway CORS 設定

### Gateway Response の CORS headers
```typescript
// cdk-stack.ts
api.addGatewayResponse("Default4xx", {
  type: apigateway.ResponseType.DEFAULT_4XX,
  responseHeaders: {
    "Access-Control-Allow-Origin": "method.request.header.Origin",
    "Access-Control-Allow-Credentials": "'true'",
    "Vary": "'Origin'",
  },
});
```

### Preflight OPTIONS の CORS 設定
```typescript
api.root.addCorsPreflight({
  allowOrigins: ["*"],
  allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowHeaders: [
    "Content-Type",
    "Authorization",
    "X-Csrf-Token",
    "X-Amz-Date",
    "X-Api-Key",
    "X-Amz-Security-Token",
  ],
  allowCredentials: true,
});
```

## CloudFront Cache Policy

### HTML (no-cache)
```typescript
defaultBehavior: {
  origin: siteOrigin,
  cachePolicy: cloudfront.CachePolicy.CACHING_DISABLED,
}
```

### Assets (optimized)
```typescript
additionalBehaviors: {
  "/assets/*": {
    origin: siteOrigin,
    cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
  },
}
```

### S3 Deployment cache control
```typescript
// Assets (long-term cache)
cacheControl: [
  s3deploy.CacheControl.setPublic(),
  s3deploy.CacheControl.maxAge(Duration.days(30)),
]

// HTML (short-term cache)
cacheControl: [
  s3deploy.CacheControl.setPublic(),
  s3deploy.CacheControl.maxAge(Duration.minutes(5)),
  s3deploy.CacheControl.mustRevalidate(),
]
```

## エラーハンドリング戦略

### カスタムエラークラス
```typescript
// auth.types.ts
export class AuthenticationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthenticationError";
  }
}

export class TokenExpiredError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TokenExpiredError";
  }
}

export class InvalidTokenError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidTokenError";
  }
}
```

### グローバルエラーハンドラー
```typescript
// error-handler.ts
app.onError((err, c) => {
  if (err instanceof AuthenticationError) {
    return c.json({ error: err.message }, 401);
  }
  if (err instanceof TokenExpiredError) {
    return c.json({ error: "Token has expired" }, 401);
  }
  if (err instanceof InvalidTokenError) {
    return c.json({ error: "Invalid token" }, 401);
  }
  // ...
});
```

### フロントエンド 401 自動リトライ
```typescript
// api-client.ts
const response = await fetch(url, config);
if (response.status === 401 && !isRetry) {
  await refresh();
  return fetchWithAuth(url, options, true); // retry
}
```

## 環境変数管理

### Backend .env
```bash
JWT_SECRET=your-secret-key-minimum-32-characters-long
USERS_TABLE=UsersTable
SESSIONS_TABLE=SessionsTable
REFRESH_TOKENS_TABLE=RefreshTokensTable
CSRF_TOKENS_TABLE=CsrfTokensTable
```

### Frontend .env
```bash
VITE_API_BASE_URL=https://your-api-gateway-url/prod
```

### CDK environment variables
- JWT_SECRET: Parameter or process.env
- DynamoDB table names: CDK-generated (passed to Lambda)
- CORS_ORIGINS: CloudFront URL + localhost:5173
