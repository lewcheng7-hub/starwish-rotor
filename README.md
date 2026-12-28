# 星愿手记 · 溪谷山庄 V2.5

Windows x64 单窗口游戏。从 [play](play/) 运行「星愿手记_轮盘篇.exe」。需要 Microsoft Edge WebView2 运行时，F11 可切换全屏。此版本未签名。

**仓库含真人照片和昵称，请保持私有。** EXE 包含预设照片，转发前请确认接收范围。

从 V2.4 起仅维护 Windows EXE。旧网页版和局域网工具停留在 V2.3，不参与新版本的构建。EXE 延续旧版 Windows 存档目录和键名。仓库未包含玩家存档和个人换图。

## 游戏规则

- 启动后进入溪谷山庄。点中央许愿井或旁边的路牌进入祈愿。进入不扣原石。点击「返回山庄」或在卡池按 Esc 返回。抽卡结果也能直接返回山庄。
- 点击「开始」才会生产。原石连续入账，抽卡和最小化期间继续累积，暂停或退出游戏即停。重开游戏需要再次点击开始，没有离线收益。
- 初始赠送 1,600 原石。160 原石一抽。三星会获得鱼档、集市、铁匠铺或地契。四星和五星收录在七人图鉴中。当前版本尚未加入角色战斗。
- 先点地块再点建筑，右键或点「收回」可拆下。按编号从小到大结算，鱼档加值、集市乘算，铁匠铺紧接集市时增强。选择「产出明细」查看每块地的贡献。
- 同类同阶三合一，金阶封顶。初始九块地，向南扩地按次消耗 1、3、9、27 张金契，之后每次翻三倍。滚动地图可查看新地块。

## 云谷演武场

在山庄顶部打开「3D 演武场」。WASD 或方向键移动，单击地面自动寻路，拖动旋转镜头，滚轮缩放。跟随、近看、全景可直接切换。按 Esc 回山庄。需要 WebGL 硬件加速。

试装区开放全部七张卡的头像，不改变图鉴与抽卡进度。先选择角色，再打开头像工坊或导入照片。多人照片可点小图换人，拖动和缩放可校正裁切。确认「保存并换头」后，仅为该角色保存独立的像素头像。可以导出透明 PNG，或恢复卡面头像。

本版内嵌 [Three.js](https://github.com/mrdoob/three.js/tree/r160) 和 [YuNet](https://github.com/opencv/opencv_zoo/tree/main/models/face_detection_yunet)，照片检测和转换均在本机完成。地图、模型和行走用于原型试装，尚未加入关卡、战斗或联机。

## 开发与验证

从仓库根目录运行命令。使用 Python 3.10 或更高版本组装内嵌界面。

Windows 版使用 Zig 0.14.1、pefile 2024.8.26 和 WebView2 SDK 1.0.3650.58。首次构建会下载并校验 SDK，也可通过 -SdkArchive 指定已下载的 SDK ZIP 绝对路径。若 Zig 不在 PATH 中，用 -Zig 指定 zig.exe 的绝对路径。

~~~powershell
py -3 -m pip install pefile==2024.8.26
./tools/build-windows.ps1
~~~

脚本验证 EXE 的架构、图标、清单、加载器及内嵌界面，并将结果写入 .build/StarWish.exe。验证完成后再更新 play 里的发布文件。

在构建后运行单窗口界面测试需要 Node.js、Playwright 和本机 Edge。测试使用独立浏览器上下文。

~~~powershell
npm install --no-save --package-lock=false playwright@1.62.1
node tests/workshop.cjs
node tests/village.cjs
node tests/trial.cjs
~~~

[开发手册](docs/开发手册.md) 列出了各模块入口、存档格式和回归检查。第三方许可与声明见 [desktop/Credits.txt](desktop/Credits.txt)。项目未授予公开分发照片或代码的许可。
