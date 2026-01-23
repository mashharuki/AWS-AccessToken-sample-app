# Apple-Inspired Premium Dark Mode Design System

## 概要

このプロジェクトは、Apple社のデザイン哲学に基づいたプレミアムダークモードデザインシステムを実装しています。

### デザイン哲学

1. **Simplicity (シンプルさ)**: 不要な装飾を排除し、本質に集中
2. **Clarity (明瞭さ)**: 情報階層を明確化し、視覚的ノイズを除去
3. **Depth (奥行き)**: 微細なシャドウ・グラデーション・ブラーで奥行きを演出
4. **Deference (控えめさ)**: UIがコンテンツを引き立て、主張しすぎない

---

## カラーパレット

### Primary Colors
- **Primary**: `#0a84ff` - Apple Blue with higher contrast for dark mode
- **Primary Hover**: `#409cff`
- **Primary Active**: `#0070e0`

**コントラスト比**: WCAG AA準拠 (背景に対して4.5:1以上)

### Dark Mode Background
- **Background**: `#000000` - True black for OLED displays
- **Background Secondary**: `#1c1c1e` - Deep gray
- **Background Tertiary**: `#2c2c2e` - Mid gray
- **Background Elevated**: `#3a3a3c` - Lighter gray for elevated content

### Glassmorphism
- **Glass**: `rgba(28, 28, 30, 0.72)` - Frosted glass effect
- **Glass Hover**: `rgba(44, 44, 46, 0.72)`

**実装方法**:
```css
background: var(--color-glass);
backdrop-filter: blur(24px) saturate(180%);
-webkit-backdrop-filter: blur(24px) saturate(180%);
```

### Text Colors
- **Text Primary**: `#ffffff` - Pure white for maximum contrast
- **Text Secondary**: `#98989d` - Medium gray (7:1 contrast)
- **Text Tertiary**: `#636366` - Light gray (4.5:1 contrast)
- **Text On Primary**: `#ffffff` - White text on primary color

### Semantic Colors
- **Error**: `#ff453a` / Background: `rgba(255, 69, 58, 0.15)`
- **Success**: `#30d158` / Background: `rgba(48, 209, 88, 0.15)`
- **Warning**: `#ff9f0a` / Background: `rgba(255, 159, 10, 0.15)`
- **Info**: `#64d2ff` / Background: `rgba(100, 210, 255, 0.15)`

---

## タイポグラフィ

### Font Families
```css
--font-family-sans: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'SF Pro Text', 'Segoe UI', 'Noto Sans JP', 'Hiragino Kaku Gothic ProN', sans-serif;
--font-family-mono: 'SF Mono', 'Monaco', 'Cascadia Code', 'Courier New', monospace;
```

### Font Scale (Modular scale ratio: 1.125)
| サイズ | 値 | 用途 |
|--------|-----|------|
| `font-size-xs` | 11px | キャプション、バッジ |
| `font-size-sm` | 13px | ラベル、ヒント |
| `font-size-md` | 15px | 本文補助 |
| `font-size-base` | 17px | 本文（推奨） |
| `font-size-lg` | 20px | 小見出し |
| `font-size-xl` | 24px | 中見出し |
| `font-size-2xl` | 32px | 大見出し |
| `font-size-3xl` | 40px | 特大見出し |
| `font-size-4xl` | 48px | ヒーロータイトル |

### Font Weights
- **Regular**: 400 - 本文
- **Medium**: 500 - 強調テキスト
- **Semibold**: 600 - 見出し
- **Bold**: 700 - 特別な強調

### Line Heights
- **Tight**: 1.2 - 見出し
- **Snug**: 1.375 - コンパクトテキスト
- **Normal**: 1.5 - 本文（推奨）
- **Relaxed**: 1.625 - 広い行間
- **Loose**: 1.75 - 最大の可読性

### Letter Spacing
- **Tight**: -0.02em - 大きなテキスト
- **Normal**: 0 - 標準
- **Wide**: 0.02em - 小さなテキスト
- **Wider**: 0.05em - ラベル、大文字

---

## Spacing System

**Base Unit**: 4px

| 変数名 | 値 | 用途 |
|--------|-----|------|
| `spacing-xs` | 4px | 最小の間隔 |
| `spacing-sm` | 8px | 密接な要素間 |
| `spacing-md` | 12px | 標準的な間隔 |
| `spacing-lg` | 16px | セクション内の余白 |
| `spacing-xl` | 24px | セクション間の余白 |
| `spacing-2xl` | 32px | 大きなセクション間 |
| `spacing-3xl` | 48px | 主要セクション間 |
| `spacing-4xl` | 64px | カード内部の贅沢な余白 |
| `spacing-5xl` | 96px | ページレベルの余白 |

### 余白の原則
- **Card Padding**: 48px (spacing-4xl) - 贅沢な余白で高級感を演出
- **Section Gap**: 32px (spacing-2xl) - セクション間の明確な分離
- **Element Gap**: 16px (spacing-lg) - 要素間の適切な呼吸

---

## Border Radius

**Apple's Geometric Precision**

| 変数名 | 値 | 用途 |
|--------|-----|------|
| `radius-sm` | 6px | バッジ、小要素 |
| `radius-md` | 10px | ボタン、入力フィールド |
| `radius-lg` | 14px | カード、パネル |
| `radius-xl` | 18px | 大きなカード |
| `radius-2xl` | 24px | モーダル、主要カード |
| `radius-full` | 9999px | 円形要素 |

---

## Shadows

**Layered Depth - 奥行きの演出**

```css
/* Extra Small - Subtle elevation */
--shadow-xs: 0 1px 2px rgba(0, 0, 0, 0.3);

/* Small - Hover states */
--shadow-sm: 0 2px 8px rgba(0, 0, 0, 0.4);

/* Medium - Cards */
--shadow-md: 0 4px 16px rgba(0, 0, 0, 0.5);

/* Large - Elevated cards */
--shadow-lg: 0 8px 32px rgba(0, 0, 0, 0.6);

/* Extra Large - Modals */
--shadow-xl: 0 16px 64px rgba(0, 0, 0, 0.7);
```

### Glow Effects
```css
/* Primary Glow - Interactive elements */
--glow-primary: 0 0 20px rgba(10, 132, 255, 0.3);

/* Strong Glow - Hover states */
--glow-primary-strong: 0 0 30px rgba(10, 132, 255, 0.5);
```

---

## Transitions & Animations

### Transition Timings
```css
--transition-fast: 150ms cubic-bezier(0.4, 0, 0.2, 1);
--transition-base: 250ms cubic-bezier(0.4, 0, 0.2, 1);
--transition-slow: 350ms cubic-bezier(0.4, 0, 0.2, 1);
--transition-slowest: 500ms cubic-bezier(0.4, 0, 0.2, 1);
```

### Easing Curves
```css
/* Smooth In-Out */
--ease-in-out-smooth: cubic-bezier(0.4, 0, 0.2, 1);

/* Exponential Out - Entrance animations */
--ease-out-expo: cubic-bezier(0.16, 1, 0.3, 1);

/* Spring - Playful interactions */
--ease-spring: cubic-bezier(0.68, -0.55, 0.265, 1.55);
```

### Animation Principles

1. **GPU Acceleration**: `transform` と `opacity` のみをアニメーション
2. **60fps**: すべてのアニメーションは60fpsで滑らかに動作
3. **Subtle**: 控えめなアニメーションでプレミアム感を演出
4. **Purposeful**: 目的のないアニメーションは使用しない

### Key Animations

#### Fade In
```css
@keyframes fade-in {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
```

#### Scale In
```css
@keyframes scale-in {
  from {
    opacity: 0;
    transform: scale(0.95);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}
```

#### Skeleton Shimmer
```css
@keyframes skeleton-shimmer {
  0% {
    background-position: -468px 0;
  }
  100% {
    background-position: 468px 0;
  }
}
```

---

## Component Specifications

### Login / Signup Form

#### Container
- **Background**: Animated gradient (gradient-shift 15s)
- **Padding**: 24px (spacing-xl)
- **Radial Gradient Overlay**: `rgba(10, 132, 255, 0.08)` at 20% 50%

#### Card
- **Max Width**: 420px
- **Padding**: 64px (spacing-4xl)
- **Border Radius**: 24px (radius-2xl)
- **Background**: Glassmorphism (`rgba(28, 28, 30, 0.72)`)
- **Backdrop Filter**: blur(24px) saturate(180%)
- **Shadow**: shadow-xl + inset highlight
- **Animation**: scale-in 350ms ease-out-expo

#### Input Fields
- **Padding**: 16px 24px (spacing-lg spacing-xl)
- **Min Height**: 52px (44px + padding for tap target)
- **Border**: 1px solid var(--color-border)
- **Border Radius**: 14px (radius-lg)
- **Focus**:
  - Border: var(--color-primary)
  - Shadow: 0 0 0 3px var(--color-border-focus) + glow-primary
  - Transform: translateY(-1px)

#### Button
- **Padding**: 16px 24px (spacing-lg spacing-xl)
- **Min Height**: 52px
- **Border Radius**: 14px (radius-lg)
- **Background**: Linear gradient (135deg, primary → primary-hover)
- **Shadow**: shadow-md + glow-primary
- **Hover**:
  - Background: Reverse gradient
  - Shadow: shadow-lg + glow-primary-strong
  - Transform: translateY(-2px)
- **Active**: scale(0.99) + translateY(0)

### Protected Page

#### Container
- **Padding**: 48px 32px (spacing-3xl spacing-2xl)
- **Background**: Linear gradient (180deg, black → deep gray)
- **Radial Gradient Overlay**: `rgba(10, 132, 255, 0.06)` at top

#### Header
- **Margin Bottom**: 48px (spacing-3xl)
- **Padding Bottom**: 32px (spacing-2xl)
- **Border Bottom**: 1px solid var(--color-border)

#### Title
- **Font Size**: 40px (font-size-3xl)
- **Font Weight**: 600 (semibold)
- **Letter Spacing**: -0.02em (tight)
- **Text Shadow**: 0 0 40px rgba(10, 132, 255, 0.15)

#### Card
- **Padding**: 48px (spacing-3xl)
- **Background**: var(--color-background-secondary)
- **Border**: 1px solid var(--color-border)
- **Border Radius**: 18px (radius-xl)
- **Shadow**: shadow-lg
- **Hover**: shadow-xl + border-color-hover

#### Data Item
- **Padding**: 24px (spacing-xl)
- **Background**: var(--color-background-tertiary)
- **Border**: 1px solid transparent
- **Border Radius**: 14px (radius-lg)
- **Hover**:
  - Background: var(--color-background-elevated)
  - Border: var(--color-border)
  - Shadow: shadow-sm
  - Transform: translateY(-1px)

### Token Debug Panel

#### Panel
- **Margin Top**: 32px (spacing-2xl)
- **Padding**: 48px (spacing-3xl)
- **Background**: var(--color-background-secondary)
- **Border**: 1px solid var(--color-border)
- **Border Radius**: 18px (radius-xl)
- **Shadow**: shadow-lg
- **Hover**: shadow-xl + border-color-hover

#### Code Block
- **Padding**: 24px (spacing-xl)
- **Background**: #1c1c1e (Terminal-like)
- **Border**: 1px solid rgba(84, 84, 88, 0.48)
- **Border Radius**: 14px (radius-lg)
- **Shadow**: inset 0 2px 8px rgba(0, 0, 0, 0.4) + shadow-md
- **Font Family**: var(--font-family-mono)
- **Font Size**: 13px (font-size-sm)
- **Line Height**: 1.625 (relaxed)
- **Color**: #30d158 (Terminal green)

#### Syntax Highlighting
- **Key**: `#ff9f0a` (Orange)
- **String**: `#ff6482` (Pink)
- **Number**: `#64d2ff` (Cyan)
- **Boolean**: `#bf5af2` (Purple)

---

## Core Web Vitals Optimization

### LCP (Largest Contentful Paint)
- **Target**: < 2.5s
- **Strategies**:
  - Critical CSS inline in `<head>`
  - Lazy load non-critical images
  - Preload important fonts
  - Use `will-change` sparingly

### FID (First Input Delay)
- **Target**: < 100ms
- **Strategies**:
  - GPU-accelerated animations only
  - Debounce/throttle expensive operations
  - Use `requestAnimationFrame` for visual updates

### CLS (Cumulative Layout Shift)
- **Target**: < 0.1
- **Strategies**:
  - Specify width/height on images
  - Use skeleton loading
  - Avoid inserting content above existing content
  - Use CSS transforms instead of layout properties

---

## Accessibility

### WCAG AA Compliance
- **Contrast Ratios**:
  - Normal text: 4.5:1以上
  - Large text: 3:1以上
  - Interactive elements: 3:1以上

### Keyboard Navigation
- `:focus-visible` でキーボードフォーカスを明示
- Tab順序は論理的な順番に従う
- すべてのインタラクティブ要素はキーボードでアクセス可能

### Screen Reader Support
- セマンティックHTML使用
- ARIA attributes適切に設定
- エラーメッセージは `role="alert"` で通知

### Reduced Motion
```css
@media (prefers-reduced-motion: reduce) {
  * {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

### Touch Targets
- **最小サイズ**: 44x44px (Apple HIG準拠)
- すべてのボタン・リンクは44px以上の高さを確保

---

## Responsive Design

### Breakpoints
```css
/* Mobile */
@media (max-width: 640px) { }

/* Tablet */
@media (min-width: 641px) and (max-width: 1024px) { }

/* Desktop */
@media (min-width: 1025px) { }
```

### Mobile-First Approach
- ベーススタイルはモバイル向け
- メディアクエリで大画面向けに拡張
- タッチデバイス向けに最適化

### Font Size Scaling
- **Mobile**: 14px base
- **Tablet**: 15px base
- **Desktop**: 16px base

---

## Usage Examples

### Glass Card
```tsx
<div className="glass-card">
  {/* Content */}
</div>
```

```css
.glass-card {
  background: var(--color-glass);
  backdrop-filter: blur(var(--blur-xl)) saturate(180%);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-lg);
}
```

### Button with Glow
```tsx
<button className="primary-button">
  Click Me
</button>
```

```css
.primary-button {
  background: linear-gradient(135deg, var(--color-primary) 0%, var(--color-primary-hover) 100%);
  box-shadow: var(--shadow-md), var(--glow-primary);
  transition: all var(--transition-base);
}

.primary-button:hover {
  box-shadow: var(--shadow-lg), var(--glow-primary-strong);
  transform: translateY(-2px);
}
```

### Skeleton Loading
```tsx
<div className="skeleton" style={{ height: '40px', width: '60%' }} />
```

---

## Performance Checklist

### Critical CSS
- [x] Design system variables inlined
- [x] Above-the-fold styles prioritized
- [x] Non-critical CSS lazy loaded

### Animations
- [x] Only transform/opacity animated
- [x] will-change used sparingly
- [x] 60fps maintained
- [x] Reduced motion supported

### Images
- [x] Width/height specified
- [x] Lazy loading implemented
- [x] WebP format used where supported

### JavaScript
- [x] Code splitting enabled
- [x] Tree shaking configured
- [x] Critical JS inlined

---

## Browser Support

### Modern Browsers (Primary)
- Chrome/Edge: Latest 2 versions
- Firefox: Latest 2 versions
- Safari: Latest 2 versions

### Fallbacks
- `backdrop-filter`: Solid background fallback
- CSS Grid: Flexbox fallback
- CSS Custom Properties: PostCSS fallback

### Progressive Enhancement
- Core functionality works without JavaScript
- Enhanced experience with CSS
- Full experience with modern JavaScript

---

## Design Tokens

すべてのデザイントークンは `/pkgs/frontend/src/styles/design-system.css` で管理されています。

### Import方法
```css
@import './design-system.css';
```

### 使用例
```css
.my-component {
  padding: var(--spacing-xl);
  background: var(--color-background-secondary);
  border-radius: var(--radius-lg);
  color: var(--color-text-primary);
  font-size: var(--font-size-base);
  line-height: var(--line-height-normal);
  transition: all var(--transition-base);
}
```

---

## Contributing

デザインシステムを拡張する際は、以下の原則に従ってください:

1. **Consistency**: 既存のトークンとパターンを再利用
2. **Documentation**: 新しいコンポーネントは必ずドキュメント化
3. **Accessibility**: WCAG AA準拠を維持
4. **Performance**: Core Web Vitalsを最適化
5. **Testing**: すべてのブレークポイントでテスト

---

## References

- [Apple Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/)
- [WCAG 2.1 Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)
- [Core Web Vitals](https://web.dev/vitals/)
- [SF Pro Font](https://developer.apple.com/fonts/)
