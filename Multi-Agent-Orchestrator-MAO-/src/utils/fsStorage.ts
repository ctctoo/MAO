/**
 * Tauri 原生文件存储服务
 * 
 * 功能：
 * - 在用户文档目录下创建 MAO_Data 文件夹
 * - 自动识别不同系统的应用数据路径
 * - 以 JSON 格式保存 Agent 配置和消息
 * - 支持数据的读取、写入、删除
 */

import { BaseDirectory, mkdir, readFile, writeFile, exists, readDir, remove } from '@tauri-apps/plugin-fs';
import { appDataDir, documentDir } from '@tauri-apps/api/path';
import type { AgentWindow } from '../stores/agent';

// 数据根目录名称
const DATA_DIR_NAME = 'MAO_Data';

// 子目录
const WINDOWS_DIR = 'windows';
const MESSAGES_DIR = 'messages';
const CONFIG_DIR = 'config';

/**
 * 获取数据根目录路径
 */
export async function getDataDir(): Promise<string> {
  try {
    // 优先使用文档目录（用户友好）
    const docDir = await documentDir();
    return `${docDir}${DATA_DIR_NAME}`;
  } catch (error) {
    // 回退到应用数据目录
    const appDir = await appDataDir();
    return `${appDir}${DATA_DIR_NAME}`;
  }
}

/**
 * 初始化数据目录结构
 */
export async function initDataDirs(): Promise<void> {
  const dataDir = await getDataDir();
  
  try {
    // 检查数据目录是否存在
    const dataDirExists = await exists(dataDir);
    if (!dataDirExists) {
      await mkdir(dataDir, { recursive: true });
    }

    // 创建子目录
    await mkdir(`${dataDir}/${WINDOWS_DIR}`, { recursive: true });
    await mkdir(`${dataDir}/${MESSAGES_DIR}`, { recursive: true });
    await mkdir(`${dataDir}/${CONFIG_DIR}`, { recursive: true });

    console.log('[FS] 数据目录初始化完成:', dataDir);
  } catch (error) {
    console.error('[FS] 数据目录初始化失败:', error);
    throw error;
  }
}

/**
 * 保存 Agent 窗口配置
 */
export async function saveWindowConfig(windowId: string, config: unknown): Promise<void> {
  const dataDir = await getDataDir();
  const filePath = `${dataDir}/${WINDOWS_DIR}/${windowId}.json`;
  
  try {
    const encoder = new TextEncoder();
    await writeFile(filePath, encoder.encode(JSON.stringify(config, null, 2)));
    console.log('[FS] 窗口配置已保存:', windowId);
  } catch (error) {
    console.error('[FS] 保存窗口配置失败:', error);
    throw error;
  }
}

/**
 * 读取 Agent 窗口配置
 */
export async function loadWindowConfig(windowId: string): Promise<unknown | null> {
  const dataDir = await getDataDir();
  const filePath = `${dataDir}/${WINDOWS_DIR}/${windowId}.json`;
  
  try {
    const fileExists = await exists(filePath);
    if (!fileExists) {
      return null;
    }

    const content = await readFile(filePath);
    const decoder = new TextDecoder('utf-8');
    const json = JSON.parse(decoder.decode(content));
    
    return json;
  } catch (error) {
    console.error('[FS] 读取窗口配置失败:', error);
    return null;
  }
}

/**
 * 保存消息到文件
 */
export async function saveMessages(windowId: string, messages: unknown[]): Promise<void> {
  const dataDir = await getDataDir();
  const filePath = `${dataDir}/${MESSAGES_DIR}/${windowId}.json`;
  
  try {
    const encoder = new TextEncoder();
    await writeFile(filePath, encoder.encode(JSON.stringify(messages, null, 2)));
    console.log('[FS] 消息已保存:', windowId, messages.length, '条');
  } catch (error) {
    console.error('[FS] 保存消息失败:', error);
    throw error;
  }
}

/**
 * 读取消息
 */
export async function loadMessages(windowId: string): Promise<unknown[]> {
  const dataDir = await getDataDir();
  const filePath = `${dataDir}/${MESSAGES_DIR}/${windowId}.json`;
  
  try {
    const fileExists = await exists(filePath);
    if (!fileExists) {
      return [];
    }

    const content = await readFile(filePath);
    const decoder = new TextDecoder('utf-8');
    const json = JSON.parse(decoder.decode(content));
    
    return Array.isArray(json) ? json : [];
  } catch (error) {
    console.error('[FS] 读取消息失败:', error);
    return [];
  }
}

/**
 * 获取所有保存的窗口 ID
 */
export async function getAllWindowIds(): Promise<string[]> {
  const dataDir = await getDataDir();
  const windowsDir = `${dataDir}/${WINDOWS_DIR}`;
  
  try {
    const dirExists = await exists(windowsDir);
    if (!dirExists) {
      return [];
    }

    const entries = await readDir(windowsDir);
    return entries
      .filter(entry => entry.name.endsWith('.json'))
      .map(entry => entry.name.replace('.json', ''));
  } catch (error) {
    console.error('[FS] 获取窗口列表失败:', error);
    return [];
  }
}

/**
 * 删除窗口配置和消息
 */
export async function deleteWindowData(windowId: string): Promise<void> {
  const dataDir = await getDataDir();
  
  try {
    const windowFile = `${dataDir}/${WINDOWS_DIR}/${windowId}.json`;
    const messagesFile = `${dataDir}/${MESSAGES_DIR}/${windowId}.json`;

    const windowExists = await exists(windowFile);
    if (windowExists) {
      await remove(windowFile);
    }

    const messagesExists = await exists(messagesFile);
    if (messagesExists) {
      await remove(messagesFile);
    }

    console.log('[FS] 窗口数据已删除:', windowId);
  } catch (error) {
    console.error('[FS] 删除窗口数据失败:', error);
    throw error;
  }
}

/**
 * 保存全局配置
 */
export async function saveGlobalConfig(config: unknown): Promise<void> {
  const dataDir = await getDataDir();
  const filePath = `${dataDir}/${CONFIG_DIR}/global.json`;
  
  try {
    const encoder = new TextEncoder();
    await writeFile(filePath, encoder.encode(JSON.stringify(config, null, 2)));
    console.log('[FS] 全局配置已保存');
  } catch (error) {
    console.error('[FS] 保存全局配置失败:', error);
    throw error;
  }
}

/**
 * 读取全局配置
 */
export async function loadGlobalConfig(): Promise<unknown | null> {
  const dataDir = await getDataDir();
  const filePath = `${dataDir}/${CONFIG_DIR}/global.json`;
  
  try {
    const fileExists = await exists(filePath);
    if (!fileExists) {
      return null;
    }

    const content = await readFile(filePath);
    const decoder = new TextDecoder('utf-8');
    const json = JSON.parse(decoder.decode(content));
    
    return json;
  } catch (error) {
    console.error('[FS] 读取全局配置失败:', error);
    return null;
  }
}

/**
 * 批量保存所有窗口数据
 */
export async function saveAllWindows(windows: AgentWindow[]): Promise<void> {
  const promises = windows.map(async (win) => {
    if (win.id) {
      await saveWindowConfig(win.id, win);
    }
  });
  
  await Promise.all(promises);
  console.log('[FS] 所有窗口数据已保存');
}

/**
 * 批量加载所有窗口数据
 */
export async function loadAllWindows(): Promise<unknown[]> {
  const windowIds = await getAllWindowIds();
  const windows = await Promise.all(
    windowIds.map(async (id) => {
      const config = await loadWindowConfig(id);
      if (config) {
        const messages = await loadMessages(id);
        return { ...config, messages };
      }
      return null;
    })
  );
  
  return windows.filter(Boolean);
}

/**
 * 获取数据目录的完整路径（用于调试）
 */
export async function getDataDirPath(): Promise<string> {
  return await getDataDir();
}
