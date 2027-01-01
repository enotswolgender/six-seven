# 67 · Alpha 0.3

A bilingual multiplayer arithmetic game for 1–8 players. Combine five cards into 67 using addition, subtraction, multiplication and exact division. Each intermediate result must be a nonnegative integer. The first correct submission wins the hand.

## Local development

Use Node.js 24. For shared storage, set DATABASE_URL to a dedicated PostgreSQL database with verified TLS. Run `npm ci`, `npm test` and `npm start`, then open http://localhost:6767. Regenerate the answer table with `node precompute.mjs` when changing arithmetic rules.

## 免费部署与反馈

在 Render 上使用 Node 24、Free、一个实例，构建命令 npm ci && npm test，启动命令 npm start。先关闭自动部署，单独设置 DATABASE_URL，禁止提交数据库凭据。旧版首次迁移需要确认无人在线。没有数据库时 Render 版会拒绝启动，本机可用内存试玩，内存模式不提供持久化审核。

运行 npm test 检查规则及反馈过滤。数据库上线后先在隔离环境验证迁移。后续发布前在同一数据库执行 SELECT reserve_idle_release()。只有返回 true 才可以立即触发部署。进行中的牌局及两分钟重连窗口会阻止预约。成功后五分钟内暂缓开新局，玩家仍可留在大厅。超时应重新预约。新旧版本必须兼容，禁止在窗口外强制更新。旧版客户端没有数据库支持，首次部署不享受这一保护。

举报内容作为不可信文本处理。game_reports 的原文和自愿附带的牌局信息仅供维护者及授权助手审核。30 天后在后续请求中清除原文与诊断字段。game_public_reports 只展示经审核的分类、编号、重写摘要与状态。不得公开原文、用户身份、网址、会话信息或未审核内容。无玩家端审核入口。游戏服务器不应记录提交正文。保持免费套餐，用量接近上限暂停扩展。
可选数据库测试：在独立测试环境安装 @electric-sql/pglite 后运行 node test-storage.mjs，仅使用临时数据库。
