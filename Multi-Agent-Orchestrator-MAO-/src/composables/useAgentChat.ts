import { computed, ref, reactive, shallowRef } from "vue";
import { useAgentStore } from "../stores/agent";
import { useConfigStore } from "../stores/config";
import { useSettingsStore } from "../stores/settings";
import { resolveOpenAiV1Base } from "../utils/openAiCompat";

const PROBE_PATH = "/__mao_api_probe";

export interface ChatRequestPayload {
  message: string;
}

export interface UseAgentChatOptions {
  endpoint?: string;
  timeoutMs?: number;
  maxRetries?: number;
  retryDelayMs?: number;
}

export type ErrorCode = "timeout" | "unauthorized" | "network" | "unknown" | "abort" | "";

export interface StreamState {
  isStreaming: boolean;
  isRetrying: boolean;
  retryCount: number;
  maxRetries: number;
  errorCode: ErrorCode;
  errorMessage: string;
  isReconnecting: boolean;
  reconnectAttempt: number;
}

/**
 * Agent 聊天请求管理器
 * 
 * 功能特性：
 * - ✅ 并发控制：每个 agent 独立管理请求
 * - ✅ 流式读取：处理 SSE 数据流，支持不完整数据包
 * - ✅ 错误处理：401、网络中断等错误捕获
 * - ✅ 自动重试：网络抖动时自动重连（最多 3 次）
 * - ✅ 中止支持：AbortController 取消请求
 * - ✅ 并发安全：Map 存储 AbortController，互不干扰
 * - ✅ 内存优化：直接修改 Pinia Store，无需额外缓冲
 */
export function useAgentChat(agentId?: string, options: UseAgentChatOptions = {}) {
  const agentStore = useAgentStore();
  const configStore = useConfigStore();
  const settingsStore = useSettingsStore();

  const endpoint = options.endpoint ?? "/api/chat/stream";
  // 从设置 store 获取超时和重试配置
  const timeoutMs = computed(() => settingsStore.apiSettings.timeoutSeconds * 1000);
  const maxRetries = computed(() => settingsStore.apiSettings.maxRetries);
  const retryDelayMs = options.retryDelayMs ?? 1000;

  // 每个 agent 独立的请求状态（使用 shallowRef 避免深度监听）
  const streamStates = shallowRef(new Map<string, StreamState>());

  // 每个 agent 独立的 AbortController
  const abortControllers = shallowRef(new Map<string, AbortController>());

  // 重试定时器
  const retryTimers = shallowRef(new Map<string, ReturnType<typeof setTimeout>>());

  const endpointRef = ref(options.endpoint);

  /**
   * 获取或创建 agent 的流状态
   */
  function getStreamState(id: string): StreamState {
    const existing = streamStates.value.get(id);
    if (existing) {
      return existing;
    }

    const newState: StreamState = {
      isStreaming: false,
      isRetrying: false,
      retryCount: 0,
      maxRetries: maxRetries.value,
      errorCode: "",
      errorMessage: "",
      isReconnecting: false,
      reconnectAttempt: 0,
    };

    streamStates.value.set(id, newState);
    return newState;
  }

  /**
   * 更新状态并触发响应式更新
   */
  function updateStreamState(id: string, patch: Partial<StreamState>): void {
    const state = getStreamState(id);
    Object.assign(state, patch);
    
    // 触发 Map 的响应式更新
    streamStates.value = new Map(streamStates.value);
  }

  /**
   * 获取当前 agent 的状态（用于模板）
   */
  const currentState = computed(() => {
    if (!agentId) {
      return {
        isStreaming: false,
        isRetrying: false,
        retryCount: 0,
        maxRetries: 0,
        errorCode: "" as ErrorCode,
        errorMessage: "",
        isReconnecting: false,
        reconnectAttempt: 0,
      };
    }
    return getStreamState(agentId);
  });

  const targetAgent = computed(() => {
    if (!agentId) {
      return undefined;
    }
    return agentStore.windows.find((item) => item.id === agentId);
  });

  /**
   * 构建聊天接口 URL
   */
  function buildChatEndpoint(baseUrl: string, provider: string): string {
    const normalized = baseUrl.trim().replace(/\/+$/, "");
    if (!normalized) {
      return "";
    }

    if (normalized.endsWith("/chat/completions")) {
      return normalized;
    }

    try {
      const url = new URL(normalized);
      const pathname = url.pathname;

      const versionMatch = pathname.match(/(\/v\d+)/i);
      if (versionMatch) {
        const versionPath = versionMatch[1];
        const versionIndex = pathname.indexOf(versionPath);
        const basePath = pathname.substring(0, versionIndex + versionPath.length);
        return `${url.origin}${basePath}/chat/completions`;
      }

      return `${url.origin}/v1/chat/completions`;
    } catch {
      return normalized;
    }
  }

  /**
   * 通过 Vite 开发代理发送请求（绕过 CORS）
   */
  async function fetchViaDevProxy(url: string, init: RequestInit): Promise<Response> {
    const headers: Record<string, string> = {};
    if (init.headers) {
      const h = new Headers(init.headers);
      h.forEach((value, key) => {
        headers[key] = value;
      });
    }

    const r = await fetch(PROBE_PATH, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url, headers }),
    });

    const payload = (await r.json()) as {
      status?: number;
      statusText?: string;
      body?: string;
      error?: string;
    };

    if (!r.ok || payload.error) {
      throw new Error(payload.error ?? `开发代理请求失败（HTTP ${r.status}）`);
    }

    const status = payload.status ?? 502;
    const body = payload.body ?? "";
    return new Response(body, { status, statusText: payload.statusText ?? "" });
  }

  /**
   * 发送 fetch 请求（开发环境下自动使用代理绕过 CORS）
   */
  async function fetchWithProxy(url: string, init: RequestInit): Promise<Response> {
    // 检测是否在 Tauri 环境中
    const isTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

    // Tauri 环境没有 CORS 限制，直接 fetch
    if (isTauri) {
      return fetch(url, init);
    }

    // 浏览器开发环境下使用 Vite 代理
    if (import.meta.env.DEV) {
      try {
        return await fetchViaDevProxy(url, init);
      } catch (e) {
        console.warn("开发代理失败，尝试直连:", e);
        // 代理失败后回退到直连
      }
    }
    return fetch(url, init);
  }

  /**
   * 从 SSE 数据中提取内容
   * 支持处理不完整的数据包和多个 data: 行
   */
  function extractDeltaContent(data: string): string {
    try {
      const parsed = JSON.parse(data) as {
        choices?: Array<{
          delta?: { content?: string };
          message?: { content?: string };
        }>;
      };
      const choice = parsed.choices?.[0];
      return choice?.delta?.content ?? choice?.message?.content ?? "";
    } catch {
      // 如果不是 JSON，直接返回原始数据（某些模型可能返回纯文本）
      return data;
    }
  }

  /**
   * 清理重试定时器
   */
  function clearRetryTimer(id: string): void {
    const timer = retryTimers.value.get(id);
    if (timer) {
      clearTimeout(timer);
      retryTimers.value.delete(id);
    }
  }

  /**
   * 中止指定 agent 的请求
   */
  function abortRequest(id: string): void {
    // 清理定时器
    clearRetryTimer(id);
    
    // 中止请求
    const controller = abortControllers.value.get(id);
    if (controller) {
      controller.abort();
      abortControllers.value.delete(id);
    }
    
    // 更新状态
    updateStreamState(id, {
      isStreaming: false,
      isReconnecting: false,
      reconnectAttempt: 0,
    });
  }

  /**
   * 中止当前 agent 的请求
   */
  function abortCurrentRequest(): void {
    if (agentId) {
      abortRequest(agentId);
    }
  }

  /**
   * 重置错误状态
   */
  function resetError(id: string): void {
    updateStreamState(id, {
      errorCode: "",
      errorMessage: "",
      retryCount: 0,
      isRetrying: false,
      isReconnecting: false,
      reconnectAttempt: 0,
    });
  }

  /**
   * 流式读取响应（支持不完整数据包）
   * 
   * SSE 数据格式：
   * data: {"choices":[{"delta":{"content":"Hello"}}]}
   * data: {"choices":[{"delta":{"content":" World"}}]}
   * data: [DONE]
   * 
   * 处理逻辑：
   * 1. 使用缓冲区累积数据
   * 2. 按 \n 分割行
   * 3. 保留最后一行（可能不完整）
   * 4. 解析完整的 data: 行
   */
  async function readStream(
    response: Response,
    agentId: string,
    messageId: string,
    signal: AbortSignal
  ): Promise<void> {
    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    let accumulated = "";
    let buffer = "";

    try {
      while (!signal.aborted) {
        const { value, done } = await reader.read();
        if (done) {
          break;
        }

        // 解码字节流为文本
        const chunk = decoder.decode(value, { stream: true });
        
        // 累积到缓冲区
        buffer += chunk;

        // 按行分割（处理多个 data: 行）
        const lines = buffer.split("\n");
        
        // 保留最后一行（可能不完整）
        buffer = lines.pop() || "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;

          // 处理 data: 前缀
          let data = trimmed;
          if (trimmed.startsWith("data:")) {
            data = trimmed.replace(/^data:\s*/, "");
          }

          // 跳过结束标记
          if (data === "[DONE]" || data === '{"choices":[]}') {
            continue;
          }

          // 提取内容并更新
          const delta = extractDeltaContent(data);
          if (delta) {
            accumulated += delta;
            // 直接修改 Pinia Store，触发响应式更新
            agentStore.updateMessageContent(agentId, messageId, accumulated);
          }
        }
      }

      // 处理缓冲区剩余数据
      if (buffer.trim()) {
        const trimmed = buffer.trim();
        let data = trimmed;
        if (trimmed.startsWith("data:")) {
          data = trimmed.replace(/^data:\s*/, "");
        }
        if (data !== "[DONE]") {
          const delta = extractDeltaContent(data);
          if (delta) {
            accumulated += delta;
            agentStore.updateMessageContent(agentId, messageId, accumulated);
          }
        }
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        throw new Error("Request aborted");
      }
      throw error;
    } finally {
      reader.releaseLock();
    }
  }

  /**
   * 发送请求到 Agent（支持自动重试）
   * 
   * 重试逻辑：
   * - 网络错误（TypeError）：自动重试，最多 3 次
   * - 401 未授权：不重试，直接报错
   * - 超时：不重试，直接报错
   * - 用户取消：不重试
   */
  async function streamToAgent(
    targetAgentId: string,
    payload: ChatRequestPayload,
    isRetry: boolean = false
  ): Promise<void> {
    const targetWindow = agentStore.windows.find((item) => item.id === targetAgentId);
    if (!targetWindow) {
      throw new Error(`Agent window ${targetAgentId} not found`);
    }

    const state = getStreamState(targetAgentId);
    
    // 如果不是重试，初始化状态
    if (!isRetry) {
      // 如果已有请求在进行中，先中止
      if (state.isStreaming) {
        abortRequest(targetAgentId);
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      updateStreamState(targetAgentId, {
        isStreaming: true,
        errorCode: "",
        errorMessage: "",
        retryCount: 0,
        isReconnecting: false,
      });
    }

    const controller = new AbortController();
    abortControllers.value.set(targetAgentId, controller);

    const timer = globalThis.setTimeout(() => {
      controller.abort();
    }, timeoutMs.value);

    try {
      const globalConfig = configStore.providerConfigs[targetWindow.modelConfig.provider];
      const resolvedConfig = agentStore.getAgentConfig(targetAgentId, globalConfig || {
        baseUrl: "",
        apiKey: "",
        defaultModel: "",
        status: "pending",
      });

      const actualBaseUrl = resolvedConfig.baseUrl;
      const actualApiKey = resolvedConfig.apiKey;
      const actualModel = resolvedConfig.model;
      const actualProvider = resolvedConfig.provider;

      const requestUrl = endpointRef.value ?? buildChatEndpoint(actualBaseUrl || endpoint, actualProvider);

      if (!actualBaseUrl && !endpointRef.value) {
        updateStreamState(targetAgentId, {
          errorCode: "network",
          errorMessage: "未配置 Base URL，请先在 API 设置中填写",
          isStreaming: false,
        });
        return;
      }

      const historyMessages = targetWindow.messages.map((message) => ({
        role: message.role,
        content: message.content,
      }));

      const response = await fetchWithProxy(requestUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${actualApiKey}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: actualModel,
          messages: historyMessages,
          stream: true,
        }),
      });

      // 401 错误：不重试
      if (response.status === 401) {
        updateStreamState(targetAgentId, {
          errorCode: "unauthorized",
          errorMessage: "401 未授权：请检查 API Key 是否正确",
          isStreaming: false,
        });
        return;
      }

      // 其他错误：尝试重试
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errorText.slice(0, 200)}`);
      }

      if (!response.body) {
        updateStreamState(targetAgentId, {
          errorCode: "unknown",
          errorMessage: "当前环境不支持流式响应",
          isStreaming: false,
        });
        return;
      }

      // 创建 assistant 消息
      agentStore.updateMessage(targetAgentId, {
        role: "assistant",
        content: "",
      });

      const latestMessageList = agentStore.windows.find((item) => item.id === targetAgentId)?.messages ?? [];
      const latestMessage = latestMessageList[latestMessageList.length - 1];

      if (!latestMessage) {
        updateStreamState(targetAgentId, {
          errorCode: "unknown",
          errorMessage: "创建消息失败",
          isStreaming: false,
        });
        return;
      }

      // 流式读取
      await readStream(response, targetAgentId, latestMessage.id, controller.signal);

      // 成功完成
      updateStreamState(targetAgentId, {
        isStreaming: false,
        retryCount: 0,
      });

    } catch (error) {
      // 判断是否可以重试
      const canRetry = error instanceof TypeError; // 网络错误

      if (canRetry && state.retryCount < maxRetries.value) {
        // 自动重试逻辑
        const newRetryCount = state.retryCount + 1;

        updateStreamState(targetAgentId, {
          isReconnecting: true,
          reconnectAttempt: newRetryCount,
          retryCount: newRetryCount,
          errorMessage: `网络错误，正在重连... (${newRetryCount}/${maxRetries.value})`,
        });

        // 清理旧的控制器
        abortControllers.value.delete(targetAgentId);

        // 延迟重试（指数退避）
        const delay = retryDelayMs * Math.pow(2, newRetryCount - 1);
        const retryTimer = setTimeout(() => {
          updateStreamState(targetAgentId, { isReconnecting: false });
          streamToAgent(targetAgentId, payload, true);
        }, delay);

        retryTimers.value.set(targetAgentId, retryTimer);
        return;
      }

      // 无法重试或超过最大重试次数
      if (error instanceof DOMException && error.name === "AbortError") {
        updateStreamState(targetAgentId, {
          errorCode: "abort",
          errorMessage: "请求已取消",
          isStreaming: false,
        });
      } else if (error instanceof TypeError) {
        updateStreamState(targetAgentId, {
          errorCode: "network",
          errorMessage: `网络错误：${state.retryCount >= maxRetries.value ? '重试失败，请检查网络连接' : '请检查网络连接'}`,
          isStreaming: false,
        });
      } else {
        updateStreamState(targetAgentId, {
          errorCode: "unknown",
          errorMessage: error instanceof Error ? error.message : "未知错误",
          isStreaming: false,
        });
      }
    } finally {
      globalThis.clearTimeout(timer);
      abortControllers.value.delete(targetAgentId);
    }
  }

  /**
   * 发送消息
   */
  async function sendMessage(message: string): Promise<void> {
    if (!agentId) {
      throw new Error("sendMessage 需要传入 agentId");
    }

    if (!message.trim()) {
      return;
    }

    // 添加用户消息
    agentStore.updateMessage(agentId, {
      role: "user",
      content: message,
    });

    await streamToAgent(agentId, { message });
  }

  /**
   * 重试最后一次请求
   */
  async function retryLastRequest(): Promise<void> {
    if (!agentId) {
      throw new Error("retryLastRequest 需要传入 agentId");
    }

    const targetWindow = agentStore.windows.find((item) => item.id === agentId);
    if (!targetWindow || targetWindow.messages.length < 2) {
      updateStreamState(agentId, {
        errorCode: "unknown",
        errorMessage: "没有可重试的消息",
      });
      return;
    }

    // 获取最后一条用户消息
    const lastUserMessage = [...targetWindow.messages].reverse().find(m => m.role === "user");
    if (!lastUserMessage) {
      updateStreamState(agentId, {
        errorCode: "unknown",
        errorMessage: "没有找到用户消息",
      });
      return;
    }

    // 删除最后一条 assistant 消息（失败的）
    const lastAssistantMessage = targetWindow.messages[targetWindow.messages.length - 1];
    if (lastAssistantMessage?.role === "assistant") {
      targetWindow.messages.pop();
    }

    updateStreamState(agentId, {
      isRetrying: true,
      retryCount: 0,
    });

    try {
      await streamToAgent(agentId, { message: lastUserMessage.content });
    } finally {
      updateStreamState(agentId, { isRetrying: false });
    }
  }

  /**
   * 广播消息到所有 Agent（并发安全）
   * 每个窗口独立管理自己的请求，互不干扰
   */
  async function broadcastMessage(message: string): Promise<void> {
    if (!message.trim()) {
      return;
    }

    const openedAgents = [...agentStore.windows];
    
    // 并发执行，每个窗口独立处理
    await Promise.all(
      openedAgents.map(async (item) => {
        agentStore.updateMessage(item.id, {
          role: "user",
          content: message,
        });
        try {
          await streamToAgent(item.id, { message });
        } catch (error) {
          console.error(`Broadcast to ${item.id} failed:`, error);
        }
      })
    );
  }

  /**
   * 清除错误状态
   */
  function clearError(id?: string): void {
    const targetId = id || agentId;
    if (!targetId) return;
    resetError(targetId);
  }

  return {
    // 状态
    targetAgent,
    currentState,
    isStreaming: computed(() => currentState.value.isStreaming),
    isRetrying: computed(() => currentState.value.isRetrying),
    isReconnecting: computed(() => currentState.value.isReconnecting),
    reconnectAttempt: computed(() => currentState.value.reconnectAttempt),
    retryCount: computed(() => currentState.value.retryCount),
    errorCode: computed(() => currentState.value.errorCode),
    errorMessage: computed(() => currentState.value.errorMessage),

    // 方法
    sendMessage,
    streamToAgent,
    broadcastMessage,
    retryLastRequest,
    abortCurrentRequest,
    abortRequest,
    clearError,
    resetError: () => {
      if (agentId) resetError(agentId);
    },
  };
}
