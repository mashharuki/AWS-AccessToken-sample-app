# コーディング規約 / スタイル

## 言語・モジュールシステム
- **言語**: TypeScript (strict mode)
- **モジュール**: ESM (`"type": "module"`)
- **ファイル拡張子**: 
  - TypeScript: `*.ts` / `*.tsx`
  - スタイル: `*.css` / `*.module.css`
  - 設定: `*.json` / `*.yaml`

## フロントエンド
- **React**: 関数コンポーネント、Hooks (`useState`, `useEffect`, `useContext` etc.)
- **バージョン**: React 19.2.0
- **スタイリング**: CSS Modules + グローバルCSS (design-system.css)
- **ルーティング**: React Router v7.12.0
- **状態管理**: Context API + Hooks (AuthContext)
- **Linter**: ESLint 9.39.1 (flat config)
  - Plugins: `@eslint/js`, `typescript-eslint@8.46.4`, `react-hooks@7.0.1`, `react-refresh@0.4.24`
- **テスト**: Vitest 4.0.17 + React Testing Library 16.3.1
  - MemoryRouter for testing components with Link
- **ビルド**: Vite 7.2.4 + @vitejs/plugin-react-swc 4.2.2

## バックエンド
- **フレームワーク**: Hono 4.11.4
- **Node.js**: @hono/node-server 1.19.9
- **認証**: JWT (jose 6.1.3)
  - Access Token: レスポンスで返却 (15分有効、sid含む)
  - Refresh Token: HttpOnly Cookie (7日有効、tokenId含む)
  - CSRF Token: レスポンスで返却 (7日有効)
- **パスワードハッシュ**: bcryptjs 2.4.3
  - **重要**: CommonJS module なので default import 必須 (`import bcrypt from "bcryptjs"`)
  - 使用例: `bcrypt.hash(password, 10)`, `bcrypt.compare(password, hash)`
- **データベース**: AWS SDK v3 + DynamoDB DocumentClient
  - **重要**: @smithy/smithy-client を直接依存に追加して Lambda bundling で確実に同梱
  - Tables: Users (GSI: username-index), Sessions, RefreshTokens, CsrfTokens (all with TTL)
- **エラーハンドリング**: カスタムエラークラス + グローバルエラーハンドラー
- **CORS**: credentials対応 (`Access-Control-Allow-Origin` echoes request Origin, `Vary: Origin`)
- **環境変数**: dotenv 17.2.3
- **開発**: tsx 4.7.1 (watch mode)
- **テスト**: Vitest 4.0.17
  - in-memory DynamoDB mock in setup.ts
  - exclude dist from test files

## CDK
- **Lambda bundling**: local bundling with `npm install --omit=dev --install-strategy=hoisted`
  - Ensures full dependency tree including @smithy/* packages
  - Fallback to Docker bundling if local fails
- **Lambda handler paths**: `dist/lambda.handler`, `dist/authorizer.handler`
- **Backend asset**: entire backend directory (includes package.json, dist/, node_modules/)
- **CloudFront cache policies**: 
  - HTML/default: no-cache
  - /assets/*: optimized (30日)
- **API Gateway CORS**: 
  - allowHeaders includes X-Csrf-Token
  - Access-Control-Allow-Origin echoes request Origin
  - Vary: Origin

## ネーミング規約
- **ファイル名**: kebab-case (`auth.service.ts`, `user-records.ts`)
- **コンポーネント**: PascalCase (`LoginForm.tsx`, `ProtectedRoute.tsx`)
- **関数/変数**: camelCase
- **型/インターフェース**: PascalCase
- **定数**: UPPER_SNAKE_CASE

## コミット規約
- Conventional Commits形式
- プレフィックス: `feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`
- 言語: 英語

## フォーマット
- **ルート**: Biome 2.3.11 (`pnpm format`)
- **フロントエンド**: ESLint (`pnpm frontend lint`)
- タブ幅: 2スペース (標準的な設定)

## ディレクトリ構造の原則
- **Domain-Driven**: ビジネスロジックは `domain/` に配置
- **Service Layer**: 複雑なロジックは `services/` に配置
- **Routes**: ルート定義は `routes/` に配置
- **Middleware**: 横断的関心事は `middleware/` に配置
- **Types**: 型定義は `types/` に配置
- **Tests**: テストは `__tests__/` に配置 (実装と同じディレクトリ階層)
- **Lib**: 共通ユーティリティは `lib/` に配置

## セキュリティ・ベストプラクティス
- 環境変数で機密情報管理 (.env は .gitignore に含める)
- JWT_SECRET は32文字以上
- パスワードは bcrypt でハッシュ化 (saltRounds: 10)
- HttpOnly Cookie で Refresh Token 保護
- CSRF Token を X-CSRF-Token ヘッダーで送信 (非GET リクエスト)
- Access Token は短期 (15分)、Refresh Token は長期 (7日)
- Token Records は DynamoDB TTL で自動削除
- Username uniqueness は DynamoDB トランザクションで保証
- CORS は credentials 対応、Origin を検証
