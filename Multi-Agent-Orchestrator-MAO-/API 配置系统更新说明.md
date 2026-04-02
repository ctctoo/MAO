# API 配置系统更新说明

## 🎯 更新目标

实现完全动态的 API 配置系统，不再将供应商和模型写死在代码中，支持用户自由添加、编辑、删除任意 LLM 供应商。

---

## ✨ 新增功能

### 0. 窗口重命名功能

- **双击窗口标题** 或 **点击编辑按钮** 即可重命名
- **Enter 键** 保存，**Esc 键** 取消
- **失焦自动保存**
- 名称持久化存储到 localStorage

### 1. 供应商配置管理器 (`ProviderConfigManager.vue`)

全新的供应商管理界面，支持：

- **查看和管理所有供应商**
  - 内置供应商（OpenAI、Claude、Ollama）
  - 自定义供应商（用户动态添加）
  
- **添加新供应商**
  - Provider Key（唯一标识，如 `zhipu`, `deepseek`）
  - 显示名称（如 `智谱 AI`, `DeepSeek`）
  - 图标缩写（如 `ZP`, `DS`，可选）
  - Base URL（如 `https://open.bigmodel.cn/api/paas/v4`）
  - API Key
  - 默认模型
  - 预设模型列表（逗号分隔）

- **编辑现有供应商**
  - 修改所有配置信息
  - 支持修改 Provider Key（会自动迁移配置）

- **删除供应商**
  - 带确认对话框，防止误删
  - 删除后自动切换到其他可用供应商

### 2. API 设置增强 (`ApiSettings.vue`)

- **供应商选择网格**
  - 直观显示所有可用供应商
  - 一键切换当前使用的供应商
  
- **配置表单**
  - 显示当前选中的供应商信息
  - Base URL、API Key、默认模型配置
  
- **确认提交按钮**
  - 点击"确认保存配置"才会提交到 localStorage
  - 取消按钮可放弃修改
  
- **管理入口**
  - "⚙️ 管理供应商"按钮，打开供应商配置管理器

### 3. 窗口级配置增强 (`ChatWindowSettings.vue`)

每个 Agent 窗口现在支持：

- **独立选择供应商**
  - 下拉选择任意已配置的供应商
  - 自动加载该供应商的可用模型列表
  
- **独立选择模型**
  - 根据选中的供应商动态加载模型选项
  - 显示可用模型数量
  
- **私有 API 配置（可选）**
  - Base URL（留空则使用全局配置）
  - API Key（留空则使用全局配置）
  - 测试连接验证配置

### 4. ApiConfigForm 增强

- **供应商选择器** - 每个窗口可以独立选择供应商
- **动态联动** - 选择供应商后自动加载对应的 Base URL、API Key 和模型列表
- **实时预览** - 显示当前供应商的可用模型数量

### 5. Store 增强

#### `config.ts`
- 新增 `removeProvider()` 方法
- 公开 `providers` 的 setter，支持直接修改供应商列表

#### `agent.ts`
- 新增 `updateWindowModelConfig()` 方法
- `CustomConfig` 接口新增 `model` 字段
- `getAgentConfig()` 增强，支持窗口级供应商和模型选择
- `createDefaultModelConfig()` 增强，新创建的 Agent 自动使用全局选中的供应商

---

## 🔧 配置优先级

```
窗口私有配置（Base URL + API Key + Provider）
  ↓
窗口选择的供应商和模型（modelConfig）
  ↓
全局配置的 Base URL 和 API Key
  ↓
全局配置的默认模型
```

---

## 📖 使用指南

### 场景一：添加智谱 AI（GLM）

1. 点击侧边栏 **API 配置**
2. 点击 **⚙️ 管理供应商**
3. 点击 **+ 添加供应商**
4. 填写：
   - **Provider Key**: `zhipu`
   - **显示名称**: `智谱 AI`
   - **图标缩写**: `ZP`（可选，默认取 Key 前两位）
   - **Base URL**: `https://open.bigmodel.cn/api/paas/v4`
   - **API Key**: `your_api_key`
   - **默认模型**: `glm-4`
   - **预设模型列表**: `glm-4,glm-3-turbo,glm-4-flash`（逗号分隔）
5. 点击 **添加供应商**
6. 点击 **确认保存所有配置**

### 场景二：切换到 Ollama

1. 点击侧边栏 **API 配置**
2. 在供应商网格中点击 **Ollama**
3. Base URL 自动填充为 `http://localhost:11434/v1`
4. 点击 **测试连接** 验证配置
5. 点击 **确认保存配置**

现在创建的所有新 Agent 窗口都会默认使用 Ollama！

### 场景三：为不同 Agent 窗口配置不同供应商

1. 创建两个 Agent 窗口
2. 点击窗口 A 的设置按钮 ⚙️
   - 在配置表单中选择供应商：`智谱 AI`
   - 模型选择：`glm-4`
   - 点击 **验证并保存**
3. 点击窗口 B 的设置按钮 ⚙️
   - 在配置表单中选择供应商：`Ollama`
   - 模型选择：`llama3.1`
   - 点击 **验证并保存**

现在两个窗口可以同时使用不同的 LLM 服务！

### 场景四：修改现有供应商配置

1. 点击 **API 配置** → **⚙️ 管理供应商**
2. 找到要修改的供应商卡片
3. 点击 **编辑**
4. 修改配置（如更新 Base URL）
5. 点击 **保存修改**
6. 点击 **确认保存所有配置**

---

## 🎨 UI 改进

### 供应商选择网格
```
┌─────────────────────────────────────────────┐
│ 选择供应商           [⚙️ 管理供应商]         │
├─────────────┬─────────────┬─────────────────┤
│ [OA] OpenAI │ [CL] Claude │ [OL] Ollama     │
│  当前使用   │             │                 │
├─────────────┼─────────────┼─────────────────┤
│ [ZP] 智谱 AI │ [DS] DeepSeek│ [自定义...]    │
│             │             │                 │
└─────────────┴─────────────┴─────────────────┘
```

### 供应商管理界面
```
┌─────────────────────────────────────────────┐
│ 供应商配置管理                        ✕     │
├─────────────────────────────────────────────┤
│ 内置供应商                                  │
│ ┌──────────┐ ┌──────────┐ ┌──────────┐     │
│ │ [OA]     │ │ [CL]     │ │ [OL]     │     │
│ │ OpenAI   │ │ Claude   │ │ Ollama   │     │
│ │ 当前使用 │ │          │ │          │     │
│ │ [使用] [编辑] │ [使用] [编辑] │ [使用] [编辑] │     │
│ └──────────┘ └──────────┘ └──────────┘     │
├─────────────────────────────────────────────┤
│ 自定义供应商              [+ 添加供应商]    │
│ ┌──────────┐ ┌──────────┐                  │
│ │ [ZP]     │ │ [DS]     │                  │
│ │ 智谱 AI  │ │ DeepSeek │                  │
│ │ [使用] [编辑] [删除] │ [使用] [编辑] [删除] │      │
│ └──────────┘ └──────────┘                  │
├─────────────────────────────────────────────┤
│ 共 5 个供应商 · 2 个自定义                   │
│              [取消] [确认保存所有配置]       │
└─────────────────────────────────────────────┘
```

---

## 📝 配置示例

### 智谱 AI（GLM）
```json
{
  "key": "zhipu",
  "label": "智谱 AI",
  "icon": "ZP",
  "baseUrl": "https://open.bigmodel.cn/api/paas/v4",
  "apiKey": "your_api_key",
  "defaultModel": "glm-4",
  "models": ["glm-4", "glm-3-turbo", "glm-4-flash"]
}
```

### DeepSeek
```json
{
  "key": "deepseek",
  "label": "DeepSeek",
  "icon": "DS",
  "baseUrl": "https://api.deepseek.com/v1",
  "apiKey": "your_api_key",
  "defaultModel": "deepseek-chat",
  "models": ["deepseek-chat", "deepseek-coder"]
}
```

### Moonshot（月之暗面）
```json
{
  "key": "moonshot",
  "label": "Moonshot",
  "icon": "MS",
  "baseUrl": "https://api.moonshot.cn/v1",
  "apiKey": "your_api_key",
  "defaultModel": "moonshot-v1-8k",
  "models": ["moonshot-v1-8k", "moonshot-v1-32k"]
}
```

---

## 🔐 数据存储

所有配置保存在浏览器 `localStorage`：

- `mao-global-config`: 全局配置（供应商列表、配置、模型选项）
- `mao-agent-windows`: Agent 窗口配置（包括窗口级的供应商和模型选择）

---

## ⚠️ 注意事项

1. **Provider Key 唯一性**
   - 仅支持字母、数字、`-` 和 `_`
   - 不能与现有 Provider Key 重复

2. **Base URL 格式**
   - 必须包含版本路径（如 `/v1`, `/v4`）
   - 系统会自动识别并保留版本路径

3. **删除供应商影响**
   - 删除后，使用该供应商的 Agent 窗口会回退到全局配置
   - 建议先修改 Agent 窗口配置再删除供应商

4. **配置提交流程**
   - 修改后必须点击"确认保存配置"或"确认保存所有配置"
   - 直接关闭弹窗会放弃修改

---

## 🎉 优势

1. **完全动态** - 无需修改代码即可添加任意 LLM 供应商
2. **灵活配置** - 支持窗口级、全局级多层配置
3. **直观管理** - 可视化界面管理所有供应商
4. **安全确认** - 所有修改需确认提交，防止误操作
5. **向后兼容** - 保留原有的双层配置机制

---

## 📦 修改文件清单

- `src/stores/config.ts` - 新增 `removeProvider()` 方法
- `src/stores/agent.ts` - 新增 `updateWindowModelConfig()` 方法
- `src/components/ProviderConfigManager.vue` - 新增组件
- `src/components/ApiSettings.vue` - 重构，使用新的管理界面
- `src/components/ChatWindowSettings.vue` - 新增供应商和模型选择
- `src/utils/openAiCompat.ts` - 增强版本路径识别
- `src/composables/useAgentChat.ts` - 增强 API 端点构建

---

## 🚀 未来计划

- [ ] 支持导入/导出供应商配置
- [ ] 支持供应商配置分组
- [ ] 支持供应商健康检查（自动检测连通性）
- [ ] 支持供应商配额管理（Token 使用统计）
