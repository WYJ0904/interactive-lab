# 平台工程的外部依赖

所有网页在解压后都可以离线使用。若要构建抖音小站版本，请在有相应使用权限的环境里准备原项目所用的抖音小站 CLI 1.3.1 Canvas 2D 移动端模板。使用含有以下四个文件的模板根目录。

- .dy/dy.d.ts
- douyin-interact-bridge-sdk.js
- pointer-coordinates.js
- safe-layout.js

在仓库根目录执行 `node import-platform.cjs "模板根目录路径"`。脚本只读本机模板，按 [文件清单](platform-files.json) 检查 SHA-256，并向使用它们的手机和电脑工程复制所需文件。已有文件内容不符时会停止。若模板不匹配，请核对 CLI 版本和模板类型。以上四个文件由平台提供，未附带可供本仓库再分发的单独许可，源码包和成品包内不含这些文件。请勿将本地导入的模板依赖提交到仓库。

前六作在各自目录执行 `node rebuild.cjs`，用 dist/mobile 和 dist/pc 继续打包。后五作使用各自的 douyin-mobile、douyin-pc 目录。详细命令及测试用例见各作品 README。使用平台工具前请核对平台协议和账号权限。仓库不附带登录信息、签名密钥或商店提交配置。
