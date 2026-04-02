# Tauri 2.0 桌面应用打包 - 快速开始指南

## ✅ 已完成配置

### 1. 项目结构
```
Multi-Agent-Orchestrator-MAO-/
├── src/                          # Vue 3 前端代码
│   ├── components/
│   │   └── TitleBar.vue          # 自定义标题栏（无边框窗口用）
│   └── App.vue                   # 已集成 Tauri 检测
├── src-tauri/                    # Tauri 后端代码
│   ├── src/
│   │   ├── main.rs               # Rust 入口
│   │   └── lib.rs                # Rust 库
│   ├── tauri.conf.json           # Tauri 配置
│   ├── Cargo.toml                # Rust 依赖
│   └── build.rs                  # 构建脚本
└── package.json                  # 已添加 Tauri 脚本
```

### 2. 关键配置

#### ✅ 无边框窗口
```json
{
  "app": {
    "windows": [{
      "decorations": false
    }]
  }
}
```

#### ✅ 最小尺寸 1000x800
```json
{
  "app": {
    "windows": [{
      "minWidth": 1000,
      "minHeight": 800
    }]
  }
}
```

#### ✅ 允许跨域 API 请求
```json
{
  "app": {
    "security": {
      "csp": "connect-src 'self' https://api.openai.com https://api.anthropic.com https://open.bigmodel.cn https://api.deepseek.com https://api.moonshot.cn http://localhost:*"
    }
  }
}
```

---

## 🚀 开始使用

### 步骤 1：安装系统依赖

#### Windows

1. **安装 Visual Studio Build Tools**
   - 下载地址：https://visualstudio.microsoft.com/visual-cpp-build-tools/
   - 选择 "C++ 生成工具"
   - 勾选 "MSVC" 和 "Windows 10/11 SDK"

2. **安装 Rust**
   ```powershell
   winget install Rustlang.Rust.MSVC
   ```
   或访问 https://rustup.rs/ 下载安装

3. **WebView2**（Windows 10/11 自带）
   - 如果没有，下载：https://developer.microsoft.com/en-us/microsoft-edge/webview2/

#### macOS

```bash
# 安装 Xcode Command Line Tools
xcode-select --install
```

#### Linux (Ubuntu/Debian)

```bash
sudo apt update
sudo apt install -y libwebkit2gtk-4.1-dev build-essential curl libssl-dev libgtk-3-dev libayatana-appindicator3-dev librsvg2-dev
```

### 步骤 2：安装 Node 依赖

```bash
npm install
```

### 步骤 3：开发模式运行

```bash
npm run tauri:dev
```

这会：
1. 启动 Vite 开发服务器（http://localhost:5173）
2. 打开 Tauri 桌面应用窗口
3. 支持热重载

### 步骤 4：构建生产版本

```bash
npm run tauri:build
```

构建产物位于：
```
src-tauri/target/release/bundle/
├── msi/MAO_1.0.0_x64.msi         # Windows MSI 安装包
├── nsis/MAO_1.0.0_x64-setup.exe  # Windows 安装程序
├── dmg/MAO_1.0.0_x64.dmg         # macOS DMG
└── deb/mao-app_1.0.0_amd64.deb   # Linux DEB 包
```

---

## 📝 可用命令

```bash
# 开发模式
npm run tauri:dev

# 构建生产版本
npm run tauri:build

# 生成应用图标（需要 1024x1024 PNG）
npm run tauri:icon path/to/icon.png

# 查看 Tauri 信息
npm run tauri info
```

---

## 🎨 自定义标题栏

由于启用了无边框模式，已为您创建了自定义标题栏组件 `TitleBar.vue`。

### 功能
- ✅ 窗口拖拽（`data-tauri-drag-region`）
- ✅ 最小化按钮
- ✅ 最大化/还原按钮
- ✅ 关闭按钮

### 使用方式

已在 `App.vue` 中自动集成：
```vue
<TitleBar v-if="isTauri" />
```

在浏览器中运行时不会显示，只在 Tauri 桌面应用中显示。

---

## 🔐 CSP 配置说明

### 已允许的 API 域名

| 服务商 | 域名 |
|--------|------|
| OpenAI | `https://api.openai.com` |
| Anthropic (Claude) | `https://api.anthropic.com` |
| 智谱 AI | `https://open.bigmodel.cn` |
| DeepSeek | `https://api.deepseek.com` |
| Moonshot | `https://api.moonshot.cn` |
| 本地开发 | `http://localhost:*` |

### 添加新的 API 域名

编辑 `src-tauri/tauri.conf.json`：
```json
{
  "app": {
    "security": {
      "csp": "connect-src 'self' https://your-new-api.com"
    }
  }
}
```

---

## 🐛 故障排查

### 问题 1：`tauri:dev` 命令报错

**错误：** `could not find `tauri` in ...`

**解决：**
```bash
npm install -D @tauri-apps/cli @tauri-apps/api
```

### 问题 2：Rust 编译错误

**错误：** `linker 'link.exe' not found`

**解决（Windows）：**
- 安装 Visual Studio Build Tools
- 确保勾选了 "C++ 生成工具"

### 问题 3：窗口无法拖拽

**检查：** TitleBar 组件是否有 `data-tauri-drag-region` 属性

### 问题 4：API 请求被阻止

**检查：** CSP 配置中是否包含 API 域名

### 问题 5：构建后窗口是白屏

**解决：**
1. 检查 `tauri.conf.json` 中的 `frontendDist` 路径
2. 确保已运行 `npm run build`
3. 查看开发者工具（Ctrl+Shift+I）

---

## 📦 分发应用

### Windows

1. **MSI 安装包**（推荐）
   - 位置：`src-tauri/target/release/bundle/msi/`
   - 适合企业分发

2. **NSIS 安装程序**
   - 位置：`src-tauri/target/release/bundle/nsis/`
   - 适合普通用户

### macOS

1. **DMG 镜像**
   - 位置：`src-tauri/target/release/bundle/dmg/`
   - 拖拽到 Applications 文件夹

2. **App Store**
   - 需要额外配置签名和证书

### Linux

1. **DEB 包**（Debian/Ubuntu）
   - 位置：`src-tauri/target/release/bundle/deb/`
   - 安装：`sudo dpkg -i mao-app_1.0.0_amd64.deb`

2. **AppImage**（需要额外配置）

---

## 🎯 下一步建议

1. **生成应用图标**
   ```bash
   npm run tauri:icon public/icon.png
   ```

2. **测试 API 连接**
   - 在桌面应用中打开 API 设置
   - 测试 OpenAI/Claude 连接

3. **自定义窗口样式**
   - 修改 `TitleBar.vue` 的样式
   - 添加主题切换功能

4. **添加系统托盘**
   - 参考 Tauri 托盘图标文档

5. **自动更新**
   - 配置 Tauri 自动更新功能

---

## 📚 参考资源

- [Tauri 2.0 官方文档](https://v2.tauri.app/)
- [Tauri API 参考](https://v2.tauri.app/api/)
- [Rust 编程语言](https://www.rust-lang.org/)
- [项目配置详细说明](./src-tauri/TAURI_CONFIG.md)

---

## ✨ 总结

您现在可以：

✅ 运行 `npm run tauri:dev` 启动开发环境  
✅ 运行 `npm run tauri:build` 构建生产版本  
✅ 在桌面应用中调用 OpenAI/Claude 等 API  
✅ 使用无边框窗口和自定义标题栏  
✅ 窗口最小尺寸限制为 1000x800  

祝您打包顺利！🚀
