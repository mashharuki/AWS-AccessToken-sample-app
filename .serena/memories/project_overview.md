# プロジェクト概要

## 目的
アクセストークン/リフレッシュトークンの仕組みを学習するためのサンプルプロジェクト。

## 技術スタック
- **構成**: モノレポ (pnpm workspace)
- **パッケージマネージャー**: pnpm@10.20.0
- **フロントエンド**: React 19.2.0 + Vite 7.2.4 + TypeScript 5.9.3 + React Router v7.12.0
- **バックエンド**: Hono 4.11.4 + Node.js (ESM) + TypeScript 5.8.3
- **データベース**: AWS DynamoDB
  - UsersTable (GSI: username-index)
  - SessionsTable (TTL: expiresAt)
  - RefreshTokensTable (TTL: expiresAt)
  - CsrfTokensTable (TTL: expiresAt)
- **JWT処理**: jose@6.1.3
- **パスワードハッシュ**: bcryptjs@2.4.3 (default import for ESM compatibility)
- **テスティング**: vitest@4.0.17
- **Linter/Formatter**: Biome@2.3.11 (ルート), ESLint 9.39.1 (フロントエンド)
- **インフラ**: AWS CDK (pkgs/cdk)
  - S3 + CloudFront (フロントエンド配信)
  - API Gateway + Lambda (バックエンド)
  - Lambda Authorizer (認証)
  - DynamoDB (データストア)

## エントリーポイント
- フロントエンド: `pkgs/frontend/src/main.tsx`
- バックエンド: `pkgs/backend/src/index.ts`
- Lambda handler: `pkgs/backend/src/lambda.ts` (dist/lambda.handler)
- Lambda Authorizer: `pkgs/backend/src/authorizer.ts` (dist/authorizer.handler)
- CDK: `pkgs/cdk/bin/cdk.ts`

## 主要機能
1. サインアップ (`/auth/signup`) - DynamoDB username uniqueness constraint
2. ログイン認証 (`/auth/login`) - bcrypt password verification
3. トークンリフレッシュ (`/auth/refresh`) - refresh token validation with DynamoDB
4. ログアウト (`/auth/logout`) - refresh token revocation
5. 保護リソース取得 (`/api/protected`) - JWT access token verification
6. ユーザー情報取得・更新 (`/users/me`) - CSRF protection
7. 401エラー時の自動リトライ (フロントエンド API client)
8. 認可ガードとルーティング (ProtectedRoute)
9. トークンデバッグパネル (開発環境のみ)
10. CSRF保護 (X-CSRF-Token header on non-GET requests)
11. Lambda Authorizer (AWS API Gateway統合用)

## 認証フロー
- **Access Token**: レスポンスで返却 (15分有効、JWT with sessionId)
- **Refresh Token**: HttpOnly Cookie (7日有効、JWT with tokenId)
- **CSRF Token**: レスポンスで返却、X-CSRF-Tokenヘッダーで送信 (7日有効、refresh token TTLと同期)
- **Password**: bcryptjs でハッシュ化 (saltRounds: 10)
- **Session**: DynamoDB SessionsTable で管理
- **Token Records**: DynamoDB RefreshTokensTable/CsrfTokensTable で管理

## ビルド構成
- **Backend**: TypeScript (rootDir: src, outDir: dist) - Lambda handler paths: dist/lambda.handler, dist/authorizer.handler
- **Frontend**: Vite build to dist/ - assets長期キャッシュ、HTML短期キャッシュ
- **Lambda bundling**: Local bundling with `npm install --omit=dev --install-strategy=hoisted` to ensure full dependency tree including @smithy/* packages

## プロジェクト管理
- **Kiro Spec Driven Development**: `.kiro/` ディレクトリで仕様・ステアリング管理
  - `steering/`: プロダクト・技術・構造に関するガイドライン
  - `specs/`: 機能仕様
  - `settings/`: Kiro設定
- **Serena メモリー**: `.serena/` ディレクトリでAI開発コンテキスト管理
- **AI開発ガイドライン**: `AGENTS.md` (Kiro-style Spec Driven Development)
