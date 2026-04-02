import Dexie, { type Table } from 'dexie';

export interface WindowRecord {
  id: string;
  name: string;
  x: number;
  y: number;
  zIndex: number;
  modelConfig: {
    provider: string;
    model: string;
    temperature: number;
    maxTokens: number;
  };
  customConfig: {
    baseUrl: string;
    apiKey: string;
    provider?: string;
    model?: string;
    defaultModel?: string;
    lastVerified?: string;
    status: 'pending' | 'verified' | 'failed';
    availableModels?: string[];
  } | null;
  enabledSkills: string[];
  createdAt: number;
  updatedAt: number;
}

export interface MessageRecord {
  id: string;
  windowId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt: string;
}

export class MAODatabase extends Dexie {
  windows!: Table<WindowRecord, string>;
  messages!: Table<MessageRecord, string>;

  constructor() {
    super('MAO_Database');
    
    this.version(1).stores({
      windows: 'id, name, zIndex, createdAt, updatedAt',
      messages: '++id, windowId, role, createdAt'
    });
  }
}

export const db = new MAODatabase();

// 批量操作辅助函数
export async function saveWindow(windowData: WindowRecord): Promise<void> {
  await db.windows.put(windowData);
}

export async function saveWindowsData(windowsData: WindowRecord[]): Promise<void> {
  await db.windows.bulkPut(windowsData);
}

export async function getWindow(windowId: string): Promise<WindowRecord | undefined> {
  return await db.windows.get(windowId);
}

export async function getAllWindows(): Promise<WindowRecord[]> {
  return await db.windows.toArray();
}

export async function deleteWindow(windowId: string): Promise<void> {
  await db.windows.delete(windowId);
  // 级联删除相关消息
  await db.messages.where('windowId').equals(windowId).delete();
}

export async function saveMessageData(messageData: MessageRecord): Promise<void> {
  await db.messages.add(messageData);
}

export async function saveMessagesData(messagesData: MessageRecord[]): Promise<void> {
  await db.messages.bulkAdd(messagesData);
}

export async function getMessagesByWindow(windowId: string): Promise<MessageRecord[]> {
  return await db.messages.where('windowId').equals(windowId).sortBy('createdAt');
}

export async function clearAllData(): Promise<void> {
  await db.messages.clear();
  await db.windows.clear();
}
