<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useConfigStore, type ProviderType } from "../stores/config";
import { useAgentStore } from "../stores/agent";
import { fetchModelsList } from "../utils/fetchModelsList";
import { useToast } from "../composables/useToast";

type FormMode = "global" | "local";

interface Props {
  mode?: FormMode;
  agentId?: string;
  provider?: ProviderType;
}

const props = withDefaults(defineProps<Props>(), {
  mode: "global",
  provider: "openai",
});

const emit = defineEmits<{
  (event: "verified", payload: { models: string[]; selectedModel?: string }): void;
  (event: "error", payload: { message: string }): void;
}>();

const configStore = useConfigStore();
const agentStore = useAgentStore();
const toast = useToast();

const formData = ref({
  baseUrl: "",
  apiKey: "",
  provider: "",
  selectedModel: "",
});

const showApiKey = ref(false);
const isInputLoading = ref(false);
const isVerifying = ref(false);
const verifyStatus = ref<"idle" | "success" | "error">("idle");
const errorMessage = ref("");
const successModel = ref("");
const isShaking = ref(false);
const availableModels = ref<string[]>([]);

const allProviders = computed(() => configStore.providers);

const currentProvider = computed(() => {
  if (props.mode === "global") {
    return formData.value.provider || props.provider || configStore.selectedProvider;
  }
  const targetWindow = agentStore.windows.find((item) => item.id === props.agentId);
  return formData.value.provider || targetWindow?.modelConfig.provider || "openai";
});

const providerConfig = computed(() => {
  return configStore.providerConfigs[currentProvider.value] || {
    baseUrl: "",
    apiKey: "",
    defaultModel: "",
    status: "pending",
  };
});

const localConfig = computed(() => {
  if (props.mode !== "local" || !props.agentId) return null;
  const targetWindow = agentStore.windows.find((item) => item.id === props.agentId);
  return targetWindow?.customConfig;
});

const inputWrapperClass = computed(() => {
  const base = "relative transition-all duration-300";
  if (verifyStatus.value === "success") {
    return `${base} ring-2 ring-emerald-400 rounded-xl`;
  }
  if (verifyStatus.value === "error") {
    return `${base} ring-2 ring-rose-400 rounded-xl`;
  }
  return base;
});

const inputClass = computed(() => {
  const base = "w-full rounded-xl border bg-slate-800 px-3 py-2.5 pr-24 text-slate-100 outline-none transition-all duration-300";
  if (verifyStatus.value === "success") {
    return `${base} border-emerald-500 focus:border-emerald-400`;
  }
  if (verifyStatus.value === "error") {
    return `${base} border-rose-500 focus:border-rose-400`;
  }
  return `${base} border-slate-700 focus:border-sky-400`;
});

watch(
  () => [props.mode, props.agentId, props.provider],
  () => {
    initializeForm();
  },
  { immediate: true }
);

function initializeForm(): void {
  if (props.mode === "global") {
    formData.value.provider = configStore.selectedProvider;
    formData.value.baseUrl = providerConfig.value.baseUrl || "";
    formData.value.apiKey = providerConfig.value.apiKey || "";
    formData.value.selectedModel = providerConfig.value.defaultModel || "";
    availableModels.value = configStore.modelOptions[formData.value.provider] || [];
  } else if (localConfig.value) {
    const targetWindow = agentStore.windows.find((item) => item.id === props.agentId);
    formData.value.provider = localConfig.value.provider || targetWindow?.modelConfig.provider || "openai";
    formData.value.baseUrl = localConfig.value.baseUrl || "";
    formData.value.apiKey = localConfig.value.apiKey || "";
    formData.value.selectedModel = localConfig.value.defaultModel || localConfig.value.availableModels?.[0] || "";
    availableModels.value = localConfig.value.availableModels || [];
  } else {
    const targetWindow = agentStore.windows.find((item) => item.id === props.agentId);
    formData.value.provider = targetWindow?.modelConfig.provider || "openai";
    formData.value.baseUrl = "";
    formData.value.apiKey = "";
    formData.value.selectedModel = "";
    availableModels.value = [];
  }
  verifyStatus.value = "idle";
  errorMessage.value = "";
  successModel.value = "";
}

watch(
  () => formData.value.provider,
  (newProvider) => {
    // 当供应商改变时，更新 Base URL 和 API Key
    if (props.mode === "global") {
      const config = configStore.providerConfigs[newProvider];
      if (config) {
        formData.value.baseUrl = config.baseUrl || "";
        formData.value.apiKey = config.apiKey || "";
        formData.value.selectedModel = config.defaultModel || "";
        availableModels.value = configStore.modelOptions[newProvider] || [];
      }
    } else if (props.agentId) {
      const targetWindow = agentStore.windows.find((item) => item.id === props.agentId);
      if (targetWindow && targetWindow.modelConfig.provider !== newProvider) {
        // 更新窗口的 modelConfig provider
        agentStore.updateWindowModelConfig(props.agentId, {
          provider: newProvider,
          model: configStore.providerConfigs[newProvider]?.defaultModel || "",
        });
        // 更新该窗口的 Base URL
        const config = configStore.providerConfigs[newProvider];
        if (config) {
          formData.value.baseUrl = config.baseUrl || "";
          formData.value.apiKey = config.apiKey || "";
          formData.value.selectedModel = config.defaultModel || "";
          availableModels.value = configStore.modelOptions[newProvider] || [];
        }
      }
    }
    verifyStatus.value = "idle";
    errorMessage.value = "";
    successModel.value = "";
  }
);

let inputDebounce: ReturnType<typeof setTimeout>;

function onInputChange(): void {
  verifyStatus.value = "idle";
  errorMessage.value = "";
  successModel.value = "";

  isInputLoading.value = true;
  clearTimeout(inputDebounce);
  inputDebounce = setTimeout(() => {
    isInputLoading.value = false;
  }, 500);
}

function normalizeUrl(url: string): string {
  return url.trim().replace(/\/+$/, "");
}

function validateForm(): string | null {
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

async function verifyAndSave(): Promise<void> {
  const formError = validateForm();
  if (formError) {
    triggerShake();
    errorMessage.value = formError;
    verifyStatus.value = "error";
    return;
  }

  isVerifying.value = true;
  verifyStatus.value = "idle";
  errorMessage.value = "";

  try {
    const result = await fetchModelsList({
      baseUrl: formData.value.baseUrl,
      apiKey: formData.value.apiKey,
      provider: currentProvider.value,
    });

    const selectedModel = formData.value.selectedModel || result.models[0] || "";

    if (props.mode === "global") {
      configStore.updateProvider(formData.value.provider);
      configStore.updateCurrentConfig({
        baseUrl: formData.value.baseUrl,
        apiKey: formData.value.apiKey,
        defaultModel: selectedModel,
      });
      configStore.markConfigVerified(formData.value.provider, result.models);
      configStore.setModelOptions(formData.value.provider, result.models);
    } else if (props.agentId) {
      agentStore.updateWindowModelConfig(props.agentId, {
        provider: formData.value.provider,
        model: selectedModel,
      });
      agentStore.updateCustomConfig(props.agentId, {
        baseUrl: formData.value.baseUrl,
        apiKey: formData.value.apiKey,
        provider: formData.value.provider,
        defaultModel: selectedModel,
      });
      agentStore.markCustomConfigVerified(props.agentId, result.models);
    }

    verifyStatus.value = "success";
    successModel.value = selectedModel;
    availableModels.value = result.models;

    const src = result.source === "ollama-tags" ? "Ollama" : "OpenAI 兼容";
    toast.success(`已连接 ${src}，识别到 ${result.models.length} 个模型`);

    emit("verified", { models: result.models, selectedModel });
  } catch (err) {
    triggerShake();
    verifyStatus.value = "error";
    errorMessage.value = err instanceof Error ? err.message : "连接失败";
    emit("error", { message: errorMessage.value });
    toast.error(errorMessage.value);
  } finally {
    isVerifying.value = false;
  }
}

function triggerShake(): void {
  isShaking.value = true;
  setTimeout(() => {
    isShaking.value = false;
  }, 500);
}

function resetForm(): void {
  initializeForm();
}
</script>

<template>
  <div class="api-config-form space-y-4">
    <div class="flex items-center gap-2">
      <span
        class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold"
        :class="
          verifyStatus === 'success'
            ? 'bg-emerald-500/20 text-emerald-300'
            : verifyStatus === 'error'
              ? 'bg-rose-500/20 text-rose-300'
              : 'bg-slate-700 text-slate-300'
        "
      >
        {{ mode === "global" ? "G" : "L" }}
      </span>
      <span class="text-sm text-slate-400">
        {{ mode === "global" ? "全局配置" : "局部配置（仅当前 Agent）" }}
      </span>
    </div>

    <!-- 供应商选择 -->
    <label class="block">
      <span class="mb-1.5 block text-sm font-medium text-slate-300">供应商</span>
      <select
        v-model="formData.provider"
        class="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-slate-100 outline-none transition focus:border-sky-400"
      >
        <option v-for="provider in allProviders" :key="provider.key" :value="provider.key">
          {{ provider.label }} ({{ provider.icon }})
        </option>
      </select>
      <p class="mt-1 text-xs text-slate-500">选择要使用的 LLM 供应商</p>
    </label>

    <label class="block">
      <span class="mb-1.5 block text-sm font-medium text-slate-300">Base URL</span>
      <div :class="[inputWrapperClass, { 'animate-shake': isShaking }]">
        <input
          v-model="formData.baseUrl"
          type="text"
          :class="inputClass"
          placeholder="https://api.example.com/v1"
          @input="onInputChange"
        />
        <div
          v-if="isInputLoading"
          class="absolute right-3 top-1/2 -translate-y-1/2"
        >
          <span class="inline-block h-4 w-4 animate-spin rounded-full border-2 border-slate-500 border-t-sky-400"></span>
        </div>
        <div
          v-else-if="verifyStatus === 'success'"
          class="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-400"
        >
          ✓
        </div>
        <div
          v-else-if="verifyStatus === 'error'"
          class="absolute right-3 top-1/2 -translate-y-1/2 text-rose-400"
        >
          ✕
        </div>
      </div>
    </label>

    <label class="block">
      <span class="mb-1.5 block text-sm font-medium text-slate-300">API Key</span>
      <div class="relative">
        <input
          v-model="formData.apiKey"
          :type="showApiKey ? 'text' : 'password'"
          class="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 pr-12 text-slate-100 outline-none transition focus:border-sky-400"
          placeholder="sk-..."
          @input="onInputChange"
        />
        <button
          type="button"
          class="absolute right-2 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-slate-400 transition hover:bg-slate-700 hover:text-slate-200"
          @click="showApiKey = !showApiKey"
        >
          {{ showApiKey ? "🙈" : "👁️" }}
        </button>
      </div>
    </label>

    <label v-if="verifyStatus === 'success'" class="block">
      <span class="mb-1.5 block text-sm font-medium text-slate-300">选择模型</span>
      <div class="relative">
        <select
          v-model="formData.selectedModel"
          class="w-full appearance-none rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 pr-10 text-slate-100 outline-none transition focus:border-emerald-400"
        >
          <option v-for="model in availableModels" :key="model" :value="model">
            {{ model }}
          </option>
        </select>
        <div class="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
          <span class="text-slate-400">▼</span>
        </div>
      </div>
      <p class="mt-1 text-xs text-slate-500">选择默认使用的模型</p>
    </label>

    <div v-if="verifyStatus === 'success'" class="rounded-xl bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300 ring-1 ring-emerald-500/30">
      <div class="flex items-center gap-2">
        <span class="text-lg">✅</span>
        <div>
          <div class="font-medium">已连接</div>
          <div class="text-xs opacity-80">默认模型：{{ successModel }}</div>
        </div>
      </div>
    </div>

    <div v-if="verifyStatus === 'error'" class="rounded-xl bg-rose-500/10 px-4 py-3 text-sm text-rose-300 ring-1 ring-rose-500/30">
      <div class="flex items-start gap-2">
        <span class="text-lg">⚠️</span>
        <div>
          <div class="font-medium">连接失败</div>
          <div class="mt-1 text-xs opacity-80">{{ errorMessage }}</div>
        </div>
      </div>
    </div>

    <div class="flex gap-3">
      <button
        type="button"
        class="flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition"
        :class="
          isVerifying
            ? 'cursor-not-allowed bg-sky-500/50 text-white/70'
            : 'bg-sky-500 text-white hover:bg-sky-400'
        "
        :disabled="isVerifying"
        @click="verifyAndSave"
      >
        <span
          v-if="isVerifying"
          class="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
        ></span>
        <span v-else>🔌</span>
        <span>{{ isVerifying ? "验证中..." : "验证并保存" }}</span>
      </button>

      <button
        type="button"
        class="rounded-xl border border-slate-600 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:border-slate-500 hover:text-white"
        @click="resetForm"
      >
        重置
      </button>
    </div>
  </div>
</template>

<style scoped>
.api-config-form {
  animation: fade-in 0.3s ease-out;
}

@keyframes fade-in {
  from {
    opacity: 0;
    transform: translateY(-8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes shake {
  0%,
  100% {
    transform: translateX(0);
  }
  10%,
  30%,
  50%,
  70%,
  90% {
    transform: translateX(-4px);
  }
  20%,
  40%,
  60%,
  80% {
    transform: translateX(4px);
  }
}

.animate-shake {
  animation: shake 0.5s ease-in-out;
}
</style>
