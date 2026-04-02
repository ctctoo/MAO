import { computed, ref } from "vue";
import { defineStore } from "pinia";

export type ProviderType = string;
export const BUILTIN_PROVIDERS = ["openai", "claude", "ollama"] as const;
export type BuiltinProvider = (typeof BUILTIN_PROVIDERS)[number];

export type ConfigStatus = "pending" | "verified" | "failed";

export interface ProviderConfig {
  baseUrl: string;
  apiKey: string;
  defaultModel: string;
  lastVerified?: string;
  status: ConfigStatus;
  availableModels?: string[];
}

export interface ProviderMeta {
  key: ProviderType;
  label: string;
  icon: string;
  isCustom?: boolean;
}

const GLOBAL_CONFIG_STORAGE_KEY = "mao-global-config";

function createDefaultProviderConfig(
  baseUrl: string,
  defaultModel: string,
  apiKey = ""
): ProviderConfig {
  return {
    baseUrl,
    apiKey,
    defaultModel,
    status: "pending",
  };
}

function loadGlobalConfigFromStorage(): {
  selectedProvider: ProviderType;
  providerConfigs: Record<string, ProviderConfig>;
  modelOptions: Record<string, string[]>;
} {
  const defaultConfig = {
    selectedProvider: "openai" as ProviderType,
    providerConfigs: {
      openai: createDefaultProviderConfig(
        "https://api.openai.com/v1",
        "gpt-4o-mini"
      ),
      claude: createDefaultProviderConfig(
        "https://api.anthropic.com",
        "claude-3-5-sonnet-latest"
      ),
      ollama: createDefaultProviderConfig(
        "http://localhost:11434/v1",
        "llama3.1"
      ),
    },
    modelOptions: {
      openai: ["gpt-4o-mini", "gpt-4.1-mini", "gpt-4.1"],
      claude: [
        "claude-3-5-haiku-latest",
        "claude-3-5-sonnet-latest",
        "claude-3-7-sonnet-latest",
      ],
      ollama: ["llama3.1", "qwen2.5", "mistral"],
    },
  };

  if (typeof window === "undefined") {
    return defaultConfig;
  }

  const raw = window.localStorage.getItem(GLOBAL_CONFIG_STORAGE_KEY);
  if (!raw) {
    return defaultConfig;
  }

  try {
    const parsed = JSON.parse(raw);
    return {
      selectedProvider: parsed.selectedProvider ?? defaultConfig.selectedProvider,
      providerConfigs: {
        ...defaultConfig.providerConfigs,
        ...parsed.providerConfigs,
      },
      modelOptions: {
        ...defaultConfig.modelOptions,
        ...parsed.modelOptions,
      },
    };
  } catch {
    return defaultConfig;
  }
}

function saveGlobalConfigToStorage(
  selectedProvider: ProviderType,
  providerConfigs: Record<string, ProviderConfig>,
  modelOptions: Record<string, string[]>
): void {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(
    GLOBAL_CONFIG_STORAGE_KEY,
    JSON.stringify({
      selectedProvider,
      providerConfigs,
      modelOptions,
    })
  );
}

export const useConfigStore = defineStore("config", () => {
  const loadedConfig = loadGlobalConfigFromStorage();

  const selectedProvider = ref<ProviderType>(loadedConfig.selectedProvider);

  const providers = ref<ProviderMeta[]>([
    { key: "openai", label: "OpenAI", icon: "OA" },
    { key: "claude", label: "Claude", icon: "CL" },
    { key: "ollama", label: "Ollama", icon: "OL" },
  ]);

  const providerConfigs = ref<Record<string, ProviderConfig>>(
    loadedConfig.providerConfigs
  );

  const modelOptions = ref<Record<string, string[]>>(
    loadedConfig.modelOptions
  );

  const currentConfig = computed<ProviderConfig>(() => {
    return (
      providerConfigs.value[selectedProvider.value] ?? {
        baseUrl: "",
        apiKey: "",
        defaultModel: "",
        status: "pending",
      }
    );
  });

  const currentStatus = computed<ConfigStatus>(() => {
    return currentConfig.value.status;
  });

  const isCurrentConfigVerified = computed<boolean>(() => {
    return currentConfig.value.status === "verified";
  });

  function updateProvider(provider: ProviderType): void {
    selectedProvider.value = provider;
    saveToStorage();
  }

  function updateCurrentConfig(patch: Partial<ProviderConfig>): void {
    const current =
      providerConfigs.value[selectedProvider.value] ?? ({
        baseUrl: "",
        apiKey: "",
        defaultModel: "",
        status: "pending",
      } satisfies ProviderConfig);
    
    providerConfigs.value[selectedProvider.value] = {
      ...current,
      ...patch,
    };
    saveToStorage();
  }

  function setModelOptions(provider: ProviderType, models: string[]): void {
    modelOptions.value[provider] = models;
    saveToStorage();
  }

  function updateConfigStatus(
    provider: ProviderType,
    status: ConfigStatus,
    models?: string[]
  ): void {
    const config = providerConfigs.value[provider];
    if (!config) {
      return;
    }

    config.status = status;
    config.lastVerified = new Date().toISOString();

    if (models) {
      config.availableModels = models;
    }

    saveToStorage();
  }

  function markConfigVerified(provider: ProviderType, models: string[]): void {
    updateConfigStatus(provider, "verified", models);
  }

  function markConfigFailed(provider: ProviderType): void {
    updateConfigStatus(provider, "failed");
  }

  function markConfigPending(provider: ProviderType): void {
    updateConfigStatus(provider, "pending");
  }

  function addCustomProvider(input: {
    key: string;
    label: string;
    icon?: string;
    baseUrl: string;
    apiKey: string;
    defaultModel: string;
    models?: string[];
  }): { ok: boolean; reason?: string } {
    const key = input.key.trim().toLowerCase();
    if (!key) {
      return { ok: false, reason: "Provider Key 不能为空" };
    }
    if (!/^[a-z0-9-_]+$/i.test(key)) {
      return { ok: false, reason: "Provider Key 仅支持字母、数字、- 和 _" };
    }
    if (providers.value.some((item) => item.key === key)) {
      return { ok: false, reason: "Provider Key 已存在" };
    }

    providers.value.push({
      key,
      label: input.label.trim() || key,
      icon: (input.icon?.trim() || key.slice(0, 2)).toUpperCase(),
      isCustom: true,
    });

    providerConfigs.value[key] = {
      baseUrl: input.baseUrl.trim(),
      apiKey: input.apiKey.trim(),
      defaultModel: input.defaultModel.trim(),
      status: "pending",
    };

    modelOptions.value[key] = (input.models ?? [])
      .map((item) => item.trim())
      .filter((item) => item.length > 0);
    if (modelOptions.value[key].length === 0 && input.defaultModel.trim()) {
      modelOptions.value[key] = [input.defaultModel.trim()];
    }

    selectedProvider.value = key;
    saveToStorage();
    return { ok: true };
  }

  function removeProvider(providerKey: string): void {
    providers.value = providers.value.filter(p => p.key !== providerKey);
    delete providerConfigs.value[providerKey];
    delete modelOptions.value[providerKey];
    
    if (selectedProvider.value === providerKey) {
      selectedProvider.value = providers.value[0]?.key ?? "openai";
    }
    
    saveToStorage();
  }

  function saveToStorage(): void {
    saveGlobalConfigToStorage(
      selectedProvider.value,
      providerConfigs.value,
      modelOptions.value
    );
  }

  return {
    selectedProvider,
    providers,
    providerConfigs,
    modelOptions,
    currentConfig,
    currentStatus,
    isCurrentConfigVerified,
    updateProvider,
    updateCurrentConfig,
    setModelOptions,
    updateConfigStatus,
    markConfigVerified,
    markConfigFailed,
    markConfigPending,
    addCustomProvider,
    removeProvider,
    saveToStorage,
  };
});
