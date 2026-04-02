<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useConfigStore } from "../stores/config";
import { fetchModelsList } from "../utils/fetchModelsList";

const configStore = useConfigStore();

const showApiKey = ref(false);
const testing = ref(false);
const connected = ref(false);
const errorMessage = ref("");
const successDetail = ref("");

const baseUrl = computed({
  get: () => configStore.currentConfig.baseUrl,
  set: (value: string) => configStore.updateCurrentConfig({ baseUrl: value }),
});

const apiKey = computed({
  get: () => configStore.currentConfig.apiKey,
  set: (value: string) => configStore.updateCurrentConfig({ apiKey: value }),
});

const selectedModel = computed({
  get: () => configStore.currentConfig.defaultModel,
  set: (value: string) => configStore.updateCurrentConfig({ defaultModel: value }),
});

const fetchedModels = computed(() => configStore.modelOptions[configStore.selectedProvider] ?? []);

watch([baseUrl, apiKey], () => {
  connected.value = false;
  errorMessage.value = "";
  successDetail.value = "";
});

async function testAndFetchModels(): Promise<void> {
  errorMessage.value = "";
  successDetail.value = "";
  connected.value = false;
  testing.value = true;

  try {
    const result = await fetchModelsList({
      baseUrl: baseUrl.value,
      apiKey: apiKey.value,
      provider: configStore.selectedProvider,
    });

    const provider = configStore.selectedProvider;
    configStore.setModelOptions(provider, result.models);

    if (result.models.length > 0 && !result.models.includes(selectedModel.value)) {
      configStore.updateCurrentConfig({ defaultModel: result.models[0] });
    }

    connected.value = true;
    const src = result.source === "ollama-tags" ? "Ollama /api/tags" : "GET /v1/models";
    successDetail.value = `共 ${result.models.length} 个模型 · ${src}`;
  } catch (err) {
    connected.value = false;
    errorMessage.value = err instanceof Error ? err.message : "未知错误";
  } finally {
    testing.value = false;
  }
}
</script>

<template>
  <article
    class="mx-auto w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-lg ring-1 ring-slate-900/5"
  >
    <header class="mb-6 border-b border-slate-100 pb-4">
      <h2 class="text-lg font-semibold tracking-tight text-slate-900">API 配置</h2>
      <p class="mt-1 text-sm text-slate-500">
        Base URL 与 Key 同步至 Pinia；测试将真实请求远端（开发环境可走 Vite 代理绕过 CORS）
      </p>
    </header>

    <form class="space-y-5" @submit.prevent="testAndFetchModels">
      <label class="block">
        <span class="mb-1.5 block text-sm font-medium text-slate-700">Base URL</span>
        <input
          v-model="baseUrl"
          type="url"
          autocomplete="url"
          placeholder="https://api.example.com/v1"
          class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-900 shadow-sm outline-none ring-slate-400/30 transition placeholder:text-slate-400 focus:border-sky-500 focus:ring-2"
        />
      </label>

      <label class="block">
        <span class="mb-1.5 block text-sm font-medium text-slate-700">API Key</span>
        <div class="relative">
          <input
            v-model="apiKey"
            :type="showApiKey ? 'text' : 'password'"
            autocomplete="off"
            placeholder="sk-..."
            class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 pr-12 text-slate-900 shadow-sm outline-none ring-slate-400/30 transition placeholder:text-slate-400 focus:border-sky-500 focus:ring-2"
          />
          <button
            type="button"
            class="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
            :aria-label="showApiKey ? '隐藏密钥' : '显示密钥'"
            @click="showApiKey = !showApiKey"
          >
            <svg
              v-if="showApiKey"
              class="h-5 w-5"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke-width="1.5"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1-4.243-4.243m4.242 4.242L9.88 9.88"
              />
            </svg>
            <svg
              v-else
              class="h-5 w-5"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke-width="1.5"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z"
              />
              <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
            </svg>
          </button>
        </div>
      </label>

      <div class="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          class="inline-flex items-center justify-center rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-60"
          :disabled="testing"
        >
          {{ testing ? "请求中…" : "测试并获取模型" }}
        </button>

        <div
          v-if="connected"
          class="inline-flex flex-col gap-0.5 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800 ring-1 ring-emerald-600/20"
        >
          <span class="inline-flex items-center gap-2">
            <svg
              class="h-5 w-5 shrink-0 text-emerald-600"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                fill-rule="evenodd"
                d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm3.857-9.809a.75.75 0 0 0-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 1 0-1.06 1.061l2.5 2.5a.75.75 0 0 0 1.137-.089l4-5.5Z"
                clip-rule="evenodd"
              />
            </svg>
            已连接
          </span>
          <span v-if="successDetail" class="pl-7 text-xs font-normal text-emerald-700/90">{{ successDetail }}</span>
        </div>
      </div>
    </form>

    <div v-if="connected && fetchedModels.length > 0" class="mt-6">
      <label class="block">
        <span class="mb-1.5 block text-sm font-medium text-slate-700">模型</span>
        <select
          v-model="selectedModel"
          class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-900 shadow-sm outline-none ring-slate-400/30 transition focus:border-sky-500 focus:ring-2"
        >
          <option v-for="name in fetchedModels" :key="name" :value="name">
            {{ name }}
          </option>
        </select>
      </label>
    </div>
    <p v-else-if="connected" class="mt-4 text-sm text-amber-700">已连接但未解析到模型条目</p>

    <p v-if="errorMessage" class="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
      {{ errorMessage }}
    </p>
  </article>
</template>
