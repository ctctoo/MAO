# Multi-Agent Orchestrator (MAO)

多智能体协作管理平台 - 基于 Tauri + Vue 3 的现代化桌面应用

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Vue](https://img.shields.io/badge/vue-3.5-green.svg)
![Tauri](https://img.shields.io/badge/tauri-2.0-blue.svg)
![TypeScript](https://img.shields.io/badge/typescript-6.0-blue.svg)

## ✨ 特性

- 🎨 **现代 UI 设计** - 采用 Material Design 3 规范，Figma 风格工作区
- 🪟 **多窗口管理** - 支持同时运行多个 Agent 窗口，独立配置
- 🔌 **多平台支持** - 支持 OpenAI、Claude、Ollama 等主流 LLM 平台
- ⚡ **技能系统** - 可扩展的技能中心，支持提示词增强和代码执行
- 💾 **本地存储** - 数据完全本地化，保护隐私安全
- 🎯 **智能路由** - 支持请求广播到多个 Agent
- 🌓 **主题切换** - 支持深色/浅色/自动主题模式
- 💫 **精致动效** - Google 风格水波纹效果，流畅的窗口过渡动画

## 🚀 快速开始

### 环境要求

- Node.js >= 18
- Rust >= 1.77 (用于 Tauri 开发)
- npm 或 yarn

### 安装依赖

```bash
npm install
```

### 开发模式

```bash
# 前端开发
npm run dev

# Tauri 开发（需要 Rust）
npm run tauri:dev
```

### 构建生产版本

```bash
# 前端构建
npm run build

# Tauri 构建（生成可执行文件）
npm run tauri:build
```

## 📁 项目结构

```
Multi-Agent-Orchestrator/
├── src/                      # 前端源代码
│   ├── components/           # Vue 组件
│   │   ├── ChatWindow.vue    # 聊天窗口组件
│   │   ├── Sidebar.vue       # 侧边栏导航
│   │   ├── ApiSettings.vue   # API 配置
│   │   └── ...
│   ├── composables/          # 组合式函数
│   ├── stores/              # Pinia 状态管理
│   ├── utils/               # 工具函数
│   └── main.ts              # 入口文件
├── src-tauri/               # Tauri 后端代码
│   ├── src/                 # Rust 源代码
│   └── tauri.conf.json      # Tauri 配置
├── public/                  # 静态资源
└── package.json             # 项目配置
```

## 🎯 主要功能

### 1. Agent 窗口管理
- 创建多个独立的 Agent 窗口
- 每个窗口可配置不同的 LLM 供应商
- 支持窗口拖拽、置顶、最小化
- 实时消息同步和广播

### 2. API 配置
- 支持全局和独立配置
- 自动识别 OpenAI 兼容接口
- 支持 Ollama 本地模型
- 连接测试和模型列表获取

### 3. 技能中心
- 提示词增强技能
- 代码执行技能
- 自定义技能扩展
- 按窗口启用/禁用

### 4. 全局设置
- 主题切换（深色/浅色/自动）
- 透明度调节
- 字体大小调整
- API 请求配置
- 数据导入导出

## 🛠️ 技术栈

- **前端框架**: Vue 3.5 + TypeScript
- **状态管理**: Pinia
- **构建工具**: Vite 8
- **桌面框架**: Tauri 2
- **样式方案**: Tailwind CSS 4 + MD3 主题
- **本地存储**: IndexedDB (Dexie) + 文件系统

## 📝 开发说明

### 添加新的 LLM 供应商

1. 在 `src/stores/config.ts` 中添加供应商配置
2. 在 `src/utils/openAiCompat.ts` 中添加适配逻辑
3. 更新 `src/components/ApiSettings.vue` 的供应商列表

### 开发新技能

1. 在 `public/skills/` 目录下创建技能 JSON 文件
2. 定义技能的触发条件和执行逻辑
3. 在技能中心启用即可

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📄 许可证

MIT License

## 📧 联系方式

如有问题或建议，请提交 Issue。

---

Made with ❤️ by Multi-Agent Orchestrator Team
