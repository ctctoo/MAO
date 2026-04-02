import { ref, onMounted, onUnmounted } from "vue";

type EventType = "config-updated" | "config-verified" | "config-failed";

interface ConfigEvent {
  type: EventType;
  provider?: string;
  status?: "verified" | "failed";
  message?: string;
}

const listeners = new Map<EventType, ((event: ConfigEvent) => void)[]>();

function on(eventType: EventType, callback: (event: ConfigEvent) => void): void {
  if (!listeners.has(eventType)) {
    listeners.set(eventType, []);
  }
  listeners.get(eventType)?.push(callback);
}

function off(eventType: EventType, callback: (event: ConfigEvent) => void): void {
  const callbacks = listeners.get(eventType);
  if (callbacks) {
    const index = callbacks.indexOf(callback);
    if (index !== -1) {
      callbacks.splice(index, 1);
    }
  }
}

function emit(eventType: EventType, payload: Partial<ConfigEvent> = {}): void {
  const callbacks = listeners.get(eventType);
  if (callbacks) {
    const event: ConfigEvent = {
      type: eventType,
      ...payload,
    };
    callbacks.forEach((callback) => callback(event));
  }
}

export function useGlobalBus() {
  const configStatus = ref<{
    [provider: string]: {
      status: "pending" | "verified" | "failed";
      lastVerified?: string;
    };
  }>({});

  const onConfigUpdated = (callback: (event: ConfigEvent) => void) => {
    on("config-updated", callback);
  };

  const onConfigVerified = (callback: (event: ConfigEvent) => void) => {
    on("config-verified", callback);
  };

  const onConfigFailed = (callback: (event: ConfigEvent) => void) => {
    on("config-failed", callback);
  };

  const emitConfigUpdated = (provider: string, status: "verified" | "failed") => {
    emit("config-updated", { provider, status });
  };

  const emitConfigVerified = (provider: string, modelsCount: number) => {
    emit("config-verified", {
      provider,
      status: "verified",
      message: `已验证 ${modelsCount} 个模型`,
    });
  };

  const emitConfigFailed = (provider: string, error: string) => {
    emit("config-failed", {
      provider,
      status: "failed",
      message: error,
    });
  };

  return {
    configStatus,
    onConfigUpdated,
    onConfigVerified,
    onConfigFailed,
    emitConfigUpdated,
    emitConfigVerified,
    emitConfigFailed,
  };
}

export { on, off, emit };
