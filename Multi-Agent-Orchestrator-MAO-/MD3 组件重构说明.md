# MD3 组件重构说明

本文档说明如何使用 Vue 3 + Tailwind CSS 重构组件，使其具备 Figma/MD3 的精致感。

## 🎯 重构目标

1. **Filled Button (主按钮)** - 完全圆角，柔和阴影
2. **Outlined Input (输入框)** - 矮胖边框，圆角平滑
3. **Elevated Card (Agent 窗口)** - 动态阴影，悬停效果

---

## 1️⃣ Filled Button (主按钮)

### 设计特点
- ✅ 完全圆角 (`rounded-md3-full`)
- ✅ 使用 MD3 主色 (`bg-primary`, `text-on-primary`)
- ✅ 柔和阴影 (`shadow-md3-1` → `shadow-md3-2`)
- ✅ 亮度反馈 (hover: +5%, active: -5%)
- ✅ 禁用状态 (灰色，无阴影)

### 代码实现

```vue
<template>
  <!-- MD3 Filled Button -->
  <button
    type="button"
    class="btn-filled rounded-md3-full px-5 py-2.5 font-label-large shadow-md3-1 transition hover:shadow-md3-2 disabled:bg-outline disabled:text-on-surface"
    :disabled="isStreaming"
    @click="onSendMessage"
  >
    {{ isStreaming ? "生成中..." : "发送" }}
  </button>
</template>
```

### CSS 样式 (`style.css`)

```css
.btn-filled {
  background-color: var(--color-md3-primary);
  color: var(--color-md3-on-primary);
  border-radius: var(--radius-md3-full);
  padding: var(--spacing-md3-3) var(--spacing-md3-6);
  font-weight: var(--font-label-large);
  transition: 
    box-shadow var(--duration-md3-short) var(--ease-md3-standard),
    background-color var(--duration-md3-short) var(--ease-md3-standard);
  box-shadow: var(--shadow-md3-1);
}

.btn-filled:hover {
  box-shadow: var(--shadow-md3-2);
  filter: brightness(1.05);
}

.btn-filled:active {
  box-shadow: var(--shadow-md3-1);
  filter: brightness(0.95);
}

.btn-filled:disabled {
  background-color: var(--color-md3-outline);
  color: var(--color-md3-on-surface);
  box-shadow: none;
  cursor: not-allowed;
}
```

### 视觉效果

| 状态 | 阴影 | 亮度 | 说明 |
|------|------|------|------|
| 默认 | Level 1 | 100% | 基础状态 |
| Hover | Level 2 | 105% | 轻微浮起 + 变亮 |
| Active | Level 1 | 95% | 按下 + 变暗 |
| Disabled | None | 100% | 灰色禁用 |

---

## 2️⃣ Outlined Input (输入框)

### 设计特点
- ✅ 只有边框，无填充色
- ✅ 较矮的高度 (`py-2.5` ≈ 40px)
- ✅ 圆角 `rounded-md3-sm` (8px)
- ✅ 聚焦时边框变粗 (2px)
- ✅ 聚焦时颜色变为主色
- ✅ 聚焦时背景微微变亮

### 代码实现

```vue
<template>
  <!-- MD3 Outlined Input - 编辑名称 -->
  <input
    v-model="editingName"
    type="text"
    class="flex-1 rounded-md3-sm border-2 border-outline bg-transparent px-3 py-1.5 font-body-medium text-on-surface outline-none transition focus:border-primary"
    placeholder="请输入名称"
  />
  
  <!-- MD3 Filled Input - 消息输入 -->
  <input
    v-model="draft"
    type="text"
    class="input-filled flex-1 rounded-md3-sm bg-surface-container-highest px-4 py-2.5 font-body-medium text-on-surface placeholder-on-surface-variant/50 outline-none transition focus:bg-surface-container-high focus:ring-2 focus:ring-primary/20"
    placeholder="输入消息，支持 Markdown..."
  />
</template>
```

### CSS 样式 (`style.css`)

```css
/* Filled Input - 填充式输入框 */
.input-filled {
  background-color: var(--color-md3-surface-container-highest);
  color: var(--color-md3-on-surface);
  border-radius: var(--radius-md3-sm);
  border: none;
  padding: var(--spacing-md3-3) var(--spacing-md3-4);
  font-size: var(--text-body-large);
  font-weight: var(--font-body-large);
  transition: 
    background-color var(--duration-md3-short) var(--ease-md3-standard),
    box-shadow var(--duration-md3-short) var(--ease-md3-standard);
}

.input-filled::placeholder {
  color: var(--color-md3-on-surface-variant);
  opacity: 0.5;
}

.input-filled:focus {
  outline: none;
  background-color: var(--color-md3-surface-container-high);
  box-shadow: 0 0 0 2px var(--color-md3-primary);
}

/* Outlined Input - 描边式输入框 */
.input-outlined {
  background-color: transparent;
  color: var(--color-md3-on-surface);
  border: 2px solid var(--color-md3-outline);
  border-radius: var(--radius-md3-sm);
  padding: var(--spacing-md3-3) var(--spacing-md3-4);
  font-size: var(--text-body-large);
  font-weight: var(--font-body-large);
  transition: 
    border-color var(--duration-md3-short) var(--ease-md3-standard),
    background-color var(--duration-md3-short) var(--ease-md3-standard);
}

.input-outlined:focus {
  outline: none;
  border-color: var(--color-md3-primary);
  border-width: 2px;
  background-color: var(--color-md3-surface-container-lowest);
}
```

### 视觉对比

| 类型 | 背景 | 边框 | 聚焦效果 | 用途 |
|------|------|------|----------|------|
| **Filled** | `surface-container-highest` | 无 | 背景变亮 + 主色环 | 主要输入区 |
| **Outlined** | 透明 | `outline` (2px) | 边框变主色 + 背景微亮 | 编辑/次要输入 |

---

## 3️⃣ Elevated Card (Agent 窗口)

### 设计特点
- ✅ 使用 MD3 表面色 (`bg-surface`)
- ✅ 圆角 `rounded-md3-lg` (16px)
- ✅ 默认 Elevation Level 1
- ✅ 悬停/激活时 Elevation Level 3
- ✅ 背景色微微变亮
- ✅ 边框颜色 `outline-variant`

### 代码实现

```vue
<template>
  <!-- MD3 Elevated Card - Agent 窗口 -->
  <article 
    class="agent-card flex h-[460px] w-[380px] flex-col overflow-hidden border border-outline-variant bg-surface text-on-surface transition-shadow duration-200"
    :class="[isFocused ? 'shadow-md3-3 bg-surface-container-high' : 'shadow-md3-1']"
  >
    <!-- 头部标题栏 -->
    <header class="flex cursor-move items-center justify-between border-b border-outline-variant bg-surface-container px-4 py-2.5">
      <!-- 内容... -->
    </header>

    <!-- 消息内容区 -->
    <section class="flex-1 space-y-2 overflow-y-auto bg-surface-container-low p-3">
      <!-- 消息气泡... -->
    </section>

    <!-- 底部输入区 -->
    <footer class="border-t border-outline-variant bg-surface-container p-3">
      <!-- 输入框 + 按钮... -->
    </footer>
  </article>
</template>
</template>

<script setup>
// 追踪窗口是否处于焦点状态
const isFocused = ref(false);

function onFocus(): void {
  agentStore.focusWindow(props.agentId);
  isFocused.value = true;
  // 2 秒后恢复基础阴影
  setTimeout(() => {
    isFocused.value = false;
  }, 2000);
}
</script>
```

### CSS 样式 (`style.css`)

```css
/* Elevated Card - 悬浮卡片 */
.card-elevated {
  background-color: var(--color-md3-surface-container-high);
  color: var(--color-md3-on-surface);
  border-radius: var(--radius-md3-lg);
  box-shadow: var(--shadow-md3-1);
  padding: var(--spacing-md3-4);
  transition: box-shadow var(--duration-md3-medium) var(--ease-md3-standard);
}

.card-elevated:hover {
  box-shadow: var(--shadow-md3-3);
  background-color: var(--color-md3-surface-container-highest);
}
```

### 层级变化

| 状态 | 阴影 | 背景色 | 说明 |
|------|------|--------|------|
| **默认** | Level 1 | `surface` | 基础状态 |
| **聚焦** | Level 3 | `surface-container-high` | 置顶时 (2 秒) |
| **悬停** | Level 3 | `surface-container-highest` | 鼠标悬停 |

---

## 🎨 完整示例：ChatWindow 组件

```vue
<script setup lang="ts">
import { computed, ref } from "vue";
import { useAgentStore } from "../stores/agent";

const agentStore = useAgentStore();
const isFocused = ref(false);

function onFocus(): void {
  agentStore.focusWindow(props.agentId);
  isFocused.value = true;
  setTimeout(() => {
    isFocused.value = false;
  }, 2000);
}
</script>

<template>
  <!-- MD3 Elevated Card -->
  <article 
    class="agent-card flex h-[460px] w-[380px] flex-col overflow-hidden border border-outline-variant bg-surface text-on-surface transition-shadow duration-200"
    :class="[isFocused ? 'shadow-md3-3 bg-surface-container-high' : 'shadow-md3-1']"
  >
    <!-- Header -->
    <header class="flex cursor-move items-center justify-between border-b border-outline-variant bg-surface-container px-4 py-2.5">
      <h3 class="font-title-medium text-on-surface">{{ windowData.name }}</h3>
      <div class="flex items-center gap-1">
        <button class="icon-button rounded-full p-2 text-on-surface-variant">⚙️</button>
        <button class="icon-button rounded-full p-2 text-on-surface-variant hover:bg-error/10 hover:text-error">✕</button>
      </div>
    </header>

    <!-- Content -->
    <section class="flex-1 space-y-2 overflow-y-auto bg-surface-container-low p-3">
      <div 
        class="message-bubble rounded-md3-lg px-3 py-2.5 font-body-medium"
        :class="message.role === 'user' ? 'ml-8 bg-primary-container text-on-primary-container' : 'mr-8 bg-secondary-container text-on-secondary-container'"
      >
        {{ message.content }}
      </div>
    </section>

    <!-- Footer -->
    <footer class="border-t border-outline-variant bg-surface-container p-3">
      <div class="flex items-center gap-2">
        <input
          v-model="draft"
          class="input-filled flex-1 rounded-md3-sm bg-surface-container-highest px-4 py-2.5 font-body-medium text-on-surface outline-none focus:ring-2 focus:ring-primary/20"
          placeholder="输入消息..."
        />
        <button
          class="btn-filled rounded-md3-full px-5 py-2.5 font-label-large shadow-md3-1"
          :disabled="isStreaming"
        >
          发送
        </button>
      </div>
    </footer>
  </article>
</template>
```

---

## 📐 设计原则

### 1. 圆角规范
- **完全圆角**: `rounded-md3-full` (按钮)
- **大圆角**: `rounded-md3-lg` (16px, 卡片)
- **中圆角**: `rounded-md3-md` (12px)
- **小圆角**: `rounded-md3-sm` (8px, 输入框)

### 2. 阴影层级
- **Level 1**: 默认状态
- **Level 2**: Hover / 轻微悬浮
- **Level 3**: 聚焦 / 激活状态
- **Level 4-5**: 对话框 / 模态框

### 3. 色彩使用
- **Primary**: 主要操作、焦点状态
- **Surface**: 卡片背景、内容区
- **Surface Container**: 分层背景
- **Outline**: 边框、分割线
- **Error**: 错误状态

### 4. 动效时长
- **Short (100ms)**: 按钮反馈、图标
- **Medium (200ms)**: 卡片阴影、背景
- **Long (300ms)**: 大型面板

### 5. 间距系统
- **小**: 4-8px (图标、内边距)
- **中**: 12-16px (标准间距)
- **大**: 20-24px (区块间距)

---

## 🔄 迁移指南

### 从旧样式迁移

| 旧类名 | 新类名 | 说明 |
|--------|--------|------|
| `bg-white` | `bg-surface` | 白色 → 表面色 |
| `bg-slate-50` | `bg-surface-container` | 浅灰 → 表面容器 |
| `border-slate-200` | `border-outline-variant` | 灰边框 → 轮廓边框 |
| `text-slate-700` | `text-on-surface` | 深灰文字 → 表面文字 |
| `rounded-xl` | `rounded-md3-lg` | 16px 圆角 |
| `rounded-full` | `rounded-md3-full` | 完全圆角 |
| `shadow-lg` | `shadow-md3-1` | 大阴影 → Level 1 |
| `hover:shadow-xl` | `hover:shadow-md3-3` | 悬停阴影 |

### 颜色映射

| Tailwind 默认 | MD3 变量 | 用途 |
|--------------|----------|------|
| `slate-50` | `surface-container` | 背景 |
| `slate-200` | `outline-variant` | 边框 |
| `slate-700` | `on-surface` | 文字 |
| `blue-600` | `primary` | 主色 |
| `emerald-100` | `secondary-container` | 次要容器 |

---

## ✅ 检查清单

重构完成后，请检查：

- [ ] 按钮使用 `btn-filled` 类
- [ ] 按钮圆角为 `rounded-md3-full`
- [ ] 按钮有阴影 (`shadow-md3-1`)
- [ ] 按钮 Hover 有亮度提升
- [ ] 输入框圆角为 `rounded-md3-sm`
- [ ] 输入框聚焦有主色环
- [ ] 卡片使用 MD3 表面色
- [ ] 卡片圆角为 `rounded-md3-lg`
- [ ] 卡片有动态阴影变化
- [ ] 所有颜色使用 MD3 变量
- [ ] 动效使用 MD3 时长和缓动

---

## 📚 参考资源

- [MD3 色彩系统](https://m3.material.io/styles/color/overview)
- [MD3 层级系统](https://m3.material.io/styles/elevation/overview)
- [MD3 圆角规范](https://m3.material.io/styles/shape/corner-sizes)
- [本项目 MD3 使用指南](./MD3 使用指南.md)
