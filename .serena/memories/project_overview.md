# プロジェクト概要

## 目的
アクセストークン/リフレッシュトークンの仕組みを学習するためのサンプルプロジェクト。

## 技術スタック
- **構成**: モノレポ (pnpm workspace)
- **パッケージマネージャー**: pnpm@10.20.0
- **フロントエンド**: React 19.2.0 + Vite 7.2.4 + TypeScript 5.9.3 + React Router v7.12.0
- **バックエンド**: Hono 4.11.4 + Node.js (ESM) + TypeScript 5.8.3
- **JWT処理**: jose@6.1.3
- **テスティング**: vitest@4.0.17
- **Linter/Formatter**: Biome@2.3.11 (ルート), ESLint 9.39.1 (フロントエンド)
- **インフラ**: AWS CDK (pkgs/cdk)

## エントリーポイント
- フロントエンド: `pkgs/frontend/src/main.tsx`
- バックエンド: `pkgs/backend/src/index.ts`
- Lambda Authorizer: `pkgs/backend/src/authorizer.ts`
- CDK: `pkgs/cdk/bin/cdk.ts`

## 主要機能
1. ログイン認証 (`/auth/login`)
2. トークンリフレッシュ (`/auth/refresh`)
3. 保護リソース取得 (`/api/protected`)
4. ユーザー一覧取得 (`/users`)
5. 401エラー時の自動リトライ (フロントエンド)
6. 認可ガードとルーティング (ProtectedRoute)
7. トークンデバッグパネル (開発環境のみ)
8. CSRF保護 (csrf.service.ts)

## プロジェクト管理
- **Kiro Spec Driven Development**: `.kiro/` ディレクトリで仕様・ステアリング管理
  - `steering/`: プロダクト・技術・構造に関するガイドライン
  - `specs/`: 機能仕様
  - `settings/`: Kiro設定
- **Serena メモリー**: `.serena/` ディレクトリでAI開発コンテキスト管理
- **AI開発ガイドライン**: `AGENTS.md` (Kiro-style Spec Driven Development)
