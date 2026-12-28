# 互动实验室 · Interactive Lab

11 个独立的浏览器互动作品，涵盖反应、视觉、物理、交通和模拟。

Eleven standalone browser experiments in perception, physics, traffic and simulation.

[互动实验室](https://lab.thewyj.uk/) · [官网](https://www.thewyj.uk/) · [GitHub](https://github.com/WYJ0904/interactive-lab) · [AGPL-3.0-only](LICENSE) · [署名](ATTRIBUTION.md) · [第三方致谢](THIRD_PARTY_NOTICES.md)

Original software by WYJ0904 — [https://www.thewyj.uk](https://www.thewyj.uk)

[v2026.12.29 下载与版本说明](https://github.com/WYJ0904/interactive-lab/releases/tag/v2026.12.29)。已授予的 [MIT](LICENSE-MIT-HISTORICAL.txt) 权利保持有效。

## 使用与重建

所有作品均可通过本地浏览器直接打开。也可以在项目根目录执行 `python -m http.server 8000 --bind 127.0.0.1`，在 [本地目录](http://127.0.0.1:8000/) 中选择作品。自建静态站点只需发布各作品的 index.html 与适用的许可、署名和源码入口。网页版无需服务端、账号、平台 SDK 或网络连接。

| 作品 | 运行文件 | 可编辑源文件 |
|---|---|---|
| 反应极限 | [reaction](reaction/index.html) | [src](reaction/src/) |
| 眼睛在骗你 | [illusions](illusions/index.html) | [src](illusions/src/) |
| 60 秒档案 | [archives](archives/index.html) | [src](archives/src/) · [案卷](archives/cases.md) |
| 物理实验室 | [physics](physics/index.html) | [src](physics/src/) |
| 数字生命 | [evolab](evolab/index.html) | [src](evolab/src/) |
| 分形宇宙 | [fractal](fractal/index.html) | [src](fractal/src/) |
| AI 交通实验室 | [traffic-lab](traffic-lab/index.html) | [web](traffic-lab/web/) |
| 无限连锁反应 | [chain-lab](chain-lab/index.html) | [web](chain-lab/web/) |
| 时间控制 | [timefall](timefall/index.html) | [web](timefall/web/) |
| 蚂蚁文明 | [ant-colony](ant-colony/index.html) | [web](ant-colony/web/) |
| 宇宙边境 | [cosmic-frontier](cosmic-frontier/index.html) | [web](cosmic-frontier/web/) |

使用 Node.js 20 或更新版本，执行 `node verify.cjs` 离线重建全部作品，逐字节核验网页与前六作的电脑、手机核心入口。后五作会重新生成各自 web 内的合成文件，请先保存修改。变更玩法后按各子目录 README 同步网页版及宿主源码，再刷新发布用的单文件页面。抖音小站宿主工程及其打包方式详见[平台依赖](PLATFORM.md)。独立美术与故事内容参见[素材许可](ASSETS.md)。

## 测试与封面

- 安装可选的测试工具 `npm install --no-save --package-lock=false playwright playwright-core pngjs sharp`，设置 CHROME_EXE 为本机 Chrome 的完整路径，执行 `node qa/smoke.cjs`。该测试会在离线环境分别用触摸和桌面视口打开、点击并刷新 11 款作品。
- 前六作的专项测试为 `node qa/test-precision.cjs`、`node qa/test-archives.cjs` 和 `node qa/test-labs.cjs 04-physics 05-evolab 06-fractal`。测试在 qa/evidence 创建带观测接口的本地副本，不改动分发页面。后五作可用 `node qa/browser.cjs all narrow chrome` 测试窄屏，改用 touch 或 desktop 检查各自的完整操作链。各作品 qa 下另有平台交互用例。
- 正式封面位于各作品 covers。前六作的离线绘制命令为 `node qa/print.cjs`，输出至 qa/results。后五作的封面脚本位于各自 cover 目录。字体及图形驱动差异可能影响渲染效果。

## 维护

当前公开源码按需维护。请先阅读 [贡献说明](CONTRIBUTING.md)，安全问题请[私下报告](SECURITY.md)。
