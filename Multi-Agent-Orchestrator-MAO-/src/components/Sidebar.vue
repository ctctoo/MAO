<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted } from "vue";
import { useUIStore, type ActivePanel } from "../stores/ui";
import { useAgentStore } from "../stores/agent";
import { useSettingsStore } from "../stores/settings";

const emit = defineEmits<{
  (event: 'drag-start', agentId: string): void;
  (event: 'drag-end'): void;
}>();

interface MenuItem {
  id: Exclude<ActivePanel, null>;
  icon: string;
  label: string;
  shortcut?: string;
}

const uiStore = useUIStore();
const agentStore = useAgentStore();
const settingsStore = useSettingsStore();

// 根据设置动态生成菜单项
const menuItems = computed<MenuItem[]>(() => {
  const shortcuts = settingsStore.shortcutSettings;
  return [
    { id: "agents", icon: "➕", label: "新建 Agent", shortcut: shortcuts.enabled ? shortcuts.newAgent : undefined },
    { id: "api-config", icon: "🔑", label: "API 配置", shortcut: shortcuts.enabled ? shortcuts.apiConfig : undefined },
    { id: "skills", icon: "⚡", label: "技能中心", shortcut: shortcuts.enabled ? shortcuts.skills : undefined },
    { id: "settings", icon: "⚙️", label: "全局设置", shortcut: shortcuts.enabled ? shortcuts.settings : undefined },
  ];
});

const hoveredItem = ref<ActivePanel>(null);
const clickedItem = ref<ActivePanel | null>(null);

const sidebarWidth = computed(() => (uiStore.sidebarExpanded ? "200px" : "64px"));

const tooltipPosition = computed(() => {
  if (!hoveredItem.value) return { top: "0px" };
  const items = menuItems.value;
  const index = items.findIndex((item: MenuItem) => item.id === hoveredItem.value);
  return { top: `${index * 56 + 80}px` };
});

const hoveredItemLabel = computed(() => {
  if (!hoveredItem.value) return "";
  const items = menuItems.value;
  const item = items.find((item: MenuItem) => item.id === hoveredItem.value);
  return item?.label || "";
});

function onMouseEnter(): void {
  uiStore.expandSidebar();
}

function onMouseLeave(): void {
  if (!uiStore.isPanelOpen) {
    uiStore.collapseSidebar();
  }
  hoveredItem.value = null;
  clickedItem.value = null;
}

function onItemClick(itemId: ActivePanel): void {
  clickedItem.value = itemId;

  if (itemId === "agents") {
    const count = agentStore.windows.length + 1;
    agentStore.addAgent(`Agent ${count}`);
    emit('drag-start', `agent-${Date.now()}`);
    emit('drag-end');
    uiStore.setActivePanel(null);
    uiStore.collapseSidebar();
  } else {
    uiStore.togglePanel(itemId);
  }

  setTimeout(() => {
    clickedItem.value = null;
  }, 300);
}

function isActive(itemId: ActivePanel): boolean {
  return uiStore.activePanel === itemId;
}

function onItemHover(itemId: ActivePanel): void {
  hoveredItem.value = itemId;
}

function onItemLeave(): void {
  hoveredItem.value = null;
}

function handleGlobalShortcut(event: KeyboardEvent): void {
  if (!settingsStore.shortcutSettings.enabled) {
    return;
  }

  const key = event.key.toLowerCase();
  const isCtrl = event.ctrlKey || event.metaKey;

  if (!isCtrl) return;

  // 检查快捷键匹配
  const shortcuts = settingsStore.shortcutSettings;

  if (key === shortcuts.newAgent.replace("Ctrl+", "").toLowerCase()) {
    event.preventDefault();
    agentStore.addAgent();
    uiStore.collapseSidebar();
  } else if (key === shortcuts.apiConfig.replace("Ctrl+", "").toLowerCase()) {
    event.preventDefault();
    uiStore.togglePanel("api-config");
  } else if (key === shortcuts.skills.replace("Ctrl+", "").toLowerCase()) {
    event.preventDefault();
    uiStore.togglePanel("skills");
  } else if (key === shortcuts.settings.replace("Ctrl+", "").toLowerCase()) {
    event.preventDefault();
    uiStore.togglePanel("settings");
  }
}

onMounted(() => {
  document.addEventListener("keydown", handleGlobalShortcut);
});

onUnmounted(() => {
  document.removeEventListener("keydown", handleGlobalShortcut);
});
</script>

<template>
  <aside
    class="sidebar fixed left-0 top-0 z-50 flex h-screen flex-col border-r border-slate-800 bg-slate-900 transition-all duration-300 ease-in-out"
    :style="{ width: sidebarWidth }"
    @mouseenter="onMouseEnter"
    @mouseleave="onMouseLeave"
  >
    <!-- Logo 区域（可拖拽） -->
    <div
      data-tauri-drag-region
      class="drag-region flex h-16 items-center justify-center border-b border-slate-800 px-3"
    >
      <div
        class="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-emerald-500 text-lg font-bold text-white shadow-lg shadow-sky-500/20 transition-transform duration-300"
        :class="clickedItem === 'agents' ? 'scale-90' : 'hover:scale-105'"
      >
        M
      </div>
    </div>

    <nav class="flex-1 py-4">
      <ul class="space-y-1 px-2">
        <li v-for="item in menuItems" :key="item.id">
          <button
            v-ripple
            type="button"
            class="sidebar-item group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-all duration-200"
            :class="[
              isActive(item.id)
                ? 'bg-gradient-to-r from-sky-500/20 via-sky-500/10 to-transparent text-sky-400'
                : 'text-slate-400 hover:bg-slate-800 hover:text-white',
              clickedItem === item.id ? 'scale-95' : 'hover:scale-[1.02]',
            ]"
            @click="onItemClick(item.id)"
            @mouseenter="onItemHover(item.id)"
            @mouseleave="onItemLeave"
          >
            <span
              class="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg text-lg transition-transform duration-200 group-hover:scale-110"
              :class="clickedItem === item.id ? 'scale-90' : ''"
            >
              {{ item.icon }}
            </span>
            <span
              v-if="uiStore.sidebarExpanded"
              class="whitespace-nowrap text-sm font-medium transition-opacity duration-200"
            >
              {{ item.label }}
            </span>
            <span
              v-if="uiStore.sidebarExpanded && item.shortcut"
              class="ml-auto text-xs text-slate-500"
            >
              {{ item.shortcut }}
            </span>
          </button>
        </li>
      </ul>
    </nav>

    <div class="border-t border-slate-800 p-2">
      <button
        v-ripple
        type="button"
        class="flex w-full items-center justify-center gap-2 rounded-xl px-3 py-3 text-slate-500 transition hover:bg-slate-800 hover:text-white hover:scale-[1.02]"
        @click="uiStore.toggleSidebar"
      >
        <span class="text-lg">
          {{ uiStore.sidebarExpanded ? "◀" : "▶" }}
        </span>
        <span v-if="uiStore.sidebarExpanded" class="text-sm">收起</span>
      </button>
    </div>

    <Transition name="tooltip">
      <div
        v-if="hoveredItem && !uiStore.sidebarExpanded"
        class="tooltip fixed left-[72px] z-50 rounded-lg bg-slate-800 px-3 py-2 text-sm text-white shadow-xl ring-1 ring-slate-700"
        :style="tooltipPosition"
      >
        <div class="whitespace-nowrap font-medium">
          {{ hoveredItemLabel }}
        </div>
        <div
          class="tooltip-arrow absolute -left-1 top-1/2 h-2 w-2 -translate-y-1/2 rotate-45 bg-slate-800"
        ></div>
      </div>
    </Transition>
  </aside>
</template>

<style scoped>
.sidebar {
  box-shadow: 4px 0 24px rgba(0, 0, 0, 0.3);
}

.drag-region {
  /* Tauri 拖拽区域 */
  -webkit-app-region: drag;
}

.sidebar-item {
  position: relative;
}

.sidebar-item::before {
  content: "";
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 3px;
  height: 0;
  background: linear-gradient(180deg, #0ea5e9, #10b981);
  border-radius: 0 2px 2px 0;
  transition: height 0.2s ease;
}

.sidebar-item:hover::before,
.sidebar-item.active::before {
  height: 24px;
}

.tooltip {
  animation: tooltip-fade-in 0.15s ease-out;
}

@keyframes tooltip-fade-in {
  from {
    opacity: 0;
    transform: translateX(-8px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

.tooltip-enter-active,
.tooltip-leave-active {
  transition: opacity 0.15s ease, transform 0.15s ease;
}

.tooltip-enter-from,
.tooltip-leave-to {
  opacity: 0;
  transform: translateX(-8px);
}
</style>
