/**
 * Normalize user input into an OpenAI-compatible API root.
 * For APIs that already have version in path (like /v4), return as-is.
 * For others, append /v1 to make it OpenAI-compatible.
 */
export function resolveOpenAiV1Base(input: string): string {
  const trimmed = input.trim().replace(/\/+$/, "");
  if (!trimmed) {
    return "";
  }

  try {
    const url = new URL(trimmed);
    const pathname = url.pathname;

    // Already ends with /v1
    if (pathname === "/v1" || pathname.toLowerCase() === "/v1/") {
      return trimmed;
    }

    // Has /v1/ in path - extract up to /v1
    const v1Index = pathname.toLowerCase().indexOf("/v1/");
    if (v1Index !== -1) {
      return `${url.origin}${pathname.substring(0, v1Index + 3)}`;
    }

    // Has other version pattern like /v2, /v3, /v4 - return as-is (keep the version)
    // This is important for providers like Zhipu (GLM) which use /v4
    if (/\/v\d+$/i.test(pathname)) {
      return trimmed;
    }

    // Default: append /v1 for OpenAI compatibility
    return `${trimmed}/v1`;
  } catch {
    // For non-URL strings
    if (/\/v\d+$/i.test(trimmed)) {
      return trimmed;
    }
    if (/\/v1$/i.test(trimmed)) {
      return trimmed;
    }
    return `${trimmed}/v1`;
  }
}

export function openAiModelsListUrl(v1Base: string): string {
  return `${v1Base}/models`;
}

export function parseOpenAiModelsJson(json: unknown): string[] {
  if (!json || typeof json !== "object") {
    return [];
  }
  const data = (json as { data?: unknown }).data;
  if (!Array.isArray(data)) {
    return [];
  }
  const ids: string[] = [];
  for (const item of data) {
    if (item && typeof item === "object" && "id" in item) {
      const id = (item as { id: unknown }).id;
      if (typeof id === "string" && id.length > 0) {
        ids.push(id);
      }
    }
  }
  return ids;
}

/** Ollama native `GET /api/tags` response */
export function parseOllamaTagsJson(json: unknown): string[] {
  if (!json || typeof json !== "object") {
    return [];
  }
  const models = (json as { models?: unknown }).models;
  if (!Array.isArray(models)) {
    return [];
  }
  const names: string[] = [];
  for (const item of models) {
    if (item && typeof item === "object" && "name" in item) {
      const name = (item as { name: unknown }).name;
      if (typeof name === "string" && name.length > 0) {
        names.push(name);
      }
    }
  }
  return names;
}

export function ollamaTagsUrlFromV1Base(v1Base: string): string {
  const u = new URL(v1Base);
  return `${u.origin}/api/tags`;
}
