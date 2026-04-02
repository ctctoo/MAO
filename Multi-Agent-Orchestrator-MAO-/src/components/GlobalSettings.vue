<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { useSettingsStore, type ThemeMode } from "../stores/settings";
import { useToast } from "../composables/useToast";
import { setWindowDecorations } from "../utils/tauriWindow";

const settingsStore = useSettingsStore();
const toast = useToast();

type SettingsTab = "appearance" | "chat" | "api" | "storage" | "shortcuts" | "tauri" | "about";

const activeTab = ref<SettingsTab>("appearance");

const tabs: Array<{ id: SettingsTab; icon: string; label: string }> = [
  { id: "appearance", icon: "🎨", label: "外观" },
  { id: "chat", icon: "💬", label: "对话" },
  { id: "api", icon: "🔌", label: "API" },
  { id: "storage", icon: "💾", label: "存储" },
  { id: "shortcuts", icon: "⌨️", label: "快捷键" },
  { id: "tauri", icon: "🖥️", label: "窗口" },
  { id: "about", icon: "ℹ️", label: "关于" },
];

// 检测是否在 Tauri 环境中
const isTauri = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

// 监听窗口装饰设置变化
watch(
  () => settingsStore.tauriSettings.windowDecoration,
  async (newVal) => {
    if (isTauri) {
      try {
        const decorations = newVal === "native";
        await setWindowDecorations(decorations);
        toast.success("窗口模式已更新，可能需要重启应用完全生效");
      } catch (e) {
        toast.error("设置窗口模式失败：" + (e as Error).message);
      }
    }
  }
);

// ============ 外观设置 ============

const themeOptions: Array<{ value: ThemeMode; label: string; icon: string }> = [
  { value: "light", label: "浅色", icon: "☀️" },
  { value: "dark", label: "深色", icon: "🌙" },
  { value: "auto", label: "自动", icon: "🔄" },
];

function updateTransparency(value: number): void {
  settingsStore.transparency = value;
}

function toggleBorderRadius(): void {
  settingsStore.updateSettings("appearance", {
    borderRadius: !settingsStore.settings.appearance.borderRadius,
  });
}

function toggleAnimations(): void {
  settingsStore.animationsEnabled = !settingsStore.animationsEnabled;
}

const fontSizeOptions = [
  { value: "small", label: "小" },
  { value: "medium", label: "中" },
  { value: "large", label: "大" },
];

// ============ 存储操作 ============

function handleExport(): void {
  try {
    const json = settingsStore.exportSettings();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mao-settings-${new Date().toISOString().split("T")[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("设置已导出");
  } catch (e) {
    toast.error("导出失败");
  }
}

function handleImport(event: Event): void {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const result = settingsStore.importSettings(e.target?.result as string);
      if (result.ok) {
        toast.success("设置已导入");
      } else {
        toast.error(`导入失败：${result.error}`);
      }
    } catch {
      toast.error("导入失败：文件格式错误");
    }
  };
  reader.readAsText(file);
  target.value = "";
}

async function handleReset(): Promise<void> {
  if (confirm("确定要重置所有设置吗？此操作不可恢复。")) {
    settingsStore.resetSettings();
    toast.success("设置已重置");
  }
}

async function handleClearAll(): Promise<void> {
  if (confirm("确定要清空所有数据吗？包括 API 配置、对话记录、技能等。此操作不可恢复！")) {
    localStorage.clear();
    location.reload();
  }
}
</script>

<template>
  <div class="global-settings flex h-full">
    <!-- 侧边栏导航 -->
    <aside class="flex w-56 flex-col border-r border-slate-700 bg-slate-800/50 p-4">
      <nav class="space-y-1">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          type="button"
          class="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition"
          :class="
            activeTab === tab.id
              ? 'bg-sky-500/20 text-sky-400'
              : 'text-slate-400 hover:bg-slate-700/50 hover:text-white'
          "
          @click="activeTab = tab.id"
        >
          <span class="text-lg">{{ tab.icon }}</span>
          <span class="font-medium">{{ tab.label }}</span>
        </button>
      </nav>
    </aside>

    <!-- 设置内容区 -->
    <main class="flex-1 overflow-y-auto p-6">
      <!-- 外观设置 -->
      <section v-if="activeTab === 'appearance'" class="space-y-6">
        <div>
          <h3 class="mb-4 text-lg font-medium text-white">主题模式</h3>
          <div class="grid grid-cols-3 gap-3">
            <button
              v-for="option in themeOptions"
              :key="option.value"
              type="button"
              class="flex flex-col items-center gap-2 rounded-xl border p-4 transition"
              :class="
                settingsStore.theme === option.value
                  ? 'border-sky-400 bg-sky-500/20'
                  : 'border-slate-700 bg-slate-800 hover:border-slate-500'
              "
              @click="settingsStore.theme = option.value"
            >
              <span class="text-2xl">{{ option.icon }}</span>
              <span class="text-sm text-slate-300">{{ option.label }}</span>
            </button>
          </div>
        </div>

        <div>
          <h3 class="mb-4 text-lg font-medium text-white">透明度</h3>
          <div class="flex items-center gap-4">
            <input
              type="range"
              min="50"
              max="100"
              :value="settingsStore.transparency"
              class="h-2 flex-1 appearance-none rounded-lg bg-slate-700 accent-sky-500"
              @input="updateTransparency(($event.target as HTMLInputElement).valueAsNumber)"
            />
            <span class="w-12 text-right text-sm text-slate-300">{{ settingsStore.transparency }}%</span>
          </div>
        </div>

        <div>
          <h3 class="mb-4 text-lg font-medium text-white">界面样式</h3>
          <div class="space-y-3">
            <label class="flex items-center justify-between rounded-xl border border-slate-700 bg-slate-800 p-4">
              <div>
                <div class="text-sm font-medium text-white">圆角边框</div>
                <div class="text-xs text-slate-400">为窗口和卡片添加圆角效果</div>
              </div>
              <button
                type="button"
                class="relative h-6 w-11 rounded-full transition-colors"
                :class="settingsStore.settings.appearance.borderRadius ? 'bg-emerald-500' : 'bg-slate-600'"
                @click="toggleBorderRadius"
              >
                <span
                  class="absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white transition-transform"
                  :class="settingsStore.settings.appearance.borderRadius ? 'translate-x-5' : 'translate-x-0'"
                ></span>
              </button>
            </label>

            <label class="flex items-center justify-between rounded-xl border border-slate-700 bg-slate-800 p-4">
              <div>
                <div class="text-sm font-medium text-white">动画效果</div>
                <div class="text-xs text-slate-400">开启过渡动画和渐变效果</div>
              </div>
              <button
                type="button"
                class="relative h-6 w-11 rounded-full transition-colors"
                :class="settingsStore.animationsEnabled ? 'bg-emerald-500' : 'bg-slate-600'"
                @click="toggleAnimations"
              >
                <span
                  class="absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white transition-transform"
                  :class="settingsStore.animationsEnabled ? 'translate-x-5' : 'translate-x-0'"
                ></span>
              </button>
            </label>
          </div>
        </div>

        <div>
          <h3 class="mb-4 text-lg font-medium text-white">字体大小</h3>
          <div class="grid grid-cols-3 gap-3">
            <button
              v-for="option in fontSizeOptions"
              :key="option.value"
              type="button"
              class="rounded-xl border px-4 py-3 text-sm transition"
              :class="
                settingsStore.settings.appearance.fontSize === option.value
                  ? 'border-sky-400 bg-sky-500/20 text-sky-400'
                  : 'border-slate-700 bg-slate-800 text-slate-300 hover:border-slate-500'
              "
              @click="settingsStore.updateSettings('appearance', { fontSize: option.value as any })"
            >
              {{ option.label }}
            </button>
          </div>
        </div>
      </section>

      <!-- 对话设置 -->
      <section v-if="activeTab === 'chat'" class="space-y-6">
        <div>
          <h3 class="mb-4 text-lg font-medium text-white">窗口设置</h3>
          <div class="space-y-4">
            <label class="block">
              <span class="mb-1.5 block text-sm text-slate-300">默认窗口名称前缀</span>
              <input
                type="text"
                :value="settingsStore.chatSettings.defaultWindowNamePrefix"
                class="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-slate-100 outline-none focus:border-sky-400"
                @input="settingsStore.updateSettings('chat', { defaultWindowNamePrefix: ($event.target as HTMLInputElement).value })"
              />
            </label>

            <label class="block">
              <span class="mb-1.5 block text-sm text-slate-300">最大窗口数量</span>
              <input
                type="number"
                min="1"
                max="20"
                :value="settingsStore.chatSettings.maxWindows"
                class="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-slate-100 outline-none focus:border-sky-400"
                @input="settingsStore.updateSettings('chat', { maxWindows: Math.max(1, Math.min(20, ($event.target as HTMLInputElement).valueAsNumber)) })"
              />
            </label>

            <label class="block">
              <span class="mb-1.5 block text-sm text-slate-300">窗口默认位置</span>
              <select
                :value="settingsStore.chatSettings.windowDefaultPosition"
                class="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-slate-100 outline-none focus:border-sky-400"
                @change="settingsStore.updateSettings('chat', { windowDefaultPosition: ($event.target as HTMLSelectElement).value as any })"
              >
                <option value="center">居中</option>
                <option value="random">随机偏移</option>
                <option value="memory">记忆上次位置</option>
              </select>
            </label>
          </div>
        </div>

        <div>
          <h3 class="mb-4 text-lg font-medium text-white">消息显示</h3>
          <div class="space-y-3">
            <label class="flex items-center justify-between rounded-xl border border-slate-700 bg-slate-800 p-4">
              <div>
                <div class="text-sm font-medium text-white">自动滚动到底部</div>
                <div class="text-xs text-slate-400">新消息时自动滚动查看最新内容</div>
              </div>
              <button
                type="button"
                class="relative h-6 w-11 rounded-full transition-colors"
                :class="settingsStore.chatSettings.autoScrollToBottom ? 'bg-emerald-500' : 'bg-slate-600'"
                @click="settingsStore.updateSettings('chat', { autoScrollToBottom: !settingsStore.chatSettings.autoScrollToBottom })"
              >
                <span
                  class="absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white transition-transform"
                  :class="settingsStore.chatSettings.autoScrollToBottom ? 'translate-x-5' : 'translate-x-0'"
                ></span>
              </button>
            </label>

            <label class="flex items-center justify-between rounded-xl border border-slate-700 bg-slate-800 p-4">
              <div>
                <div class="text-sm font-medium text-white">显示时间戳</div>
                <div class="text-xs text-slate-400">在消息旁显示发送时间</div>
              </div>
              <button
                type="button"
                class="relative h-6 w-11 rounded-full transition-colors"
                :class="settingsStore.chatSettings.showMessageTimestamp ? 'bg-emerald-500' : 'bg-slate-600'"
                @click="settingsStore.updateSettings('chat', { showMessageTimestamp: !settingsStore.chatSettings.showMessageTimestamp })"
              >
                <span
                  class="absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white transition-transform"
                  :class="settingsStore.chatSettings.showMessageTimestamp ? 'translate-x-5' : 'translate-x-0'"
                ></span>
              </button>
            </label>

            <label class="block">
              <span class="mb-1.5 block text-sm text-slate-300">单窗口最大消息数</span>
              <input
                type="number"
                min="10"
                max="500"
                :value="settingsStore.chatSettings.maxMessagesPerWindow"
                class="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-slate-100 outline-none focus:border-sky-400"
                @input="settingsStore.updateSettings('chat', { maxMessagesPerWindow: Math.max(10, Math.min(500, ($event.target as HTMLInputElement).valueAsNumber)) })"
              />
              <p class="mt-1 text-xs text-slate-500">超过此数量的旧消息将被自动清理</p>
            </label>
          </div>
        </div>
      </section>

      <!-- API 设置 -->
      <section v-if="activeTab === 'api'" class="space-y-6">
        <div>
          <h3 class="mb-4 text-lg font-medium text-white">请求配置</h3>
          <div class="space-y-4">
            <label class="block">
              <span class="mb-1.5 block text-sm text-slate-300">请求超时（秒）</span>
              <input
                type="number"
                min="10"
                max="300"
                :value="settingsStore.apiSettings.timeoutSeconds"
                class="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-slate-100 outline-none focus:border-sky-400"
                @input="settingsStore.updateSettings('api', { timeoutSeconds: Math.max(10, Math.min(300, ($event.target as HTMLInputElement).valueAsNumber)) })"
              />
            </label>

            <label class="block">
              <span class="mb-1.5 block text-sm text-slate-300">最大重试次数</span>
              <input
                type="number"
                min="0"
                max="5"
                :value="settingsStore.apiSettings.maxRetries"
                class="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-slate-100 outline-none focus:border-sky-400"
                @input="settingsStore.updateSettings('api', { maxRetries: Math.max(0, Math.min(5, ($event.target as HTMLInputElement).valueAsNumber)) })"
              />
              <p class="mt-1 text-xs text-slate-500">网络错误时自动重试次数，0 表示不重试</p>
            </label>

            <label class="flex items-center justify-between rounded-xl border border-slate-700 bg-slate-800 p-4">
              <div>
                <div class="text-sm font-medium text-white">流式响应</div>
                <div class="text-xs text-slate-400">启用 SSE 流式输出，实时显示 AI 回复</div>
              </div>
              <button
                type="button"
                class="relative h-6 w-11 rounded-full transition-colors"
                :class="settingsStore.apiSettings.enableStreaming ? 'bg-emerald-500' : 'bg-slate-600'"
                @click="settingsStore.updateSettings('api', { enableStreaming: !settingsStore.apiSettings.enableStreaming })"
              >
                <span
                  class="absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white transition-transform"
                  :class="settingsStore.apiSettings.enableStreaming ? 'translate-x-5' : 'translate-x-0'"
                ></span>
              </button>
            </label>

            <label class="flex items-center justify-between rounded-xl border border-slate-700 bg-slate-800 p-4">
              <div>
                <div class="text-sm font-medium text-white">请求日志</div>
                <div class="text-xs text-slate-400">在控制台输出 API 请求详情</div>
              </div>
              <button
                type="button"
                class="relative h-6 w-11 rounded-full transition-colors"
                :class="settingsStore.apiSettings.enableRequestLogging ? 'bg-emerald-500' : 'bg-slate-600'"
                @click="settingsStore.updateSettings('api', { enableRequestLogging: !settingsStore.apiSettings.enableRequestLogging })"
              >
                <span
                  class="absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white transition-transform"
                  :class="settingsStore.apiSettings.enableRequestLogging ? 'translate-x-5' : 'translate-x-0'"
                ></span>
              </button>
            </label>
          </div>
        </div>
      </section>

      <!-- 存储设置 -->
      <section v-if="activeTab === 'storage'" class="space-y-6">
        <div>
          <h3 class="mb-4 text-lg font-medium text-white">数据管理</h3>
          <div class="space-y-3">
            <div class="flex gap-3">
              <button
                type="button"
                class="flex-1 rounded-xl border border-slate-600 px-4 py-3 text-sm font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
                @click="handleExport"
              >
                📤 导出数据
              </button>
              <label class="flex-1 cursor-pointer rounded-xl border border-slate-600 px-4 py-3 text-center text-sm font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white">
                📥 导入数据
                <input type="file" accept=".json" class="hidden" @change="handleImport" />
              </label>
            </div>

            <button
              type="button"
              class="w-full rounded-xl border border-rose-600 px-4 py-3 text-sm font-medium text-rose-400 transition hover:bg-rose-500/10 hover:text-rose-300"
              @click="handleReset"
            >
              🔄 重置所有设置
            </button>

            <button
              type="button"
              class="w-full rounded-xl bg-rose-600 px-4 py-3 text-sm font-medium text-white transition hover:bg-rose-500"
              @click="handleClearAll"
            >
              ⚠️ 清空所有数据（危险操作）
            </button>
          </div>
        </div>

        <div>
          <h3 class="mb-4 text-lg font-medium text-white">自动保存</h3>
          <label class="block">
            <span class="mb-1.5 block text-sm text-slate-300">保存间隔（秒）</span>
            <input
              type="number"
              min="5"
              max="300"
              :value="settingsStore.settings.storage.autoSaveIntervalSeconds"
              class="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-slate-100 outline-none focus:border-sky-400"
              @input="settingsStore.updateSettings('storage', { autoSaveIntervalSeconds: Math.max(5, Math.min(300, ($event.target as HTMLInputElement).valueAsNumber)) })"
            />
            <p class="mt-1 text-xs text-slate-500">配置和对话数据自动保存到文件系统的间隔</p>
          </label>
        </div>
      </section>

      <!-- 快捷键设置 -->
      <section v-if="activeTab === 'shortcuts'" class="space-y-6">
        <div>
          <h3 class="mb-4 text-lg font-medium text-white">全局快捷键</h3>
          <label class="mb-4 flex items-center justify-between rounded-xl border border-slate-700 bg-slate-800 p-4">
            <div>
              <div class="text-sm font-medium text-white">启用快捷键</div>
              <div class="text-xs text-slate-400">关闭后所有快捷键将失效</div>
            </div>
            <button
              type="button"
              class="relative h-6 w-11 rounded-full transition-colors"
              :class="settingsStore.shortcutSettings.enabled ? 'bg-emerald-500' : 'bg-slate-600'"
              @click="settingsStore.updateSettings('shortcuts', { enabled: !settingsStore.shortcutSettings.enabled })"
            >
              <span
                class="absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white transition-transform"
                :class="settingsStore.shortcutSettings.enabled ? 'translate-x-5' : 'translate-x-0'"
              ></span>
            </button>
          </label>

          <div class="space-y-3">
            <div class="grid grid-cols-2 gap-4">
              <div>
                <span class="mb-1.5 block text-sm text-slate-300">新建 Agent</span>
                <input
                  type="text"
                  :value="settingsStore.shortcutSettings.newAgent"
                  class="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-slate-100 outline-none focus:border-sky-400"
                  readonly
                />
              </div>
              <div>
                <span class="mb-1.5 block text-sm text-slate-300">API 配置</span>
                <input
                  type="text"
                  :value="settingsStore.shortcutSettings.apiConfig"
                  class="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-slate-100 outline-none focus:border-sky-400"
                  readonly
                />
              </div>
              <div>
                <span class="mb-1.5 block text-sm text-slate-300">技能中心</span>
                <input
                  type="text"
                  :value="settingsStore.shortcutSettings.skills"
                  class="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-slate-100 outline-none focus:border-sky-400"
                  readonly
                />
              </div>
              <div>
                <span class="mb-1.5 block text-sm text-slate-300">全局设置</span>
                <input
                  type="text"
                  :value="settingsStore.shortcutSettings.settings"
                  class="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-slate-100 outline-none focus:border-sky-400"
                  readonly
                />
              </div>
            </div>
            <p class="text-xs text-slate-500">快捷键暂不支持自定义，即将推出</p>
          </div>
        </div>
      </section>

      <!-- Tauri 窗口设置 -->
      <section v-if="activeTab === 'tauri'" class="space-y-6">
        <div>
          <h3 class="mb-4 text-lg font-medium text-white">窗口外观</h3>
          <label class="block">
            <span class="mb-1.5 block text-sm text-slate-300">窗口装饰模式</span>
            <select
              :value="settingsStore.tauriSettings.windowDecoration"
              class="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-slate-100 outline-none focus:border-sky-400"
              @change="settingsStore.updateSettings('tauri', { windowDecoration: ($event.target as HTMLSelectElement).value as any })"
            >
              <option value="none">无边框（自定义标题栏）</option>
              <option value="native">系统标题栏</option>
            </select>
            <p class="mt-1 text-xs text-amber-500">⚠️ 修改后需要重启应用生效</p>
          </label>
        </div>

        <div>
          <h3 class="mb-4 text-lg font-medium text-white">启动行为</h3>
          <div class="space-y-3">
            <label class="flex items-center justify-between rounded-xl border border-slate-700 bg-slate-800 p-4">
              <div>
                <div class="text-sm font-medium text-white">恢复上次会话</div>
                <div class="text-xs text-slate-400">启动时自动打开上次的 Agent 窗口</div>
              </div>
              <button
                type="button"
                class="relative h-6 w-11 rounded-full transition-colors"
                :class="settingsStore.tauriSettings.restoreLastSessionOnStartup ? 'bg-emerald-500' : 'bg-slate-600'"
                @click="settingsStore.updateSettings('tauri', { restoreLastSessionOnStartup: !settingsStore.tauriSettings.restoreLastSessionOnStartup })"
              >
                <span
                  class="absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white transition-transform"
                  :class="settingsStore.tauriSettings.restoreLastSessionOnStartup ? 'translate-x-5' : 'translate-x-0'"
                ></span>
              </button>
            </label>

            <label class="flex items-center justify-between rounded-xl border border-slate-700 bg-slate-800 p-4">
              <div>
                <div class="text-sm font-medium text-white">最小化到托盘</div>
                <div class="text-xs text-slate-400">点击关闭按钮时最小化到系统托盘</div>
              </div>
              <button
                type="button"
                class="relative h-6 w-11 rounded-full transition-colors"
                :class="settingsStore.tauriSettings.minimizeToTray ? 'bg-emerald-500' : 'bg-slate-600'"
                @click="settingsStore.updateSettings('tauri', { minimizeToTray: !settingsStore.tauriSettings.minimizeToTray })"
              >
                <span
                  class="absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white transition-transform"
                  :class="settingsStore.tauriSettings.minimizeToTray ? 'translate-x-5' : 'translate-x-0'"
                ></span>
              </button>
            </label>

            <label class="flex items-center justify-between rounded-xl border border-slate-700 bg-slate-800 p-4">
              <div>
                <div class="text-sm font-medium text-white">开机自启</div>
                <div class="text-xs text-slate-400">随系统启动自动运行</div>
              </div>
              <button
                type="button"
                class="relative h-6 w-11 rounded-full transition-colors"
                :class="settingsStore.tauriSettings.startOnBoot ? 'bg-emerald-500' : 'bg-slate-600'"
                @click="settingsStore.updateSettings('tauri', { startOnBoot: !settingsStore.tauriSettings.startOnBoot })"
              >
                <span
                  class="absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white transition-transform"
                  :class="settingsStore.tauriSettings.startOnBoot ? 'translate-x-5' : 'translate-x-0'"
                ></span>
              </button>
            </label>
          </div>
        </div>
      </section>

      <!-- 关于 -->
      <section v-if="activeTab === 'about'" class="space-y-6">
        <div class="text-center">
          <div class="mb-4 flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-emerald-500 text-3xl font-bold text-white shadow-lg">
            M
          </div>
          <h2 class="text-2xl font-bold text-white">MAO Orchestrator</h2>
          <p class="mt-2 text-sm text-slate-400">Multi-Agent Orchestrator - 多智能体协作管理平台</p>
          <p class="mt-1 text-xs text-slate-500">版本 {{ settingsStore.aboutInfo.version }}</p>
        </div>

        <div class="space-y-3">
          <button
            type="button"
            class="w-full rounded-xl bg-sky-500 px-4 py-3 text-sm font-medium text-white transition hover:bg-sky-400"
            @click="settingsStore.checkForUpdate"
          >
            🔍 检查更新
          </button>

          <div v-if="settingsStore.aboutInfo.lastUpdateCheck" class="rounded-xl bg-slate-800 p-4 text-center text-sm text-slate-400">
            上次检查：{{ new Date(settingsStore.aboutInfo.lastUpdateCheck).toLocaleString("zh-CN") }}
          </div>
        </div>

        <div class="rounded-xl border border-slate-700 bg-slate-800 p-4">
          <h3 class="mb-3 text-sm font-medium text-white">技术栈</h3>
          <div class="space-y-2 text-sm">
            <div class="flex justify-between">
              <span class="text-slate-400">前端框架</span>
              <span class="text-slate-200">Vue 3 + TypeScript</span>
            </div>
            <div class="flex justify-between">
              <span class="text-slate-400">状态管理</span>
              <span class="text-slate-200">Pinia</span>
            </div>
            <div class="flex justify-between">
              <span class="text-slate-400">桌面框架</span>
              <span class="text-slate-200">Tauri 2.x</span>
            </div>
            <div class="flex justify-between">
              <span class="text-slate-400">样式</span>
              <span class="text-slate-200">Tailwind CSS</span>
            </div>
          </div>
        </div>

        <div class="rounded-xl border border-slate-700 bg-slate-800 p-4">
          <h3 class="mb-3 text-sm font-medium text-white">开源许可证</h3>
          <p class="text-xs text-slate-400">
            本项目使用 MIT 许可证开源。查看项目仓库获取更多信息。
          </p>
        </div>
      </section>
    </main>
  </div>
</template>

<style scoped>
.global-settings {
  animation: fade-in 0.3s ease-out;
}

@keyframes fade-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

input[type="range"]::-webkit-slider-thumb {
  appearance: none;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #0ea5e9;
  cursor: pointer;
  transition: transform 0.15s;
}

input[type="range"]::-webkit-slider-thumb:hover {
  transform: scale(1.1);
}
</style>
