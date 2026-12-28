# Physics Lab · 物理实验室

> 网页可独立使用。移动端和使用平台工具的电脑端须先按[平台依赖说明](../PLATFORM.md)接入官方模板，再构建或测试。

直接用浏览器打开根目录的 index.html 即可离线运行。该文件包含完整样式、绘图与交互代码，不需要服务器、安装包或账号。

## 源文件

- 在 src/app.js 中修改玩法、绘制和输入处理。src/vendor.js 包含 Planck.js 1.3.0，许可原文也保存在两个平台工程的 licenses 目录。
- src/templates 包含三个入口模板，标记位置插入同一份玩法源码。src/edition.json 记录本版标题与颜色，标题和配色常量已写入各模板或入口文件。
- mobile 中是抖音小站移动端源码。入口负责安全区、首屏就绪、触点和生命周期。scenes/feed.js 处理独立点按，scenes/detail.js 处理详情场景。surface.js 含共享逻辑。
- pc 中是电脑端源码，game.js 直接接入宿主画布和键鼠输入。

## 离线重建

使用 Node.js 20 或更高版本，在解压目录执行下面的命令。它不会下载依赖，产物写入 dist。原始交付版保持不变。

    node rebuild.cjs

dist/index.html 是新的单文件网页。修改玩法请编辑 src，不要只改 mobile/surface.js 或 pc/game.js 的合成代码。若新增汉字，更新 mobile/fonts/lab.otf 字符子集并保留许可。若只修改原生宿主层，对应修改 src/templates 内的入口模板或 mobile 中的独立文件。

## 生成抖音小站互动内容包

本版使用抖音小站CLI（douyin-interact-bridge-cli）1.3.1。以下命令在已安装并可用的环境中执行，不包含上传或投稿。实际游玩本地版不需要 CLI。

    douyin-interact-bridge-cli check dist/mobile --json
    douyin-interact-bridge-cli pack dist/mobile --out dist/douyin-mobile.zip --json
    douyin-interact-bridge-cli pack-pc dist/pc --out dist/douyin-pc.zip --json

请分别使用手机与电脑包。不要把源代码包、包含封面和说明的总包或单独的 HTML 当作小站发布包。

## 验证与授权

公开版无调试入口。SDK、类型声明、安全区和指针工具请依照平台说明从已授权模板引入。手机包的 Lab SC 是 Noto Sans CJK SC 子集，遵循 SIL Open Font License 1.1，见 mobile/fonts/OFL-NotoSansSC.txt。网页与电脑包使用系统字体。标识、角色、插图与场景由本项目代码绘制。无外链素材、外部音轨、远程统计或云同步。

网页 SHA-256 为 d53c01e738af6b5a1ec75050fbea1bdae2e11b60f6348b04e75f016e0ed135a8。
