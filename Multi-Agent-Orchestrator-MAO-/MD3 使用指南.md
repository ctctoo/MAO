# Material Design 3 (MD3) 视觉规范使用指南

本文档介绍如何在项目中使用 MD3 视觉规范。

## 📦 目录

1. [色彩系统](#色彩系统)
2. [圆角 Tokens](#圆角-tokens)
3. [层级阴影](#层级阴影)
4. [字体排印](#字体排印)
5. [间距系统](#间距系统)
6. [动效规范](#动效规范)
7. [组件样式](#组件样式)
8. [使用示例](#使用示例)

---

## 色彩系统

### 核心色彩

MD3 使用 OKLCH 色彩空间，提供更一致的色彩感知。

```css
/* 主色调 */
var(--color-md3-primary)          /* 主要品牌色 */
var(--color-md3-on-primary)       /* 主色上的文字 */
var(--color-md3-primary-container)    /* 主色容器背景 */
var(--color-md3-on-primary-container) /* 主色容器上的文字 */

/* 次要色调 */
var(--color-md3-secondary)
var(--color-md3-on-secondary)
var(--color-md3-secondary-container)
var(--color-md3-on-secondary-container)

/* 强调色调 */
var(--color-md3-tertiary)
var(--color-md3-on-tertiary)
var(--color-md3-tertiary-container)
var(--color-md3-on-tertiary-container)
```

### 表面色

```css
/* 基础表面色 */
var(--color-md3-surface)              /* 基础表面 */
var(--color-md3-on-surface)           /* 表面上的文字 */

/* 表面容器（不同层级） */
var(--color-md3-surface-container-lowest)
var(--color-md3-surface-container-low)
var(--color-md3-surface-container)
var(--color-md3-surface-container-high)
var(--color-md3-surface-container-highest)

/* 变体表面 */
var(--color-md3-surface-variant)
var(--color-md3-on-surface-variant)
```

### 功能色

```css
/* 错误色 */
var(--color-md3-error)
var(--color-md3-on-error)
var(--color-md3-error-container)
var(--color-md3-on-error-container)

/* 轮廓色 */
var(--color-md3-outline)
var(--color-md3-outline-variant)
```

### 工具类

```html
<!-- 背景色 -->
<div class="bg-primary">主色背景</div>
<div class="bg-surface-container">表面容器背景</div>
<div class="bg-error-container">错误容器背景</div>

<!-- 文字色 -->
<p class="text-primary">主色文字</p>
<p class="text-on-surface">表面文字</p>
<p class="text-error">错误文字</p>

<!-- 边框色 -->
<div class="border-outline">轮廓边框</div>
```

---

## 圆角 Tokens

```css
--radius-md3-none    /* 0px - 无圆角 */
--radius-md3-xs      /* 4px - 小圆角 */
--radius-md3-sm      /* 8px - 中小圆角 */
--radius-md3-md      /* 12px - 中等圆角 */
--radius-md3-lg      /* 16px - 大圆角 */
--radius-md3-xl      /* 20px - 超大圆角 */
--radius-md3-2xl     /* 24px - 特大圆角 */
--radius-md3-3xl     /* 28px - 最大圆角 */
--radius-md3-full    /* 9999px - 完全圆形 */
```

### 使用示例

```html
<!-- 使用 CSS 变量 -->
<button class="rounded-md3-full">完整圆角按钮</button>
<card class="rounded-md3-lg">大圆角卡片</card>

<!-- 使用工具类（已预定义） -->
<div class="rounded-md3-sm">中小圆角</div>
```

---

## 层级阴影

MD3 使用 5 个层级的柔和阴影，使用 `rgb(0 0 0 / 10%)` 的透明度。

```css
--shadow-md3-1  /* 层级 1 - 最小阴影 */
--shadow-md3-2  /* 层级 2 - 小阴影 */
--shadow-md3-3  /* 层级 3 - 中等阴影 */
--shadow-md3-4  /* 层级 4 - 大阴影 */
--shadow-md3-5  /* 层级 5 - 最大阴影 */
```

### 使用示例

```css
/* 直接使用 CSS 变量 */
.card {
  box-shadow: var(--shadow-md3-2);
}

/* 使用工具类 */
<div class="shadow-md3-3">中等阴影卡片</div>
```

---

## 字体排印

### Type Scale

```css
/* Display - 大标题 */
--text-display-large      /* 40px */
--text-display-medium     /* 32px */
--text-display-small      /* 28px */

/* Headline - 标题 */
--text-headline-large     /* 24px */
--text-headline-medium    /* 20px */
--text-headline-small     /* 16px */

/* Title - 小标题 */
--text-title-large        /* 18px */
--text-title-medium       /* 14px */
--text-title-small        /* 12px */

/* Body - 正文 */
--text-body-large         /* 16px */
--text-body-medium        /* 14px */
--text-body-small         /* 12px */

/* Label - 标签 */
--text-label-large        /* 14px */
--text-label-medium       /* 12px */
--text-label-small        /* 11px */
```

### 工具类

```html
<!-- 字体大小 + 字重 + 行高 完整组合 -->
<h1 class="font-display-large">大标题</h1>
<h2 class="font-headline-medium">中标题</h2>
<p class="font-body-large">正文内容</p>
<span class="font-label-small">小标签</span>
```

---

## 间距系统

```css
--spacing-md3-1   /* 4px */
--spacing-md3-2   /* 8px */
--spacing-md3-3   /* 12px */
--spacing-md3-4   /* 16px */
--spacing-md3-5   /* 20px */
--spacing-md3-6   /* 24px */
--spacing-md3-7   /* 28px */
--spacing-md3-8   /* 32px */
--spacing-md3-9   /* 36px */
--spacing-md3-10  /* 40px */
--spacing-md3-11  /* 44px */
--spacing-md3-12  /* 48px */
--spacing-md3-13  /* 52px */
--spacing-md3-14  /* 56px */
--spacing-md3-15  /* 60px */
--spacing-md3-16  /* 64px */
```

### 使用示例

```css
/* Padding */
.padding-example {
  padding: var(--spacing-md3-4); /* 16px */
}

/* Gap */
.flex-container {
  gap: var(--spacing-md3-3); /* 12px */
}
```

---

## 动效规范

### 时长

```css
--duration-md3-short       /* 100ms - 快速反馈 */
--duration-md3-medium      /* 200ms - 标准过渡 */
--duration-md3-long        /* 300ms - 慢速过渡 */
--duration-md3-extra-long  /* 400ms - 特殊场景 */
```

### 缓动函数

```css
--ease-md3-linear       /* linear */
--ease-md3-standard     /* cubic-bezier(0.2, 0, 0, 1) */
--ease-md3-decelerate   /* cubic-bezier(0, 0, 0.2, 1) */
--ease-md3-accelerate   /* cubic-bezier(0.4, 0, 1, 1) */
--ease-md3-sharp        /* cubic-bezier(0.4, 0, 0.6, 1) */
```

### 使用示例

```css
/* 标准过渡 */
.button {
  transition: background-color var(--duration-md3-short) var(--ease-md3-standard);
}

/* 使用工具类 */
<button class="transition-md3-medium">标准过渡按钮</button>
```

---

## 组件样式

项目预定义了以下 MD3 风格组件类：

### 按钮

```html
<!-- 填充按钮 (Filled Button) -->
<button class="btn-filled">主要操作</button>

<!-- 描边按钮 (Outlined Button) -->
<button class="btn-outlined">次要操作</button>

<!-- 文本按钮 (Text Button) -->
<button class="btn-text">辅助操作</button>

<!-- 色调按钮 (Tonal Button) -->
<button class="btn-tonal">强调操作</button>
```

### 卡片

```html
<!-- 悬浮卡片 (Elevated Card) -->
<div class="card-elevated">
  带阴影的卡片
</div>

<!-- 填充卡片 (Filled Card) -->
<div class="card-filled">
  纯色背景卡片
</div>

<!-- 描边卡片 (Outlined Card) -->
<div class="card-outlined">
  带边框卡片
</div>

<!-- 色调卡片 (Tonal Card) -->
<div class="card-tonal">
  强调色卡片
</div>
```

### 输入框

```html
<!-- 填充输入框 (Filled Text Field) -->
<input class="input-filled" placeholder="请输入..." />

<!-- 描边输入框 (Outlined Text Field) -->
<input class="input-outlined" placeholder="请输入..." />
```

### 对话框

```html
<!-- 对话框表面 -->
<div class="dialog-surface">
  对话框内容
</div>
```

---

## 使用示例

### 示例 1：MD3 卡片组件

```vue
<template>
  <div class="card-elevated p-md3-6">
    <h2 class="font-headline-medium text-on-surface mb-md3-3">
      卡片标题
    </h2>
    <p class="font-body-large text-on-surface-variant mb-md3-4">
      这是卡片的描述内容，使用 MD3 字体排印规范。
    </p>
    <div class="flex gap-md3-2">
      <button class="btn-filled">确认</button>
      <button class="btn-outlined">取消</button>
    </div>
  </div>
</template>
```

### 示例 2：MD3 表单

```vue
<template>
  <form class="space-y-md3-4">
    <div>
      <label class="font-label-large text-on-surface block mb-md3-2">
        用户名
      </label>
      <input
        class="input-filled w-full"
        placeholder="请输入用户名"
      />
    </div>

    <div class="flex gap-md3-3 mt-md3-6">
      <button type="submit" class="btn-filled">
        提交
      </button>
      <button type="button" class="btn-tonal">
        重置
      </button>
    </div>
  </form>
</template>
```

### 示例 3：MD3 主题切换

```vue
<script setup>
import { useSettingsStore } from './stores/settings';

const settingsStore = useSettingsStore();

function toggleTheme() {
  // 切换主题会自动应用 MD3 色彩系统
  settingsStore.theme = settingsStore.theme === 'dark' ? 'light' : 'dark';
}
</script>
```

---

## 最佳实践

### ✅ 推荐

1. **使用语义化色彩**
   ```css
   /* 好 */
   color: var(--color-md3-on-surface);

   /* 避免 */
   color: #ffffff;
   ```

2. **使用预定义 Tokens**
   ```css
   /* 好 */
   border-radius: var(--radius-md3-lg);

   /* 避免 */
   border-radius: 16px;
   ```

3. **遵循层级规范**
   ```css
   /* 好 - 使用阴影层级 */
   box-shadow: var(--shadow-md3-2);

   /* 避免 - 自定义阴影 */
   box-shadow: 0 2px 4px rgba(0,0,0,0.1);
   ```

### ❌ 避免

1. 不要硬编码颜色值
2. 不要混用不同的设计规范
3. 不要忽略深色/浅色主题适配

---

## 主题切换

MD3 色彩系统自动支持深色/浅色主题切换：

```css
/* 深色主题（默认） */
:root {
  --color-md3-surface: oklch(15% 0 0);
}

/* 浅色主题 */
:root:not(.dark) {
  --color-md3-surface: oklch(98% 0 0);
}
```

只需切换 `html.dark` 类即可自动应用对应主题。

---

## 参考资源

- [Material Design 3 官方文档](https://m3.material.io/)
- [MD3 色彩系统](https://m3.material.io/styles/color/overview)
- [MD3 字体排印](https://m3.material.io/styles/typography/tokens)
- [MD3 层级系统](https://m3.material.io/styles/elevation/overview)
