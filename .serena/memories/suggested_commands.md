# よく使うコマンド

## 開発サーバー起動
```bash
# フロントエンド (http://localhost:5173)
pnpm frontend dev

# バックエンド (http://localhost:3000)
pnpm backend dev

# 両方同時起動
pnpm frontend dev &
pnpm backend dev
```

## ビルド
```bash
# フロントエンド
pnpm frontend build

# バックエンド
pnpm backend build

# CDK
pnpm cdk build

# すべて
pnpm frontend build && pnpm backend build && pnpm cdk build
```

## テスト実行
```bash
# フロントエンド (46 tests)
pnpm frontend test

# バックエンド (115 tests)
pnpm backend test

# CDK
pnpm cdk test

# すべて
pnpm frontend test && pnpm backend test && pnpm cdk test
```

## リント/フォーマット
```bash
# フロントエンド (ESLint)
pnpm frontend lint

# ルート (Biome)
pnpm format

# 型チェック
pnpm frontend build  # tsc --noEmit相当
pnpm backend build   # tsc --noEmit相当
```

## CDKデプロイ
```bash
# CloudFormation テンプレート生成
pnpm cdk synth

# スタック差分確認
pnpm cdk diff

# デプロイ
pnpm cdk deploy

# すべてのスタックをデプロイ
pnpm cdk deploy '*'

# クリーンナップ (すべて削除)
pnpm cdk destroy '*'
```

## デプロイ前の完全ビルド＆テスト
```bash
# バックエンドビルド → フロントエンドビルド → CDK synth
pnpm backend build && pnpm frontend build && pnpm cdk synth

# テスト実行
pnpm backend test && pnpm frontend test

# デプロイ
pnpm cdk deploy
```

## 環境変数設定
```bash
# バックエンド .env
cd pkgs/backend
cp .env.example .env
# JWT_SECRET, DynamoDB table names を設定

# フロントエンド .env
cd pkgs/frontend
cp .env.example .env
# VITE_API_BASE_URL を設定
```

## DynamoDBローカル開発 (オプション)
```bash
# DynamoDB Local (Docker)
docker run -p 8000:8000 amazon/dynamodb-local

# テーブル作成スクリプト (要実装)
# npm scripts に追加すると便利
```

## トラブルシューティング
```bash
# node_modules クリーンインストール
pnpm store prune
rm -rf node_modules pkgs/*/node_modules
pnpm install

# ビルド成果物削除
rm -rf pkgs/backend/dist
rm -rf pkgs/frontend/dist
rm -rf pkgs/cdk/cdk.out

# CDK bootstrap (初回のみ)
pnpm cdk bootstrap

# Lambda bundling 確認
cd pkgs/cdk
pnpm cdk synth
ls -la cdk.out/asset.*/node_modules/@smithy/  # @smithy/* が含まれているか確認
```

## デバッグ
```bash
# フロントエンド: ブラウザ DevTools
# - Network タブで API リクエスト確認
# - Console タブでエラー確認
# - Application > Cookies で Refresh Token 確認

# バックエンド: ターミナルログ
# - console.log で JWT payload 確認
# - エラースタックトレース確認

# Lambda: CloudWatch Logs
# - AWS コンソールで Lambda 関数のログ確認
# - INIT Error, Runtime Error を確認
```

## Git操作
```bash
# Conventional Commits
git commit -m "feat: add signup feature with DynamoDB integration"
git commit -m "fix: resolve bcryptjs ESM import error in Lambda"
git commit -m "docs: update README with deployment instructions"
git commit -m "test: add CSRF validation tests"
git commit -m "refactor: extract DynamoDB client to lib/"
git commit -m "chore: update dependencies"
```

## パッケージ追加
```bash
# フロントエンド
pnpm --filter frontend add <package>
pnpm --filter frontend add -D <dev-package>

# バックエンド
pnpm --filter backend add <package>
pnpm --filter backend add -D <dev-package>

# CDK
pnpm --filter cdk add <package>
pnpm --filter cdk add -D <dev-package>

# 例: @smithy/smithy-client を backend に追加 (Lambda bundling 用)
pnpm --filter backend add @smithy/smithy-client
```

## ログ確認
```bash
# バックエンドログ (開発)
pnpm backend dev
# → コンソールに出力

# Lambda ログ (本番)
# AWS CloudWatch Logs で確認
# または AWS CLI:
aws logs tail /aws/lambda/<function-name> --follow

# CloudFront ログ
# S3 バケットに出力 (要設定)
```

## パフォーマンス測定
```bash
# フロントエンドビルドサイズ
pnpm frontend build
du -sh pkgs/frontend/dist

# バックエンドビルドサイズ
pnpm backend build
du -sh pkgs/backend/dist

# Lambda パッケージサイズ
pnpm cdk synth
du -sh pkgs/cdk/cdk.out/asset.*
```
