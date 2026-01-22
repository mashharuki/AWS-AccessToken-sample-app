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
- **スタイリング**: CSS Modules
- **ルーティング**: React Router v7.12.0
- **状態管理**: Context API + Hooks
- **Linter**: ESLint 9.39.1 (flat config)
  - Plugins: `@eslint/js`, `typescript-eslint@8.46.4`, `react-hooks@7.0.1`, `react-refresh@0.4.24`
- **テスト**: Vitest 4.0.17 + React Testing Library 16.3.1
- **ビルド**: Vite 7.2.4 + @vitejs/plugin-react-swc 4.2.2

## バックエンド
- **フレームワーク**: Hono 4.11.4
- **Node.js**: @hono/node-server 1.19.9
- **認証**: JWT (jose 6.1.3)
  - Access Token: レスポンスで返却
  - Refresh Token: HttpOnly Cookie
- **エラーハンドリング**: カスタムエラークラス + グローバルエラーハンドラー
- **CORS**: credentials対応 (`origin: "http://localhost:5173"`)
- **環境変数**: dotenv 17.2.3
- **開発**: tsx 4.7.1 (watch mode)
- **テスト**: Vitest 4.0.17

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
