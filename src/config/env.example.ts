/**
 * 环境变量配置说明
 *
 * 在项目根目录创建 .env.local 或 .env.development 文件，并添加以下配置：
 *
 * # 应用部署域名
 * VITE_DEPLOY_DOMAIN=http://localhost
 *
 * # API 基础地址
 * VITE_API_BASE_URL=http://localhost:8123/api
 *
 * # 静态预览地址，配置为同源路径才能使用可视化编辑，不配置则回落到 {VITE_API_BASE_URL}/static
 * VITE_STATIC_BASE_URL=/api/static
 *
 * 生产环境可以创建 .env.production 文件：
 *
 * # 生产环境配置示例
 * VITE_DEPLOY_DOMAIN=https://your-domain.com
 * VITE_API_BASE_URL=https://api.your-domain.com
 * VITE_STATIC_BASE_URL=/api/static
 */

export {}
