# Dexie.js (IndexedDB) 集成说明

## 📦 安装

已安装 Dexie.js：
```bash
npm install dexie
```

---

## 🗄️ Schema 设计

### 数据库名称：`MAO_Database`

### 1. `windows` 表

存储所有 Agent 窗口的状态信息。

**字段说明：**
| 字段 | 类型 | 索引 | 说明 |
|------|------|------|------|
| `id` | string | ✅ 主键 | 窗口唯一标识 |
| `name` | string | ✅ | 窗口名称 |
| `x` | number | | 窗口 X 坐标 |
| `y` | number | | 窗口 Y 坐标 |
| `zIndex` | number | ✅ | 窗口层级 |
| `modelConfig` | object | | 模型配置（provider、model 等） |
| `customConfig` | object\|null | | 自定义 API 配置 |
| `enabledSkills` | string[] | | 启用的技能列表 |
| `createdAt` | number | ✅ | 创建时间戳 |
| `updatedAt` | number | ✅ | 更新时间戳 |

**索引：**
```typescript
windows: 'id, name, zIndex, createdAt, updatedAt'
```

### 2. `messages` 表

存储所有对话消息记录。

**字段说明：**
| 字段 | 类型 | 索引 | 说明 |
|------|------|------|------|
| `id` | string | | 消息唯一标识 |
| `windowId` | string | ✅ 外键 | 关联的窗口 ID |
| `role` | string | ✅ | 角色（user/assistant/system） |
| `content` | string | | 消息内容 |
| `createdAt` | string | ✅ | 创建时间（ISO 字符串） |

**索引：**
```typescript
messages: '++id, windowId, role, createdAt'
```

---

## 🔄 同步逻辑

### 自动持久化 Hook：`useAgentStoreSync`

**文件：** `src/composables/useAgentStoreSync.ts`

**功能：**
1. 监听 Pinia store 的 `windows` 数组变化
2. 自动将变更同步到 IndexedDB
3. 增量保存消息（只保存新消息）

**使用方式：**
```typescript
// 在 App.vue 中初始化
import { useAgentStoreSync } from './composables/useAgentStoreSync';

const agentStore = useAgentStore();
useAgentStoreSync(agentStore); // 自动监听并同步
```

**同步流程：**
```
Pinia Store 变更
    ↓
watch 监听
    ↓
转换为 DB Record
    ↓
IndexedDB 持久化
```

---

## 🚀 初始化流程

### 1. 应用启动时加载数据

**文件：** `src/App.vue`

```typescript
onMounted(async () => {
  // 从 IndexedDB 加载窗口数据
  await agentStore.hydrateWindowLayout();
});
```

### 2. `hydrateWindowLayout()` 方法

**优先级：**
1. **IndexedDB**（首选，性能好）
2. **localStorage**（向后兼容，旧数据迁移）

**代码流程：**
```typescript
async function hydrateWindowLayout(): Promise<void> {
  // 1. 尝试从 IndexedDB 加载
  const dbWindows = await loadWindowsFromDB();
  if (dbWindows.length > 0) {
    windows.value = dbWindows;
    return;
  }
  
  // 2. 回退到 localStorage（兼容旧版本）
  const localWindows = loadWindowsFromStorage();
  if (localWindows.length > 0) {
    windows.value = localWindows;
  }
}
```

---

## 📂 文件结构

```
src/
├── utils/
│   └── db.ts                    # Dexie 数据库定义和操作函数
├── composables/
│   └── useAgentStoreSync.ts     # Pinia 同步 Hook
├── stores/
│   └── agent.ts                 # 集成 IndexedDB 的 Agent Store
└── App.vue                      # 应用入口，初始化数据加载
```

---

## 🔧 API 使用

### 数据库操作函数

**导入：**
```typescript
import { 
  saveWindow,
  saveWindowsData,
  getAllWindows,
  deleteWindow,
  saveMessageData,
  getMessagesByWindow,
  clearAllData
} from './utils/db';
```

### 示例

#### 保存单个窗口
```typescript
await saveWindow({
  id: 'agent-123',
  name: '我的助手',
  x: 100,
  y: 200,
  zIndex: 10,
  modelConfig: { provider: 'ollama', model: 'llama3.1', ... },
  customConfig: null,
  enabledSkills: [],
  createdAt: Date.now(),
  updatedAt: Date.now(),
});
```

#### 获取所有窗口
```typescript
const windows = await getAllWindows();
```

#### 获取指定窗口的消息
```typescript
const messages = await getMessagesByWindow('agent-123');
```

#### 删除窗口（级联删除消息）
```typescript
await deleteWindow('agent-123');
```

#### 清空所有数据
```typescript
await clearAllData();
```

---

## 🎯 数据流

### 写入流程
```
用户操作（拖拽/发送消息/重命名）
    ↓
Pinia Store 更新
    ↓
watch 监听到变化
    ↓
转换为 WindowRecord/MessageRecord
    ↓
IndexedDB 保存
```

### 读取流程
```
应用启动
    ↓
调用 hydrateWindowLayout()
    ↓
从 IndexedDB 加载所有窗口
    ↓
加载每个窗口的消息
    ↓
恢复 Pinia Store 状态
    ↓
UI 渲染
```

---

## 🔍 调试

### 查看 IndexedDB 数据

**Chrome DevTools:**
1. 打开 DevTools (F12)
2. Application → IndexedDB → MAO_Database
3. 查看 `windows` 和 `messages` 表

**控制台命令:**
```javascript
// 在浏览器控制台执行
const db = await dexie.open('MAO_Database');
const windows = await db.table('windows').toArray();
console.log(windows);
```

### 日志输出

开启控制台查看同步日志：
- `[DB Sync] Windows synced to IndexedDB: 3`
- `[DB] Loaded 3 windows from IndexedDB`
- `[AgentStore] Loaded 3 windows from IndexedDB`

---

## ⚠️ 注意事项

### 1. 向后兼容
- 旧版本使用 localStorage 存储
- 新版本优先从 IndexedDB 加载
- 如果 IndexedDB 为空，回退到 localStorage

### 2. 性能优化
- 消息采用增量保存（只保存新消息）
- 使用 `bulkPut` 批量保存窗口
- 避免频繁的全量写入

### 3. 数据迁移
如需从 localStorage 迁移到 IndexedDB：
```typescript
// 临时脚本
import { loadWindowsFromStorage } from './stores/agent';
import { saveWindowsData } from './utils/db';

async function migrate() {
  const localWindows = loadWindowsFromStorage();
  if (localWindows.length > 0) {
    const records = localWindows.map(w => windowToRecord(w));
    await saveWindowsData(records);
    console.log('Migration complete:', records.length, 'windows');
  }
}
```

---

## 📊 优势对比

| 特性 | localStorage | IndexedDB (Dexie) |
|------|-------------|------------------|
| 存储容量 | ~5MB | ~50MB+ |
| 数据类型 | 仅字符串 | 任意对象 |
| 查询性能 | 慢（全表扫描） | 快（索引支持） |
| 异步操作 | ❌ 同步阻塞 | ✅ 异步非阻塞 |
| 事务支持 | ❌ | ✅ |
| 版本管理 | ❌ | ✅ |

---

## 🎉 总结

✅ **已完成：**
1. Dexie.js 安装和配置
2. Schema 设计（windows + messages 表）
3. Pinia 同步 Hook（自动持久化）
4. 应用启动数据加载
5. 向后兼容 localStorage

✅ **优势：**
- 更大的存储容量
- 更好的查询性能
- 异步操作不阻塞 UI
- 支持事务和版本管理
