# 桥牌学院 Bridge Academy (`bridge-pwa`)

面向完全零基础用户的中文定约桥牌（Contract Bridge）自学、专项训练、单机 AI 实战与复盘 PWA。纯前端本地运行，支持离线使用与 GitHub Pages 静态部署，不依赖任何后端服务器、数据库或付费 API。

## 本地启动命令

```bash
# 1. 安装依赖
npm install

# 2. 启动开发服务器（本地调试）
npm run dev

# 3. 生产构建（支持任意子路径）
npm run build

# 4. 本地预览生产包（含 PWA Service Worker）
npm run preview

# 5. 一键运行全套质检（类型检查 + 规则/内容单测 + 生产构建 + 烟雾验收）
bash scripts/check.sh
```

## 项目目录说明

```text
bridge-pwa/
├── index.html                   # 入口 HTML（含 iPhone safe-area 与 apple-touch-icon）
├── vite.config.ts               # Vite + vite-plugin-pwa（相对路径 ./ 与离线缓存）
├── vitest.config.ts             # Vitest 单元测试配置
├── public/
│   ├── favicon.svg
│   ├── 404.html                 # GitHub Pages 兜底跳转
│   └── icons/                   # 192x192 / 512x512 / 180x180 PNG 应用图标
├── src/
│   ├── engine/                  # 纯 TypeScript 桥牌规则引擎（与 UI 完全解耦）
│   │   ├── deck.ts              # 52 张牌组、可复现洗牌与唯一性校验
│   │   ├── deal.ts              # 四家发牌、16 副标准复式局况轮转
│   │   ├── hand.ts              # 手牌排序、HCP 高张点、牌型与均型判定
│   │   ├── auction.ts           # 合法叫牌递增顺序、X/XX 校验、流局与结束判定
│   │   ├── contract.ts          # 庄家、明手、首攻者与目标墩数判定
│   │   ├── trick.ts             # 必须跟牌、无将与有将（将吃/超将）赢墩判断
│   │   ├── play.ts              # 13 墩状态机、明手首攻后摊牌、快照恢复与悔牌
│   │   └── scoring.ts           # 复式单副计分（成局/满贯/超墩/宕墩/加倍/局况明细）
│   ├── ai/                      # 5 档公平 AI 与三级渐进提示（严禁偷看暗牌）
│   │   ├── visibleState.ts      # 架构层隔离：仅暴露当前位置合法可见信息
│   │   ├── biddingSystem.ts     # 统一自然叫牌体系（五张高花 + 12-14 均型 1NT）
│   │   ├── playStrategy.ts      # L1-L3 规则/记牌策略 + L4-L5 轻量受约束蒙特卡洛采样
│   │   └── hints.ts             # 一级关注点 / 二级判断依据 / 三级推荐操作
│   ├── storage/                 # IndexedDB（完整牌谱/断局快照）+ localStorage（进度/设置）
│   ├── data/
│   │   ├── glossary.ts          # 32 条中英文桥牌术语词典
│   │   ├── biddingSystemDoc.ts  # 自然叫牌入门体系完整说明
│   │   ├── tips.ts              # 桥牌技巧与新手避坑指南
│   │   ├── lessons/             # 6 大阶段共 26 节零基础到进阶课程
│   │   └── trainers/            # 36 道叫牌题、12 副做庄题、10 副防守题、4 副教学局
│   ├── components/              # 纸牌、手牌扇、合法叫牌板、叫牌表、互动教具、计分卡
│   └── pages/                   # 首页、课程、实战牌桌、三大训练、技巧词典、复盘、进度
├── scripts/check.sh             # 唯一确定性验收脚本
└── tests/                       # 规则引擎単测 + 全部教学/训练牌例校验 + 构建烟雾验收
```

## GitHub Pages 静态部署说明

本项目已使用 `HashRouter` 且在 `vite.config.ts` 默认采用相对路径 `base: process.env.VITE_BASE_PATH || './'`，无需为不同仓库名修改代码即可直接部署到 `https://<用户名>.github.io/<仓库名>/`：

1. 将本项目初始化并推送到 GitHub 仓库的 `main` 分支。
2. 构建产物并推送到 `gh-pages` 分支（或配置 GitHub Actions Pages Workflow）：
   ```bash
   VITE_BASE_PATH=./ npm run build
   # 将 dist/ 目录发布至 gh-pages 分支
   ```
3. 在 GitHub 仓库 **Settings → Pages** 中启用 Pages。刷新任何子路由（`#/courses/...`、`#/play` 等）均不会 404。

## PWA 安装与离线使用说明

首次通过 HTTPS（或本地 `localhost`）打开应用后，Service Worker 会自动预缓存核心静态资源与全部课程/AI/题库，缓存完成后即可断开网络离线学习与单机实战：

- **Windows（Chrome / Edge）**：访问网站后点击地址栏右侧的「安装桥牌学院」图标，即可作为独立桌面应用运行。
- **iPhone（Safari）**：使用 Safari 打开链接 → 点击底部「分享」图标 → 选择「添加到主屏幕」→ 点击「添加」，即可全屏启动并自动适配刘海/灵动岛与底部安全区。

## 当前 AI 能力与限制（如实说明）

- **公平原则**：所有 5 档 AI 均通过 `buildVisibleState()` 获取决策上下文，架构上无法读取其他玩家未摊开的暗牌；明手在首攻落地后才依法公开。
- **L1 入门陪练 – L3 中级**：基于统一的「五张高花 + 12–14 点均型 1NT」自然叫牌规则、基础首攻/二家低/三家高原则、已出牌张跟踪与缺门推断。
- **L4 高级（16 次采样） & L5 专家模拟（36 次采样）**：在可见信息与已暴露缺门约束下运行本地**轻量蒙特卡洛发牌采样 + 启发式落子评估**（单步控制在 250ms 内）。请知悉：这属于浏览器本地轻量推理模拟，**并非世界级双明手求解器或国家级专业引擎**，对复杂挤牌、深层防守信号及人工高阶约定叫尚有局限。

## 后续可扩展方向

- 已预留 `src/storage/multiplayer.ts` 接口，后续可接入 WebSocket/联机房间与多人 IMP / MP 复式赛制计分。
- 可扩展可选叫牌体系切换（如 15–17 强无将 + 斯台曼/转移叫/黑木问 A）。
- 可选引入 WebAssembly 双明手分析器（DDS）用于赛后复盘精确最佳墩数对比。
