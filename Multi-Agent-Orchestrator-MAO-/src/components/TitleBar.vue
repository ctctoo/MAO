<script setup lang="ts">
import { getCurrentWindow } from '@tauri-apps/api/window';

// 检测是否在 Tauri 环境中
const isTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

async function minimizeWindow() {
  if (!isTauri) {
    console.log('[TitleBar] 非 Tauri 环境，无法最小化');
    return;
  }
  try {
    await getCurrentWindow().minimize();
  } catch (error) {
    console.error('Failed to minimize:', error);
  }
}

async function toggleMaximize() {
  if (!isTauri) {
    console.log('[TitleBar] 非 Tauri 环境，无法最大化');
    return;
  }
  try {
    const win = getCurrentWindow();
    const isMaximized = await win.isMaximized();
    if (isMaximized) {
      await win.unmaximize();
    } else {
      await win.maximize();
    }
  } catch (error) {
    console.error('Failed to toggle maximize:', error);
  }
}

async function closeWindow() {
  if (!isTauri) {
    console.log('[TitleBar] 非 Tauri 环境，无法关闭');
    return;
  }
  try {
    await getCurrentWindow().close();
  } catch (error) {
    console.error('Failed to close:', error);
  }
}
</script>

<template>
  <div
    data-tauri-drag-region
    class="title-bar flex items-center justify-between h-8 bg-slate-900/95 backdrop-blur text-white select-none"
  >
    <div class="flex items-center gap-3 px-4 flex-1">
      <div class="w-5 h-5 rounded bg-gradient-to-br from-sky-500 to-emerald-500 flex items-center justify-center text-xs font-bold">
        M
      </div>
      <span class="text-sm font-medium truncate">MAO - Multi-Agent Orchestrator</span>
      <span v-if="!isTauri" class="ml-2 rounded bg-amber-500/20 px-2 py-0.5 text-xs text-amber-300">
        浏览器模式
      </span>
    </div>

    <div class="flex">
      <button
        type="button"
        class="w-12 h-8 flex items-center justify-center text-white hover:bg-slate-700/80 transition"
        :class="{ 'opacity-50 cursor-not-allowed': !isTauri }"
        title="最小化（仅在 Tauri 中可用）"
        @click="minimizeWindow"
      >
        <svg class="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 12H4" />
        </svg>
      </button>

      <button
        type="button"
        class="w-12 h-8 flex items-center justify-center text-white hover:bg-slate-700/80 transition"
        :class="{ 'opacity-50 cursor-not-allowed': !isTauri }"
        title="最大化/还原（仅在 Tauri 中可用）"
        @click="toggleMaximize"
      >
        <svg class="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
        </svg>
      </button>

      <button
        type="button"
        class="w-12 h-8 flex items-center justify-center text-white hover:bg-red-500 transition"
        :class="{ 'opacity-50 cursor-not-allowed': !isTauri }"
        title="关闭（仅在 Tauri 中可用）"
        @click="closeWindow"
      >
        <svg class="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  </div>
</template>

<style scoped>
.title-bar {
  /* Tauri 拖拽区域 */
  -webkit-app-region: drag;
}

.title-bar button {
  /* 按钮不可拖拽 */
  -webkit-app-region: no-drag;
}
</style>
