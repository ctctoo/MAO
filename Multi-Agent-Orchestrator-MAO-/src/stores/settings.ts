import { ref, computed } from "vue";
import { defineStore } from "pinia";

// ============ 类型定义 ============

export type ThemeMode = "dark" | "light" | "auto";
export type WindowDecoration = "none" | "native";
export type StartupBehavior = "clean" | "restore";

export interface AppearanceSettings {
  theme: ThemeMode;
  transparency: number; // 0-100
  borderRadius: boolean;
  animations: boolean;
  fontSize: "small" | "medium" | "large";
}

export interface ChatSettings {
  defaultWindowNamePrefix: string;
  maxWindows: number;
  windowDefaultPosition: "center" | "random" | "memory";
  autoScrollToBottom: boolean;
  showMessageTimestamp: boolean;
  maxMessagesPerWindow: number;
}

export interface ApiSettings {
  timeoutSeconds: number;
  maxRetries: number;
  enableStreaming: boolean;
  enableRequestLogging: boolean;
}

export interface StorageSettings {
  autoSaveIntervalSeconds: number;
}

export interface ShortcutSettings {
  enabled: boolean;
  newAgent: string;
  apiConfig: string;
  skills: string;
  settings: string;
}

export interface TauriSettings {
  windowDecoration: WindowDecoration;
  restoreLastSessionOnStartup: boolean;
  minimizeToTray: boolean;
  startOnBoot: boolean;
}

export interface AboutInfo {
  version: string;
  lastUpdateCheck?: string;
  hasUpdate?: boolean;
  updateInfo?: {
    version: string;
    releaseNotes: string;
  };
}

export interface GlobalSettings {
  appearance: AppearanceSettings;
  chat: ChatSettings;
  api: ApiSettings;
  storage: StorageSettings;
  shortcuts: ShortcutSettings;
  tauri: TauriSettings;
  about: AboutInfo;
}

const STORAGE_KEY = "mao-global-settings";

// ============ 默认配置 ============

function createDefaultSettings(): GlobalSettings {
  return {
    appearance: {
      theme: "dark",
      transparency: 85,
      borderRadius: true,
      animations: true,
      fontSize: "medium",
    },
    chat: {
      defaultWindowNamePrefix: "Agent",
      maxWindows: 10,
      windowDefaultPosition: "center",
      autoScrollToBottom: true,
      showMessageTimestamp: false,
      maxMessagesPerWindow: 100,
    },
    api: {
      timeoutSeconds: 60,
      maxRetries: 3,
      enableStreaming: true,
      enableRequestLogging: false,
    },
    storage: {
      autoSaveIntervalSeconds: 30,
    },
    shortcuts: {
      enabled: true,
      newAgent: "Ctrl+N",
      apiConfig: "Ctrl+K",
      skills: "Ctrl+S",
      settings: "Ctrl+,",
    },
    tauri: {
      windowDecoration: "none",
      restoreLastSessionOnStartup: true,
      minimizeToTray: false,
      startOnBoot: false,
    },
    about: {
      version: "0.1.0",
    },
  };
}

// ============ 存储函数 ============

function loadSettingsFromStorage(): GlobalSettings {
  const defaults = createDefaultSettings();

  if (typeof window === "undefined") {
    return defaults;
  }

  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return defaults;
  }

  try {
    const parsed = JSON.parse(raw);
    // 深度合并默认值和加载的值
    return {
      ...defaults,
      ...parsed,
      appearance: { ...defaults.appearance, ...parsed.appearance },
      chat: { ...defaults.chat, ...parsed.chat },
      api: { ...defaults.api, ...parsed.api },
      storage: { ...defaults.storage, ...parsed.storage },
      shortcuts: { ...defaults.shortcuts, ...parsed.shortcuts },
      tauri: { ...defaults.tauri, ...parsed.tauri },
      about: { ...defaults.about, ...parsed.about },
    };
  } catch {
    return defaults;
  }
}

function saveSettingsToStorage(settings: GlobalSettings): void {
  if (typeof window === "undefined") {
    return;
  }
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

// ============ Pinia Store ============

export const useSettingsStore = defineStore("settings", () => {
  const loadedSettings = loadSettingsFromStorage();

  // 状态
  const settings = ref<GlobalSettings>(loadedSettings);

  // 计算属性 - 外观
  const theme = computed({
    get: () => settings.value.appearance.theme,
    set: (value: ThemeMode) => {
      settings.value.appearance.theme = value;
      applyTheme(value);
      saveSettingsToStorage(settings.value);
    },
  });

  const transparency = computed({
    get: () => settings.value.appearance.transparency,
    set: (value: number) => {
      settings.value.appearance.transparency = value;
      applyTransparency(value);
      saveSettingsToStorage(settings.value);
    },
  });

  const animationsEnabled = computed({
    get: () => settings.value.appearance.animations,
    set: (value: boolean) => {
      settings.value.appearance.animations = value;
      applyAnimations(value);
      saveSettingsToStorage(settings.value);
    },
  });

  // 计算属性 - 聊天
  const chatSettings = computed({
    get: () => settings.value.chat,
    set: (value: ChatSettings) => {
      settings.value.chat = value;
      saveSettingsToStorage(settings.value);
    },
  });

  // 计算属性 - API
  const apiSettings = computed({
    get: () => settings.value.api,
    set: (value: ApiSettings) => {
      settings.value.api = value;
      saveSettingsToStorage(settings.value);
    },
  });

  // 计算属性 - Tauri
  const tauriSettings = computed({
    get: () => settings.value.tauri,
    set: (value: TauriSettings) => {
      settings.value.tauri = value;
      saveSettingsToStorage(settings.value);
    },
  });

  // 计算属性 - 快捷键
  const shortcutSettings = computed({
    get: () => settings.value.shortcuts,
    set: (value: ShortcutSettings) => {
      settings.value.shortcuts = value;
      saveSettingsToStorage(settings.value);
    },
  });

  // 计算属性 - 关于
  const aboutInfo = computed({
    get: () => settings.value.about,
    set: (value: AboutInfo) => {
      settings.value.about = value;
      saveSettingsToStorage(settings.value);
    },
  });

  // ============ 方法 ============

  function applyTheme(themeMode: ThemeMode): void {
    const root = document.documentElement;
    const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

    const apply = (isDark: boolean) => {
      if (themeMode === "auto") {
        root.classList.toggle("dark", isDark);
      } else {
        root.classList.toggle("dark", themeMode === "dark");
      }
    };

    apply(darkQuery.matches);

    if (themeMode === "auto") {
      darkQuery.addEventListener("change", (e) => apply(e.matches));
    }
  }

  function applyTransparency(value: number): void {
    const ratio = value / 100;
    document.documentElement.style.setProperty("--app-transparency", ratio.toString());
  }

  function applyAnimations(enabled: boolean): void {
    const root = document.documentElement;
    if (enabled) {
      root.classList.remove("no-animations");
    } else {
      root.classList.add("no-animations");
    }
  }

  function updateSettings<K extends keyof GlobalSettings>(
    section: K,
    patch: Partial<GlobalSettings[K]>
  ): void {
    settings.value[section] = {
      ...settings.value[section],
      ...patch,
    } as GlobalSettings[K];
    saveSettingsToStorage(settings.value);
  }

  function resetSettings(): void {
    settings.value = createDefaultSettings();
    applyTheme(settings.value.appearance.theme);
    applyTransparency(settings.value.appearance.transparency);
    applyAnimations(settings.value.appearance.animations);
    saveSettingsToStorage(settings.value);
  }

  function exportSettings(): string {
    return JSON.stringify(settings.value, null, 2);
  }

  function importSettings(json: string): { ok: boolean; error?: string } {
    try {
      const parsed = JSON.parse(json);
      settings.value = {
        ...settings.value,
        ...parsed,
      };
      applyTheme(settings.value.appearance.theme);
      applyTransparency(settings.value.appearance.transparency);
      applyAnimations(settings.value.appearance.animations);
      saveSettingsToStorage(settings.value);
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : "解析失败" };
    }
  }

  function checkForUpdate(): void {
    // TODO: 实现版本检查逻辑
    // 这里可以调用 GitHub API 或其他更新服务器
    settings.value.about.lastUpdateCheck = new Date().toISOString();
    saveSettingsToStorage(settings.value);
  }

  // 初始化
  applyTheme(settings.value.appearance.theme);
  applyTransparency(settings.value.appearance.transparency);
  applyAnimations(settings.value.appearance.animations);

  return {
    // 状态
    settings,

    // 外观
    theme,
    transparency,
    animationsEnabled,

    // 设置分组
    chatSettings,
    apiSettings,
    tauriSettings,
    shortcutSettings,
    aboutInfo,

    // 方法
    updateSettings,
    resetSettings,
    exportSettings,
    importSettings,
    checkForUpdate,
  };
});
