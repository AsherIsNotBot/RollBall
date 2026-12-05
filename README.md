# RollBall

一个用 **Cocos Creator 3.8.8** 制作的 3D 小球滚球小游戏（最小功能 Demo）。

## 玩法

- 圆盘上随机散布着若干发光菱形宝石
- 用 **W / A / S / D** 给小球施加推力，滚动撞击宝石得分，宝石被撞后消失
- 撞碎全部宝石 → **胜利**
- 小球滚出圆盘边缘掉落 → **失败**
- 结束后可点击"重新开始"再来一局

## 运行方式

1. 用 Cocos Creator **3.8.8** 打开本项目
2. 打开 `assets/Scenes/scene.scene`
3. 点击预览运行（物理引擎已配置为 cannon.js）

## 项目结构

```
assets/
├── Scenes/scene.scene        # 主场景（圆盘、光圈、相机、UI）
├── Prefabs/
│   ├── Ball.prefab           # 小球（球形碰撞体 + 动态刚体）
│   ├── CyclePlane.prefab     # 圆盘（圆柱碰撞体，静态地面）
│   └── Gem.prefab            # 宝石（两个圆锥底对底拼接 + 自发光材质）
├── Matirials/                # 材质
└── Scripts/
    ├── GameManager.ts        # 管家：随机生成宝石和球、计分、输赢判定、重开
    ├── BallController.ts     # WASD 输入 → 每帧对刚体施加推力
    ├── GemController.ts      # 宝石被撞检测 → 销毁自己并报告管家
    └── CameraFollow.ts       # 相机延迟跟随小球（lerp 插值）
```

## 实现要点

- 物理：cannon.js，球为动态刚体，宝石为静态碰撞体（撞击会反弹）
- 宝石随机分布：极坐标 + `sqrt` 保证圆内均匀撒点
- 相机只跟随位置、不改变旋转，保证 WASD 方向与屏幕方向一致
- 重新开始通过 `director.loadScene` 重建场景实现