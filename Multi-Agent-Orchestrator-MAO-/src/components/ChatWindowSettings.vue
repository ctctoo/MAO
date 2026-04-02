<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useAgentStore } from "../stores/agent";
import { useConfigStore } from "../stores/config";
import { fetchModelsList } from "../utils/fetchModelsList";
import { useToast } from "../composables/useToast";

interface Props {
  agentId: string;
  isOpen: boolean;
}

const props = defineProps<Props>();
const emit = defineEmits<{
  (event: "update:isOpen", value: boolean): void;
}>();

const agentStore = useAgentStore();
const configStore = useConfigStore();
const toast = useToast();

const targetWindow = computed(() => agentStore.windows.find((item) => item.id === props.agentId));
const customConfig = computed(() => targetWindow.value?.customConfig);

const showApiKey = ref(false);
const formData = ref({
  baseUrl: "",
  apiKey: "",
  provider: "",
  model: "",
});

const connectionStatus = ref<"idle" | "testing" | "success" | "error">("idle");
const statusMessage = ref("点击「测试连接」将请求 GET /v1/models");

const availableProviders = computed(() => configStore.providers);

const currentProviderModels = computed(() => {
  const provider = formData.value.provider || targetWindow.value?.modelConfig.provider || "openai";
  return configStore.modelOptions[provider] ?? [];
});

function closePanel(): void {
  emit("update:isOpen", false);
}

function resetForm(): void {
  if (targetWindow.value?.customConfig) {
    formData.value.baseUrl = targetWindow.value.customConfig.baseUrl || "";
    formData.value.apiKey = targetWindow.value.customConfig.apiKey || "";
    formData.value.provider = targetWindow.value.customConfig.provider || targetWindow.value.modelConfig.provider;
    formData.value.model = targetWindow.value.customConfig.model || targetWindow.value.modelConfig.model;
  } else {
    formData.value.baseUrl = "";
    formData.value.apiKey = "";
    formData.value.provider = targetWindow.value?.modelConfig.provider || "openai";
    formData.value.model = targetWindow.value?.modelConfig.model || "";
  }
  connectionStatus.value = "idle";
  statusMessage.value = "点击「测试连接」将请求 GET /v1/models";
}

watch(
  () => props.isOpen,
  (isOpen) => {
    if (isOpen) {
      resetForm();
    }
  }
);

function normalizeUrl(url: string): string {
  return url.trim().replace(/\/+$/, "");
}

function validateConnectionTest(): string | null {
  if (!formData.value.baseUrl.trim()) {
    return "Base URL 不能为空";
  }

  try {
    const parsed = new URL(normalizeUrl(formData.value.baseUrl));
    if (!["http:", "https:"].includes(parsed.protocol)) {
      return "Base URL 仅支持 http/https";
    }
  } catch {
    return "Base URL 格式不正确";
  }

  return null;
}

async function testConnection(): Promise<void> {
  connectionStatus.value = "testing";
  statusMessage.value = "正在请求接口…";

  const formError = validateConnectionTest();
  if (formError) {
    connectionStatus.value = "error";
    statusMessage.value = formError;
    return;
  }

  try {
    const result = await fetchModelsList({
      baseUrl: formData.value.baseUrl,
      apiKey: formData.value.apiKey,
      provider: formData.value.provider || "openai",
    });

    if (props.agentId) {
      agentStore.updateCustomConfig(props.agentId, {
        baseUrl: formData.value.baseUrl,
        apiKey: formData.value.apiKey,
        provider: formData.value.provider,
      });
      agentStore.markCustomConfigVerified(props.agentId, result.models);
    }

    connectionStatus.value = "success";
    const src = result.source === "ollama-tags" ? "Ollama /api/tags" : "GET /v1/models";
    statusMessage.value = `✅ 已连接，获取到 ${result.models.length} 个可用模型（${src}）`;

    toast.success(`已识别到 ${result.models.length} 个可用模型`);
  } catch (err) {
    connectionStatus.value = "error";
    statusMessage.value = err instanceof Error ? err.message : "连接失败";

    if (props.agentId) {
      agentStore.markCustomConfigFailed(props.agentId);
    }

    toast.error(statusMessage.value);
  }
}

function saveConfig(): void {
  if (!props.agentId) {
    return;
  }

  const trimmedBaseUrl = formData.value.baseUrl.trim();
  const trimmedApiKey = formData.value.apiKey.trim();
  const trimmedProvider = formData.value.provider.trim();
  const trimmedModel = formData.value.model.trim();

  if (!trimmedBaseUrl && !trimmedApiKey && !trimmedProvider) {
    agentStore.clearCustomConfig(props.agentId);
  } else {
    agentStore.updateCustomConfig(props.agentId, {
      baseUrl: trimmedBaseUrl,
      apiKey: trimmedApiKey,
      provider: trimmedProvider || undefined,
      model: trimmedModel || undefined,
    });
  }

  // 如果只选择了模型和供应商但没有私有配置，更新窗口的 modelConfig
  if (!trimmedBaseUrl && !trimmedApiKey && (trimmedProvider || trimmedModel)) {
    agentStore.updateWindowModelConfig(props.agentId, {
      provider: trimmedProvider || targetWindow.value?.modelConfig.provider || "openai",
      model: trimmedModel || targetWindow.value?.modelConfig.model || "gpt-4o-mini",
    });
  }

  closePanel();
}

function clearConfig(): void {
  if (!props.agentId) {
    return;
  }

  agentStore.clearCustomConfig(props.agentId);
  resetForm();
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="isOpen"
      class="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 px-4"
      @click.self="closePanel"
    >
      <section
        class="w-full max-w-lg animate-flip-in transform-gpu rounded-2xl bg-slate-900 p-6 shadow-2xl ring-1 ring-slate-700"
      >
        <header class="mb-5 flex items-center justify-between">
          <div>
            <h2 class="text-lg font-semibold text-white">
              {{ targetWindow?.name }} - API 配置
            </h2>
            <p class="text-xs text-slate-400">
              私有配置优先于全局配置
            </p>
          </div>
          <button
            type="button"
            class="rounded-lg px-2 py-1 text-slate-300 transition hover:bg-slate-800 hover:text-white"
            @click="closePanel"
          >
            ✕
          </button>
        </header>

        <div class="space-y-4">
          <div
            v-if="customConfig?.baseUrl"
            class="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300"
          >
            🔒 当前使用私有 API 配置
            <span v-if="customConfig.lastVerified" class="ml-2 opacity-70">
              (验证于 {{ new Date(customConfig.lastVerified).toLocaleString() }})
            </span>
          </div>
          <div
            v-else
            class="rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-xs text-slate-300"
          >
            ℹ️ 未配置私有 API，将使用全局配置
          </div>

          <!-- 供应商选择 -->
          <label class="block">
            <span class="mb-1 block text-sm text-slate-300">供应商</span>
            <select
              v-model="formData.provider"
              class="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-slate-100 outline-none transition focus:border-sky-400"
            >
              <option v-for="provider in availableProviders" :key="provider.key" :value="provider.key">
                {{ provider.label }} ({{ provider.icon }})
              </option>
            </select>
          </label>

          <!-- 模型选择 -->
          <label class="block">
            <span class="mb-1 block text-sm text-slate-300">模型</span>
            <select
              v-model="formData.model"
              class="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-slate-100 outline-none transition focus:border-sky-400"
            >
              <option v-for="model in currentProviderModels" :key="model" :value="model">
                {{ model }}
              </option>
            </select>
            <span class="mt-1 block text-xs text-slate-500">
              当前供应商有 {{ currentProviderModels.length }} 个可用模型
            </span>
          </label>

          <label class="block">
            <span class="mb-1 block text-sm text-slate-300">Base URL</span>
            <input
              v-model="formData.baseUrl"
              type="text"
              class="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-slate-100 outline-none transition focus:border-sky-400"
              placeholder="https://api.example.com/v1 (可选，留空使用全局配置)"
            />
          </label>

          <label class="block">
            <span class="mb-1 block text-sm text-slate-300">API Key</span>
            <div class="relative">
              <input
                v-model="formData.apiKey"
                :type="showApiKey ? 'text' : 'password'"
                class="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 pr-12 text-slate-100 outline-none transition focus:border-sky-400"
                placeholder="输入私有 API Key（可选，留空使用全局配置）"
              />
              <button
                type="button"
                class="absolute right-2 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-slate-300 transition hover:bg-slate-700 hover:text-white"
                @click="showApiKey = !showApiKey"
              >
                {{ showApiKey ? "🙈" : "👁️" }}
              </button>
            </div>
          </label>

          <div
            v-if="connectionStatus !== 'idle'"
            class="rounded-lg border px-3 py-2 text-sm"
            :class="{
              'border-blue-500/30 bg-blue-500/10 text-blue-300': connectionStatus === 'testing',
              'border-emerald-500/30 bg-emerald-500/10 text-emerald-300': connectionStatus === 'success',
              'border-rose-500/30 bg-rose-500/10 text-rose-300': connectionStatus === 'error',
            }"
          >
            <span class="mr-2">
              {{ connectionStatus === "testing" ? "⏳" : connectionStatus === "success" ? "✅" : "❌" }}
            </span>
            {{ statusMessage }}
          </div>
        </div>

        <footer class="mt-6 flex items-center justify-between gap-3">
          <button
            type="button"
            class="rounded-xl bg-slate-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-600"
            @click="clearConfig"
          >
            清除私有配置
          </button>

          <div class="flex gap-2">
            <button
              type="button"
              class="rounded-xl bg-sky-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-60"
              :disabled="connectionStatus === 'testing'"
              @click="testConnection"
            >
              {{ connectionStatus === "testing" ? "测试中..." : "测试连接" }}
            </button>
            <button
              type="button"
              class="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-500"
              @click="saveConfig"
            >
              保存配置
            </button>
          </div>
        </footer>
      </section>
    </div>
  </Teleport>
</template>

<style scoped>
@keyframes flip-in {
  0% {
    transform: perspective(1000px) rotateX(-90deg) scale(0.8);
    opacity: 0;
  }
  100% {
    transform: perspective(1000px) rotateX(0deg) scale(1);
    opacity: 1;
  }
}

.animate-flip-in {
  animation: flip-in 0.5s ease-out;
}
</style>
