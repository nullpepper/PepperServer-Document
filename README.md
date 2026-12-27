# PepperCraft 玩家 Wiki

基于 [Lorely-Wiki](https://github.com/Null-K/Lorely-Wiki) 构建的 **PepperCraft** 服务器静态 Wiki（在线访问：[https://docs.pepper.ltd](https://docs.pepper.ltd)）。

## 目录结构

- `content/`：所有 Markdown 词条（按分类目录组织：`start` / `travel` / `economy` / `gameplay` / `social` / `reference`，以及 `about.md`）
- `src/config.js`：站点名称、强调色、服务器状态卡片、分类与「新手五步上手」清单配置
- `public/`：品牌图标（`favicon.svg`）、场景图（`scenes/`）、像素图标（`sprites/`）及 `CNAME`
- `docs/internal/`：内部设计稿（不随站点发布）

## 本地开发与构建

需要 Node.js 20.19+ 或 22.12+：

```bash
npm install
npm run dev      # 本地预览与热更新
npm run build    # 生成静态站点至 dist/（同步生成旧版 /<slug>.html 兼容页）
npm run preview  # 预览构建产物
npm test         # 运行内置测试
```
