# よく使うコマンド

## セットアップ
```bash
pnpm i
```

## 開発サーバー
```bash
# フロントエンド (Vite dev server on http://localhost:5173)
pnpm frontend dev

# バックエンド (Hono server on http://localhost:3000)
pnpm backend dev

# CDK
pnpm cdk synth
pnpm cdk deploy
```

## ビルド
```bash
# フロントエンド
pnpm --filter frontend build
# または
pnpm frontend build

# バックエンド
pnpm --filter backend build
# または
pnpm backend build

# CDK
pnpm --filter cdk build
# または
pnpm cdk build
```

## 起動 (ビルド後)
```bash
# バックエンド
pnpm --filter backend start
# または
pnpm backend start
```

## テスト
```bash
# フロントエンド
pnpm --filter frontend test
# または
pnpm frontend test

# バックエンド
pnpm --filter backend test
# または
pnpm backend test

# CDK
pnpm --filter cdk test
# または
pnpm cdk test
```

## リント/フォーマット
```bash
# フロントエンド (ESLint)
pnpm --filter frontend lint
# または
pnpm frontend lint

# ルート (Biome)
pnpm format
```

## その他
```bash
# Viteプレビュー (ビルド後)
pnpm frontend preview

# パッケージ情報確認
pnpm list --depth=0
```
