<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from "vue";
import MarkdownIt from "markdown-it";
import { useAgentStore } from "../stores/agent";
import { useSkillStore } from "../stores/skills";
import { useAgentChat } from "../composables/useAgentChat";
import { useSettingsStore } from "../stores/settings";
import ApiConfigForm from "./ApiConfigForm.vue";

const emit = defineEmits<{
  (event: 'drag-start', agentId: string): void;
  (event: 'drag-end'): void;
}>();

interface Props {
  agentId: string;
  isDragging?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  isDragging: false,
});
const agentStore = useAgentStore();
const skillStore = useSkillStore();
const settingsStore = useSettingsStore();
const {
  sendMessage: sendAgentMessage,
  isStreaming,
  errorMessage,
  errorCode,
  isReconnecting,
  reconnectAttempt,
  retryLastRequest,
  clearError,
} = useAgentChat(props.agentId);

const md = new MarkdownIt({
  html: false,
  linkify: true,
  breaks: true,
});

const draft = ref("");
const dragging = ref(false);
const dragOffset = ref({ x: 0, y: 0 });
const isFlipped = ref(false);
const useIndependentConfig = ref(false);
const isEditingName = ref(false);
const editingName = ref("");
const messagesContainerRef = ref<HTMLElement | null>(null);

const windowData = computed(() => agentStore.windows.find((item) => item.id === props.agentId));

// 追踪窗口是否处于焦点状态（用于阴影效果）
const isFocused = ref(false);

const windowStyle = computed(() => {
  if (!windowData.value) {
    return {};
  }

  return {
    left: `${windowData.value.position.x}px`,
    top: `${windowData.value.position.y}px`,
    zIndex: windowData.value.zIndex,
    // 添加平滑过渡效果
    transition: 'all 300ms cubic-bezier(0.4, 0, 0.2, 1)',
  };
});

const validationStatus = computed(() => {
  if (windowData.value?.customConfig) {
    return windowData.value.customConfig.status;
  }
  return "pending";
});

const hasCustomConfig = computed(() => {
  return agentStore.hasCustomConfig(props.agentId);
});

const showValidationIndicator = computed(() => {
  return hasCustomConfig.value;
});

const validationMessage = computed(() => {
  if (!windowData.value?.customConfig) return "未配置私有 API";

  const config = windowData.value.customConfig;
  const statusMap: Record<string, string> = {
    pending: "未校验",
    verified: `已验证 (${config.availableModels?.length || 0} 个模型)`,
    failed: "验证失败",
  };
  return statusMap[config.status] || "未知状态";
});

function renderMarkdown(content: string): string {
  return md.render(content);
}

function onFocus(): void {
  agentStore.focusWindow(props.agentId);
  isFocused.value = true;
  // 2 秒后恢复基础阴影
  setTimeout(() => {
    isFocused.value = false;
  }, 2000);
}

function closeWindow(): void {
  agentStore.removeAgent(props.agentId);
}

function startEditingName(): void {
  editingName.value = windowData.value?.name || "";
  isEditingName.value = true;
}

function saveName(): void {
  const newName = editingName.value.trim();
  if (newName && windowData.value) {
    agentStore.updateWindowName(props.agentId, newName);
  }
  isEditingName.value = false;
}

function cancelEditingName(): void {
  isEditingName.value = false;
  editingName.value = "";
}

function onNameKeydown(event: KeyboardEvent): void {
  if (event.key === "Enter") {
    event.stopPropagation();
    saveName();
  } else if (event.key === "Escape") {
    event.stopPropagation();
    cancelEditingName();
  }
}

function toggleFlip(): void {
  isFlipped.value = !isFlipped.value;
  if (isFlipped.value) {
    useIndependentConfig.value = hasCustomConfig.value;
  }
}

function onConfigVerified(payload: { models: string[] }): void {
  console.log("Config verified:", payload.models);
}

function onConfigError(payload: { message: string }): void {
  console.error("Config error:", payload.message);
}

function onFlipBack(): void {
  if (!useIndependentConfig.value && hasCustomConfig.value) {
    agentStore.clearCustomConfig(props.agentId);
  }
  isFlipped.value = false;
}

async function onSendMessage(): Promise<void> {
  const content = draft.value.trim();
  if (!content) {
    return;
  }

  await sendAgentMessage(content);
  draft.value = "";
}

function onHeaderMouseDown(event: MouseEvent): void {
  if (!windowData.value || isFlipped.value) {
    return;
  }

  // 发射拖拽开始事件
  emit('drag-start', props.agentId);

  // 只在拖拽时置顶窗口
  onFocus();
  dragging.value = true;
  dragOffset.value = {
    x: event.clientX - windowData.value.position.x,
    y: event.clientY - windowData.value.position.y,
  };

  document.addEventListener("mousemove", onDocumentMouseMove);
  document.addEventListener("mouseup", onDocumentMouseUp);
}

function onWindowMouseDown(event: MouseEvent): void {
  // 点击窗口内容时不置顶，只记录焦点
  // 但如果点击的是可交互元素（按钮、输入框等），则不置顶
  const target = event.target as HTMLElement;
  const isInteractive = 
    target.tagName === 'BUTTON' || 
    target.tagName === 'INPUT' || 
    target.tagName === 'SELECT' || 
    target.tagName === 'TEXTAREA' ||
    target.closest('button') ||
    target.closest('input') ||
    target.closest('select') ||
    target.closest('textarea');
  
  if (!isInteractive && !isFlipped.value) {
    onFocus();
  }
}

function onDocumentMouseMove(event: MouseEvent): void {
  if (!dragging.value) {
    return;
  }

  agentStore.updateWindowPosition(props.agentId, {
    x: event.clientX - dragOffset.value.x,
    y: event.clientY - dragOffset.value.y,
  });
}

function onDocumentMouseUp(): void {
  dragging.value = false;
  
  // 发射拖拽结束事件
  emit('drag-end');
  
  document.removeEventListener("mousemove", onDocumentMouseMove);
  document.removeEventListener("mouseup", onDocumentMouseUp);
}

onBeforeUnmount(() => {
  document.removeEventListener("mousemove", onDocumentMouseMove);
  document.removeEventListener("mouseup", onDocumentMouseUp);
});

// 自动滚动到消息底部
function scrollToBottom(): void {
  if (!messagesContainerRef.value || !settingsStore.chatSettings.autoScrollToBottom) {
    return;
  }
  messagesContainerRef.value.scrollTop = messagesContainerRef.value.scrollHeight;
}

// 监听消息变化，自动滚动
watch(
  () => windowData.value?.messages.length,
  () => {
    // 使用 nextTick 确保 DOM 更新后再滚动
    globalThis.requestAnimationFrame(() => {
      scrollToBottom();
    });
  },
  { immediate: true }
);

// 格式化时间戳
function formatTimestamp(isoString: string): string {
  const date = new Date(isoString);
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  return `${hours}:${minutes}`;
}
</script>

<template>
  <div
    v-if="windowData"
    class="chat-window-container absolute agent-window"
    :class="{ dragging: props.isDragging }"
    :style="windowStyle"
    @mousedown="onWindowMouseDown"
  >
    <div class="flip-card" :class="{ 'is-flipped': isFlipped }">
      <div class="flip-card-front">
        <!-- MD3 Elevated Card - Agent 窗口 -->
        <article 
          class="agent-card flex h-[500px] w-[400px] flex-col overflow-hidden rounded-3xl border border-white/50 bg-white/90 text-slate-800 shadow-xl shadow-slate-200/50 backdrop-blur-xl transition-all duration-300"
          :class="[isFocused ? 'shadow-2xl shadow-blue-500/10 ring-2 ring-blue-500/20' : '']"
        >
          <!-- 头部标题栏 - 拖拽手柄 -->
          <header
            class="drag-handle flex cursor-move items-center justify-between border-b border-slate-100 bg-gradient-to-r from-slate-50/80 to-slate-50/50 px-5 py-3.5 backdrop-blur-sm"
            @mousedown="onHeaderMouseDown"
          >
            <div class="flex min-w-0 flex-1 items-center gap-3">
              <template v-if="!isEditingName">
                <h3 class="truncate font-semibold text-slate-700" @dblclick.stop="startEditingName">
                  {{ windowData.name }}
                </h3>
                <button
                  v-ripple
                  type="button"
                  class="icon-button rounded-xl p-1.5 text-slate-400 opacity-0 transition-all duration-200 hover:bg-slate-100 hover:text-slate-600 group-hover:opacity-100"
                  title="重命名"
                  @click.stop="startEditingName"
                >
                  <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                  </svg>
                </button>
              </template>
              <template v-else>
                <!-- MD3 Outlined Input - 编辑名称 -->
                <input
                  v-model="editingName"
                  type="text"
                  class="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 outline-none transition-all duration-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                  @keydown.stop="onNameKeydown"
                  @blur.stop="saveName"
                  autofocus
                />
              </template>
            </div>
            <div class="flex items-center gap-1">
              <button
                v-ripple
                type="button"
                class="icon-button rounded-xl p-2 text-slate-400 transition-all duration-200 hover:bg-slate-100 hover:text-slate-600"
                title="配置设置"
                @click.stop="toggleFlip"
              >
                <span class="text-base">⚙️</span>
              </button>
              <div
                v-if="showValidationIndicator"
                class="validation-indicator flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold"
                :class="{
                  'bg-slate-200 text-slate-500': validationStatus === 'pending',
                  'bg-emerald-100 text-emerald-600': validationStatus === 'verified',
                  'bg-rose-100 text-rose-600': validationStatus === 'failed',
                }"
                :title="validationMessage"
              >
                <span v-if="validationStatus === 'pending'" class="h-1.5 w-1.5 rounded-full bg-slate-500"></span>
                <span v-else-if="validationStatus === 'verified'" class="text-xs font-bold">✓</span>
                <span v-else-if="validationStatus === 'failed'" class="text-xs font-bold">✕</span>
              </div>
              <button
                v-ripple
                type="button"
                class="icon-button rounded-xl p-2 text-slate-400 transition-all duration-200 hover:bg-rose-50 hover:text-rose-600"
                @click.stop="closeWindow"
              >
                <span class="text-base">✕</span>
              </button>
            </div>
          </header>

          <!-- 消息内容区 -->
          <section
            ref="messagesContainerRef"
            class="flex-1 space-y-2 overflow-y-auto bg-gradient-to-b from-slate-50/50 to-white/50 p-4"
          >
            <div
              v-for="message in windowData.messages"
              :key="message.id"
              class="message-bubble rounded-2xl px-4 py-3 font-medium shadow-sm"
              :class="
                message.role === 'user'
                  ? 'ml-8 bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-blue-500/20'
                  : message.role === 'assistant'
                    ? 'mr-8 bg-white text-slate-700 shadow-slate-200/50'
                    : 'bg-slate-100 text-slate-500'
              "
            >
              <div class="markdown-body" v-html="renderMarkdown(message.content)" />
              <div
                v-if="settingsStore.chatSettings.showMessageTimestamp"
                class="mt-1.5 text-xs opacity-70"
              >
                {{ formatTimestamp(message.createdAt) }}
              </div>
            </div>

            <!-- 错误提示消息 - MD3 Error Banner -->
            <div
              v-if="errorCode && errorMessage"
              class="mx-8 rounded-2xl border border-rose-200 bg-rose-50 p-3 shadow-sm"
            >
              <div class="flex items-start gap-2">
                <span class="text-lg">⚠️</span>
                <div class="flex-1">
                  <div class="font-medium text-rose-700">
                    {{ errorCode === 'unauthorized' ? '认证失败' : errorCode === 'timeout' ? '请求超时' : errorCode === 'network' ? '网络错误' : '请求失败' }}
                  </div>
                  <div class="mt-1 text-xs text-rose-600">{{ errorMessage }}</div>
                </div>
                <button
                  v-if="errorCode !== 'abort'"
                  v-ripple
                  type="button"
                  class="rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 shadow-sm transition-all duration-200 hover:bg-rose-100 hover:shadow"
                  :disabled="isStreaming || isReconnecting"
                  @click="() => retryLastRequest()"
                >
                  🔄 重试
                </button>
                <button
                  v-ripple
                  type="button"
                  class="rounded-lg p-1 text-rose-400 transition-all duration-200 hover:bg-rose-100 hover:text-rose-600"
                  @click="() => clearError()"
                >
                  ✕
                </button>
              </div>
            </div>

            <!-- 重连提示 - MD3 Info Banner -->
            <div
              v-if="isReconnecting"
              class="mx-8 rounded-2xl border border-amber-200 bg-amber-50 p-3 shadow-sm"
            >
              <div class="flex items-center gap-2">
                <span class="inline-block h-4 w-4 animate-spin rounded-full border-2 border-amber-300 border-t-amber-500"></span>
                <span class="text-amber-800">正在重连...</span>
                <span class="text-xs text-amber-600">
                  (第 {{ reconnectAttempt }} 次尝试)
                </span>
              </div>
            </div>
          </section>

          <!-- 底部输入区 - MD3 Filled Input + Filled Button -->
          <footer class="border-t border-slate-100 bg-gradient-to-r from-slate-50/50 to-white/50 p-4 backdrop-blur-sm">
            <div class="flex items-center gap-2">
              <!-- MD3 Filled Text Field -->
              <input
                v-model="draft"
                type="text"
                class="input-filled flex-1 rounded-2xl border border-slate-200 bg-white px-4 py-3 font-medium text-slate-700 placeholder-slate-400 outline-none transition-all duration-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:shadow-md"
                placeholder="输入消息，支持 Markdown..."
                @keydown.enter.exact.prevent="onSendMessage"
              />
              <!-- MD3 Filled Button -->
              <button
                v-ripple
                type="button"
                class="btn-filled rounded-2xl bg-gradient-to-r from-blue-500 to-blue-600 px-5 py-3 font-semibold text-white shadow-lg shadow-blue-500/30 transition-all duration-200 hover:shadow-xl hover:shadow-blue-500/40 hover:scale-105 disabled:from-slate-300 disabled:to-slate-400 disabled:shadow-none disabled:cursor-not-allowed"
                :disabled="isStreaming"
                @click="onSendMessage"
              >
                {{ isStreaming ? "生成中..." : "发送" }}
              </button>
            </div>
          </footer>
        </article>
      </div>

      <div class="flip-card-back">
        <article class="flex h-[460px] w-[380px] flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">
          <header class="flex items-center justify-between border-b border-slate-700 px-4 py-3">
            <h3 class="text-sm font-semibold text-white">配置设置</h3>
            <button
              type="button"
              class="rounded-lg px-2 py-1 text-slate-400 transition hover:bg-slate-800 hover:text-white"
              @click.stop="onFlipBack"
            >
              ✕
            </button>
          </header>

          <div class="flex-1 overflow-y-auto p-4">
            <div class="mb-4 flex items-center justify-between rounded-xl bg-slate-800 px-4 py-3">
              <div>
                <div class="text-sm font-medium text-white">使用独立配置</div>
                <div class="text-xs text-slate-400">开启后将使用私有 API 配置</div>
              </div>
              <button
                type="button"
                class="relative h-6 w-11 rounded-full transition-colors duration-300"
                :class="useIndependentConfig ? 'bg-emerald-500' : 'bg-slate-600'"
                @click="useIndependentConfig = !useIndependentConfig"
              >
                <span
                  class="absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-300"
                  :class="useIndependentConfig ? 'translate-x-5' : 'translate-x-0'"
                ></span>
              </button>
            </div>

            <div v-if="useIndependentConfig" class="mt-4">
              <ApiConfigForm
                mode="local"
                :agent-id="props.agentId"
                @verified="onConfigVerified"
                @error="onConfigError"
              />
            </div>

            <div v-else class="mt-4 rounded-xl bg-slate-800/50 px-4 py-6 text-center">
              <div class="text-4xl">🌐</div>
              <div class="mt-2 text-sm text-slate-300">将使用全局 API 配置</div>
              <div class="mt-1 text-xs text-slate-500">在顶部「API 设置」中配置</div>
            </div>

            <div v-if="skillStore.skillCount > 0" class="mt-4">
              <div class="mb-2 flex items-center justify-between">
                <span class="text-sm font-medium text-slate-300">启用技能</span>
                <span class="text-xs text-slate-500">
                  {{ windowData?.enabledSkills?.length || 0 }} / {{ skillStore.skillCount }}
                </span>
              </div>
              <div class="space-y-2">
                <label
                  v-for="skill in skillStore.sortedSkills"
                  :key="skill.id"
                  class="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-700 bg-slate-800/50 px-3 py-2 transition hover:border-slate-600"
                  :class="{ 'border-emerald-500/50 bg-emerald-500/10': agentStore.isSkillEnabled(props.agentId, skill.id) }"
                >
                  <input
                    type="checkbox"
                    :checked="agentStore.isSkillEnabled(props.agentId, skill.id)"
                    class="h-4 w-4 rounded border-slate-600 bg-slate-700 text-emerald-500 focus:ring-emerald-500 focus:ring-offset-0"
                    @change="agentStore.toggleSkill(props.agentId, skill.id)"
                  />
                  <span class="text-sm">{{ skill.type === 'prompt' ? '📝' : '💻' }}</span>
                  <div class="flex-1 min-w-0">
                    <div class="text-sm text-white truncate">{{ skill.name }}</div>
                    <div v-if="skill.description" class="text-xs text-slate-500 truncate">
                      {{ skill.description }}
                    </div>
                  </div>
                </label>
              </div>
            </div>
          </div>

          <footer class="border-t border-slate-700 p-4">
            <button
              type="button"
              class="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-500"
              @click="onFlipBack"
            >
              完成
            </button>
          </footer>
        </article>
      </div>
    </div>
  </div>
</template>

<style scoped>
.chat-window-container {
  perspective: 1200px;
}

.flip-card {
  position: relative;
  width: 380px;
  height: 460px;
  transform-style: preserve-3d;
  transition: transform 0.6s cubic-bezier(0.4, 0, 0.2, 1);
}

.flip-card.is-flipped {
  transform: rotateY(180deg);
}

.flip-card-front,
.flip-card-back {
  position: absolute;
  width: 100%;
  height: 100%;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}

.flip-card-back {
  transform: rotateY(180deg);
}

.settings-btn {
  transition: transform 0.3s ease;
}

.settings-btn:hover {
  transform: rotate(90deg);
}

.markdown-body :deep(p) {
  margin: 0;
}

.markdown-body :deep(pre) {
  overflow-x: auto;
  border-radius: 0.5rem;
  background: #0f172a;
  padding: 0.5rem 0.75rem;
  color: #e2e8f0;
}

.validation-indicator {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  font-size: 12px;
  font-weight: bold;
  transition: all 0.2s ease;
}

.validation-indicator.status-pending {
  background-color: #cbd5e1;
  color: #64748b;
}

.validation-indicator.status-pending .icon-dot {
  width: 6px;
  height: 6px;
  background-color: #64748b;
  border-radius: 50%;
}

.validation-indicator.status-verified {
  background-color: #bbf7d0;
  color: #16a34a;
}

.validation-indicator.status-verified .icon-check {
  line-height: 1;
}

.validation-indicator.status-failed {
  background-color: #fecaca;
  color: #dc2626;
}

.validation-indicator.status-failed .icon-cross {
  line-height: 1;
  font-size: 10px;
}
</style>
