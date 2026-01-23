# プロジェクト構成

## ルート構成
```
/
├── .codex/             # Codex設定
├── .gitignore
├── .kiro/              # Kiro仕様・ステアリング管理
│   ├── settings/       # Kiro設定
│   ├── specs/          # 機能仕様
│   └── steering/       # product.md, structure.md, tech.md
├── .serena/            # Serena メモリー
│   ├── cache/
│   ├── memories/
│   └── project.yml
├── .vscode/            # VS Code設定 (mcp.json等)
├── AGENTS.md           # AI開発ガイドライン (Kiro-style SDD)
├── README.md           # プロジェクト説明
├── biome.json          # Biome設定
├── package.json        # ルートpackage.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml # ワークスペース定義
└── pkgs/               # モノレポパッケージ群
    ├── backend/
    ├── cdk/
    └── frontend/
```

## フロントエンド (pkgs/frontend/)
```
frontend/
├── src/
│   ├── main.tsx                    # エントリーポイント
│   ├── App.tsx                     # ルーティング (/login, /signup, /protected)
│   ├── components/
│   │   ├── LoginForm.tsx           # ログインフォーム (signup link)
│   │   ├── SignupForm.tsx          # サインアップフォーム
│   │   ├── ProtectedPage.tsx       # 保護ページ (user info + CSRF header)
│   │   ├── ProtectedRoute.tsx      # 認可ガード
│   │   └── TokenDebugPanel.tsx     # デバッグパネル (JWT decode)
│   ├── contexts/
│   │   └── auth-context.tsx        # 認証コンテキスト (login, signup, refresh, logout, csrfToken)
│   ├── hooks/
│   │   └── use-auth.ts             # 認証フック
│   ├── lib/
│   │   └── api-client.ts           # APIクライアント (401自動リトライ, CSRF header on non-GET)
│   ├── config/
│   │   └── runtime-config.ts       # ランタイム設定 (API_BASE_URL resolution)
│   ├── styles/                     # CSS + CSS Modules
│   │   ├── design-system.css       # グローバルデザインシステム
│   │   ├── index.css               # グローバルスタイル (reset + focus-visible)
│   │   ├── LoginForm.module.css
│   │   ├── ProtectedPage.module.css
│   │   └── TokenDebugPanel.module.css
│   ├── assets/                     # 静的アセット
│   └── __tests__/                  # Vitest テスト (12ファイル)
│       ├── setup.ts
│       ├── api-client.test.ts
│       ├── app-integration.test.tsx
│       ├── auth-context.test.tsx
│       ├── dependencies.test.ts
│       ├── login-form.test.tsx
│       ├── protected-page.test.tsx
│       ├── protected-route.test.tsx
│       ├── routing.test.tsx
│       ├── runtime-config.test.ts
│       ├── token-debug-panel.test.tsx
│       └── use-auth.test.tsx
├── public/                         # 公開アセット
├── .env                            # 環境変数 (VITE_API_BASE_URL)
├── .env.example
├── index.html
├── vite.config.ts
├── vitest.config.ts
├── eslint.config.js
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.node.json
└── package.json
```

## バックエンド (pkgs/backend/)
```
backend/
├── src/
│   ├── index.ts                    # サーバー起動 (開発用)
│   ├── app.ts                      # Honoアプリ設定
│   ├── lambda.ts                   # Lambda handler (dist/lambda.handler)
│   ├── authorizer.ts               # Lambda Authorizer (dist/authorizer.handler)
│   ├── routes/
│   │   ├── auth.routes.ts          # 認証ルート (/login, /signup, /refresh, /logout)
│   │   ├── protected.routes.ts     # 保護ルート (/api/protected)
│   │   └── user.routes.ts          # ユーザールート (/users/me GET/PUT with CSRF validation)
│   ├── middleware/
│   │   ├── auth.middleware.ts      # 認証ミドルウェア (JWT verification)
│   │   └── error-handler.ts        # エラーハンドラー
│   ├── services/
│   │   ├── auth.service.ts         # 認証サービス (bcrypt, DynamoDB sessions/tokens/csrf)
│   │   ├── authorizer.service.ts   # Authorizer サービス
│   │   ├── csrf.service.ts         # CSRFサービス (DynamoDB lookup by csrfTokenId + sessionId)
│   │   └── user.service.ts         # ユーザーサービス (DynamoDB CRUD)
│   ├── domain/
│   │   ├── token-records.ts        # トークンドメインロジック (session, refresh, csrf records)
│   │   └── user-records.ts         # ユーザードメインロジック
│   ├── lib/
│   │   └── dynamodb.ts             # DynamoDB DocumentClient wrapper
│   ├── types/
│   │   ├── api.types.ts            # API型定義 (LoginRequest/Response, SignupRequest/Response etc.)
│   │   ├── auth.types.ts           # 認証型定義 (JWTPayload with sid, LoginResult with csrfToken)
│   │   └── hono.types.ts           # Hono型定義
│   └── __tests__/                  # Vitest テスト (15ファイル)
│       ├── setup.ts                # in-memory DynamoDB mock, seed demo user + csrf token
│       ├── auth-flow.integration.test.ts
│       ├── auth.middleware.test.ts
│       ├── auth.routes.test.ts
│       ├── auth.service.test.ts
│       ├── authorizer.service.test.ts
│       ├── cors.test.ts
│       ├── dependencies.test.ts
│       ├── env-config.test.ts
│       ├── error-handler.test.ts
│       ├── protected.routes.test.ts
│       ├── token-records.test.ts
│       ├── user-api.integration.test.ts
│       ├── user-records.test.ts
│       └── users.routes.test.ts
├── dist/                           # TypeScript build output (rootDir: src)
│   ├── lambda.js                   # Lambda handler
│   ├── authorizer.js               # Lambda Authorizer
│   └── ...                         # other compiled files
├── .env                            # 環境変数 (JWT_SECRET, DynamoDB table names)
├── .env.example
├── README.md
├── tsconfig.json                   # rootDir: src, outDir: dist, include: src
├── vitest.config.ts                # setupFiles, exclude dist
└── package.json                    # dependencies: @smithy/smithy-client (for Lambda bundling)
```

## インフラ (pkgs/cdk/)
```
cdk/
├── bin/
│   └── cdk.ts                      # CDKエントリー
├── lib/
│   └── cdk-stack.ts                # スタック定義
│       - S3 + CloudFront (frontend distribution)
│       - API Gateway + Lambda (backend handlers)
│       - Lambda Authorizer
│       - DynamoDB tables (Users, Sessions, RefreshTokens, CsrfTokens)
│       - Lambda bundling: local bundling with npm install --omit=dev --install-strategy=hoisted
│       - CloudFront cache policies (HTML no-cache, assets optimized)
│       - CORS: Access-Control-Allow-Origin echoes request Origin, allowHeaders includes X-Csrf-Token
├── test/
│   └── cdk.test.ts                 # Jestテスト
├── cdk.out/                        # CDK synth output
├── cdk.json
├── jest.config.js
├── README.md
├── tsconfig.json
└── package.json
```

## テスト構成
- **フロントエンド**: 12テストファイル (Vitest + React Testing Library) - 46 tests passed
- **バックエンド**: 15テストファイル (Vitest with in-memory DynamoDB mock) - 115 tests passed
- **CDK**: 1テストファイル (Jest)
- **合計**: 28テストファイル

## ビルド成果物
- **Frontend dist/**: index.html + assets/ (Vite build)
- **Backend dist/**: ES modules compiled from src/ (TypeScript)
- **CDK cdk.out/**: CloudFormation templates + Lambda asset bundles
