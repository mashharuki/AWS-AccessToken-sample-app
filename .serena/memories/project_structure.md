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
│   ├── App.tsx                     # ルーティング
│   ├── components/
│   │   ├── LoginForm.tsx           # ログインフォーム
│   │   ├── ProtectedPage.tsx       # 保護ページ
│   │   ├── ProtectedRoute.tsx      # 認可ガード
│   │   └── TokenDebugPanel.tsx     # デバッグパネル
│   ├── contexts/
│   │   └── auth-context.tsx        # 認証コンテキスト
│   ├── hooks/
│   │   └── use-auth.ts             # 認証フック
│   ├── lib/
│   │   └── api-client.ts           # APIクライアント (401自動リトライ)
│   ├── config/
│   │   └── runtime-config.ts       # ランタイム設定
│   ├── styles/                     # CSSモジュール
│   │   ├── design-system.module.css
│   │   ├── index.css
│   │   ├── LoginForm.module.css
│   │   ├── ProtectedPage.module.css
│   │   └── TokenDebugPanel.module.css
│   ├── assets/                     # 静的アセット
│   └── __tests__/                  # Vitestテスト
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
├── app/                            # (空)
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
│   ├── index.ts                    # サーバー起動
│   ├── app.ts                      # Honoアプリ設定
│   ├── lambda.ts                   # Lambda handler
│   ├── authorizer.ts               # Lambda Authorizer
│   ├── routes/
│   │   ├── auth.routes.ts          # 認証ルート
│   │   ├── protected.routes.ts     # 保護ルート
│   │   └── user.routes.ts          # ユーザールート
│   ├── middleware/
│   │   ├── auth.middleware.ts      # 認証ミドルウェア
│   │   └── error-handler.ts        # エラーハンドラー
│   ├── services/
│   │   ├── auth.service.ts         # 認証サービス
│   │   ├── authorizer.service.ts   # Authorizer サービス
│   │   ├── csrf.service.ts         # CSRFサービス
│   │   └── user.service.ts         # ユーザーサービス
│   ├── domain/
│   │   ├── token-records.ts        # トークンドメインロジック
│   │   └── user-records.ts         # ユーザードメインロジック
│   ├── types/
│   │   ├── api.types.ts            # API型定義
│   │   ├── auth.types.ts           # 認証型定義
│   │   └── hono.types.ts           # Hono型定義
│   └── __tests__/                  # Vitestテスト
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
├── README.md
├── tsconfig.json
└── package.json
```

## インフラ (pkgs/cdk/)
```
cdk/
├── bin/
│   └── cdk.ts                      # CDKエントリー
├── lib/
│   └── cdk-stack.ts                # スタック定義
├── test/
│   └── cdk.test.ts                 # Jestテスト
├── cdk.json
├── jest.config.js
├── README.md
├── tsconfig.json
└── package.json
```

## テスト構成
- **フロントエンド**: 12テストファイル (Vitest + React Testing Library)
- **バックエンド**: 15テストファイル (Vitest)
- **CDK**: 1テストファイル (Jest)
- **合計**: 28テストファイル
