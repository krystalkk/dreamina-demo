# Dreamina Demo

一个即梦风格的可视化 Agent demo：从 `skill 市场` 打开任务图，上传图片对象，修改动作、约束、目标和 skill 节点，然后调用 Seedream 生成电商海报。

## 项目简介

很多图像生成工作流只规范了“上传哪些图片”，但没有规范“用户到底想让模型怎么理解这些图片、如何处理它们、什么结果才算成功”。这会让 prompt 变得难复用、难调试，也很难沉淀成稳定的业务能力。

这个 demo 尝试把一次图像生成任务拆成可编辑的任务图：对象、关系、动作、约束、目标、结果和 skill 都是独立节点。用户可以像编辑思维导图一样调整任务细节；当一次结果满意后，也可以把这张任务图保存成自己的 skill，下次只替换图片对象就能复用。

目前 demo 聚焦电商海报场景，内置了商品主体替换、商品卖点视觉强化、商品场景化海报生成三个官方 skill。目标是验证一种更结构化的 Agent 创作方式：既保留自然语言 prompt 的灵活性，又让高频任务可以被复用、被优化、被持续训练。

## 快速本地启动

### 1. 准备 Node.js

建议使用 Node.js 20 或更高版本。

```sh
node -v
npm -v
```

如果电脑没有 Node.js，先安装：https://nodejs.org

### 2. 下载项目

```sh
git clone https://github.com/krystalkk/dreamina-demo.git
cd dreamina-demo
```

### 3. 安装依赖

```sh
npm install
```

### 4. 放入 Seedream API Key

先复制一份环境变量文件：

```sh
cp .env.example .env
```

然后打开 `.env`：

```sh
open -e .env
```

如果不用 macOS，也可以直接用 VS Code 或任意文本编辑器打开项目根目录下的 `.env` 文件。

把里面改成下面这样：

```sh
ARK_API_KEY="把你的 Ark API Key 粘贴到这里"
SEEDREAM_MODEL_ID="doubao-seedream-5-0-lite-260128"
PORT=8787
```

例如 key 是 `ark-xxxx`，就写成：

```sh
ARK_API_KEY="ark-xxxx"
SEEDREAM_MODEL_ID="doubao-seedream-5-0-lite-260128"
PORT=8787
```

保存 `.env` 文件。这个文件只放在你的电脑里，不会被提交到 GitHub。

### 5. 启动 demo

```sh
npm run dev
```

终端会同时启动前端和后端。看到类似下面的地址后，用浏览器打开：

```txt
http://127.0.0.1:5173
```

如果 `5173` 被占用，Vite 会自动给一个新地址，比如 `http://127.0.0.1:5174`，打开终端里显示的那个地址即可。

### 6. 开始使用

1. 在首页选择一个官方 skill。
2. 进入任务图工作台。
3. 点击左侧对象节点，例如 `商品主图`、`基础海报`、`替换商品`。
4. 在右侧点击 `上传对象图片`。
5. 修改动作、约束、目标或 skill 节点里的文字。
6. 点击右上角 `开始生成`。
7. 生成结果会显示在 `生成结果` 节点和右侧 `最近结果` 中。

## 如果只想运行打包版

```sh
npm run build
npm run start --workspace server
```

然后打开：

```txt
http://127.0.0.1:8787
```

## 怎么确认 key 能不能用

可以先跑一个 Seedream 探测脚本：

```sh
ARK_API_KEY="你的 Ark API Key" node scripts/seedream-probe.mjs
```

多图输入探测：

```sh
ARK_API_KEY="你的 Ark API Key" node scripts/seedream-probe.mjs --mode multi
```

探测结果会保存到：

```txt
outputs/seedream-probe/
```

## 可能的问题

### 点击开始生成后提示缺少 ARK_API_KEY

说明 `.env` 没有配置好。确认项目根目录下有 `.env` 文件，并且内容类似：

```sh
ARK_API_KEY="ark-xxxx"
SEEDREAM_MODEL_ID="doubao-seedream-5-0-lite-260128"
PORT=8787
```

改完 `.env` 后，需要停止并重新运行：

```sh
npm run dev
```

### 页面打开了，但生成失败

先检查这几件事：

- API Key 是否粘贴完整。
- Ark 账户是否还有额度。
- 图片是否过大。
- 电脑网络是否能访问火山方舟接口。

### 后端地址是什么

开发模式下：

- 页面地址：`http://127.0.0.1:5173`
- 后端地址：`http://127.0.0.1:8787`
- 健康检查：`http://127.0.0.1:8787/api/health`

正常情况下你只需要打开页面地址，不需要手动访问后端地址。

## 这个 demo 有什么

- `skill 市场`：内置电商海报场景的官方 skill。
- `任务图工作台`：可编辑思维导图。
- `节点编辑`：修改对象、动作、约束、目标、skill、结果节点。
- `连接工具`：添加对象关系、约束箭头、执行流、参考关系。
- `图片上传`：对象节点可以上传本地图片。
- `Seedream 生成`：后端把任务图编译成 prompt，并调用 Seedream API。
- `保存 skill`：把当前任务图保存到浏览器本地。

## 内置官方 skill

- 商品海报主体替换
- 商品卖点视觉强化
- 商品场景化海报生成

## 项目结构

```txt
.
├── client/                 # React 前端
├── server/                 # Express 后端
├── scripts/                # Seedream API 探测脚本
├── .env.example            # 环境变量模板
├── package.json            # 根 workspace 脚本
└── README.md
```
