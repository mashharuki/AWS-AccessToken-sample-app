# 作業完了時のチェックリスト

## 変更後の確認

### フロントエンド変更時
- [ ] `pnpm frontend lint` でESLintチェック
- [ ] `pnpm frontend test` でテスト実行
- [ ] `pnpm frontend build` でビルドエラー確認
- [ ] `pnpm frontend dev` で動作確認 (http://localhost:5173)
- [ ] ブラウザコンソールでエラー確認
- [ ] React DevTools で状態/props 確認

### バックエンド変更時
- [ ] `pnpm backend test` でテスト実行
- [ ] `pnpm backend build` でビルドエラー確認
- [ ] `pnpm backend dev` で起動確認 (http://localhost:3000)
- [ ] エンドポイントの動作確認 (curl or Postman)
- [ ] ターミナルでエラーログ確認
- [ ] CORS設定の確認 (credentials対応)

### CDK変更時
- [ ] `pnpm cdk test` でテスト実行
- [ ] `pnpm cdk build` でビルドエラー確認
- [ ] `pnpm cdk synth` でテンプレート生成確認
- [ ] CloudFormationテンプレートの妥当性確認

### 共通
- [ ] 型エラーがないか確認 (`tsc --noEmit`)
- [ ] コミットメッセージがConventional Commits形式か確認
- [ ] 関連するドキュメント (README等) を更新
- [ ] `.gitignore` で不要なファイルを除外
- [ ] 必要に応じて `pnpm format` でフォーマット (Biome)
- [ ] 環境変数が適切に管理されているか確認
- [ ] セキュリティ上の問題がないか確認

## テスト実行状況
- **フロントエンド**: Vitest + React Testing Library (12テストファイル)
  - 統合テスト: app-integration.test.tsx
  - コンポーネントテスト: login-form, protected-page, protected-route, token-debug-panel
  - ユニットテスト: api-client, auth-context, use-auth, runtime-config, dependencies, routing
- **バックエンド**: Vitest (15テストファイル)
  - 統合テスト: auth-flow.integration, user-api.integration
  - ルートテスト: auth.routes, protected.routes, users.routes
  - サービステスト: auth.service, authorizer.service
  - ミドルウェアテスト: auth.middleware, error-handler
  - ドメインテスト: token-records, user-records
  - その他: cors, env-config, dependencies
- **CDK**: Jest (1テストファイル)

## 品質基準
- **型安全性**: strict mode有効、any禁止
- **テストカバレッジ**: 重要なロジックは必ずカバー
- **エラーハンドリング**: try-catch、エラーバウンダリー、グローバルエラーハンドラー
- **セキュリティ**: 
  - 環境変数で機密情報管理
  - HttpOnly Cookie でRefresh Token保護
  - CSRF保護 (csrf.service.ts)
  - JWT検証 (jose)
- **パフォーマンス**: 不要な再レンダリング防止、メモ化
- **保守性**: DRY原則、明確な命名、適切なコメント

## デプロイ前の確認
- [ ] 環境変数が本番用に設定されているか
- [ ] CORS設定が本番ドメインに対応しているか
- [ ] ログレベルが適切か
- [ ] セキュリティヘッダーが設定されているか
- [ ] エラーメッセージが本番用か (詳細情報を隠す)
