import { computed, ref } from "vue";
import { defineStore } from "pinia";
import type { ConfigStatus, ProviderConfig } from "./config";
import { useSettingsStore } from "./settings";
import { loadAllWindows, saveAllWindows, deleteWindowData, saveWindowConfig, saveMessages } from "../utils/fsStorage";

export interface AgentMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  createdAt: string;
}

export interface ModelConfig {
  provider: string;
  model: string;
  temperature: number;
  maxTokens: number;
}

export interface CustomConfig {
  baseUrl: string;
  apiKey: string;
  provider?: string;
  model?: string;
  defaultModel?: string;
  lastVerified?: string;
  status: ConfigStatus;
  availableModels?: string[];
}

export interface WindowPosition {
  x: number;
  y: number;
}

export interface AgentWindow {
  id: string;
  name: string;
  messages: AgentMessage[];
  position: WindowPosition;
  zIndex: number;
  modelConfig: ModelConfig;
  customConfig: CustomConfig | null;
  enabledSkills: string[];
}

export interface ResolvedAgentConfig {
  baseUrl: string;
  apiKey: string;
  model: string;
  provider: string;
  source: "custom" | "global";
  status: ConfigStatus;
  lastVerified?: string;
  availableModels?: string[];
}

const STORAGE_KEY = "mao-agent-windows";
const BASE_Z_INDEX = 10;  // 对话窗口的基础 z-index
const MAX_WINDOW_Z_INDEX = 40;  // 对话窗口的最大 z-index（低于侧边栏的 50）

function createId(prefix = "agent"): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function getCenterOffsetPosition(): WindowPosition {
  const defaultWidth = 1280;
  const defaultHeight = 720;
  const viewportWidth = typeof window !== "undefined" ? window.innerWidth : defaultWidth;
  const viewportHeight = typeof window !== "undefined" ? window.innerHeight : defaultHeight;

  const centerX = viewportWidth / 2;
  const centerY = viewportHeight / 2;
  const randomOffset = () => Math.floor((Math.random() - 0.5) * 120);

  return {
    x: Math.floor(centerX + randomOffset()),
    y: Math.floor(centerY + randomOffset()),
  };
}

function createDefaultModelConfig(): ModelConfig {
  return {
    provider: "openai",
    model: "gpt-4o-mini",
    temperature: 0.7,
    maxTokens: 2048,
  };
}

export const useAgentStore = defineStore("agent", () => {
  // 初始化为空数组，等待异步加载
  const windows = ref<AgentWindow[]>([]);
  const isInitialized = ref(false);

  // 导入设置 store 以获取配置
  const settingsStore = useSettingsStore();

  const nextZIndex = ref<number>(BASE_Z_INDEX);

  const topZIndex = computed(() => {
    if (windows.value.length === 0) {
      return BASE_Z_INDEX;
    }
    return Math.max(...windows.value.map((item) => item.zIndex));
  });

  /**
   * 从文件系统异步加载窗口数据
   */
  async function hydrateWindowLayout(): Promise<void> {
    try {
      // 从文件系统加载所有窗口
      const savedWindows = await loadAllWindows();
      
      if (savedWindows.length > 0) {
        windows.value = savedWindows as AgentWindow[];
        nextZIndex.value = Math.min(
          Math.max(...windows.value.map((item) => item.zIndex)) + 1,
          MAX_WINDOW_Z_INDEX + 1
        );
        console.log('[AgentStore] 从文件系统加载了', windows.value.length, '个窗口');
      }
    } catch (error) {
      console.error('[AgentStore] 从文件系统加载失败:', error);
    } finally {
      isInitialized.value = true;
    }
  }

  /**
   * 保存窗口数据到文件系统
   */
  async function saveWindowsToStorage(): Promise<void> {
    try {
      await saveAllWindows(windows.value);
    } catch (error) {
      console.error('[AgentStore] 保存到文件系统失败:', error);
    }
  }

  function addAgent(name?: string): AgentWindow {
    const prefix = settingsStore.chatSettings.defaultWindowNamePrefix;
    const count = windows.value.length + 1;
    const windowName = name ?? `${prefix} ${count}`;

    // 根据设置确定窗口位置
    const position = (() => {
      const posType = settingsStore.chatSettings.windowDefaultPosition;
      if (posType === "random") {
        return getCenterOffsetPosition();
      }
      // center 或 memory（memory 需要额外逻辑，这里简化为居中）
      return getCenterOffsetPosition();
    })();

    const createdWindow: AgentWindow = {
      id: createId(),
      name: windowName,
      messages: [],
      position,
      zIndex: Math.min(nextZIndex.value++, MAX_WINDOW_Z_INDEX),
      modelConfig: createDefaultModelConfig(),
      customConfig: null,
      enabledSkills: [],
    };

    windows.value.push(createdWindow);
    nextZIndex.value = Math.min(Math.max(nextZIndex.value, topZIndex.value + 1), MAX_WINDOW_Z_INDEX + 1);
    // 异步保存新窗口配置
    saveWindowConfig(createdWindow.id, createdWindow).catch(err => {
      console.error('[AgentStore] 保存窗口配置失败:', err);
    });
    return createdWindow;
  }

  function updateMessage(agentId: string, message: Omit<AgentMessage, "id" | "createdAt">): void {
    const target = windows.value.find((item) => item.id === agentId);
    if (!target) {
      return;
    }

    target.messages.push({
      ...message,
      id: createId("msg"),
      createdAt: new Date().toISOString(),
    });
    
    // 异步保存消息
    saveMessages(agentId, target.messages).catch(err => {
      console.error('[AgentStore] 保存消息失败:', err);
    });
  }

  function updateMessageContent(agentId: string, messageId: string, content: string): void {
    const target = windows.value.find((item) => item.id === agentId);
    if (!target) {
      return;
    }

    const targetMessage = target.messages.find((message) => message.id === messageId);
    if (!targetMessage) {
      return;
    }

    targetMessage.content = content;
    
    // 异步保存消息（防抖可以在 fsStorage 中实现）
    saveMessages(agentId, target.messages).catch(err => {
      console.error('[AgentStore] 保存消息失败:', err);
    });
  }

  function focusWindow(agentId: string): void {
    const target = windows.value.find((item) => item.id === agentId);
    if (!target) {
      return;
    }

    // 限制 z-index 不超过最大值，确保不会超过侧边栏和弹窗
    target.zIndex = Math.min(nextZIndex.value++, MAX_WINDOW_Z_INDEX);
    // 异步保存窗口配置
    saveWindowConfig(agentId, target).catch(err => {
      console.error('[AgentStore] 保存窗口配置失败:', err);
    });
  }

  function updateWindowPosition(agentId: string, position: WindowPosition): void {
    const target = windows.value.find((item) => item.id === agentId);
    if (!target) {
      return;
    }

    target.position = position;
    // 异步保存窗口配置
    saveWindowConfig(agentId, target).catch(err => {
      console.error('[AgentStore] 保存窗口配置失败:', err);
    });
  }

  function updateWindowName(agentId: string, name: string): void {
    const target = windows.value.find((item) => item.id === agentId);
    if (!target) {
      return;
    }

    target.name = name;
    // 异步保存窗口配置
    saveWindowConfig(agentId, target).catch(err => {
      console.error('[AgentStore] 保存窗口配置失败:', err);
    });
  }

  function removeAgent(agentId: string): void {
    windows.value = windows.value.filter((item) => item.id !== agentId);
    // 异步删除文件
    deleteWindowData(agentId).catch(err => {
      console.error('[AgentStore] 删除文件失败:', err);
    });
  }

  function updateCustomConfig(agentId: string, config: Partial<CustomConfig>): void {
    const target = windows.value.find((item) => item.id === agentId);
    if (!target) {
      return;
    }

    if (!target.customConfig) {
      target.customConfig = {
        baseUrl: "",
        apiKey: "",
        status: "pending",
      };
    }

    target.customConfig = {
      ...target.customConfig,
      ...config,
    };
    // 异步保存窗口配置
    saveWindowConfig(agentId, target).catch(err => {
      console.error('[AgentStore] 保存窗口配置失败:', err);
    });
  }

  function updateCustomConfigStatus(
    agentId: string,
    status: ConfigStatus,
    models?: string[]
  ): void {
    const target = windows.value.find((item) => item.id === agentId);
    if (!target || !target.customConfig) {
      return;
    }

    target.customConfig.status = status;
    target.customConfig.lastVerified = new Date().toISOString();

    if (models) {
      target.customConfig.availableModels = models;
    }

    // 异步保存窗口配置
    saveWindowConfig(agentId, target).catch(err => {
      console.error('[AgentStore] 保存窗口配置失败:', err);
    });
  }

  function markCustomConfigVerified(agentId: string, models: string[]): void {
    updateCustomConfigStatus(agentId, "verified", models);
  }

  function markCustomConfigFailed(agentId: string): void {
    updateCustomConfigStatus(agentId, "failed");
  }

  function markCustomConfigPending(agentId: string): void {
    updateCustomConfigStatus(agentId, "pending");
  }

  function clearCustomConfig(agentId: string): void {
    const target = windows.value.find((item) => item.id === agentId);
    if (!target) {
      return;
    }

    target.customConfig = null;
    // 异步保存窗口配置
    saveWindowConfig(agentId, target).catch(err => {
      console.error('[AgentStore] 保存窗口配置失败:', err);
    });
  }

  function updateWindowModelConfig(
    agentId: string,
    config: Partial<ModelConfig>
  ): void {
    const target = windows.value.find((item) => item.id === agentId);
    if (!target) {
      return;
    }

    target.modelConfig = {
      ...target.modelConfig,
      ...config,
    };
    // 异步保存窗口配置
    saveWindowConfig(agentId, target).catch(err => {
      console.error('[AgentStore] 保存窗口配置失败:', err);
    });
  }

  function getAgentConfig(
    agentId: string,
    globalConfig: ProviderConfig
  ): ResolvedAgentConfig {
    const target = windows.value.find((item) => item.id === agentId);
    if (!target) {
      return {
        baseUrl: globalConfig.baseUrl,
        apiKey: globalConfig.apiKey,
        model: globalConfig.defaultModel,
        provider: "openai",
        source: "global",
        status: globalConfig.status,
        lastVerified: globalConfig.lastVerified,
        availableModels: globalConfig.availableModels,
      };
    }

    // 如果有私有配置且 Base URL 已设置，使用私有配置
    if (target.customConfig && target.customConfig.baseUrl) {
      return {
        baseUrl: target.customConfig.baseUrl,
        apiKey: target.customConfig.apiKey,
        model: target.customConfig.model || target.customConfig.defaultModel || target.modelConfig.model,
        provider: target.customConfig.provider || target.modelConfig.provider,
        source: "custom",
        status: target.customConfig.status,
        lastVerified: target.customConfig.lastVerified,
        availableModels: target.customConfig.availableModels,
      };
    }

    // 特殊处理 Ollama
    if (target.modelConfig.provider === "ollama") {
      return {
        baseUrl: globalConfig.baseUrl || "http://localhost:11434",
        apiKey: globalConfig.apiKey || "",
        model: target.modelConfig.model || globalConfig.defaultModel,
        provider: "ollama",
        source: "global",
        status: globalConfig.status,
        lastVerified: globalConfig.lastVerified,
        availableModels: globalConfig.availableModels,
      };
    }

    // 使用全局配置，但使用窗口选择的模型
    return {
      baseUrl: globalConfig.baseUrl,
      apiKey: globalConfig.apiKey,
      model: target.modelConfig.model || globalConfig.defaultModel,
      provider: target.modelConfig.provider,
      source: "global",
      status: globalConfig.status,
      lastVerified: globalConfig.lastVerified,
      availableModels: globalConfig.availableModels,
    };
  }

  function hasCustomConfig(agentId: string): boolean {
    const target = windows.value.find((item) => item.id === agentId);
    return target?.customConfig?.baseUrl !== undefined && target.customConfig.baseUrl !== "";
  }

  function toggleSkill(agentId: string, skillId: string): void {
    const target = windows.value.find((item) => item.id === agentId);
    if (!target) return;

    const index = target.enabledSkills.indexOf(skillId);
    if (index === -1) {
      target.enabledSkills.push(skillId);
    } else {
      target.enabledSkills.splice(index, 1);
    }
    // 异步保存窗口配置
    saveWindowConfig(agentId, target).catch(err => {
      console.error('[AgentStore] 保存窗口配置失败:', err);
    });
  }

  function setEnabledSkills(agentId: string, skillIds: string[]): void {
    const target = windows.value.find((item) => item.id === agentId);
    if (!target) return;

    target.enabledSkills = skillIds;
    // 异步保存窗口配置
    saveWindowConfig(agentId, target).catch(err => {
      console.error('[AgentStore] 保存窗口配置失败:', err);
    });
  }

  function isSkillEnabled(agentId: string, skillId: string): boolean {
    const target = windows.value.find((item) => item.id === agentId);
    return target?.enabledSkills.includes(skillId) ?? false;
  }

  return {
    windows,
    isInitialized,
    addAgent,
    updateMessage,
    updateMessageContent,
    focusWindow,
    updateWindowPosition,
    updateWindowName,
    removeAgent,
    hydrateWindowLayout,
    updateCustomConfig,
    updateCustomConfigStatus,
    markCustomConfigVerified,
    markCustomConfigFailed,
    markCustomConfigPending,
    clearCustomConfig,
    updateWindowModelConfig,
    getAgentConfig,
    hasCustomConfig,
    toggleSkill,
    setEnabledSkills,
    isSkillEnabled,
  };
});
