# Implementation Gap Analysis

## 1. 現状調査サマリー

### 主要構成
- **バックエンド**: Hono + JWT (jose) による単一サーバ構成
  - ルート: `pkgs/backend/src/routes/auth.routes.ts`, `pkgs/backend/src/routes/protected.routes.ts`
  - 認証ロジック: `pkgs/backend/src/services/auth.service.ts`
  - 認可ミドルウェア: `pkgs/backend/src/middleware/auth.middleware.ts`
- **フロントエンド**: React + Vite
  - 認証コンテキスト: `pkgs/frontend/src/contexts/auth-context.tsx`
  - APIクライアント: `pkgs/frontend/src/lib/api-client.ts`
- **CDK**: スタック雛形のみ
  - `pkgs/cdk/lib/cdk-stack.ts` に空のStackが存在

### 既存パターン/制約
- TypeScript・ESM前提
- フロント/バック完全分離（モノレポ）
- 認証はJWT + refresh token cookie
- テストはフロント/バック双方に存在（単体〜結合）

## 2. 要件→既存資産マップ（ギャップ付き）

| Requirement | 既存資産 | 状態 | ギャップ/補足 |
|-------------|----------|------|--------------|
| 1.1 ログイン時にAT/RT発行 | `AuthService.login` | Partial | 現行はハードコードユーザー、永続化なし、サーバーレス未対応 |
| 1.2 資格情報不正エラー | `AuthService.login` | Partial | 認証失敗はあるが、DynamoDB検証なし |
| 1.3 重複トークン防止 | なし | Missing | セッション/トークンの一意性制御が必要 |
| 1.4 有効期限情報の提示 | なし | Missing | 応答に期限情報が必要 |
| 2.1 トークン検証 | `auth.middleware.ts` | Partial | Authorizer分離が必要 |
| 2.2 無効トークン拒否 | `auth.middleware.ts` | Partial | Authorizerでの拒否に変更 |
| 2.3 ユーザー識別付与 | `auth.middleware.ts` | Partial | API Gateway文脈への付与が必要 |
| 2.4 有効のみ通過 | `auth.middleware.ts` | Partial | Gatewayレベルの制御が必要 |
| 3.1 セッション/RT保存 | なし | Missing | DynamoDB永続化が必要 |
| 3.2 RT更新 | `AuthService.refresh` | Partial | DynamoDB参照と失効判定が必要 |
| 3.3 RT無効時拒否 | `AuthService.refresh` | Partial | 失効管理が必要 |
| 3.4 CSRF検証 | なし | Missing | CSRFトークン発行/検証が必要 |
| 3.5 CSRF不一致拒否 | なし | Missing | 同上 |
| 3.6 ログアウト無効化 | なし | Missing | ログアウトAPIと失効処理が必要 |
| 4.1 ユーザー取得 | `protected.routes.ts` | Partial | サーバーレス + DynamoDB参照へ移行 |
| 4.2 ユーザー未存在エラー | なし | Missing | DynamoDBの存在確認が必要 |
| 4.3 機密情報除外 | なし | Missing | レスポンス整形が必要 |
| 4.4 更新入力検証 | なし | Missing | 更新API未実装 |
| 4.5 不正入力拒否 | なし | Missing | 更新API未実装 |
| 5.1 静的配信 | なし | Missing | S3/CloudFront構成が必要 |
| 5.2 HTTPS配信 | なし | Missing | CloudFront TLS設定が必要 |
| 5.3 404応答 | なし | Missing | 静的配信のエラーハンドリングが必要 |
| 6.1 CDK定義 | `pkgs/cdk` | Partial | Stack雛形のみ、リソース未定義 |
| 6.2 再構築可能 | `pkgs/cdk` | Partial | スタック実装とデプロイ手順が必要 |

## 3. 実装アプローチ候補

### Option A: 既存バックエンド拡張
- **内容**: `pkgs/backend` を拡張し、Hono上でDynamoDB/CSRF/セッションを導入しつつ、API Gateway/Lambdaに移植する
- **利点**: 既存の型・API・テストを活用できる
- **欠点**: サーバーレス境界との責務分割が曖昧になりやすい

### Option B: サーバーレス新規構成
- **内容**: Lambda/Authorizer/DynamoDBを新規パッケージまたは`pkgs/backend`内に新構成として実装し、現行Honoは参照用に残す
- **利点**: 境界が明確で要件との整合性が高い
- **欠点**: 既存テスト資産の再利用コストが増える

### Option C: ハイブリッド移行
- **内容**: 認証/トークン周りはサーバーレス新規実装、既存Honoは段階的に廃止。フロントAPIは新基盤に切替
- **利点**: 既存資産を活かしつつ境界を明確化できる
- **欠点**: 移行期間の二重管理が発生

## 4. 実装複雑度とリスク
- **Effort**: L（1–2週間）
  - 理由: サーバーレス構成、DynamoDB設計、Authorizer導入、CDK実装が必要
- **Risk**: High
  - 理由: アーキテクチャ変更が大きく、外部仕様（AWS）依存が強い

## 5. 追加調査が必要な事項（Research Needed）
- Lambda Authorizerのトークン検証形式と返却コンテキスト仕様
- DynamoDBの最適なテーブル設計（単一テーブル vs 分割）
- CloudFront + S3の静的配信構成とキャッシュ無効化方針
- CSRFトークンの配布方式（Cookie/ヘッダー）
- CDKでの環境変数/シークレット管理方式

## 6. 設計フェーズへの推奨
- **優先候補**: Option C（ハイブリッド）
  - 理由: 既存の学習用構成を活かしつつ、サーバーレス境界を明確化できる
- **重要な設計決定**:
  - Authorizerの契約とユーザー文脈キー
  - DynamoDBのテーブル設計とTTL
  - フロントのAPIベースURLと認証フローの整合
