# CodeLoom Frontend

CodeLoom 是一个 AI 应用生成平台。用户通过与 AI 对话生成网站应用，实时预览效果，并管理自己的应用。

本仓库为前端工程，基于 Vue 3 + TypeScript + Ant Design Vue。

## 功能特性

### 用户功能

- 应用创建：输入提示词创建应用，自动进入对话生成流程
- AI 对话：SSE 流式接收 AI 回复，右侧实时预览生成结果
- 工作台：对话与预览双栏布局，支持查看生成代码
- 应用管理：查看、编辑、删除自己的应用，分页查询与名称搜索
- 应用部署：一键部署生成的网站并获得访问链接
- 精选应用：浏览平台精选作品
- 个人中心：修改昵称、简介、头像与密码

### 管理员功能

- 用户管理：分页查询用户，新增、编辑、删除
- 应用管理：查询、编辑、删除任意应用，设置精选与优先级
- 对话管理：查询应用的历史对话
- 生成事件管理：按轮次查看生成事件、工具调用与思考过程

## 页面结构

| 路由 | 页面 | 说明 |
| --- | --- | --- |
| `/` | 主页 | 提示词输入、我的应用、精选应用 |
| `/app/chat/:id` | 应用对话 | 对话 + 实时预览工作台 |
| `/app/edit/:id` | 编辑应用 | 用户可改名称，管理员可改封面与优先级 |
| `/user/login` | 登录 | |
| `/user/register` | 注册 | |
| `/user/profile` | 个人中心 | 需登录 |
| `/admin/userManage` | 用户管理 | 需管理员 |
| `/admin/appManage` | 应用管理 | 需管理员 |
| `/admin/chatManage` | 对话管理 | 需管理员 |
| `/admin/eventManage` | 生成事件 | 需管理员 |

## 技术栈

- Vue 3 + TypeScript
- Ant Design Vue
- Vue Router 4 + Pinia
- Vite
- Axios
- markdown-it（Markdown 渲染）
- ESLint + Prettier

## 项目结构

```
src/
├── api/                  # 接口定义（openapi2ts 生成 + manual 手写）
├── components/           # 公共组件（对话、UI、插画）
├── config/               # 环境变量封装
├── layouts/              # 布局
├── pages/                # 页面
│   ├── admin/            # 管理端页面
│   ├── app/              # 应用对话、编辑
│   └── user/             # 登录、注册、个人中心
├── router/               # 路由
├── stores/               # Pinia 状态
├── styles/               # 全局样式
└── utils/                # 工具函数
```

## 环境变量

在项目根目录的 `.env.development` / `.env.production` 中配置：

| 变量 | 说明 |
| --- | --- |
| `VITE_API_BASE_URL` | 后端接口地址，开发环境走 Vite 代理 `/api` |
| `VITE_STATIC_BASE_URL` | 生成产物预览地址，需与主站同源，可视化编辑才能注入脚本 |
| `VITE_DEPLOY_DOMAIN` | 生成应用的部署域名前缀，部署链接由 `{VITE_DEPLOY_DOMAIN}/{deployKey}` 拼出 |

开发环境通过 `vite.config.ts` 将 `/api` 代理到 `http://127.0.0.1:8123`。

`VITE_DEPLOY_DOMAIN` 不写死在 `.env.production` 里，构建时传入（生产环境填最终对外地址加 `/s`）：

```sh
VITE_DEPLOY_DOMAIN=https://your-domain.com/s npm run build
```

Windows PowerShell 先执行 `$env:VITE_DEPLOY_DOMAIN='https://your-domain.com/s'` 再 `npm run build`。

## 快速开始

需要 Node.js 20.19+ 或 22.12+。

```sh
npm install
npm run dev
```

其他命令：

```sh
npm run build      # 类型检查 + 生产构建
npm run lint       # ESLint
npm run openapi2ts # 根据后端 /api/v3/api-docs 重新生成接口代码
```

## 部署

前端是纯静态产物，不需要 Docker：需要 Node.js 20.19+ 或 22.12+ 与 Nginx，`npm ci` 后带 `VITE_DEPLOY_DOMAIN` 执行 `npm run build`，把 `dist/` 里的内容放到 Nginx 站点目录，Nginx 配置参考本仓库的 `nginx.conf`（反代 `/api`、SSE 不缓冲、`/s/` 生成产物），并按实际环境修改 `root`、`server_name` 与 `/s/` 的 `alias`。

后端（MySQL、Redis、后端服务）用后端仓库的 `deploy/docker-compose.yml` 启动，完整步骤见 `CodeLoom-backend/README.md` 的“部署”章节。

## 注意事项

- 需要先启动后端服务（默认 `http://127.0.0.1:8123`）
- 对话与构建状态通过 SSE 推送，部署时 Nginx 需关闭代理缓冲与压缩
- 预览 iframe 必须与主站同源，否则可视化编辑无法工作

## License

[MIT](LICENSE)
