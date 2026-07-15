# CyberSec Daily - 网络安全资讯聚合站

一个自动化网络安全资讯聚合平台，每日定时从全球主流安全媒体收集文章，利用 AI 自动生成中文摘要、智能分类、威胁评估，并提供每日安全简报和态势雷达。

## 功能特性

- **自动收集** — 每日定时从 12+ 个 RSS 源（The Hacker News、BleepingComputer、Krebs on Security 等）自动抓取安全资讯
- **AI 智能分析** — 自动生成中文摘要、智能分类（漏洞披露/AI安全/威胁情报等）、威胁等级评估
- **每日安全简报** — AI 汇总当日所有文章，生成面向安全团队的高管级执行摘要和行动建议
- **文章深度分析** — 单篇文章 AI 深度简报，包含影响评估、CVSS 预估、受影响系统、关联 CVE、应对建议
- **安全态势雷达** — 实时威胁等级可视化仪表盘，含威胁分布、分类热力图、高危告警
- **来源管理** — 灵活增删 RSS 源，支持启用/禁用切换
- **本地持久化** — SQLite 数据库存储所有数据，隐私安全可控

## 技术栈

| 模块 | 技术 |
|------|------|
| 前端框架 | Next.js 16 (App Router) + React + TypeScript |
| 样式 | Tailwind CSS v4 + shadcn/ui |
| 数据库 | SQLite (better-sqlite3) |
| RSS 解析 | rss-parser |
| 定时任务 | node-cron |
| AI 服务 | OpenAI API (兼容 DeepSeek、通义千问等) |
| 图标 | lucide-react |

## 快速开始

### 环境要求

- Node.js 18+
- npm / yarn / pnpm

### 安装与运行

```bash
# 克隆项目
git clone https://github.com/你的用户名/cybersec-daily.git
cd cybersec-daily

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

打开 [http://localhost:3000](http://localhost:3000) 即可访问。

### 配置 AI 服务

1. 启动后进入左侧菜单的 **「系统设置」**
2. 填入你的 AI API Key（支持 OpenAI 及任何 OpenAI 兼容端点）
3. 可选调整 API 端点地址和模型名称
4. 点击保存

> 未配置 AI Key 时系统仍可正常运行，文章将使用原文截取内容作为摘要，分类默认为"未分类"。

## 使用说明

| 页面 | 功能 |
|------|------|
| **资讯首页** | 文章时间线浏览、分类筛选、全文搜索 |
| **每日简报** | 查看/生成 AI 每日安全简报，支持按日期切换历史简报 |
| **态势雷达** | 威胁等级可视化、分类热力图、高危威胁列表 |
| **数据面板** | 文章数量趋势、分类分布、来源 TOP 10 |
| **来源管理** | 增删改 RSS 订阅源、启用/禁用切换 |
| **系统设置** | AI API Key、API 端点、模型、定时任务配置 |

### 定时收集

系统默认每天早上 9:00（Asia/Shanghai 时区）自动触发收集任务。可在系统设置中修改 Cron 表达式或关闭自动收集。也可随时通过侧边栏的 **「立即收集」** 按钮手动触发。

## 项目结构

```
src/
├── app/
│   ├── page.tsx              # 首页：文章时间线
│   ├── articles/[id]/page.tsx # 文章详情 + 深度分析
│   ├── briefing/page.tsx     # 每日安全简报
│   ├── threat-radar/page.tsx # 安全态势雷达
│   ├── dashboard/page.tsx    # 数据面板
│   ├── sources/page.tsx      # 来源管理
│   ├── settings/page.tsx     # 系统设置
│   └── api/                  # API 路由
├── lib/
│   ├── db.ts                 # SQLite 数据库操作
│   ├── rss.ts                # RSS 解析器
│   ├── ai.ts                 # AI 分析服务
│   ├── collector.ts          # 收集引擎
│   └── cron.ts               # 定时任务
└── components/               # UI 组件
data/
└── cybersec.db               # SQLite 数据库（运行时生成）
```

## 部署

### 本地运行

```bash
npm run build
npm start
```

### Vercel 部署

推荐通过 [Vercel](https://vercel.com) 一键部署：

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/你的用户名/cybersec-daily)

> 注意：部署到 Vercel 时需将定时任务改用 Vercel Cron Jobs，SQLite 需替换为云数据库方案。

## License

MIT
