<script setup lang="ts">
import { computed, ref } from "vue";
import { useConfigStore, type ProviderMeta, type ProviderConfig } from "../stores/config";
import { useToast } from "../composables/useToast";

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

const isOpen = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit("update:modelValue", value),
});

const editingProvider = ref<ProviderMeta | null>(null);
const showAddForm = ref(false);
const showDeleteConfirm = ref<ProviderMeta | null>(null);

const newProvider = ref({
  key: "",
  label: "",
  icon: "",
  baseUrl: "",
  apiKey: "",
  defaultModel: "",
  models: "",
});

const formErrors = ref<Record<string, string>>({});

const builtinProviders = computed(() => 
  configStore.providers.filter(p => !p.isCustom)
);

const customProviders = computed(() => 
  configStore.providers.filter(p => p.isCustom)
);

function closePanel(): void {
  isOpen.value = false;
}

function startEdit(provider: ProviderMeta): void {
  const config = configStore.providerConfigs[provider.key];
  editingProvider.value = provider;
  newProvider.value = {
    key: provider.key,
    label: provider.label,
    icon: provider.icon,
    baseUrl: config?.baseUrl ?? "",
    apiKey: config?.apiKey ?? "",
    defaultModel: config?.defaultModel ?? "",
    models: (config?.availableModels ?? []).join(","),
  };
  formErrors.value = {};
}

function startAdd(): void {
  showAddForm.value = true;
  newProvider.value = {
    key: "",
    label: "",
    icon: "",
    baseUrl: "",
    apiKey: "",
    defaultModel: "",
    models: "",
  };
  formErrors.value = {};
}

function cancelEdit(): void {
  editingProvider.value = null;
  showAddForm.value = false;
  newProvider.value = {
    key: "",
    label: "",
    icon: "",
    baseUrl: "",
    apiKey: "",
    defaultModel: "",
    models: "",
  };
  formErrors.value = {};
}

function validateForm(): boolean {
  formErrors.value = {};
  const errors: Record<string, string> = {};

  if (!newProvider.value.key.trim()) {
    errors.key = "Provider Key 不能为空";
  } else if (!/^[a-z0-9-_]+$/i.test(newProvider.value.key.trim())) {
    errors.key = "Provider Key 仅支持字母、数字、- 和 _";
  } else if (!editingProvider.value && configStore.providers.some(p => p.key === newProvider.value.key.trim())) {
    errors.key = "Provider Key 已存在";
  }

  if (!newProvider.value.label.trim()) {
    errors.label = "显示名称不能为空";
  }

  if (!newProvider.value.baseUrl.trim()) {
    errors.baseUrl = "Base URL 不能为空";
  } else {
    try {
      const url = new URL(newProvider.value.baseUrl.trim());
      if (!["http:", "https:"].includes(url.protocol)) {
        errors.baseUrl = "Base URL 仅支持 http/https 协议";
      }
    } catch {
      errors.baseUrl = "Base URL 格式不正确";
    }
  }

  if (!newProvider.value.defaultModel.trim()) {
    errors.defaultModel = "默认模型不能为空";
  }

  formErrors.value = errors;
  return Object.keys(errors).length === 0;
}

function saveProvider(): void {
  if (!validateForm()) {
    return;
  }

  const models = newProvider.value.models
    .split(",")
    .map(m => m.trim())
    .filter(m => m.length > 0);

  if (editingProvider.value) {
    // 更新现有 Provider
    const oldKey = editingProvider.value.key;
    const newKey = newProvider.value.key.trim().toLowerCase();
    
    // 如果 key 改变了，需要删除旧的
    if (oldKey !== newKey) {
      configStore.providers = configStore.providers.filter(p => p.key !== oldKey);
      delete configStore.providerConfigs[oldKey];
      delete configStore.modelOptions[oldKey];
    }

    configStore.providers.push({
      key: newKey,
      label: newProvider.value.label.trim(),
      icon: newProvider.value.icon.trim() || newProvider.value.key.slice(0, 2).toUpperCase(),
      isCustom: editingProvider.value.isCustom,
    });

    configStore.providerConfigs[newKey] = {
      baseUrl: newProvider.value.baseUrl.trim(),
      apiKey: newProvider.value.apiKey.trim(),
      defaultModel: newProvider.value.defaultModel.trim(),
      status: "pending",
      availableModels: models.length > 0 ? models : [newProvider.value.defaultModel.trim()],
    };

    configStore.modelOptions[newKey] = models.length > 0 ? models : [newProvider.value.defaultModel.trim()];

    if (configStore.selectedProvider === oldKey) {
      configStore.selectedProvider = newKey;
    }

    toast.success("Provider 配置已更新");
  } else {
    // 新增 Provider
    const result = configStore.addCustomProvider({
      key: newProvider.value.key.trim(),
      label: newProvider.value.label.trim(),
      icon: newProvider.value.icon.trim(),
      baseUrl: newProvider.value.baseUrl.trim(),
      apiKey: newProvider.value.apiKey.trim(),
      defaultModel: newProvider.value.defaultModel.trim(),
      models: models,
    });

    if (!result.ok) {
      toast.error(result.reason ?? "添加 Provider 失败");
      return;
    }

    toast.success("Provider 已添加");
  }

  cancelEdit();
}

function confirmDelete(provider: ProviderMeta): void {
  showDeleteConfirm.value = provider;
}

function deleteProvider(provider: ProviderMeta): void {
  configStore.providers = configStore.providers.filter(p => p.key !== provider.key);
  delete configStore.providerConfigs[provider.key];
  delete configStore.modelOptions[provider.key];

  if (configStore.selectedProvider === provider.key) {
    configStore.selectedProvider = configStore.providers[0]?.key ?? "openai";
  }

  configStore.saveToStorage();
  toast.success(`Provider "${provider.label}" 已删除`);
  showDeleteConfirm.value = null;
}

function cancelDelete(): void {
  showDeleteConfirm.value = null;
}

function saveAllConfig(): void {
  configStore.saveToStorage();
  toast.success("所有配置已保存");
  emit("config-saved");
  closePanel();
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="isOpen"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4"
      @click.self="closePanel"
    >
      <section class="w-full max-w-4xl max-h-[90vh] overflow-y-auto animate-fade-in-up rounded-2xl bg-slate-900 p-6 shadow-2xl ring-1 ring-slate-700">
        <header class="mb-6 flex items-center justify-between border-b border-slate-700 pb-4">
          <div>
            <h2 class="text-xl font-semibold text-white">供应商配置管理</h2>
            <p class="mt-1 text-sm text-slate-400">管理所有 LLM 供应商，支持动态添加和编辑</p>
          </div>
          <button
            type="button"
            class="rounded-lg px-2 py-1 text-slate-300 transition hover:bg-slate-800 hover:text-white"
            @click="closePanel"
          >
            ✕
          </button>
        </header>

        <!-- 内置供应商 -->
        <div class="mb-6">
          <h3 class="mb-3 text-sm font-medium text-slate-300">内置供应商</h3>
          <div class="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            <div
              v-for="provider in builtinProviders"
              :key="provider.key"
              class="group relative rounded-xl border border-slate-700 bg-slate-800 p-4 transition hover:border-slate-600"
            >
              <div class="flex items-start justify-between">
                <div class="flex items-center gap-3">
                  <span
                    class="grid h-10 w-10 place-content-center rounded-lg text-sm font-bold"
                    :class="configStore.selectedProvider === provider.key ? 'bg-sky-500 text-white' : 'bg-slate-700 text-slate-300'"
                  >
                    {{ provider.icon }}
                  </span>
                  <div>
                    <div class="font-medium text-white">{{ provider.label }}</div>
                    <div class="text-xs text-slate-500">{{ provider.key }}</div>
                  </div>
                </div>
                <span
                  v-if="configStore.selectedProvider === provider.key"
                  class="rounded-full bg-sky-500/20 px-2 py-0.5 text-xs font-medium text-sky-400"
                >
                  当前使用
                </span>
              </div>
              <div class="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  class="flex-1 rounded-lg bg-slate-700 px-3 py-1.5 text-xs text-slate-300 transition hover:bg-slate-600"
                  @click="configStore.updateProvider(provider.key)"
                >
                  使用此配置
                </button>
                <button
                  type="button"
                  class="rounded-lg bg-slate-700 px-3 py-1.5 text-xs text-slate-300 transition hover:bg-slate-600"
                  @click="startEdit(provider)"
                >
                  编辑
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- 自定义供应商 -->
        <div class="mb-6">
          <div class="mb-3 flex items-center justify-between">
            <h3 class="text-sm font-medium text-slate-300">自定义供应商</h3>
            <button
              type="button"
              class="rounded-lg border border-dashed border-slate-600 px-3 py-1.5 text-xs text-slate-300 transition hover:border-slate-400 hover:text-white"
              @click="startAdd"
            >
              + 添加供应商
            </button>
          </div>
          <div v-if="customProviders.length === 0" class="rounded-xl border border-dashed border-slate-700 bg-slate-800/50 p-8 text-center text-slate-500">
            暂无自定义供应商，点击"添加供应商"创建
          </div>
          <div v-else class="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            <div
              v-for="provider in customProviders"
              :key="provider.key"
              class="group relative rounded-xl border border-slate-700 bg-slate-800 p-4 transition hover:border-slate-600"
            >
              <div class="flex items-start justify-between">
                <div class="flex items-center gap-3">
                  <span
                    class="grid h-10 w-10 place-content-center rounded-lg text-sm font-bold"
                    :class="configStore.selectedProvider === provider.key ? 'bg-emerald-500 text-white' : 'bg-slate-700 text-slate-300'"
                  >
                    {{ provider.icon }}
                  </span>
                  <div>
                    <div class="font-medium text-white">{{ provider.label }}</div>
                    <div class="text-xs text-slate-500">{{ provider.key }}</div>
                  </div>
                </div>
                <span
                  v-if="configStore.selectedProvider === provider.key"
                  class="rounded-full bg-emerald-500/20 px-2 py-0.5 text-xs font-medium text-emerald-400"
                >
                  当前使用
                </span>
              </div>
              <div class="mt-3 text-xs text-slate-400">
                {{ configStore.providerConfigs[provider.key]?.baseUrl || "未配置 Base URL" }}
              </div>
              <div class="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  class="flex-1 rounded-lg bg-slate-700 px-3 py-1.5 text-xs text-slate-300 transition hover:bg-slate-600"
                  @click="configStore.updateProvider(provider.key)"
                >
                  使用此配置
                </button>
                <button
                  type="button"
                  class="rounded-lg bg-slate-700 px-3 py-1.5 text-xs text-slate-300 transition hover:bg-slate-600"
                  @click="startEdit(provider)"
                >
                  编辑
                </button>
                <button
                  type="button"
                  class="rounded-lg bg-rose-900/50 px-3 py-1.5 text-xs text-rose-300 transition hover:bg-rose-900"
                  @click="confirmDelete(provider)"
                >
                  删除
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- 编辑/添加表单 -->
        <div v-if="editingProvider || showAddForm" class="fixed inset-0 z-60 flex items-center justify-center bg-black/70 backdrop-blur-sm" @click.self="cancelEdit">
          <div class="w-full max-w-2xl animate-fade-in-up rounded-2xl bg-slate-900 p-6 shadow-2xl ring-1 ring-slate-700">
            <header class="mb-4 flex items-center justify-between border-b border-slate-700 pb-3">
              <h3 class="text-lg font-semibold text-white">
                {{ editingProvider ? "编辑供应商" : "添加新供应商" }}
              </h3>
              <button
                type="button"
                class="rounded-lg px-2 py-1 text-slate-300 transition hover:bg-slate-800 hover:text-white"
                @click="cancelEdit"
              >
                ✕
              </button>
            </header>

            <div class="grid gap-4 md:grid-cols-2">
              <label class="block">
                <span class="mb-1 block text-sm text-slate-300">Provider Key <span class="text-rose-400">*</span></span>
                <input
                  v-model="newProvider.key"
                  type="text"
                  class="w-full rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-white outline-none focus:border-sky-400"
                  :class="{ 'border-rose-500': formErrors.key }"
                  placeholder="如：deepseek, zhipu"
                  :disabled="!!editingProvider"
                />
                <span v-if="formErrors.key" class="mt-1 text-xs text-rose-400">{{ formErrors.key }}</span>
              </label>

              <label class="block">
                <span class="mb-1 block text-sm text-slate-300">显示名称 <span class="text-rose-400">*</span></span>
                <input
                  v-model="newProvider.label"
                  type="text"
                  class="w-full rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-white outline-none focus:border-sky-400"
                  :class="{ 'border-rose-500': formErrors.label }"
                  placeholder="如：DeepSeek, 智谱 AI"
                />
                <span v-if="formErrors.label" class="mt-1 text-xs text-rose-400">{{ formErrors.label }}</span>
              </label>

              <label class="block">
                <span class="mb-1 block text-sm text-slate-300">图标缩写</span>
                <input
                  v-model="newProvider.icon"
                  type="text"
                  class="w-full rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-white outline-none focus:border-sky-400"
                  placeholder="如：DS, ZP (可选，默认取 Key 前两位)"
                />
              </label>

              <label class="block">
                <span class="mb-1 block text-sm text-slate-300">默认模型 <span class="text-rose-400">*</span></span>
                <input
                  v-model="newProvider.defaultModel"
                  type="text"
                  class="w-full rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-white outline-none focus:border-sky-400"
                  :class="{ 'border-rose-500': formErrors.defaultModel }"
                  placeholder="如：glm-4, deepseek-chat"
                />
                <span v-if="formErrors.defaultModel" class="mt-1 text-xs text-rose-400">{{ formErrors.defaultModel }}</span>
              </label>

              <label class="block md:col-span-2">
                <span class="mb-1 block text-sm text-slate-300">Base URL <span class="text-rose-400">*</span></span>
                <input
                  v-model="newProvider.baseUrl"
                  type="text"
                  class="w-full rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-white outline-none focus:border-sky-400"
                  :class="{ 'border-rose-500': formErrors.baseUrl }"
                  placeholder="如：https://api.deepseek.com/v1 或 https://open.bigmodel.cn/api/paas/v4"
                />
                <span v-if="formErrors.baseUrl" class="mt-1 text-xs text-rose-400">{{ formErrors.baseUrl }}</span>
              </label>

              <label class="block md:col-span-2">
                <span class="mb-1 block text-sm text-slate-300">API Key</span>
                <input
                  v-model="newProvider.apiKey"
                  type="password"
                  class="w-full rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-white outline-none focus:border-sky-400"
                  placeholder="sk-..."
                />
              </label>

              <label class="block md:col-span-2">
                <span class="mb-1 block text-sm text-slate-300">预设模型列表</span>
                <input
                  v-model="newProvider.models"
                  type="text"
                  class="w-full rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-white outline-none focus:border-sky-400"
                  placeholder="如：glm-4,glm-3-turbo (逗号分隔，可选)"
                />
                <span class="mt-1 text-xs text-slate-500">留空则只使用默认模型，多个模型用逗号分隔</span>
              </label>
            </div>

            <footer class="mt-6 flex justify-end gap-3 border-t border-slate-700 pt-4">
              <button
                type="button"
                class="rounded-lg border border-slate-600 px-4 py-2 text-sm text-slate-300 transition hover:bg-slate-800"
                @click="cancelEdit"
              >
                取消
              </button>
              <button
                type="button"
                class="rounded-lg bg-sky-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-sky-400"
                @click="saveProvider"
              >
                {{ editingProvider ? "保存修改" : "添加供应商" }}
              </button>
            </footer>
          </div>
        </div>

        <!-- 删除确认 -->
        <div v-if="showDeleteConfirm" class="fixed inset-0 z-60 flex items-center justify-center bg-black/70 backdrop-blur-sm" @click.self="cancelDelete">
          <div class="w-full max-w-md animate-fade-in-up rounded-2xl bg-slate-900 p-6 shadow-2xl ring-1 ring-rose-700">
            <h3 class="text-lg font-semibold text-white">确认删除</h3>
            <p class="mt-2 text-sm text-slate-400">
              确定要删除供应商 "<span class="text-white font-medium">{{ showDeleteConfirm.label }}</span>" 吗？
              此操作不可恢复，使用该配置的 Agent 窗口将回退到全局配置。
            </p>
            <footer class="mt-6 flex justify-end gap-3">
              <button
                type="button"
                class="rounded-lg border border-slate-600 px-4 py-2 text-sm text-slate-300 transition hover:bg-slate-800"
                @click="cancelDelete"
              >
                取消
              </button>
              <button
                type="button"
                class="rounded-lg bg-rose-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-rose-400"
                @click="deleteProvider(showDeleteConfirm)"
              >
                确认删除
              </button>
            </footer>
          </div>
        </div>

        <!-- 底部操作栏 -->
        <footer class="mt-6 flex items-center justify-between border-t border-slate-700 pt-4">
          <p class="text-sm text-slate-400">
            共 {{ configStore.providers.length }} 个供应商 · 
            {{ customProviders.length }} 个自定义
          </p>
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
              @click="saveAllConfig"
            >
              确认保存所有配置
            </button>
          </div>
        </footer>
      </section>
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
