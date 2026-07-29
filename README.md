# CyberSec Daily - 网络安全情报平台

一个自动化网络安全情报聚合平台，每日定时从全球 40+ 安全信息源收集文章，利用 AI 自动生成中文摘要、智能分类、威胁评估，并推送每日安全简报至钉钉群。支持面向非安全同事的通俗解读和角色订阅过滤。

## 功能特性

- **自动收集** — 每日定时从 40+ 个 RSS 源（FreeBuf、安全客、The Hacker News、BleepingComputer、CISA 等）自动抓取安全资讯
- **AI 智能分析** — 自动生成中文摘要、智能分类（漏洞披露/AI安全/威胁情报/政策法规等）、威胁等级评估
- **AI 通俗解读** — 每篇文章附带"说人话"版解释，非安全人员也能快速理解影响
- **角色订阅过滤** — 按用户角色（开发/全员/管理层/运维）自动过滤相关内容
- **每日安全简报** — AI 汇总当日所有文章，生成高管级执行摘要和行动建议
- **钉钉群推送** — 每日简报自动推送至钉钉群，支持 Markdown 格式
- **每周安全贴士** — 每周一自动推送安全小贴士，提升全员安全意识
- **文章深度分析** — 单篇文章 AI 深度简报，包含影响评估、CVSS 预估、受影响系统、关联 CVE
- **收藏夹** — 收藏重要文章，方便后续回顾
- **数据仪表盘** — 文章数量趋势、分类分布、来源 TOP 10 可视化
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
| AI 服务 | OpenAI 兼容 API (支持 DeepSeek、通义千问等) |
| 消息推送 | 钉钉机器人 Webhook |
| 图表可视化 | recharts |
| 图标 | lucide-react |

## 快速开始

### 环境要求

- Node.js 18+
- npm / yarn / pnpm

### 安装与运行

```bash
# 克隆项目
git clone https://github.com/liuye1312/cybersec-daily.git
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

### 配置钉钉推送

1. 在钉钉群中添加自定义机器人，获取 `access_token` 和 `secret`
2. 进入 **「系统设置」** → **「钉钉推送」**
3. 填入 Token 和 Secret，开启推送开关
4. 每日 9:30 自动推送简报，也可手动触发

## 使用说明

| 页面 | 功能 |
|------|------|
| **资讯首页** | 文章时间线浏览、分类筛选、全文搜索、角色过滤 |
| **每日简报** | 查看/生成 AI 每日安全简报，支持按日期切换历史简报 |
| **数据仪表盘** | 文章数量趋势、分类分布、来源 TOP 10 |
| **收藏夹** | 已收藏文章列表 |
| **来源管理** | 增删改 RSS 订阅源、启用/禁用切换 |
| **系统设置** | AI 配置、钉钉推送、定时任务、角色选择 |

### 定时任务

| 任务 | 时间 | 说明 |
|------|------|------|
| 自动收集 | 每天 09:00 | 从所有启用的 RSS 源抓取文章 |
| 简报推送 | 每天 09:30 | 生成并推送每日安全简报至钉钉 |
| 安全贴士 | 每周一 10:00 | 推送安全小贴士至钉钉群 |

时区：Asia/Shanghai，可在系统设置中修改 Cron 表达式。

## 项目结构

```
src/
├── app/
│   ├── page.tsx               # 首页：文章时间线 + 角色过滤
│   ├── articles/[id]/page.tsx # 文章详情 + 深度分析 + 通俗解读
│   ├── briefing/page.tsx      # 每日安全简报
│   ├── dashboard/page.tsx     # 数据仪表盘
│   ├── favorites/page.tsx     # 收藏夹
│   ├── sources/page.tsx       # 来源管理
│   ├── settings/page.tsx      # 系统设置 + 角色选择
│   └── api/                   # API 路由
├── lib/
│   ├── db.ts                  # SQLite 数据库操作
│   ├── collector.ts           # 收集引擎
│   ├── ai.ts                  # AI 分析服务
│   ├── cron.ts                # 定时任务
│   ├── notify.ts              # 钉钉推送
│   ├── briefing-image.ts      # 简报图片生成
│   ├── weekly-tips.ts         # 每周安全贴士数据
│   └── weekly-tip-scheduler.ts # 贴士推送调度
└── components/                # UI 组件
public/
└── landing.html               # 宣传页
data/
└── cybersec.db                # SQLite 数据库（运行时生成，已 gitignore）
```

## 部署

### 生产环境

```bash
npm run build
npx next start --hostname 0.0.0.0 --port 3001
```

> 必须指定 `--hostname 0.0.0.0` 才能允许内网其他机器访问。

### 宣传页

访问 `/landing.html` 可查看系统宣传页，方便分享给同事了解系统功能。

## 信息源覆盖

| 分类 | 来源 |
|------|------|
| 国内安全媒体 | FreeBuf、安全客、安全牛、嘶吼、安全内参、安全脉搏、跳跳糖、先知社区等 |
| 国内安全厂商 | 奇安信、深信服、绿盟、安恒、360、腾讯安全、阿里云安全、华为安全 |
| 国内漏洞通报 | CNVD、CNNVD |
| 国内政策法规 | 网信中国、公安部网安局 |
| 国际安全媒体 | The Hacker News、BleepingComputer、Krebs on Security、Schneier、Dark Reading 等 |
| 国际漏洞/研究 | CISA、NVD、Google Project Zero、OWASP、MITRE |
| AI 安全/泛科技 | 机器之心、量子位 |

## License

MIT
