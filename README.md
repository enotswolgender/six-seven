# 67 · Alpha 0.2

A bilingual multiplayer arithmetic game for 1–8 players. Combine five cards into 67 using addition, subtraction, multiplication and exact division. Each intermediate result must be a nonnegative integer. The first correct submission wins the hand.

## Local development

Use Node.js 24. No external packages are required. Run `npm test` and `npm start`, then open http://localhost:6767. Regenerate the answer table with `node precompute.mjs` when changing arithmetic rules.

## Render 部署

把本目录的内容放在仓库根目录。通过 Render 的 Blueprint 连接仓库，检查免费方案和服务名称，再部署。也可以新建 Web Service，选择 Node，构建命令填 npm test，启动命令填 npm start。访问生成的网址，使用两个独立浏览器测试创建、加入和抢答。

只运行一个实例。房间、聊天、上传的表情和统计数据都保存在进程内存中，服务重启、休眠或重新部署会清空。房间号只用于加入游戏，请勿在聊天中发送隐私信息。适合小范围好友试玩。公开推广前应增加请求限流和持久化存储。
