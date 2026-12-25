# 星愿手记 · 轮盘篇 V2.2

一款离线运行的好友抽卡与资源经营游戏。初始赠送 1,600 原石，可以先抽一次十连，再把三星组件装上轮盘，观察不同排列对产量的影响。

**仓库含真人照片和昵称，请保持私有。** 网页、EXE 以及游戏内导出的离线版都包含预设照片。转发前请确认接收范围。

## 运行游戏

| 使用场景 | 打开方式 |
| --- | --- |
| Windows x64 | 在 [play](play/) 中双击「星愿手记_轮盘篇.exe」。使用 Microsoft Edge WebView2 运行时，F11 可切换全屏。此版本未签名。 |
| 浏览器离线游玩 | 保存 [单文件网页](play/星愿手记_轮盘篇.html) 后在 Edge 或 Chrome 打开。允许弹出资源工坊窗口。 |
| 同一局域网扫码 | 保留整个 play 目录，在安装了 Python、Tk 和 Pillow 的 Windows 电脑上运行「手机扫码_电脑端双击.cmd」。选择局域网地址并开启分享。关闭分享窗口后旧二维码失效。 |

各版本分别使用当前本机的存档。仓库未包含玩家账户、运行记录、个人换图或浏览器配置。

## 游戏规则

- 开局进入角色祈愿。资源工坊独立打开，点击「开始」后才计时。每 10 秒转一圈，原石连续入账。最小化继续生产，暂停或关闭工坊停止生产，关游戏没有离线收益。
- 160 原石一抽。三星会获得凝露、折光、回响或星钥。四星和五星收录在七人图鉴中。当前版本尚未加入角色战斗。
- 左键选槽和装配，右键卸下。凝露加值、折光乘算，回响紧接在折光后可增强。选择「产出明细」查看各槽结算。
- 同类同阶三合一，金阶封顶。初始九格，扩槽按次消耗 1、3、9、27 枚金阶星钥，之后每次翻三倍。

## 开发与验证

从仓库根目录运行命令。网页构建需要 Python 3.10 或更高版本。构建会更新 play 中的单文件网页。

~~~powershell
py -3 tools/build.py
py -3 tools/build.py --check
~~~

Windows 版使用 Zig 0.14.1、pefile 2024.8.26 和 WebView2 SDK 1.0.3650.58。首次构建会下载并校验 SDK，也可通过 -SdkArchive 指定已下载的 SDK ZIP 绝对路径。若 Zig 不在 PATH 中，用 -Zig 指定 zig.exe 的绝对路径。

~~~powershell
py -3 -m pip install pefile==2024.8.26
./tools/build-windows.ps1
~~~

脚本验证 EXE 的架构、图标、清单、加载器及内嵌网页，并将结果写入 .build/StarWish.exe。验证完成后再更新 play 里的发布文件。

运行双窗口离线测试需要 Node.js、Playwright 和本机 Edge。测试使用独立浏览器上下文。

~~~powershell
npm install --no-save --package-lock=false playwright@1.62.1
node tests/workshop.cjs
~~~

局域网工具可单独打包。play/support 下的现成版本已经包含 qrcode 库。

~~~powershell
py -3 -m pip install qrcode==8.3.1 Pillow==12.2.0
py -3 tools/build-lan.py
py -3 play/support/wifi.pyz --test
~~~

[开发手册](docs/开发手册.md) 列出了各模块入口、存档格式和回归检查。WebView2 许可与声明见 [desktop/Credits.txt](desktop/Credits.txt)。项目未授予公开分发照片或代码的许可。
