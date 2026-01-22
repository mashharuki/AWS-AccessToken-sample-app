# Design Document

---
**Purpose**: Provide sufficient detail to ensure implementation consistency across different implementers, preventing interpretation drift.

**Approach**:
- Include essential sections that directly inform implementation decisions
- Omit optional sections unless critical to preventing implementation errors
- Match detail level to feature complexity
- Use diagrams and tables over lengthy prose

**Warning**: Approaching 1000 lines indicates excessive feature complexity that may require design simplification.
---

> Sections may be reordered (e.g., surfacing Requirements Traceability earlier or moving Data Models nearer Architecture) when it improves clarity. Within each section, keep the flow **Summary → Scope → Decisions → Impacts/Risks** so reviewers can scan consistently.

## Overview
本機能は、既存の認証学習用アプリケーションをAWSサーバーレス構成へ移行し、認証・トークン管理・API認可・ユーザー情報取得・フロント配信を実践的に検証できる状態にする。対象ユーザーは学習者および実運用を見据えた検証者であり、認証フローの理解と拡張が可能になる。

本変更により、バックエンドはAPI GatewayとLambda、DynamoDBを中心とした構成になり、アクセストークンの事前検証はLambda Authorizerに移管される。フロントエンド配信はS3とCloudFrontを用いて静的配信する。

### Goals
- サーバーレス構成での認証・トークン発行・検証の一連フローを成立させる
- セッション/リフレッシュ/CSRFトークンを永続化し、一貫したセキュリティ検証を行う
- フロントエンドを静的配信し、APIと分離された運用を可能にする

### Non-Goals
- 複雑なマルチテナント対応や高度なRBAC
- 高度な監視基盤の導入（既存の基本監視を前提とする）
- 大規模データ移行や過去セッションの移送

## Architecture

> Reference detailed discovery notes in `research.md` only for background; keep design.md self-contained for reviewers by capturing all decisions and contracts here.
> Capture key decisions in text and let diagrams carry structural detail—avoid repeating the same information in prose.

### Existing Architecture Analysis (if applicable)
- 現行はHonoで構成された単一バックエンドで、JWT発行・検証をサービス層で実行している。
- 認可はミドルウェアで行い、保護APIがユーザー情報を返す構成。
- フロントはReact + Viteで分離されているが、配信はローカル前提。

### Architecture Pattern & Boundary Map
**Architecture Integration**:
- Selected pattern: レイヤード + サーバーレス分割。認証/トークン/ユーザー取得の責務を分離し、Authorizerで認可を集約する。
- Domain/feature boundaries: 認証発行、トークン更新、ユーザー取得の3ドメインに分割し、各Lambdaが独立した責務を持つ。
- Existing patterns preserved: 既存のJWTベースの認証概念とユーザー識別を維持する。
- New components rationale: AuthorizerとDynamoDB永続化により認可とトークン管理を分離する。
- Steering compliance: フロント/バック分離とTypeScript中心の開発を維持する。
- Migration approach: ハイブリッド移行を前提に、既存Hono構成は参照/検証用途として残しつつサーバーレスに切り替える。

```mermaid
graph TB
    Client[client] --> CloudFront[cloudfront]
    CloudFront --> S3Bucket[s3 bucket]
    Client --> ApiGateway[api gateway]
    ApiGateway --> LambdaAuthorizer[lambda authorizer]
    ApiGateway --> AuthLambda[auth lambda]
    ApiGateway --> TokenLambda[token refresh lambda]
    ApiGateway --> UserLambda[user api lambda]
    LambdaAuthorizer --> DynamoDB[dynamodb]
    AuthLambda --> DynamoDB
    TokenLambda --> DynamoDB
    UserLambda --> DynamoDB
```

### Technology Stack

| Layer | Choice / Version | Role in Feature | Notes |
|-------|------------------|-----------------|-------|
| Frontend / CLI | React + Vite (existing) | UIビルドと静的配信 | 配信先をS3+CloudFrontへ変更 |
| Backend / Services | AWS Lambda (Node.js runtime, version TBD) | 認証・トークン・ユーザーAPI処理 | TypeScriptで実装 |
| Data / Storage | DynamoDB | ユーザー/セッション/トークン永続化 | TTL活用 |
| Messaging / Events | なし | なし | 今回は同期APIのみ |
| Infrastructure / Runtime | API Gateway, Lambda Authorizer, S3, CloudFront, AWS CDK v2 | サーバーレス基盤構築 | CDKでスタック管理 |

## System Flows

### ログインとトークン発行
```mermaid
sequenceDiagram
    participant Client
    participant ApiGateway
    participant AuthLambda
    participant UserStore
    participant TokenStore
    Client->>ApiGateway: login request
    ApiGateway->>AuthLambda: forward request
    AuthLambda->>UserStore: validate credentials
    AuthLambda->>TokenStore: store refresh token and session
    AuthLambda->>ApiGateway: issue access token
    ApiGateway->>Client: login response
```

### 認可付きAPIアクセス
```mermaid
sequenceDiagram
    participant Client
    participant ApiGateway
    participant Authorizer
    participant UserLambda
    participant UserStore
    Client->>ApiGateway: api request with token
    ApiGateway->>Authorizer: validate token
    Authorizer-->>ApiGateway: policy and user context
    ApiGateway->>UserLambda: forward request
    UserLambda->>UserStore: fetch user data
    UserLambda->>ApiGateway: response
    ApiGateway->>Client: user data
```

## Requirements Traceability

| Requirement | Summary | Components | Interfaces | Flows |
|-------------|---------|------------|------------|-------|
| 1.1 | ログイン時のトークン発行 | AuthLambda, TokenStore | Auth API | ログインとトークン発行 |
| 1.2 | 資格情報不正時のエラー | AuthLambda | Auth API | ログインとトークン発行 |
| 1.3 | 重複トークン防止 | AuthLambda, TokenStore | Auth API | ログインとトークン発行 |
| 1.4 | 有効期限情報の提示 | AuthLambda | Auth API | ログインとトークン発行 |
| 2.1 | トークン検証 | LambdaAuthorizer | Authorizer Contract | 認可付きAPIアクセス |
| 2.2 | 無効トークン拒否 | LambdaAuthorizer | Authorizer Contract | 認可付きAPIアクセス |
| 2.3 | ユーザー識別付与 | LambdaAuthorizer | Authorizer Contract | 認可付きAPIアクセス |
| 2.4 | 有効リクエストのみ通過 | ApiGateway, LambdaAuthorizer | Gateway Integration | 認可付きAPIアクセス |
| 3.1 | セッションとリフレッシュ保存 | AuthLambda, SessionStore, TokenStore | Auth API | ログインとトークン発行 |
| 3.2 | リフレッシュ発行 | TokenLambda, TokenStore | Refresh API | リフレッシュ |
| 3.3 | 無効リフレッシュ拒否 | TokenLambda | Refresh API | リフレッシュ |
| 3.4 | CSRF検証 | UserLambda, CsrfStore | User API | 認可付きAPIアクセス |
| 3.5 | CSRF不一致拒否 | UserLambda | User API | 認可付きAPIアクセス |
| 3.6 | ログアウト時の無効化 | AuthLambda, SessionStore, TokenStore | Logout API | ログアウト |
| 4.1 | 認可済みユーザー取得 | UserLambda, UserStore | User API | 認可付きAPIアクセス |
| 4.2 | ユーザー未存在エラー | UserLambda | User API | 認可付きAPIアクセス |
| 4.3 | 機密情報除外 | UserLambda | User API | 認可付きAPIアクセス |
| 4.4 | 更新入力検証 | UserLambda | User API | ユーザー更新 |
| 4.5 | 不正入力拒否 | UserLambda | User API | ユーザー更新 |
| 5.1 | 静的配信 | CloudFront, S3Bucket | Static Hosting | フロント配信 |
| 5.2 | HTTPS配信 | CloudFront | Static Hosting | フロント配信 |
| 5.3 | 404応答 | CloudFront, S3Bucket | Static Hosting | フロント配信 |
| 6.1 | CDK定義 | CdkStack | Infra Contract | なし |
| 6.2 | 再構築可能性 | CdkStack | Infra Contract | なし |

## Components and Interfaces

| Component | Domain/Layer | Intent | Req Coverage | Key Dependencies (P0/P1) | Contracts |
|-----------|--------------|--------|--------------|--------------------------|-----------|
| ApiGateway | Infra | APIエントリとAuthorizer連携 | 2.4 | LambdaAuthorizer (P0) | API |
| LambdaAuthorizer | Auth | トークン検証とユーザー文脈付与 | 2.1, 2.2, 2.3 | TokenStore (P0) | Service |
| AuthLambda | Auth | ログイン/ログアウト処理 | 1.1, 1.2, 1.3, 1.4, 3.1, 3.6 | UserStore (P0), TokenStore (P0), SessionStore (P0) | API, Service, State |
| TokenLambda | Auth | リフレッシュ処理 | 3.2, 3.3 | TokenStore (P0) | API, Service |
| UserLambda | User | ユーザー取得/更新 | 4.1, 4.2, 4.3, 4.4, 4.5, 3.4, 3.5 | UserStore (P0), CsrfStore (P0) | API, Service |
| UserStore | Data | ユーザー情報永続化 | 4.1, 4.2, 4.3 | DynamoDB (P0) | State |
| TokenStore | Data | リフレッシュトークン管理 | 1.1, 3.1, 3.2, 3.3, 3.6 | DynamoDB (P0) | State |
| SessionStore | Data | セッション管理 | 3.1, 3.6 | DynamoDB (P0) | State |
| CsrfStore | Data | CSRFトークン管理 | 3.4, 3.5 | DynamoDB (P0) | State |
| StaticHosting | Infra | フロント配信 | 5.1, 5.2, 5.3 | S3Bucket (P0), CloudFront (P0) | State |
| CdkStack | Infra | AWSリソースのコード管理 | 6.1, 6.2 | AWS CDK (P0) | Batch |

### Auth Layer

#### LambdaAuthorizer

| Field | Detail |
|-------|--------|
| Intent | アクセストークンの事前検証とユーザー識別情報の付与 |
| Requirements | 2.1, 2.2, 2.3 |

**Responsibilities & Constraints**
- トークンの妥当性検証
- 成功時にユーザー識別情報をAPI Gatewayコンテキストへ返す
- 失敗時はAPI処理を拒否する

**Dependencies**
- Inbound: ApiGateway — 認可前検証 (P0)
- Outbound: TokenStore — トークン失効情報参照 (P0)
- External: DynamoDB — トークン永続化 (P0)

**Contracts**: Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

##### Service Interface
```typescript
interface AuthorizerService {
  validateAccessToken(input: AccessTokenInput): Promise<AuthorizerResult>;
}

type AccessTokenInput = {
  token: string;
};

type AuthorizerResult =
  | { status: "Allow"; principalId: string; context: UserContext }
  | { status: "Deny"; reason: "TokenExpired" | "TokenInvalid" | "TokenRevoked" };

type UserContext = {
  userId: string;
  username: string;
};
```
- Preconditions: `token`が空でない
- Postconditions: `Allow`時は`context`が必ず含まれる
- Invariants: 失効済みトークンは常に`Deny`となる

**Implementation Notes**
- Integration: API Gateway Authorizerの標準フォーマットに合わせて返却する
- Validation: 署名検証と失効判定の二段階を行う
- Risks: AuthorizerとAPIの文脈キーの不一致

#### AuthLambda

| Field | Detail |
|-------|--------|
| Intent | ログインとログアウトのセッション制御を担う |
| Requirements | 1.1, 1.2, 1.3, 1.4, 3.1, 3.6 |

**Responsibilities & Constraints**
- 資格情報検証とトークン発行
- リフレッシュトークンとセッションの保存・無効化
- トークン有効期限の明示

**Dependencies**
- Inbound: ApiGateway — 認証API (P0)
- Outbound: UserStore — 資格情報参照 (P0)
- Outbound: TokenStore — リフレッシュ保存 (P0)
- Outbound: SessionStore — セッション保存 (P0)
- External: DynamoDB — 永続化 (P0)

**Contracts**: Service [x] / API [x] / Event [ ] / Batch [ ] / State [x]

##### Service Interface
```typescript
interface AuthService {
  login(input: LoginInput): Promise<LoginResult>;
  logout(input: LogoutInput): Promise<LogoutResult>;
}

type LoginInput = {
  username: string;
  password: string;
};

type LoginResult =
  | { status: "Ok"; accessToken: string; refreshToken: string; expiresIn: number; user: UserSummary }
  | { status: "Error"; reason: "InvalidCredentials" | "UserNotFound" };

type LogoutInput = {
  userId: string;
  refreshTokenId: string;
};

type LogoutResult =
  | { status: "Ok" }
  | { status: "Error"; reason: "SessionNotFound" };

type UserSummary = {
  id: string;
  username: string;
};
```
- Preconditions: `username`と`password`が必須
- Postconditions: `Ok`時はアクセストークンとリフレッシュトークンが発行される
- Invariants: 同一ログイン要求内で複数トークンを発行しない

##### API Contract
| Method | Endpoint | Request | Response | Errors |
|--------|----------|---------|----------|--------|
| POST | /auth/login | LoginRequest | LoginResponse | 400, 401, 500 |
| POST | /auth/logout | LogoutRequest | LogoutResponse | 401, 404, 500 |

**Implementation Notes**
- Integration: リフレッシュトークンはHttpOnly Cookieで返却する想定
- Validation: 資格情報の形式検証とユーザー存在チェック
- Risks: Cookie運用とCSRF検証の整合性

#### TokenLambda

| Field | Detail |
|-------|--------|
| Intent | リフレッシュトークンからアクセストークンを更新 |
| Requirements | 3.2, 3.3 |

**Responsibilities & Constraints**
- リフレッシュトークン検証
- 新アクセストークン発行

**Dependencies**
- Inbound: ApiGateway — リフレッシュAPI (P0)
- Outbound: TokenStore — トークン検証 (P0)
- External: DynamoDB — 永続化 (P0)

**Contracts**: Service [x] / API [x] / Event [ ] / Batch [ ] / State [ ]

##### Service Interface
```typescript
interface TokenRefreshService {
  refresh(input: RefreshInput): Promise<RefreshResult>;
}

type RefreshInput = {
  refreshToken: string;
};

type RefreshResult =
  | { status: "Ok"; accessToken: string; expiresIn: number }
  | { status: "Error"; reason: "TokenExpired" | "TokenInvalid" };
```
- Preconditions: `refreshToken`が必須
- Postconditions: `Ok`時は新アクセストークンを返す
- Invariants: 期限切れトークンは更新不可

##### API Contract
| Method | Endpoint | Request | Response | Errors |
|--------|----------|---------|----------|--------|
| POST | /auth/refresh | RefreshRequest | RefreshResponse | 401, 500 |

**Implementation Notes**
- Integration: Cookieまたはヘッダーからリフレッシュトークンを取得
- Validation: 失効・期限切れ判定
- Risks: トークン失効と更新の競合

### User Layer

#### UserLambda

| Field | Detail |
|-------|--------|
| Intent | 認可済みユーザー情報の取得と更新 |
| Requirements | 4.1, 4.2, 4.3, 4.4, 4.5, 3.4, 3.5 |

**Responsibilities & Constraints**
- 認可済みユーザー情報の取得
- 更新時の入力検証とCSRF検証
- 機密情報を含まないレスポンス

**Dependencies**
- Inbound: ApiGateway — ユーザーAPI (P0)
- Inbound: LambdaAuthorizer — ユーザー文脈 (P0)
- Outbound: UserStore — ユーザー情報取得 (P0)
- Outbound: CsrfStore — CSRF検証 (P0)
- External: DynamoDB — 永続化 (P0)

**Contracts**: Service [x] / API [x] / Event [ ] / Batch [ ] / State [ ]

##### Service Interface
```typescript
interface UserProfileService {
  getProfile(input: UserContext): Promise<UserProfileResult>;
  updateProfile(input: UpdateProfileInput): Promise<UpdateProfileResult>;
}

type UserProfileResult =
  | { status: "Ok"; user: UserProfile }
  | { status: "Error"; reason: "UserNotFound" };

type UpdateProfileInput = {
  userId: string;
  csrfToken: string;
  payload: UserProfileUpdate;
};

type UpdateProfileResult =
  | { status: "Ok"; user: UserProfile }
  | { status: "Error"; reason: "ValidationError" | "CsrfInvalid" | "UserNotFound" };

type UserProfile = {
  id: string;
  username: string;
};

type UserProfileUpdate = {
  username?: string;
};
```
- Preconditions: `csrfToken`が必須
- Postconditions: `Ok`時は最新ユーザー情報を返す
- Invariants: 機密情報は返却しない

##### API Contract
| Method | Endpoint | Request | Response | Errors |
|--------|----------|---------|----------|--------|
| GET | /users/me | - | UserProfile | 401, 404, 500 |
| PATCH | /users/me | UpdateProfileRequest | UserProfile | 400, 401, 403, 404, 500 |

**Implementation Notes**
- Integration: CSRFトークンはヘッダー`x-csrf-token`を想定
- Validation: 入力スキーマ検証とCSRF一致判定
- Risks: CSRFトークン配布方式の確定が必要

### Data Layer

#### UserStore

| Field | Detail |
|-------|--------|
| Intent | ユーザー情報の永続化 |
| Requirements | 4.1, 4.2, 4.3 |

**Responsibilities & Constraints**
- ユーザー情報の読み書き
- 認証用識別子の一貫性維持

**Dependencies**
- Inbound: AuthLambda — 資格情報検証 (P0)
- Inbound: UserLambda — 情報取得 (P0)
- External: DynamoDB — データストア (P0)

**Contracts**: Service [ ] / API [ ] / Event [ ] / Batch [ ] / State [x]

##### State Management
- State model: User
- Persistence & consistency: 単一エンティティ更新、強い一貫性は不要
- Concurrency strategy: 最終更新勝ち

**Implementation Notes**
- Integration: ユーザーIDを主キーとして保存
- Validation: 必須属性の存在を保証
- Risks: 認証識別子変更時の整合性

#### TokenStore

| Field | Detail |
|-------|--------|
| Intent | リフレッシュトークンの保存と失効管理 |
| Requirements | 1.1, 3.1, 3.2, 3.3, 3.6 |

**Responsibilities & Constraints**
- リフレッシュトークンの保存
- 失効/期限切れ判定

**Dependencies**
- Inbound: AuthLambda — 保存 (P0)
- Inbound: TokenLambda — 検証 (P0)
- External: DynamoDB — データストア (P0)

**Contracts**: Service [ ] / API [ ] / Event [ ] / Batch [ ] / State [x]

##### State Management
- State model: RefreshToken
- Persistence & consistency: TTLで期限管理
- Concurrency strategy: トークンID単位の更新

**Implementation Notes**
- Integration: 失効フラグと期限を保存
- Validation: 期限切れ判定
- Risks: 失効処理の遅延

#### SessionStore

| Field | Detail |
|-------|--------|
| Intent | セッションのライフサイクル管理 |
| Requirements | 3.1, 3.6 |

**Responsibilities & Constraints**
- セッションの作成と無効化
- ログアウト時の一括失効

**Dependencies**
- Inbound: AuthLambda — セッション保存 (P0)
- External: DynamoDB — データストア (P0)

**Contracts**: Service [ ] / API [ ] / Event [ ] / Batch [ ] / State [x]

##### State Management
- State model: Session
- Persistence & consistency: TTLで期限管理
- Concurrency strategy: セッションID単位の更新

**Implementation Notes**
- Integration: ユーザーIDと紐付ける
- Validation: 無効化時の存在確認
- Risks: セッションの残存

#### CsrfStore

| Field | Detail |
|-------|--------|
| Intent | CSRFトークンの発行と検証 |
| Requirements | 3.4, 3.5 |

**Responsibilities & Constraints**
- CSRFトークンの保存
- 状態変更リクエスト時の検証

**Dependencies**
- Inbound: UserLambda — CSRF検証 (P0)
- External: DynamoDB — データストア (P0)

**Contracts**: Service [ ] / API [ ] / Event [ ] / Batch [ ] / State [x]

##### State Management
- State model: CsrfToken
- Persistence & consistency: TTLで期限管理
- Concurrency strategy: トークンID単位

**Implementation Notes**
- Integration: セッションIDと関連付ける
- Validation: トークンの一致と期限
- Risks: トークン配布方式の未確定

### Infrastructure Layer

#### StaticHosting

| Field | Detail |
|-------|--------|
| Intent | フロントエンドの静的配信 |
| Requirements | 5.1, 5.2, 5.3 |

**Responsibilities & Constraints**
- S3にビルド成果物を配置
- CloudFrontでHTTPS配信

**Dependencies**
- Inbound: Client — UIアクセス (P0)
- External: S3Bucket — 静的ファイル (P0)
- External: CloudFront — 配信 (P0)

**Contracts**: Service [ ] / API [ ] / Event [ ] / Batch [ ] / State [x]

**Implementation Notes**
- Integration: 404時は標準エラー応答
- Validation: HTTPS設定の確認
- Risks: キャッシュ無効化手順の未確定

#### CdkStack

| Field | Detail |
|-------|--------|
| Intent | AWSリソースを再現可能に定義 |
| Requirements | 6.1, 6.2 |

**Responsibilities & Constraints**
- API Gateway, Lambda, DynamoDB, S3, CloudFrontをスタック化
- 環境間で同一構成を再現可能にする

**Dependencies**
- Inbound: 開発者運用 — デプロイ (P0)
- External: AWS CDK — IaC基盤 (P0)

**Contracts**: Service [ ] / API [ ] / Event [ ] / Batch [x] / State [ ]

**Implementation Notes**
- Integration: 環境変数とシークレットの注入点を明確化
- Validation: スタック差分のレビュー運用
- Risks: バージョン差分によるデプロイ失敗

## Data Models

### Domain Model
- Aggregates: User, Session, RefreshToken, CsrfToken
- Entities: User, Session
- Value Objects: AccessToken, RefreshToken, CsrfToken
- Business rules & invariants:
  - リフレッシュトークンは期限切れ・失効時に再利用不可
  - CSRFトークンはセッションに紐付く
  - ユーザー情報は機密属性を返却しない

### Logical Data Model

**Structure Definition**:
- User: `userId`, `username`, `passwordHash`, `createdAt`, `updatedAt`
- Session: `sessionId`, `userId`, `issuedAt`, `expiresAt`, `revokedAt?`
- RefreshToken: `tokenId`, `userId`, `issuedAt`, `expiresAt`, `revokedAt?`
- CsrfToken: `csrfTokenId`, `sessionId`, `issuedAt`, `expiresAt`

**Consistency & Integrity**:
- セッション・トークンはTTLで期限管理
- ユーザー削除時は関連トークンの失効が必要

### Physical Data Model
**For Key-Value/Wide-Column Stores**:
- Table: Users
  - Partition Key: `userId`
  - Attributes: `username`, `passwordHash`, `createdAt`, `updatedAt`
- Table: Sessions
  - Partition Key: `sessionId`
  - Sort Key: `userId`
  - TTL: `expiresAt`
- Table: RefreshTokens
  - Partition Key: `tokenId`
  - Sort Key: `userId`
  - TTL: `expiresAt`
- Table: CsrfTokens
  - Partition Key: `csrfTokenId`
  - Sort Key: `sessionId`
  - TTL: `expiresAt`

### Data Contracts & Integration

**API Data Transfer**
- LoginRequest: `username`, `password`
- LoginResponse: `accessToken`, `expiresIn`, `user`
- RefreshRequest: `refreshToken`
- RefreshResponse: `accessToken`, `expiresIn`
- LogoutRequest: `refreshTokenId`
- UserProfile: `id`, `username`
- UpdateProfileRequest: `username?`, `csrfToken`

**Cross-Service Data Management**
- AuthorizerはTokenStoreの失効情報に基づき判定する

## Error Handling

### Error Strategy
- 入力検証エラーは4xxで返却し、ユーザーに再試行可能なメッセージを返す
- 認証/認可エラーは401/403で統一
- 内部障害は500で返却し、詳細はログに記録

### Error Categories and Responses
- User Errors (4xx): 認証情報不正、CSRF不一致、入力不正
- System Errors (5xx): DynamoDBアクセス失敗、Lambdaタイムアウト
- Business Logic Errors (422): 状態不整合（無効トークンなど）

### Monitoring
- LambdaログとAPI Gatewayログを相関できるようにリクエストIDを付与

## Testing Strategy

- Unit Tests: トークン検証、CSRF検証、入力バリデーション
- Integration Tests: ログイン→リフレッシュ→保護APIの一連フロー
- E2E/UI Tests: ログイン→ユーザー情報表示→ログアウト
- Performance/Load: トークン検証のスループット、リフレッシュ更新の同時実行

## Optional Sections (include when relevant)

### Security Considerations
- アクセストークンは短命、リフレッシュトークンはHTTPOnlyで保持
- DynamoDBの保存データは暗号化（KMS管理）
- Lambda Authorizerで事前検証し、不正アクセスを遮断

### Performance & Scalability
- Authorizerの検証は低レイテンシを目標とし、失効確認を最小化する
- DynamoDBはオンデマンドでスケールする想定

### Open Questions / Risks
- Authorizerのトークン検証仕様とユーザー文脈キーの最終確定が必要
- DynamoDBテーブル設計（単一テーブル/分割）とTTL設計の確定が必要
- CloudFrontキャッシュ無効化の運用手順を定義する必要がある
- CSRFトークン配布方式をUI/バック間で合意する必要がある

### Migration Strategy
- 既存バックエンドから段階的にエンドポイントを切り替える
- 初期は新APIと旧APIを並行運用し、フロントの接続先を段階的に移行する
- 旧APIの停止は新APIの動作確認とログ監視の安定後に実施する
- AuthorizerとDynamoDBの挙動はカナリア的に検証し、失敗時は旧APIへ切り戻す

## Supporting References (Optional)
- なし
