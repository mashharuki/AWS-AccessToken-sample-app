# Frontend Design Testing Guide

## はじめに

このガイドでは、Apple風プレミアムダークモードデザインのテスト手順を説明します。

---

## 開発環境でのテスト

### 1. 環境セットアップ

```bash
# プロジェクトルートから
cd pkgs/frontend

# 依存関係インストール (既にインストール済みの場合はスキップ)
pnpm install

# 開発サーバー起動
pnpm dev
```

開発サーバーは通常 `http://localhost:5173` で起動します。

### 2. ビジュアルチェックリスト

#### ログイン/サインアップページ
- [ ] **背景**: 暗いグラデーションアニメーションが表示される
- [ ] **カード**: Glassmorphism効果（ぼかし背景）が適用されている
- [ ] **カードアニメーション**: ページ読み込み時にscale-inアニメーションで表示される
- [ ] **入力フィールド**:
  - [ ] フォーカス時に青い輝き（glow）が表示される
  - [ ] フォーカス時に1px上に移動する
  - [ ] ホバー時に背景色が変わる
- [ ] **ボタン**:
  - [ ] グラデーション背景が表示される
  - [ ] ホバー時に青い輝きが強くなる
  - [ ] ホバー時に2px上に移動する
  - [ ] クリック時に少し縮小する (scale 0.99)
- [ ] **エラーメッセージ**: スライドインアニメーションで表示される
- [ ] **リンク**: ホバー時に下線アニメーションが表示される

#### 保護されたページ (Protected Page)
- [ ] **ヘッダー**: タイトルに微細な青い輝きが表示される
- [ ] **カード**:
  - [ ] ホバー時にシャドウが強くなる
  - [ ] ホバー時にボーダー色が変わる
- [ ] **データアイテム**:
  - [ ] ホバー時に1px上に移動する
  - [ ] ホバー時に背景色とボーダーが変わる
  - [ ] モノスペースフォントで値が表示される
- [ ] **ローディング状態**:
  - [ ] スピナーに青い輝きが表示される
  - [ ] テキストがパルス（呼吸）アニメーションする
- [ ] **エラー状態**:
  - [ ] アイコンがパルスアニメーションする
  - [ ] エラーメッセージがスライドインする
  - [ ] 再試行ボタンのホバーエフェクトが機能する

#### トークンデバッグパネル
- [ ] **パネル**: ホバー時にシャドウとボーダーが変化する
- [ ] **バッジ**: オレンジ色の "DEV" バッジが表示される
- [ ] **コードブロック**:
  - [ ] ダークな背景（Terminal風）が表示される
  - [ ] モノスペースフォントでコードが表示される
  - [ ] 緑色のテキスト色が使用される
  - [ ] 水平スクロールが滑らかに動作する
- [ ] **警告ボックス**: オレンジ色のボーダーと背景が表示される

### 3. レスポンシブテスト

#### モバイル (< 480px)
```bash
# Chrome DevTools でモバイル表示を確認
# Cmd+Shift+M (Mac) / Ctrl+Shift+M (Windows)
```

- [ ] カードのパディングが32px (spacing-2xl) に縮小される
- [ ] タイトルのフォントサイズが24px (font-size-xl) に縮小される
- [ ] 入力フィールドとボタンの最小高さが44px以上ある

#### タブレット (641px - 1024px)
- [ ] レイアウトが適切に調整される
- [ ] タッチターゲットが44x44px以上ある

#### デスクトップ (> 1025px)
- [ ] 最大幅が適用される (例: card = 420px, content = 960px)
- [ ] すべての余白が仕様通りに表示される

### 4. インタラクションテスト

#### キーボードナビゲーション
- [ ] Tab キーですべてのインタラクティブ要素にフォーカス可能
- [ ] フォーカス時に青い輪郭が表示される
- [ ] Enter キーでボタンとリンクを実行可能
- [ ] フォーカスの順序が論理的

#### マウスインタラクション
- [ ] ホバー時にカーソルが適切に変化する (pointer, default)
- [ ] すべてのホバーエフェクトが滑らかに動作する
- [ ] トランジションが約250ms (transition-base) で完了する

#### タッチデバイス
- [ ] タップターゲットが44x44px以上ある
- [ ] ホバーエフェクトがタッチデバイスで無効化される
- [ ] スワイプジェスチャーが正常に動作する

### 5. アクセシビリティテスト

#### コントラスト比
```bash
# Chrome DevTools > Lighthouse でアクセシビリティスコアを確認
```

- [ ] **WCAG AA準拠**: すべてのテキストが4.5:1以上のコントラスト比
- [ ] **Large Text**: 大きなテキストが3:1以上のコントラスト比
- [ ] **Interactive Elements**: ボタン・リンクが3:1以上のコントラスト比

#### Reduced Motion
```bash
# macOS: System Preferences > Accessibility > Display > Reduce motion
# Windows: Settings > Ease of Access > Display > Show animations
```

- [ ] Reduced Motion有効時、すべてのアニメーションが無効化される
- [ ] トランスフォームが0.01msに制限される
- [ ] ページが機能的に同じままである

#### Screen Reader
```bash
# macOS: VoiceOver (Cmd+F5)
# Windows: NVDA / JAWS
```

- [ ] すべての画像に適切な alt テキストがある
- [ ] フォームフィールドにラベルが関連付けられている
- [ ] エラーメッセージが `role="alert"` で通知される
- [ ] ページ構造がセマンティックHTML (h1, h2, nav, main) を使用

### 6. パフォーマンステスト

#### Core Web Vitals
```bash
# Chrome DevTools > Lighthouse > Performance
```

**目標値**:
- **LCP (Largest Contentful Paint)**: < 2.5s
- **FID (First Input Delay)**: < 100ms
- **CLS (Cumulative Layout Shift)**: < 0.1

**確認項目**:
- [ ] LCPが2.5秒以内
- [ ] FIDが100ms以内
- [ ] CLSが0.1以内
- [ ] スコアが90以上 (緑色)

#### 60fps Animation
```bash
# Chrome DevTools > Performance > Record
```

- [ ] すべてのアニメーションが60fpsで動作する
- [ ] Frameの合計時間が16.7ms以下 (1/60秒)
- [ ] Long Tasksがない
- [ ] GPUプロセスが活用されている

#### Network Performance
```bash
# Chrome DevTools > Network > Throttling = Fast 3G
```

- [ ] First Contentful Paint < 1.5s
- [ ] Time to Interactive < 3.5s
- [ ] Critical CSSがインライン化されている
- [ ] 非クリティカルCSSが遅延読み込みされている

### 7. ブラウザ互換性テスト

#### Chrome/Edge (Latest 2 versions)
- [ ] すべての機能が動作する
- [ ] `backdrop-filter` が表示される
- [ ] CSS Grid/Flexbox が正常に動作する

#### Firefox (Latest 2 versions)
- [ ] すべての機能が動作する
- [ ] Firefoxのscrollbar styleが適用される
- [ ] CSSカスタムプロパティが動作する

#### Safari (Latest 2 versions)
- [ ] すべての機能が動作する
- [ ] `-webkit-backdrop-filter` が表示される
- [ ] タッチジェスチャーが滑らかに動作する

### 8. ダークモード検証

#### システムダークモード
```bash
# macOS: System Preferences > General > Appearance = Dark
# Windows: Settings > Personalization > Colors = Dark
```

- [ ] **Background**: 真っ黒 (#000000) から深灰色のグラデーション
- [ ] **Text**: 白色 (#ffffff) で十分なコントラスト
- [ ] **Borders**: 微細な灰色 (rgba(84, 84, 88, 0.48))
- [ ] **Shadows**: 深い影で奥行きを表現
- [ ] **Glassmorphism**: ぼかし効果が適用されている

---

## 自動テスト

### ユニットテスト
```bash
# 既存のテスト実行
pnpm test

# テストカバレッジ確認
pnpm test --coverage
```

### ビジュアルリグレッションテスト (オプション)
```bash
# Storybookを使用する場合
pnpm storybook

# Chromaticを使用する場合
pnpm chromatic
```

---

## バグレポート

### 問題を発見した場合

#### 1. スクリーンショット撮影
- 問題が発生している画面のスクリーンショットを撮影
- ブラウザのDevToolsのコンソールも含める

#### 2. 環境情報収集
```
- OS: [例: macOS 14.0]
- Browser: [例: Chrome 120.0]
- Screen Size: [例: 1920x1080]
- Device: [例: Desktop / iPhone 14 Pro]
```

#### 3. 再現手順
1. ページURL
2. 実行した操作
3. 期待される結果
4. 実際の結果

#### 4. コンソールエラー
- ブラウザのDevToolsコンソールにエラーがあれば記録

---

## チェックリスト完了後

すべてのテストが完了したら:

1. **スクリーンショットを保存**: 各ページの正常動作を記録
2. **パフォーマンススコアを記録**: Lighthouseスコアをドキュメント化
3. **問題があれば修正**: バグレポートに従って修正
4. **デプロイ前の最終確認**: 本番環境でも同じ動作を確認

---

## よくある質問

### Q: Glassmorphism効果が表示されない
**A**: `backdrop-filter` がブラウザでサポートされているか確認してください。Firefoxの場合、`layout.css.backdrop-filter.enabled` を `true` に設定する必要があります。

### Q: アニメーションがカクカクする
**A**:
1. ブラウザのハードウェアアクセラレーションが有効か確認
2. Chrome DevToolsのPerformanceタブでフレーム落ちを確認
3. `will-change` プロパティが正しく設定されているか確認

### Q: モバイルでタップターゲットが小さい
**A**: すべてのインタラクティブ要素に `min-height: 44px; min-width: 44px;` が設定されているか確認してください。

### Q: ダークモードが適用されない
**A**: `design-system.css` が正しくインポートされているか、`index.css` で `@import './design-system.css';` が最初に記述されているか確認してください。

---

## サポート

問題が解決しない場合:

1. `DESIGN_SYSTEM.md` を確認
2. ブラウザのDevToolsで要素を検査
3. CSSカスタムプロパティが正しく読み込まれているか確認
4. 開発チームに問い合わせ

---

## 次のステップ

テスト完了後:

1. **デプロイ**: 本番環境へのデプロイ準備
2. **監視**: Core Web Vitalsの監視設定
3. **フィードバック収集**: ユーザーからのフィードバックを収集
4. **継続的改善**: デザインシステムの継続的改善

Happy Testing!
