import {
  ollamaTagsUrlFromV1Base,
  openAiModelsListUrl,
  parseOllamaTagsJson,
  parseOpenAiModelsJson,
  resolveOpenAiV1Base,
} from "./openAiCompat";

export interface FetchModelsListInput {
  baseUrl: string;
  apiKey: string;
  provider: string;
}

export interface FetchModelsListOk {
  models: string[];
  source: "openai-compatible" | "ollama-tags";
}

const PROBE_PATH = "/__mao_api_probe";

function headersToRecord(h: HeadersInit | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  new Headers(h ?? undefined).forEach((value, key) => {
    out[key] = value;
  });
  return out;
}

function buildAuthHeaders(provider: string, apiKey: string): HeadersInit {
  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  const key = apiKey.trim();
  if (provider === "claude") {
    if (key) {
      headers["x-api-key"] = key;
      headers["anthropic-version"] = "2023-06-01";
    }
  } else if (key) {
    headers.Authorization = `Bearer ${key}`;
  }
  return headers;
}

function requiresApiKey(provider: string): boolean {
  return provider === "openai" || provider === "claude";
}

async function fetchViaDevProxy(url: string, headers: HeadersInit): Promise<Response> {
  const r = await fetch(PROBE_PATH, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url, headers: headersToRecord(headers) }),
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

async function fetchWithDevFallback(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch (e) {
    if (import.meta.env.DEV && e instanceof TypeError) {
      return fetchViaDevProxy(url, init.headers ?? {});
    }
    throw e;
  }
}

function httpErrorMessage(status: number, bodySnippet: string): string {
  const hint = bodySnippet ? ` — ${bodySnippet}` : "";
  if (status === 401) {
    return `未授权（401）：请检查 API Key 是否正确${hint}`;
  }
  if (status === 403) {
    return `禁止访问（403）：密钥或权限不足${hint}`;
  }
  if (status === 404) {
    return `未找到接口（404）：请确认 Base URL 是否指向 OpenAI 兼容服务（通常需包含 /v1）${hint}`;
  }
  if (status === 429) {
    return `请求过于频繁（429），请稍后重试${hint}`;
  }
  return `请求失败（HTTP ${status}）${hint}`;
}

function shouldAttemptOllamaTags(provider: string, parsed: URL): boolean {
  return provider === "ollama" || parsed.port === "11434";
}

export async function fetchModelsList(input: FetchModelsListInput): Promise<FetchModelsListOk> {
  const raw = input.baseUrl.trim();
  if (!raw) {
    throw new Error("Base URL 不能为空");
  }

  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error("Base URL 格式不正确");
  }

  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error("Base URL 仅支持 http / https");
  }

  if (requiresApiKey(input.provider) && !input.apiKey.trim()) {
    throw new Error("当前供应商需要填写 API Key 后才能测试连接");
  }

  const v1Base = resolveOpenAiV1Base(raw);
  const headers = buildAuthHeaders(input.provider, input.apiKey);
  const modelsUrl = openAiModelsListUrl(v1Base);
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 25_000);

  try {
    const response = await fetchWithDevFallback(modelsUrl, {
      method: "GET",
      headers,
      signal: controller.signal,
    });

    const text = await response.text();
    let models: string[] = [];
    if (response.ok) {
      try {
        models = parseOpenAiModelsJson(JSON.parse(text) as unknown);
      } catch {
        models = [];
      }
    }

    if (models.length > 0) {
      return { models, source: "openai-compatible" };
    }

    if (shouldAttemptOllamaTags(input.provider, parsed)) {
      const tagsUrl = ollamaTagsUrlFromV1Base(v1Base);
      const tagsRes = await fetchWithDevFallback(tagsUrl, {
        method: "GET",
        headers: { Accept: "application/json" },
        signal: controller.signal,
      });
      const tagsText = await tagsRes.text();
      let tagModels: string[] = [];
      if (tagsRes.ok) {
        try {
          tagModels = parseOllamaTagsJson(JSON.parse(tagsText) as unknown);
        } catch {
          tagModels = [];
        }
      }

      if (tagModels.length > 0) {
        return { models: tagModels, source: "ollama-tags" };
      }

      if (!response.ok && !tagsRes.ok) {
        throw new Error(
          `无法连接 Ollama：/v1/models → ${httpErrorMessage(response.status, text.slice(0, 200))}；/api/tags → ${httpErrorMessage(tagsRes.status, tagsText.slice(0, 200))}`,
        );
      }
      if (!tagsRes.ok) {
        throw new Error(httpErrorMessage(tagsRes.status, tagsText.slice(0, 280)));
      }
      throw new Error("Ollama 已响应但未发现本地模型，请先执行 ollama pull <模型名>");
    }

    if (!response.ok) {
      throw new Error(httpErrorMessage(response.status, text.slice(0, 280)));
    }

    throw new Error("接口返回成功但未解析到任何模型（响应需为 OpenAI 兼容的 { data: [{ id }] } 结构）");
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new Error("请求超时，请检查网络或服务是否可达");
    }
    if (err instanceof TypeError) {
      throw new Error(
        import.meta.env.DEV
          ? "网络错误：直连失败且开发代理不可用"
          : "网络错误：可能是 CORS 限制（浏览器无法直连远程 API）。可改用本机服务（如 Ollama）、在开发环境使用 Vite 代理，或通过同源后端转发请求。",
      );
    }
    throw err;
  } finally {
    window.clearTimeout(timeoutId);
  }
}
