# RollBall

一个用 **Cocos Creator 3.8.8** 制作的 3D 滚球小游戏 —— 从单机 Demo 扩展成了**双人联机抢宝石对战**：两台机器各开一个浏览器，通过自建的 WebSocket 房间服务器联机，在同一个圆盘上抢同一批宝石比分。（单机演示网址：https://asherisnotbot.github.io/RollBall/）

## 玩法

- 两名玩家进入同一房间：**房主 = 红球（玩家 1）**，**客机 = 蓝球（玩家 2）**
- 各自用键盘 **W / A / S / D** 推球；按住方向键蓄力，按得越久力越大（`minForce → maxForce`，√t 曲线，1 秒蓄满），松手清零；蓄力时自己的镜头 FOV 拉大
- 圆盘上随机散布 10 颗宝石：黄 +10 / 红 +20 / 蓝 +30（蓝宝石 10 秒后自动消失），**谁先撞到分归谁**
- 结束条件（房主判定）：
  - 任一球掉下圆盘 → 掉球方输（另一方立即获胜）
  - 倒计时 60 秒到 → 分高者胜，同分平局
  - 宝石全部消失 → 按比分结算
- 结算面板显示「你赢了 / 你输了 / 平局」；任一方点「重新开始」→ 房主重新随机开局并同步给客机
- 反馈：两端显示「你 X : Y 对手」分数和同步倒计时；撞碎宝石两端都有 +分 飘字，**谁撞谁震屏**

## 联机架构

**房主权威（Host-authoritative）**：只有房主的机器跑真实物理、计分和胜负判定；客机只上传按键、按房主发来的快照插值显示。

```
客机 ──input（按键状态）──▶ 服务器 ──▶ 房主（物理模拟 / 计分 / 判定）
客机 ◀──startConfig / snapshot 30Hz / gemTaken / gameOver / rematch── 房主
```

服务器（`server/`）：Node.js + `ws`，只做 4 位房间码的建房 / 加入和房间内消息转发，不跑游戏逻辑。

### 消息协议（JSON 文本）

| 消息 | 方向 | 说明 |
|---|---|---|
| `create` | 客→服 | 建房；回 `created {room, role:'host'}` |
| `join {room}` | 客→服 | 加入；回 `joined`，房主收 `peerJoined`；错误回 `error {reason}`（`room_not_found`/`room_full`/`not_in_room`）；对方离开收 `peerLeft` |
| `input {w,s,a,d}` | 客机→房主 | 客机按键每次变化时上报 |
| `startConfig {config}` | 房主→客机 | 开局配置：圆盘半径、两球出生点、宝石列表（房主随机生成） |
| `snapshot {t, balls, gems, timeLeft, scores}` | 房主→客机 | 30Hz 状态快照，`t` 为房主累计时间戳 |
| `gemTaken {x,y,z,gemType,playerId,gemIndex,amount}` | 房主→客机 | 宝石被撞：客机立即消失该宝石 + 飘字，`playerId===2` 时客机震屏 |
| `gameOver {winner, scores}` | 房主→客机 | 结算（`winner`：0 平局 / 1 房主胜 / 2 客机胜） |
| `rematch` | 客机→房主 | 客机点「重新开始」后请求房主开新局 |

## 运行方式

### 本机测试（一台电脑开两个标签页）

1. `cd server && npm install && node index.js`（WebSocket 服务器，监听 8080）
2. 用 Cocos Creator 3.8.8 打开本工程，预览 `assets/Scenes/scene.scene`
3. 两个浏览器标签页：A 按 `1` 建房拿房间码，B 按 `2` 输入房间码加入

> 建房 / 加入目前是临时热键（挂在场景节点上的 `NetTest` 组件）：`1` 建房、`2` 加入、`3` 发测试消息。

### 局域网联机（两台机器）

1. 服务器机器：`cd server && node index.js`（防火墙放行 node.exe 入站 TCP 8080）
2. 编辑器里把 `NetTest` 的 `serverUrl` 改成 `ws://<服务器内网IP>:8080`（协议头必须是 `ws://`，端口是 8080 不是 3000）
3. 构建 Web 版（`build/web-desktop`），用静态服务器托管：`npx serve build/web-desktop`
4. 两台机器浏览器都打开 `http://<内网IP>:3000`：A 按 `1` 建房，B 按 `2` 输房间码

## 项目结构

```
RollBall/
├── assets/
│   ├── Scenes/scene.scene          # 主场景（UI、相机、GameManager、NetTest）
│   ├── Prefabs/                    # Ball / Gem / CyclePlane / Fence / ScorePopup / Cube
│   ├── Matirials/                  # 材质
│   ├── Textures/                   # 天空 HDRI 等
│   └── Scripts/
│       ├── GameManager.ts          # 核心：开局配置生成/应用、网络消息分发、快照收发与插值、计分、胜负、重开
│       ├── BallController.ts       # 输入→蓄力→施力；支持本地键盘 / 网络按键 / 仅蓄力上报三种形态
│       ├── GemController.ts        # 宝石旋转、碰撞判定、蓝宝石倒计时；客机端由快照驱动（localLogic=false）
│       ├── CameraFollow.ts         # 相机延迟跟随 + FOV 蓄力变焦 + 震屏
│       ├── NetClient.ts            # WebSocket 页面级单例（connect / send / on / off），重开局不断线
│       └── NetTest.ts              # 临时大厅入口：按 1/2/3 建房、加入、发消息
├── server/
│   ├── index.js                    # Node.js + ws 房间服务器（房间码 + 转发）
│   └── test-client.js              # 控制台测试客户端
├── build/web-desktop/              # Web 构建产物
└── settings/                       # Cocos 工程配置
```

## 实现要点

- **物理**：cannon.js；两球为动态刚体（可互相碰撞），宝石为静态碰撞体（撞击反弹），圆盘 / 围栏为静态
- **开局同步**：所有随机（圆盘半径 5~10、宝石位置与类型）只在房主生成一次，经 `startConfig` 发给客机，两端用同一份配置建场景；密码式身份由事件决定（房主收 `peerJoined`，客机收 `startConfig`）
- **客机渲染**：关闭本地刚体；快照进缓冲 `snapBuf`，画面比最新快照**晚 2 个周期（约 66ms）**做带时间戳的线性插值，匀速平滑播放（避免“追目标”造成的卡顿）
- **宝石同步**：房主撞碎 → `gemTaken` 让客机当帧消失宝石；蓝宝石自然过期等无撞击情况由快照兜底
- **镜头**：只跟随各自本地操作的球（房主红球 / 客机蓝球），只改位置不改朝向，保证 WASD 与屏幕方向一致；FOV 变焦用本地球的蓄力进度
- **连接保活**：`NetClient` 是模块单例、不挂节点，「重新开始」不再重载场景而是原地清场重建，连接与房间跨局保持

## 已知限制（最小可玩版）

- 未做客户端预测：客机从按键到画面反馈的延迟 ≈ 网络往返 + 快照周期 + 约 66ms 插值延迟
- 未做掉线重连、观战、匹配大厅；房间码为 4 位数字
- 服务器地址写死在场景属性 `serverUrl` 里（内网 IP 变化需改）；公网部署未做
- 建房 / 加入仍是临时热键入口，不是正式 UI
