# Figma 风格工作区设计说明

本文档说明如何将 Workspace 布局设计为 Figma 风格的工作区。

## 🎨 设计概览

```
┌─────────────────────────────────────────────────────────────┐
│                      Title Bar (Tauri)                      │
├──────────┬──────────────────────────────────────────────────┤
│          │  Toolbar (bg-surface)                            │
│  Left    │  ┌────────────────────────────────────────────┐  │
│  Panel   │  │  工作区  ·  3 个 Agent          [广播输入]  │  │
│  (bg-    │  └────────────────────────────────────────────┘  │
│  surface │                                                  │
│  variant)│  ┌────────────────────────────────────────────┐  │
│          │  │                                            │  │
│  [Logo]  │  │         Canvas (bg-background)             │  │
│          │  │                                            │  │
│  [菜单]  │  │    ┌──────────┐      ┌──────────┐         │  │
│          │  │    │ Agent 1  │      │ Agent 2  │         │  │
│  [FAB+]  │  │    │ (Card)   │      │ (Card)   │         │  │
│          │  │    └──────────┘      └──────────┘         │  │
│          │  │                                            │  │
└──────────┴──────────────────────────────────────────────────┘
```

---

## 1️⃣ 左侧边栏 (Left Panel)

### 设计特点
- ✅ 背景色：`bg-surface-variant` (与主画布有色差)
- ✅ 宽度：280px 固定宽度
- ✅ 顶部 Logo 区域
- ✅ 底部 MD3 FAB 按钮

### 代码实现

```vue
<!-- 左侧边栏 -->
<aside class="left-panel flex flex-col border-r border-outline-variant bg-surface-variant">
  <!-- Logo 区域 -->
  <div class="logo-section flex h-16 items-center justify-center border-b border-outline-variant">
    <div class="flex h-12 w-12 items-center justify-center rounded-md3-xl bg-gradient-to-br from-primary to-tertiary text-xl font-bold text-on-primary shadow-md3-2">
      M
    </div>
  </div>

  <!-- 导航菜单 -->
  <Sidebar />

  <!-- 底部操作区 -->
  <div class="bottom-actions border-t border-outline-variant bg-surface-variant p-4">
    <!-- MD3 FAB - 新建 Agent -->
    <button class="fab-filled mx-auto flex h-14 w-14 items-center justify-center rounded-md3-full bg-primary text-on-primary shadow-md3-3">
      <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 4v16m8-8H4" />
      </svg>
    </button>
  </div>
</aside>
```

### CSS 样式

```css
.left-panel {
  width: 280px;
  min-width: 280px;
  background-color: var(--color-md3-surface-variant);
  transition: width var(--duration-md3-medium) var(--ease-md3-standard);
}
```

---

## 2️⃣ MD3 FAB (Floating Action Button)

### 设计特点
- ✅ 完全圆角 (`rounded-md3-full`)
- ✅ 主色背景 (`bg-primary`)
- ✅ 高层级阴影 (`shadow-md3-3`)
- ✅ Hover 时阴影增加 + 缩放 1.05
- ✅ Active 时阴影减小 + 缩放 0.95

### 代码实现

```vue
<button
  class="fab-filled mx-auto flex h-14 w-14 items-center justify-center rounded-md3-full bg-primary text-on-primary shadow-md3-3 transition-all duration-200 hover:shadow-md3-4 hover:scale-105 active:scale-95"
  title="新建 Agent"
  @click="agentStore.addAgent()"
>
  <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 4v16m8-8H4" />
  </svg>
</button>
```

### CSS 样式

```css
.fab-filled {
  background-color: var(--color-md3-primary);
  color: var(--color-md3-on-primary);
  border-radius: var(--radius-md3-full);
  box-shadow: var(--shadow-md3-3);
  transition: 
    box-shadow var(--duration-md3-medium) var(--ease-md3-standard),
    transform var(--duration-md3-medium) var(--ease-md3-decelerate);
}

.fab-filled:hover {
  box-shadow: var(--shadow-md3-4);
  transform: scale(1.05);
}

.fab-filled:active {
  box-shadow: var(--shadow-md3-2);
  transform: scale(0.95);
}
```

### 视觉效果

| 状态 | 阴影 | 缩放 | 说明 |
|------|------|------|------|
| 默认 | Level 3 | 1.0 | 基础状态 |
| Hover | Level 4 | 1.05 | 浮起 + 放大 |
| Active | Level 2 | 0.95 | 按下 + 缩小 |

---

## 3️⃣ 主画布 (Canvas)

### 设计特点
- ✅ 背景色：`bg-background` (比侧边栏暗)
- ✅ 网格背景图案 (20px 网格)
- ✅ 顶部工具栏 (bg-surface)
- ✅ Agent 窗口能"浮"起来

### 代码实现

```vue
<!-- 主画布区域 -->
<main class="canvas flex flex-1 flex-col overflow-hidden">
  <!-- 顶部工具栏 -->
  <header class="toolbar flex items-center justify-between border-b border-outline-variant bg-surface px-4 py-3">
    <div class="flex items-center gap-4">
      <h1 class="font-headline-small text-on-surface">工作区</h1>
      <span class="font-body-small text-on-surface-variant">
        {{ agentStore.windows.length }} 个 Agent
      </span>
    </div>

    <!-- 广播输入区 -->
    <div class="flex items-center gap-2">
      <input
        class="input-outlined w-64 rounded-md3-sm border border-outline bg-transparent px-4 py-2 font-body-medium text-on-surface"
        placeholder="向所有窗口广播..."
      />
      <button class="btn-filled rounded-md3-full px-5 py-2 font-label-large shadow-md3-1">
        广播
      </button>
    </div>
  </header>

  <!-- 画布内容区 -->
  <section class="canvas-content relative flex-1 overflow-hidden">
    <!-- 网格背景图案 -->
    <div class="canvas-grid absolute inset-0 opacity-5">
      <svg class="h-full w-full">
        <defs>
          <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="currentColor" stroke-width="0.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" />
      </svg>
    </div>

    <!-- Agent 窗口层 -->
    <div class="agent-layer relative h-full w-full">
      <ChatWindow v-for="item in agentStore.windows" :key="item.id" :agent-id="item.id" />
    </div>
  </section>
</main>
```

### CSS 样式

```css
/* 主画布 */
.canvas {
  background-color: var(--color-md3-background);
}

.canvas-content {
  /* 画布背景 - 稍微暗一点，让卡片能浮起来 */
  background-color: var(--color-md3-background);
}

/* 网格背景图案 */
.canvas-grid {
  color: var(--color-md3-outline);
  pointer-events: none;
}

/* 顶部工具栏 */
.toolbar {
  background-color: var(--color-md3-surface);
  backdrop-filter: blur(20px);
}
```

---

## 4️⃣ 窗口管理 - 拖拽动效

### 设计特点
- ✅ 拖拽开始时：阴影 Level 5 + 缩放 1.05
- ✅ 拖拽结束时：恢复基础阴影
- ✅ 极短动效时长 (100ms)
- ✅ 使用 `ease-md3-decelerate` 缓动

### 代码实现

```vue
<!-- ChatWindow.vue -->
<template>
  <div
    class="chat-window-container absolute agent-window"
    :class="{ dragging: props.isDragging }"
    :style="windowStyle"
  >
    <!-- 内容... -->
  </div>
</template>

<script setup>
const emit = defineEmits<{
  (event: 'drag-start', agentId: string): void;
  (event: 'drag-end'): void;
}>();

const props = withDefaults(defineProps<Props>(), {
  isDragging: false,
});

function onHeaderMouseDown(event: MouseEvent): void {
  // 发射拖拽开始事件
  emit('drag-start', props.agentId);
  // ...拖拽逻辑
}

function onDocumentMouseUp(): void {
  dragging.value = false;
  // 发射拖拽结束事件
  emit('drag-end');
}
</script>
```

### CSS 样式

```css
/* Agent 窗口拖拽动效 */
.agent-window {
  transition: 
    box-shadow var(--duration-md3-short) var(--ease-md3-decelerate),
    transform var(--duration-md3-short) var(--ease-md3-decelerate);
}

/* 拖拽中 - 拿起效果 */
.agent-window.dragging {
  box-shadow: var(--shadow-md3-5) !important;
  transform: scale(1.05) !important;
  z-index: 100 !important;
  cursor: grabbing;
}

/* 拖拽手柄 */
.drag-handle {
  cursor: grab;
  user-select: none;
}

.drag-handle:active {
  cursor: grabbing;
}
```

### 动效流程

```
用户点击拖拽手柄
    ↓
发射 'drag-start' 事件
    ↓
添加 .dragging 类
    ↓
应用 Level 5 阴影 + scale(1.05)
    ↓
[拖拽过程...]
    ↓
用户释放鼠标
    ↓
发射 'drag-end' 事件
    ↓
移除 .dragging 类
    ↓
恢复基础阴影 + scale(1.0)
```

---

## 5️⃣ 色彩层次

### 侧边栏 vs 画布

| 区域 | 背景色 | 说明 |
|------|--------|------|
| **侧边栏** | `bg-surface-variant` | 较亮，与画布区分 |
| **画布** | `bg-background` | 较暗，让卡片浮起 |
| **工具栏** | `bg-surface` | 最亮，带毛玻璃 |
| **Agent 卡片** | `bg-surface` | 浮在画布上 |

### 视觉层级

```
画布背景 (bg-background)
    ↓
Agent 卡片 (bg-surface + shadow-md3-1)
    ↓
拖拽中的卡片 (shadow-md3-5 + scale-1.05)
    ↓
FAB 按钮 (shadow-md3-3 → shadow-md3-4)
```

---

## 6️⃣ 完整示例

### App.vue 完整布局

```vue
<template>
  <main class="workspace h-screen w-screen overflow-hidden bg-background">
    <TitleBar v-if="isTauri" />

    <div class="workspace-container flex h-full w-full">
      <!-- 左侧边栏 -->
      <aside class="left-panel flex flex-col border-r border-outline-variant bg-surface-variant">
        <div class="logo-section flex h-16 items-center justify-center border-b border-outline-variant">
          <div class="rounded-md3-xl bg-gradient-to-br from-primary to-tertiary p-3 text-xl font-bold text-on-primary shadow-md3-2">
            M
          </div>
        </div>

        <Sidebar @drag-start="onWindowDragStart" @drag-end="onWindowDragEnd" />

        <div class="bottom-actions border-t border-outline-variant p-4">
          <button
            class="fab-filled mx-auto h-14 w-14 rounded-md3-full shadow-md3-3"
            @click="agentStore.addAgent()"
          >
            <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 4v16m8-8H4" />
            </svg>
          </button>
        </div>
      </aside>

      <!-- 主画布 -->
      <main class="canvas flex flex-1 flex-col">
        <header class="toolbar flex items-center justify-between border-b border-outline-variant bg-surface px-4 py-3">
          <h1 class="font-headline-small">工作区</h1>
          <div class="flex items-center gap-2">
            <input class="input-outlined w-64" placeholder="广播..." />
            <button class="btn-filled">广播</button>
          </div>
        </header>

        <section class="canvas-content relative flex-1">
          <div class="canvas-grid opacity-5">
            <svg><pattern id="grid" width="20" height="20"><path d="M 20 0 L 0 0 0 20" /></pattern></svg>
          </div>

          <div class="agent-layer relative h-full">
            <ChatWindow
              v-for="item in agentStore.windows"
              :key="item.id"
              :agent-id="item.id"
              :is-dragging="draggingWindowId === item.id"
              @drag-start="onWindowDragStart"
              @drag-end="onWindowDragEnd"
            />
          </div>
        </section>
      </main>
    </div>
  </main>
</template>

<script setup>
const draggingWindowId = ref(null);

function onWindowDragStart(agentId) {
  draggingWindowId.value = agentId;
}

function onWindowDragEnd() {
  draggingWindowId.value = null;
}
</script>
```

---

## 📐 设计原则总结

### 1. 色彩分层
- 侧边栏亮，画布暗，卡片浮起
- 使用 MD3 标准色阶

### 2. 阴影层级
- Level 1: 默认卡片
- Level 2-3: FAB / 聚焦
- Level 4: FAB Hover
- Level 5: 拖拽中

### 3. 动效时长
- Short (100ms): 拖拽反馈
- Medium (200ms): FAB / 常规过渡

### 4. 圆角规范
- FAB: `rounded-md3-full`
- 卡片：`rounded-md3-lg`
- 输入框：`rounded-md3-sm`

---

## ✅ 检查清单

- [ ] 侧边栏使用 `bg-surface-variant`
- [ ] 画布使用 `bg-background`
- [ ] FAB 按钮完全圆角
- [ ] FAB 有阴影和缩放动效
- [ ] 网格背景图案
- [ ] 拖拽时阴影 Level 5
- [ ] 拖拽时缩放 1.05
- [ ] 拖拽动效时长 100ms
- [ ] 使用 `ease-md3-decelerate`
