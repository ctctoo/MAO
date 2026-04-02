<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useConfigStore, type ProviderType } from "../stores/config";
import { fetchModelsList } from "../utils/fetchModelsList";
import { useToast } from "../composables/useToast";
import { useGlobalBus } from "../utils/bus";
import ProviderConfigManager from "./ProviderConfigManager.vue";

interface Props {
  modelValue: boolean;
}

const props = defineProps<Props>();
const emit = defineEmits<{
  (event: "update:modelValue", value: boolean): void;
  (event: "config-saved"): void;
}>();

const configStore = useConfigStore();
const toast = useToast();
const { emitConfigVerified, emitConfigFailed } = useGlobalBus();

const showProviderManager = ref(false);
const showApiKey = ref(false);
const connectionStatus = ref<"idle" | "testing" | "success" | "error">("idle");
const statusMessage = ref("选择供应商后，点击「测试连接」验证配置");

const isOpen = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit("update:modelValue", value),
});

const selectedProvider = computed({
  get: () => configStore.selectedProvider,
  set: (value: ProviderType) => configStore.updateProvider(value),
});

const baseUrl = computed({
  get: () => configStore.currentConfig.baseUrl,
  set: (value: string) => configStore.updateCurrentConfig({ baseUrl: value }),
});

const apiKey = computed({
  get: () => configStore.currentConfig.apiKey,
  set: (value: string) => configStore.updateCurrentConfig({ apiKey: value }),
});

const defaultModel = computed({
  get: () => configStore.currentConfig.defaultModel,
  set: (value: string) => configStore.updateCurrentConfig({ defaultModel: value }),
});

const modelOptions = computed(() => configStore.modelOptions[selectedProvider.value] ?? []);

const currentProviderMeta = computed(() => 
  configStore.providers.find(p => p.key === selectedProvider.value)
);

function closePanel(): void {
  isOpen.value = false;
}

function openProviderManager(): void {
  showProviderManager.value = true;
}

function onProviderConfigSaved(): void {
  showProviderManager.value = false;
  connectionStatus.value = "idle";
  statusMessage.value = "配置已保存，可以测试连接验证";
}

function normalizeUrl(url: string): string {
  return url.trim().replace(/\/+$/, "");
}

function validateConnectionTest(): string | null {
  if (!baseUrl.value.trim()) {
    return "Base URL 不能为空";
  }

  try {
    const parsed = new URL(normalizeUrl(baseUrl.value));
    if (!["http:", "https:"].includes(parsed.protocol)) {
      return "Base URL 仅支持 http/https";
    }
  } catch {
    return "Base URL 格式不正确";
  }

  if ((selectedProvider.value === "openai" || selectedProvider.value === "claude") && !apiKey.value.trim()) {
    return "当前供应商需要 API Key";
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
    configStore.markConfigFailed(selectedProvider.value);
    return;
  }

  try {
    const result = await fetchModelsList({
      baseUrl: baseUrl.value,
      apiKey: apiKey.value,
      provider: selectedProvider.value,
    });

    configStore.setModelOptions(selectedProvider.value, result.models);
    if (result.models.length > 0 && !result.models.includes(defaultModel.value)) {
      configStore.updateCurrentConfig({ defaultModel: result.models[0] });
    }

    configStore.markConfigVerified(selectedProvider.value, result.models);

    connectionStatus.value = "success";
    const src = result.source === "ollama-tags" ? "Ollama /api/tags" : "GET /v1/models";
    statusMessage.value = `已连接，获取到 ${result.models.length} 个模型（${src}）`;

    toast.success(`已识别到 ${result.models.length} 个可用模型`);
    emitConfigVerified(selectedProvider.value, result.models.length);
  } catch (err) {
    connectionStatus.value = "error";
    statusMessage.value = err instanceof Error ? err.message : "连接失败";

    configStore.markConfigFailed(selectedProvider.value);
    toast.error(statusMessage.value);
    emitConfigFailed(selectedProvider.value, statusMessage.value);
  }
}

function saveConfig(): void {
  configStore.saveToStorage();
  toast.success("配置已保存");
  emit("config-saved");
  closePanel();
}

function switchProvider(provider: ProviderType): void {
  selectedProvider.value = provider;
  connectionStatus.value = "idle";
  statusMessage.value = "点击「测试连接」验证配置";
}

watch(
  () => isOpen.value,
  (val) => {
    if (val) {
      configStore.saveToStorage();
    }
  }
);
</script>

<template>
  <Teleport to="body">
    <div
      v-if="isOpen"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4"
      @click.self="closePanel"
    >
      <section class="w-full max-w-2xl animate-fade-in-up rounded-2xl bg-slate-900 p-6 shadow-2xl ring-1 ring-slate-700">
        <header class="mb-5 flex items-center justify-between">
          <div>
            <h2 class="text-lg font-semibold text-white">API 配置</h2>
            <p class="mt-1 text-sm text-slate-400">配置当前选中的 LLM 供应商</p>
          </div>
          <button
            type="button"
            class="rounded-lg px-2 py-1 text-slate-300 transition hover:bg-slate-800 hover:text-white"
            @click="closePanel"
          >
            ✕
          </button>
        </header>

        <!-- 供应商选择 -->
        <div class="mb-6">
          <div class="mb-3 flex items-center justify-between">
            <span class="text-sm font-medium text-slate-300">选择供应商</span>
            <button
              type="button"
              class="rounded-lg border border-dashed border-slate-600 px-3 py-1.5 text-xs text-slate-300 transition hover:border-slate-400 hover:text-white"
              @click="openProviderManager"
            >
              ⚙️ 管理供应商
            </button>
          </div>
          <div class="grid gap-2 md:grid-cols-3">
            <button
              v-for="provider in configStore.providers"
              :key="provider.key"
              type="button"
              class="flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm transition"
              :class="
                selectedProvider === provider.key
                  ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                  : 'border-slate-700 bg-slate-800 text-slate-300 hover:border-slate-500'
              "
              @click="switchProvider(provider.key)"
            >
              <span
                class="grid h-8 w-8 place-content-center rounded-lg text-xs font-semibold"
                :class="
                  selectedProvider === provider.key
                    ? 'bg-sky-400 text-slate-900'
                    : 'bg-slate-700 text-slate-200'
                "
              >
                {{ provider.icon }}
              </span>
              <span class="truncate">{{ provider.label }}</span>
            </button>
          </div>
        </div>

        <!-- 配置表单 -->
        <div class="space-y-4">
          <div class="rounded-xl border border-slate-700 bg-slate-800/50 p-4">
            <div class="mb-3 flex items-center gap-2">
              <span
                v-if="currentProviderMeta"
                class="grid h-6 w-6 place-content-center rounded text-xs font-bold"
                :class="
                  selectedProvider === 'openai' || selectedProvider === 'claude'
                    ? 'bg-slate-700 text-slate-300'
                    : 'bg-emerald-500/20 text-emerald-400'
                "
              >
                {{ currentProviderMeta.icon }}
              </span>
              <h3 class="text-sm font-medium text-white">{{ currentProviderMeta?.label || selectedProvider }}</h3>
            </div>

            <label class="block">
              <span class="mb-1 block text-sm text-slate-300">Base URL</span>
              <div class="relative">
                <input
                  v-model="baseUrl"
                  type="text"
                  class="w-full rounded-xl border border-slate-600 bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-sky-400"
                  placeholder="https://api.example.com/v1"
                />
                <span
                  v-if="connectionStatus === 'success'"
                  class="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2 py-0.5 text-xs font-medium text-emerald-400 ring-1 ring-emerald-500/50"
                >
                  <span>✓</span>
                  已验证
                </span>
              </div>
            </label>

            <label class="mt-3 block">
              <span class="mb-1 block text-sm text-slate-300">API Key</span>
              <div class="relative">
                <input
                  v-model="apiKey"
                  :type="showApiKey ? 'text' : 'password'"
                  class="w-full rounded-xl border border-slate-600 bg-slate-900 px-3 py-2 pr-20 text-slate-100 outline-none transition focus:border-sky-400"
                  placeholder="输入你的 API Key"
                />
                <div class="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                  <span
                    v-if="connectionStatus === 'success'"
                    class="flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-xs font-medium text-emerald-400 ring-1 ring-emerald-500/50"
                  >
                    <span>✓</span>
                  </span>
                  <button
                    type="button"
                    class="rounded-md px-2 py-1 text-slate-300 transition hover:bg-slate-700 hover:text-white"
                    @click="showApiKey = !showApiKey"
                  >
                    {{ showApiKey ? "🙈" : "👁️" }}
                  </button>
                </div>
              </div>
            </label>

            <label class="mt-3 block">
              <span class="mb-1 block text-sm text-slate-300">默认模型</span>
              <select
                v-model="defaultModel"
                class="w-full rounded-xl border border-slate-600 bg-slate-900 px-3 py-2 text-slate-100 outline-none transition focus:border-sky-400"
              >
                <option v-for="model in modelOptions" :key="model" :value="model">
                  {{ model }}
                </option>
              </select>
            </label>
          </div>
        </div>

        <!-- 状态信息 -->
        <div
          v-if="statusMessage"
          class="mt-4 rounded-xl px-4 py-3 text-sm"
          :class="{
            'bg-slate-800 text-slate-400': connectionStatus === 'idle' || connectionStatus === 'testing',
            'bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/30': connectionStatus === 'success',
            'bg-rose-500/10 text-rose-400 ring-1 ring-rose-500/30': connectionStatus === 'error',
          }"
        >
          <span v-if="connectionStatus === 'testing'" class="flex items-center gap-2">
            <span class="inline-block h-4 w-4 animate-spin rounded-full border-2 border-slate-400/30 border-t-slate-300"></span>
            {{ statusMessage }}
          </span>
          <span v-else>{{ statusMessage }}</span>
        </div>

        <!-- 底部操作栏 -->
        <footer class="mt-6 flex items-center justify-between border-t border-slate-700 pt-4">
          <button
            type="button"
            class="rounded-xl bg-sky-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-60"
            :disabled="connectionStatus === 'testing'"
            @click="testConnection"
          >
            <span
              v-if="connectionStatus === 'testing'"
              class="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
            ></span>
            <span v-else>测试连接</span>
          </button>

          <div class="flex gap-3">
            <button
              type="button"
              class="rounded-lg border border-slate-600 px-4 py-2 text-sm text-slate-300 transition hover:bg-slate-800"
              @click="closePanel"
            >
              取消
            </button>
            <button
              type="button"
              class="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-400"
              @click="saveConfig"
            >
              确认保存配置
            </button>
          </div>
        </footer>
      </section>

      <!-- 供应商管理弹窗 -->
      <ProviderConfigManager
        v-model="showProviderManager"
        @config-saved="onProviderConfigSaved"
      />
    </div>
  </Teleport>
</template>

<style scoped>
.animate-fade-in-up {
  animation: fade-in-up 0.3s ease-out;
}

@keyframes fade-in-up {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
