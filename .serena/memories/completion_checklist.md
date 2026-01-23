# 作業完了時のチェックリスト

## 変更後の確認

### フロントエンド変更時
- [ ] `pnpm frontend lint` でESLintチェック
- [ ] `pnpm frontend test` でテスト実行 (46 tests expected to pass)
- [ ] `pnpm frontend build` でビルドエラー確認
- [ ] `pnpm frontend dev` で動作確認 (http://localhost:5173)
- [ ] ブラウザコンソールでエラー確認
- [ ] React DevTools で状態/props 確認
- [ ] API_BASE_URL 環境変数が正しく設定されているか確認 (.env)
- [ ] CSRF Token が正しく送信されているか確認 (非GETリクエスト)

### バックエンド変更時
- [ ] `pnpm backend test` でテスト実行 (115 tests expected to pass)
- [ ] `pnpm backend build` でビルドエラー確認
  - tsconfig.json: rootDir: src, outDir: dist, include: src
  - dist/ に正しく出力されているか確認
- [ ] `pnpm backend dev` で起動確認 (http://localhost:3000)
- [ ] エンドポイントの動作確認 (curl or Postman)
  - /auth/login, /auth/signup, /auth/refresh, /auth/logout
  - /api/protected, /users/me
- [ ] ターミナルでエラーログ確認
- [ ] CORS設定の確認 (credentials対応、Origin echo)
- [ ] DynamoDB環境変数が設定されているか確認 (.env)
  - USERS_TABLE, SESSIONS_TABLE, REFRESH_TOKENS_TABLE, CSRF_TOKENS_TABLE
- [ ] JWT_SECRET が32文字以上か確認
- [ ] bcryptjs は default import で使用しているか確認 (`import bcrypt from "bcryptjs"`)

### CDK変更時
- [ ] `pnpm cdk test` でテスト実行
- [ ] `pnpm cdk build` でビルドエラー確認
- [ ] `pnpm cdk synth` でテンプレート生成確認
- [ ] CloudFormationテンプレートの妥当性確認
- [ ] Lambda bundling が成功するか確認
  - local bundling: npm install --omit=dev --install-strategy=hoisted
  - @smithy/smithy-client が同梱されているか確認
- [ ] Lambda handler paths が正しいか確認 (dist/lambda.handler, dist/authorizer.handler)
- [ ] DynamoDB table 定義が正しいか確認 (TTL, GSI)
- [ ] CORS設定が正しいか確認 (allowHeaders に X-Csrf-Token)

### 共通
- [ ] 型エラーがないか確認 (`tsc --noEmit`)
- [ ] コミットメッセージがConventional Commits形式か確認
- [ ] 関連するドキュメント (README等) を更新
- [ ] `.gitignore` で不要なファイルを除外
- [ ] 必要に応じて `pnpm format` でフォーマット (Biome)
- [ ] 環境変数が適切に管理されているか確認
- [ ] セキュリティ上の問題がないか確認
- [ ] .env.example が最新か確認

## テスト実行状況
- **フロントエンド**: Vitest + React Testing Library (12テストファイル、46 tests)
  - 統合テスト: app-integration.test.tsx
  - コンポーネントテスト: login-form, protected-page, protected-route, token-debug-panel
  - ユニットテスト: api-client, auth-context, use-auth, runtime-config, dependencies, routing
  - **重要**: useAuth は hooks/use-auth.ts から import する
  - **重要**: Link を使うコンポーネントは MemoryRouter でラップする
  - **重要**: URL assertions は expect.stringContaining() を使う
- **バックエンド**: Vitest (15テストファイル、115 tests)
  - 統合テスト: auth-flow.integration, user-api.integration
  - ルートテスト: auth.routes, protected.routes, users.routes
  - サービステスト: auth.service, authorizer.service
  - ミドルウェアテスト: auth.middleware, error-handler
  - ドメインテスト: token-records, user-records
  - その他: cors, env-config, dependencies
  - **重要**: setup.ts で in-memory DynamoDB mock を設定
  - **重要**: vitest.config.ts で dist を exclude する
  - **重要**: JWT payload に sid を含める
  - **重要**: login/signup レスポンスに csrfToken を含める
- **CDK**: Jest (1テストファイル)

## 品質基準
- **型安全性**: strict mode有効、any禁止
- **テストカバレッジ**: 重要なロジックは必ずカバー
- **エラーハンドリング**: try-catch、エラーバウンダリー、グローバルエラーハンドラー
- **セキュリティ**: 
  - 環境変数で機密情報管理
  - HttpOnly Cookie でRefresh Token保護
  - CSRF保護 (X-CSRF-Token header on non-GET requests)
  - JWT検証 (jose)
  - bcrypt でパスワードハッシュ化 (saltRounds: 10)
  - Username uniqueness は DynamoDB トランザクションで保証
- **パフォーマンス**: 不要な再レンダリング防止、メモ化
- **保守性**: DRY原則、明確な命名、適切なコメント

## デプロイ前の確認
- [ ] 環境変数が本番用に設定されているか
  - JWT_SECRET (32文字以上)
  - DynamoDB table names
  - CORS origins (production CloudFront URL)
- [ ] CORS設定が本番ドメインに対応しているか
- [ ] ログレベルが適切か
- [ ] セキュリティヘッダーが設定されているか
- [ ] エラーメッセージが本番用か (詳細情報を隠す)
- [ ] Lambda bundling が成功するか確認
  - node_modules に @smithy/* が含まれているか
  - npm install --install-strategy=hoisted が実行されているか
- [ ] CloudFront cache policies が適切か
  - HTML: no-cache
  - /assets/*: 長期キャッシュ (30日)

## 既知の問題と解決策
1. **bcryptjs named export エラー**: CommonJS module なので default import 必須
   - ❌ `import { hash, compare } from "bcryptjs"`
   - ✅ `import bcrypt from "bcryptjs"` → `bcrypt.hash()`, `bcrypt.compare()`

2. **@smithy/smithy-client not found**: Lambda bundling で dependency tree が浅い
   - 解決策: @smithy/smithy-client を直接依存に追加
   - 解決策: npm install --install-strategy=hoisted で full tree をインストール

3. **Lambda handler path エラー**: dist/ 構成が CDK と不一致
   - 解決策: tsconfig.json で rootDir: src, include: src を設定
   - handler paths: dist/lambda.handler, dist/authorizer.handler

4. **Test mock path エラー**: useAuth の import path が間違っている
   - ❌ `vi.mock("../contexts/use-auth.ts")`
   - ✅ `vi.mock("../hooks/use-auth.ts")`

5. **Router context エラー**: Link を使うコンポーネントのテストで RouterProvider が必要
   - 解決策: MemoryRouter でラップする
   - 例: `render(<MemoryRouter><LoginForm /></MemoryRouter>)`
