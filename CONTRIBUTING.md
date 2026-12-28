# 协作指南

[项目首页](README.md) · [开发日志](CHANGELOG.md) · [源码与存档手册](docs/开发手册.md) · [下一项任务](docs/characters.md#next)

## 第一次运行

只试玩时，在 Windows x64 上下载 [当前 EXE](play/星愿手记_轮盘篇.exe)。开发时克隆仓库，从根目录运行以下命令。没有仓库写入权限时，先在 GitHub 点 Fork，克隆自己的副本，再向原仓库的 `main` 提交 Pull Request。

~~~powershell
git clone https://github.com/lewcheng7-hub/starwish-rotor.git
cd starwish-rotor
git switch -c feature/character-panel
node tests/defense.cjs
~~~

上面的命令适合有仓库写入权限的协作者。最后一条只需要 Node.js，会跑完 15 波并检查祭坛、词条、能量和失败结算。建议先记录一次结果，再改动代码。

## 从哪里开始改

| 要改的部分 | 先看这些文件 | 主要测试 |
| --- | --- | --- |
| 山庄入口、生产和建筑 | [山庄界面](src/village-ui.js)、[游戏入口](src/game.js)、[地图绘制](src/valley.js) | `village.cjs`、`workshop.cjs` |
| 抽卡、角色张数和图鉴 | [抽卡引擎](src/engine.js)、[游戏入口](src/game.js)、[预设](src/preset.json) | `workshop.cjs` |
| 头像与 3D 地图 | [头像](src/heads.js)、[地形](src/terrain.js)、[模型](src/field.js) | `trial.cjs` |
| 技能、数值、掉落与升级 | [战斗模拟](src/siege.js)、[结算与界面](src/defense.js) | `defense.cjs`、`battle-ui.cjs` |
| 战场表现和操作 | [3D 战场](src/battlefield.js)、[指挥界面](src/defense.js)、[样式](src/defense.css) | `battle-ui.cjs` |

若新增 JS 或 CSS 文件，记得在 [构建脚本](tools/build.py) 中加入对应文件。内嵌界面与可执行文件由脚本生成。修改源码后重新构建，旧网页和局域网工具保留在 V2.3。

## 跑界面测试

需要 Python 3.10 或更高版本、Node.js、npm 和 Microsoft Edge。以下命令从仓库根目录执行，生成的文件都在本地构建目录中。界面测试使用隔离的浏览器上下文。

~~~powershell
py -3 tools/build.py
npm install --no-save --package-lock=false playwright@1.62.1
node tests/workshop.cjs
node tests/village.cjs
node tests/trial.cjs
node tests/defense.cjs
node tests/battle-ui.cjs
~~~

要验证 Windows EXE，按 [首页构建说明](README.md#开发与验证) 安装 Zig 和 pefile，再运行 `./tools/build-windows.ps1`。结果在 `.build/StarWish.exe`。正式程序和本机调试版共用存档路径，涉及迁移、清空或重置时使用隔离测试环境。

## 提交改动

1. 开工前用 Issue 说明要解决的玩家问题、拟改动的模块和复现步骤，避免两人同时修改同一处逻辑。
2. 每个分支集中处理一个主题。保持角色 ID、物品编号和存档键稳定。不要提交个人照片、游戏存档、凭据或临时构建目录。
3. Pull Request 中写明改动前后的表现、跑过的测试和还需验证的地方。涉及界面时可附预设角色的截图。
4. 更新 [开发日志](CHANGELOG.md)，把未完成的计划和已交付功能分开。发布新版时再同步 `play/` 里的 EXE 和版本信息。
