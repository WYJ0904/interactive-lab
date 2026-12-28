# Chain Lab · 无限连锁反应

> 网页可独立使用。移动端和使用平台工具的电脑端须先按[平台依赖说明](../PLATFORM.md)接入官方模板，再构建或测试。

## 独立页面

直接打开 web/index.html。运行时无需 Node.js、服务器、下载资源或网络。修改源码后在 web 目录执行下列命令即可重新生成相同的单文件。

~~~sh
node build.cjs
~~~

physics.js 声明物理组件和 6 套装置，game.js 维护编辑与模拟状态，art.js、board.js、ui.js、input.js 和 host.js 负责绘制和输入。构建器从 package/dist/planck.js 取出刚体引擎，生成 core.js 并内嵌到页面。可用 node physics-qa.cjs 重放碰撞与去掉起始弹珠的对照实验。Planck.js 及辅助代码的许可须随发行文件保留。

## 抖音小站工程

douyin-mobile 和 douyin-pc 是两个可单独打包的完整工程。simulation.js 是同一模拟内核对应的宿主版本。main.js 管理画面尺寸、生命周期和按键，scenes/feed.js 与 scenes/detail.js 管理推荐流和详情页。edition.js 连接各自的操作和存储。手机推荐流使用单击，点击主题入口进入完整交互。PC 端保留键鼠和窗口缩放。

两个目录包含本作的宿主实现。编辑 web 不会自动更新宿主副本。如果修改玩法，请同步修改相应的 simulation.js，并在两端重新检查。原生版扩展背景至安全区之外，对缺少 clip 的画布使用边界检测或离屏合成。独立页面使用浏览器可用的完整画布能力。

以下命令在解压根目录运行，需要本机已配置抖音小站CLI。打包和自检工具的使用资格、联网校验由工具本身管理。命令只生成或验证本地文件。

~~~sh
douyin-interact-bridge-cli check douyin-mobile --json
douyin-interact-bridge-cli pack douyin-mobile --out mobile.zip --json
douyin-interact-bridge-cli pack-pc douyin-pc --out pc.zip --json
douyin-interact-bridge-cli preview mobile.zip --json --no-open --port 0 --selftest-browser auto --dpr both --scene feed --actions qa/chain.json --evidence proof
douyin-interact-bridge-cli preview mobile.zip --json --no-open --port 0 --selftest-browser auto --dpr both --scene feed --actions qa/chain-detail.json --evidence proof-detail
douyin-interact-bridge-cli preview mobile.zip --json --no-open --port 0 --selftest-browser auto --scene detail --evidence proof-cold
douyin-interact-bridge-cli preview-pc pc.zip --json --no-open --port 0 --selftest-browser auto --dpr 1 --evidence proof-pc
~~~

qa 目录是手机包的真实触控用例和标题图像样本。图像来自官方本地模拟器，透明像素只用于排除两档像素密度下不同的字形抗锯齿边缘。修改画面后要用新画面校准。官方模拟器的外层账号与社交栏均由模拟器提供。

## 封面与许可

cover 目录含基于作品真实场景的封面绘制脚本。在已安装 Playwright 和 Google Chrome 的环境用 node cover/render.cjs 渲染，输出位于 cover/rendered。使用系统中可用的中文字体，不同系统的字形可能有所差别。封面是宣传构图，实际操作截图见作品目录 screenshots。

宿主包的 Islet Sans SC 是依据作品字符集裁剪、固定字重并改名的 Noto Sans SC 子集，SIL OFL 1.1 原文位于各宿主工程的 fonts 目录。新增汉字时请确保字体覆盖。标准平台文件和接口由抖音小站CLI 提供。 Planck.js 的 MIT 许可与 Microsoft 辅助代码许可已保存在 web/core.js、离线 HTML 和双端许可文件内。
