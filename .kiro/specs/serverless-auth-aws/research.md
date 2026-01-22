# Research & Design Decisions

---
**Purpose**: Capture discovery findings, architectural investigations, and rationale that inform the technical design.

**Usage**:
- Log research activities and outcomes during the discovery phase.
- Document design decision trade-offs that are too detailed for `design.md`.
- Provide references and evidence for future audits or reuse.
---

## Summary
- **Feature**: `serverless-auth-aws`
- **Discovery Scope**: Complex Integration
- **Key Findings**:
  - 現行バックエンドはHono + JWT検証の単一サーバ構成で、認証ロジックはサービス層に集中している。
  - サーバーレス移行によりAPI Gateway/Lambda/Authorizer/DynamoDBの境界が増えるため、契約の明確化が必要。
  - ネットワーク制限により外部Web調査を実施できていないため、AWS公式ドキュメントの最新仕様は実装前に再確認が必要。

## Research Log

### 既存バックエンドの認証構成
- **Context**: 移行対象となる認証・トークン処理の把握が必要だったため。
- **Sources Consulted**: `/pkgs/backend/src/services/auth.service.ts`, `/pkgs/backend/src/routes/auth.routes.ts`, `/pkgs/backend/src/middleware/auth.middleware.ts`
- **Findings**:
  - 認証はハードコードユーザーとJWT発行で構成されている。
  - リフレッシュトークンはCookieに保存され、アクセストークンはBearerで検証される。
  - 認可はミドルウェアで実施し、保護ルートでユーザー情報を返している。
- **Implications**: 既存のJWT発行・検証の概念を維持しつつ、DynamoDBに永続化しAuthorizerに検証責務を分離する必要がある。

### 外部調査の実施可否
- **Context**: サーバーレス認証の最新ベストプラクティス確認が必要だったため。
- **Sources Consulted**: なし（ネットワーク制限によりWebSearch/WebFetchが実行不可）
- **Findings**:
  - AWS公式ドキュメントや最新リファレンスを参照できていない。
- **Implications**: 実装前にAPI Gateway/Lambda Authorizer/DynamoDB/CloudFront/S3の仕様確認を行う運用ガードが必要。

## Architecture Pattern Evaluation

| Option | Description | Strengths | Risks / Limitations | Notes |
|--------|-------------|-----------|---------------------|-------|
| レイヤード + サーバーレス分割 | API Gateway配下に認証/ユーザー/トークン処理を分割 | 境界が明確で学習用途に適合 | 境界が増えるため契約設計が必要 | 採用候補
| 単一Lambda集約 | 1つのLambdaで認証とユーザー処理を集約 | 実装は単純 | 境界が曖昧で拡張性が低い | 学習用途には不足
| イベント駆動 | 認証/セッションを非同期化 | 将来拡張に強い | 複雑化し学習用として過剰 | 今回は不採用

## Design Decisions

### Decision: Lambda Authorizerでの事前検証
- **Context**: 要件2系統でアクセストークンの事前検証が求められるため。
- **Alternatives Considered**:
  1. API GatewayのLambda Authorizerで検証
  2. 各Lambda内で検証
- **Selected Approach**: Authorizerで検証し、成功時にユーザー識別情報をコンテキストへ付与する。
- **Rationale**: 認可処理を集中させ、API実装側の責務を軽くする。
- **Trade-offs**: Authorizerの設定とテストが追加で必要。
- **Follow-up**: 実装前にAuthorizerのトークン検証仕様を公式ドキュメントで確認。

### Decision: DynamoDBでトークン/セッション/CSRFを管理
- **Context**: 要件3でトークン類の一元管理が求められるため。
- **Alternatives Considered**:
  1. DynamoDBで永続化
  2. メモリストアで簡易管理
- **Selected Approach**: DynamoDBに永続化し、TTLで期限管理を行う。
- **Rationale**: サーバーレスでの水平スケールに耐えるため。
- **Trade-offs**: 設計が複雑化するが、学習対象として有益。
- **Follow-up**: テーブル設計（単一テーブル vs 分割）は実装前に再確認。

### Decision: AWS CDKでインフラをスタック化
- **Context**: 要件6でコード管理が求められるため。
- **Alternatives Considered**:
  1. AWS CDK
  2. 手動構築
- **Selected Approach**: CDKスタックでリソースを宣言。
- **Rationale**: 再現性とレビュー性を確保できる。
- **Trade-offs**: CDK学習コストが追加。
- **Follow-up**: CDKバージョンはプロジェクト方針に合わせて決定。

## Risks & Mitigations
- AuthorizerとAPI実装の契約不一致 — 事前にインタフェース契約を定義しテストで確認
- DynamoDBのキー設計ミス — 最小要件に合わせて単純化し、拡張時に見直す
- 外部ドキュメント未検証 — 実装前に公式ドキュメントの確認タスクを追加

## References
- 参照リンクはネットワーク制限のため未取得。実装前にAWS公式ドキュメントを確認する。
