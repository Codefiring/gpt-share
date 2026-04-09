# GPT Share

一个受 CherryTree 启发的树状 Markdown 发布站点，用来整理和分享 ChatGPT 回答。  
左侧展示节点树，右侧渲染 Markdown 内容，同时提供后台登录与内容管理能力。

## 功能概览

- 树状内容结构，支持文件夹节点与文章节点
- 公共阅读页，只展示已发布内容
- 管理后台，可登录后管理节点与排序
- 使用 Prisma + SQLite 持久化数据
- 首次启动时会自动写入一组示例内容

## 技术栈

- Next.js 16
- React 19
- TypeScript
- Prisma
- SQLite

## 本地开发

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量

复制示例配置：

```bash
cp .env.example .env
```

然后在 `.env` 中设置以下变量：

```env
ADMIN_USERNAME=admin
ADMIN_PASSWORD=your-password
DATABASE_URL="file:./prisma/dev.db"
```

### 3. 初始化数据库

```bash
npm run db:push
npm run prisma:generate
```

### 4. 启动开发服务

```bash
npm run dev
```

启动后可访问：

- 公共站点：`http://localhost:3000`
- 管理后台：`http://localhost:3000/admin`

## 常用命令

```bash
npm run dev              # 启动开发环境
npm run build            # 构建生产版本
npm run start            # 启动生产服务
npm run lint             # 运行 ESLint
npm run db:push          # 同步 Prisma schema 到数据库
npm run prisma:generate  # 生成 Prisma Client
```

## 项目结构

```text
app/         Next.js 路由、页面与 API
components/  可复用界面组件
lib/         认证、Prisma、Markdown、内容处理等通用逻辑
prisma/      Prisma schema 与本地 SQLite 数据库
public/      静态资源
```

## 路由说明

- `/`：首页，自动跳转到默认公开节点
- `/n/[...slug]`：公开内容页
- `/admin`：后台管理页
- `/admin/login`：后台登录页

## 开发说明

- 公开页面只展示 `isPublished = true` 的节点
- 文件夹节点用于组织结构，不直接渲染 Markdown
- 内容数据模型定义在 `prisma/schema.prisma`
- 代码规范通过 `eslint.config.mjs` 管理

## 后续建议

当前仓库还没有测试套件。提交前至少执行：

```bash
npm run lint
npm run build
```
