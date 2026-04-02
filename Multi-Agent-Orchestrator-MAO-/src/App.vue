<script setup lang="ts">
import { ref, onMounted, computed, watch } from "vue";
import ApiSettings from "./components/ApiSettings.vue";
import ChatWindow from "./components/ChatWindow.vue";
import Sidebar from "./components/Sidebar.vue";
import PanelContainer from "./components/PanelContainer.vue";
import Toast from "./components/Toast.vue";
import TitleBar from "./components/TitleBar.vue";
import { useAgentStore } from "./stores/agent";
import { useUIStore } from "./stores/ui";
import { initDataDirs } from "./utils/fsStorage";
import { useAgentChat } from "./composables/useAgentChat";
import { useConfigStore } from "./stores/config";
import { useSettingsStore } from "./stores/settings";

const agentStore = useAgentStore();
const uiStore = useUIStore();
const configStore = useConfigStore();
const settingsStore = useSettingsStore();
const { broadcastMessage } = useAgentChat();
const broadcastInput = ref("");
const searchQuery = ref("");

// 检测是否在 Tauri 环境中运行
const isTauri = computed(() => {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
});

// 追踪当前正在被拖拽的窗口 ID
const draggingWindowId = ref<string | null>(null);

// 当前激活的导航项
const activeNavItem = ref("home");

// 导航菜单项
const navItems = computed(() => [
  { id: "home", icon: "home", label: "主页", activeClass: "bg-blue-50 text-blue-600 shadow-blue-500/20" },
  { id: "api", icon: "key", label: "API 配置", activeClass: "bg-emerald-50 text-emerald-600 shadow-emerald-500/20" },
  { id: "skills", icon: "lightning", label: "技能", activeClass: "bg-amber-50 text-amber-600 shadow-amber-500/20" },
  { id: "files", icon: "document", label: "文件", activeClass: "bg-violet-50 text-violet-600 shadow-violet-500/20" },
  { id: "cloud", icon: "cloud", label: "云端", activeClass: "bg-sky-50 text-sky-600 shadow-sky-500/20" },
]);

// 监听透明度设置变化
watch(
  () => settingsStore.transparency,
  (value) => {
    const ratio = value / 100;
    document.documentElement.style.setProperty("--app-transparency", ratio.toString());
  },
  { immediate: true }
);

// 监听圆角设置变化
watch(
  () => settingsStore.settings.appearance.borderRadius,
  (value) => {
    const root = document.documentElement;
    if (value) {
      root.classList.remove("no-radius");
    } else {
      root.classList.add("no-radius");
    }
  },
  { immediate: true }
);

// 监听字体大小设置变化
watch(
  () => settingsStore.settings.appearance.fontSize,
  (value) => {
    const root = document.documentElement;
    root.classList.remove("text-small", "text-medium", "text-large");
    root.classList.add(`text-${value}`);
  },
  { immediate: true }
);

// 初始化 IndexedDB 同步
// useAgentStoreSync(agentStore);

// 应用启动时初始化数据目录并加载数据
onMounted(async () => {
  // 初始化文件系统目录
  if (isTauri.value) {
    try {
      await initDataDirs();
      console.log('[App] 数据目录初始化完成');
    } catch (error) {
      console.error('[App] 数据目录初始化失败:', error);
    }
  }

  // 加载窗口数据
  await agentStore.hydrateWindowLayout();
});

async function onBroadcast(): Promise<void> {
  const message = broadcastInput.value.trim();
  if (!message) {
    return;
  }

  await broadcastMessage(message);
  broadcastInput.value = "";
}

// 处理窗口拖拽开始
function onWindowDragStart(agentId: string): void {
  draggingWindowId.value = agentId;
}

// 处理窗口拖拽结束
function onWindowDragEnd(): void {
  draggingWindowId.value = null;
}

// 处理导航点击
function handleNavClick(itemId: string): void {
  activeNavItem.value = itemId;
  
  switch (itemId) {
    case "home":
      // 主页，不做任何操作
      break;
    case "api":
      // 打开 API 配置面板
      uiStore.togglePanel("api-config");
      break;
    case "skills":
      // 打开技能中心面板
      uiStore.togglePanel("skills");
      break;
    case "files":
      // TODO: 文件管理功能
      console.log("文件管理功能开发中...");
      break;
    case "cloud":
      // TODO: 云端功能
      console.log("云端功能开发中...");
      break;
  }
}

// 创建新 Agent
function addNewAgent(): void {
  const count = agentStore.windows.length + 1;
  agentStore.addAgent(`Agent ${count}`);
}

// 过滤 Agent 窗口
const filteredWindows = computed(() => {
  if (!searchQuery.value.trim()) {
    return agentStore.windows;
  }
  return agentStore.windows.filter(window =>
    window.name.toLowerCase().includes(searchQuery.value.toLowerCase())
  );
});
</script>

<template>
  <main class="workspace h-screen w-screen overflow-hidden bg-gradient-to-br from-slate-50 via-white to-slate-100">
    <!-- Tauri 自定义标题栏 -->
    <TitleBar v-if="isTauri" />

    <!-- 现代风格布局 -->
    <div class="workspace-container flex h-full w-full">
      <!-- 左侧窄导航栏 (Navigation Rail) -->
      <aside class="nav-rail flex w-20 flex-col items-center border-r border-slate-200 bg-white/80 backdrop-blur-xl py-4">
        <!-- Logo -->
        <div class="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-xl font-bold text-white shadow-lg shadow-blue-500/30">
          M
        </div>

        <!-- 导航图标 -->
        <nav class="flex flex-1 flex-col items-center gap-2">
          <button
            v-for="item in navItems"
            :key="item.id"
            v-ripple
            class="nav-item relative flex h-12 w-12 items-center justify-center rounded-2xl transition-all duration-200 hover:scale-105"
            :class="activeNavItem === item.id ? item.activeClass + ' shadow-md' : 'text-slate-400 hover:bg-slate-100 hover:text-slate-600'"
            :title="item.label"
            @click="handleNavClick(item.id)"
          >
            <!-- 主页图标 -->
            <svg v-if="item.id === 'home'" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
            
            <!-- API 图标 -->
            <svg v-else-if="item.id === 'api'" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
            </svg>
            
            <!-- 技能图标 -->
            <svg v-else-if="item.id === 'skills'" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            
            <!-- 文件图标 -->
            <svg v-else-if="item.id === 'files'" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            
            <!-- 云端图标 -->
            <svg v-else-if="item.id === 'cloud'" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
            </svg>
          </button>
        </nav>

        <!-- 底部设置按钮 -->
        <div class="mt-auto">
          <button
            v-ripple
            class="nav-item flex h-12 w-12 items-center justify-center rounded-2xl text-slate-400 transition-all duration-200 hover:bg-slate-100 hover:scale-105 hover:text-slate-600"
            title="设置"
            @click="uiStore.togglePanel('settings')"
          >
            <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </button>
        </div>
      </aside>

      <!-- 主内容区域 -->
      <main class="canvas flex flex-1 flex-col overflow-hidden">
        <!-- 顶部栏 -->
        <header class="top-bar flex items-center justify-between border-b border-slate-200 bg-white/80 px-6 py-4 backdrop-blur-xl">
          <!-- 左侧：标题 + Agent 计数 -->
          <div class="flex items-center gap-4">
            <h1 class="text-2xl font-semibold text-slate-800">工作区</h1>
            <span class="rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-600">
              {{ filteredWindows.length }} 个 Agent
            </span>
          </div>

          <!-- 中间：搜索框 -->
          <div class="flex flex-1 items-center justify-center">
            <div class="relative w-full max-w-xl">
              <svg class="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                v-model="searchQuery"
                type="text"
                class="w-full rounded-2xl border-0 bg-slate-100 py-3 pl-12 pr-4 text-slate-700 placeholder-slate-400 outline-none transition-all duration-200 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:shadow-lg"
                placeholder="搜索 Agent..."
              />
            </div>
          </div>

          <!-- 右侧：用户头像 + 广播 -->
          <div class="flex items-center gap-3">
            <div class="relative">
              <input
                v-model="broadcastInput"
                type="text"
                class="w-48 rounded-2xl border border-slate-200 bg-white py-2.5 pl-4 pr-12 text-sm text-slate-700 placeholder-slate-400 outline-none transition-all duration-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                placeholder="广播消息..."
                @keydown.enter.exact.prevent="onBroadcast"
              />
              <button
                v-ripple
                class="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-xl bg-blue-500 text-white transition-all duration-200 hover:bg-blue-600 hover:scale-105"
                @click="onBroadcast"
              >
                <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
              </button>
            </div>
          </div>
        </header>

        <!-- 画布内容区 - Agent 窗口容器 -->
        <section class="canvas-content relative flex-1 overflow-hidden bg-gradient-to-br from-slate-50 via-white to-slate-100">
          <!-- 装饰性背景 -->
          <div class="absolute inset-0 overflow-hidden">
            <div class="absolute -left-40 -top-40 h-80 w-80 rounded-full bg-blue-500/5 blur-3xl"></div>
            <div class="absolute -right-40 -bottom-40 h-80 w-80 rounded-full bg-indigo-500/5 blur-3xl"></div>
          </div>

          <!-- Agent 窗口层 -->
          <div class="agent-layer relative h-full w-full overflow-hidden">
            <ChatWindow
              v-for="item in filteredWindows"
              :key="item.id"
              :agent-id="item.id"
              :is-dragging="draggingWindowId === item.id"
              @drag-start="onWindowDragStart"
              @drag-end="onWindowDragEnd"
            />
            
            <!-- 空状态提示 -->
            <div
              v-if="filteredWindows.length === 0"
              class="absolute inset-0 flex items-center justify-center"
            >
              <div class="text-center">
                <div class="mb-4 flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-blue-500 to-indigo-600 text-4xl text-white shadow-xl shadow-blue-500/30">
                  M
                </div>
                <h3 class="text-lg font-medium text-slate-700">暂无 Agent</h3>
                <p class="mt-2 text-sm text-slate-500">点击左侧导航栏的 + 按钮创建新 Agent</p>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>

    <!-- 全局设置面板 -->
    <PanelContainer />
    <Toast />

    <!-- 右下角 FAB - 新建 Agent -->
    <div class="fixed bottom-8 right-8 z-50">
      <button
        v-ripple
        class="fab-button group flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-2xl shadow-blue-500/40 transition-all duration-300 hover:scale-110 hover:shadow-blue-500/60 active:scale-95"
        title="新建 Agent"
        @click="addNewAgent()"
      >
        <svg class="h-8 w-8 transition-transform duration-300 group-hover:rotate-90" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 4v16m8-8H4" />
        </svg>
      </button>
      
      <!-- Agent 计数徽章 -->
      <div
        v-if="agentStore.windows.length > 0"
        class="absolute -top-2 -right-2 flex h-7 w-7 items-center justify-center rounded-full bg-white px-1.5 shadow-lg"
      >
        <span class="text-xs font-bold text-blue-600">
          {{ agentStore.windows.length > 9 ? '9+' : agentStore.windows.length }}
        </span>
      </div>
      
      <!-- 提示标签 -->
      <div class="absolute right-full mr-3 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-xl bg-slate-800 px-3 py-2 text-sm font-medium text-white opacity-0 shadow-lg transition-all duration-200 group-hover:opacity-100">
        新建 Agent
        <div class="absolute -right-1 top-1/2 h-2 w-2 -translate-y-1/2 rotate-45 bg-slate-800"></div>
      </div>
    </div>
  </main>
</template>

<style>
/* 应用容器 - 支持圆角和阴影 */
.app-container {
  border-radius: 1rem;
  box-shadow: 
    0 0 0 1px rgba(255, 255, 255, 0.1),
    0 20px 50px rgba(0, 0, 0, 0.3),
    0 0 100px rgba(0, 0, 0, 0.2);
}

/* Windows 11 Mica 效果 */
@media (prefers-color-scheme: dark) {
  .app-container {
    background: rgba(15, 23, 42, 0.85);
  }
}

@media (prefers-color-scheme: light) {
  .app-container {
    background: rgba(248, 250, 252, 0.85);
  }
}

/* macOS 亚克力效果 */
@supports (backdrop-filter: blur(20px)) {
  .app-container {
    backdrop-filter: blur(20px) saturate(180%);
  }
}
</style>
