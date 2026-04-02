import { watch, type Ref } from 'vue';
import { Store } from 'pinia';
import { saveWindowsData, saveMessageData, getAllWindows, getMessagesByWindow } from '../utils/db';
import type { WindowRecord, MessageRecord } from '../utils/db';
import type { AgentWindow, AgentMessage } from '../stores/agent';

/**
 * 将 AgentWindow 转换为 WindowRecord
 */
function windowToRecord(window: AgentWindow): WindowRecord {
  return {
    id: window.id,
    name: window.name,
    x: window.position.x,
    y: window.position.y,
    zIndex: window.zIndex,
    modelConfig: window.modelConfig,
    customConfig: window.customConfig,
    enabledSkills: window.enabledSkills,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

/**
 * 将 WindowRecord 转换为 AgentWindow
 */
function recordToWindow(record: WindowRecord, messages: MessageRecord[]): AgentWindow {
  return {
    id: record.id,
    name: record.name,
    position: { x: record.x, y: record.y },
    zIndex: record.zIndex,
    modelConfig: record.modelConfig,
    customConfig: record.customConfig,
    enabledSkills: record.enabledSkills,
    messages: messages.map(msg => ({
      id: msg.id,
      role: msg.role,
      content: msg.content,
      createdAt: msg.createdAt,
    })),
  };
}

/**
 * 将 AgentMessage 转换为 MessageRecord
 */
function messageToRecord(windowId: string, message: AgentMessage): MessageRecord {
  return {
    id: message.id,
    windowId,
    role: message.role,
    content: message.content,
    createdAt: message.createdAt,
  };
}

/**
 * 同步 Agent Store 到 IndexedDB
 */
export function useAgentStoreSync(store: Store<'agent', any, {}, {}>) {
  let isSyncing = false;

  // 监听 windows 数组变化
  watch(
    () => store.windows,
    async (windows: AgentWindow[]) => {
      if (isSyncing) return;
      
      try {
        isSyncing = true;
        const records = windows.map(windowToRecord);
        await saveWindowsData(records);
        console.log('[DB Sync] Windows synced to IndexedDB:', windows.length);
      } catch (error) {
        console.error('[DB Sync] Failed to sync windows:', error);
      } finally {
        isSyncing = false;
      }
    },
    { deep: true }
  );

  // 监听单个窗口的消息变化
  watch(
    () => store.windows.flatMap((w: AgentWindow) => w.messages),
    async () => {
      if (isSyncing) return;
      
      try {
        isSyncing = true;
        // 为每个窗口保存消息
        const promises = store.windows.map(async (window: AgentWindow) => {
          const messages = window.messages;
          // 获取已保存的消息 ID
          const savedMessages = await getMessagesByWindow(window.id);
          const savedIds = new Set(savedMessages.map(m => m.id));
          
          // 只保存新消息
          const newMessages = messages.filter((m: AgentMessage) => !savedIds.has(m.id));
          if (newMessages.length > 0) {
            const records = newMessages.map((m: AgentMessage) => messageToRecord(window.id, m));
            await saveMessageData(records[0]); // 逐个保存
          }
        });
        
        await Promise.all(promises);
      } catch (error) {
        console.error('[DB Sync] Failed to sync messages:', error);
      } finally {
        isSyncing = false;
      }
    },
    { deep: true }
  );

  return { isSyncing };
}

/**
 * 从 IndexedDB 加载窗口数据
 */
export async function loadWindowsFromDB(): Promise<AgentWindow[]> {
  try {
    const windowRecords = await getAllWindows();
    
    const windows = await Promise.all(
      windowRecords.map(async (record) => {
        const messages = await getMessagesByWindow(record.id);
        return recordToWindow(record, messages);
      })
    );
    
    console.log('[DB] Loaded', windows.length, 'windows from IndexedDB');
    return windows;
  } catch (error) {
    console.error('[DB] Failed to load windows:', error);
    return [];
  }
}

/**
 * 从 IndexedDB 加载单个窗口的消息
 */
export async function loadMessagesForWindow(windowId: string): Promise<AgentMessage[]> {
  try {
    const records = await getMessagesByWindow(windowId);
    return records.map(record => ({
      id: record.id,
      role: record.role,
      content: record.content,
      createdAt: record.createdAt,
    }));
  } catch (error) {
    console.error('[DB] Failed to load messages:', error);
    return [];
  }
}
