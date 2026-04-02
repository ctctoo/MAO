import { invoke } from "@tauri-apps/api/core";

/**
 * 设置窗口装饰模式
 * @param decorations true = 系统标题栏，false = 无边框
 */
export async function setWindowDecorations(decorations: boolean): Promise<void> {
  try {
    await invoke("set_window_decorations", { decorations });
  } catch (error) {
    console.error("[Tauri API] 设置窗口装饰失败:", error);
    throw error;
  }
}
