# 海哥 DNS 工具箱 🛰️🍎

面向 iPhone / iPad 的 DNS 检测与 Apple DoH 安装网站。网页、PWA、9 份 `.mobileconfig` 描述文件和说明文档均托管在同一个 GitHub Pages 站点。

**访问入口：https://hai6.cc.cd/**

## 功能

### 🛰️ 网络检测

- 快速检测与深度检测
- 公网 IPv4 / IPv6、DNS 出口与疑似泄露提示
- IP 归属与可选风险字段、多个 DoH 节点对照
- HTTPS 网络质量与按需下载/上传测速
- 自动深浅色、报告复制、系统分享与 JSON 导出
- Safari「添加到主屏幕」PWA 外壳

### 🍎 Apple DoH 安装

- 同一网站直接下载 9 份 Apple 原生 DoH 描述文件
- 明确区分「允许失败回退」和「禁止明文回退」
- 国内、全球、香港、东京、洛杉矶线路分组
- 旧版 OneDNS 与 AdGuard 配置只作历史归档，不作当前推荐
- 内置 Safari 安装、8 分钟时限、单配置启用和断网回滚说明
- 本地选择 `.mobileconfig`，在浏览器内解析 DNS 协议、双栈地址、回退、限定域名与额外配置；不上传或自动安装

## 配置清单

| 配置 | 文件 | 地址 | 回退 |
|---|---|---|---|
| 阿里 · 均衡回退（推荐） | `profiles/alidns-balanced.mobileconfig` | 2×IPv4＋2×IPv6 | 允许 |
| 阿里 · 严格加密 | `profiles/alidns-strict.mobileconfig` | 2×IPv4＋2×IPv6 | 禁止 |
| 腾讯 DNSPod | `profiles/dnspod.mobileconfig` | 2×IPv4 | 允许 |
| Cloudflare 无过滤 | `profiles/cloudflare-unfiltered.mobileconfig` | 2×IPv4＋2×IPv6 | 允许 |
| 香港 dnscry.pt | `profiles/hong-kong.mobileconfig` | IPv4＋IPv6 | 禁止 |
| 日本东京 dnscry.pt | `profiles/tokyo-japan.mobileconfig` | IPv4＋IPv6 | 禁止 |
| 美国洛杉矶 dnscry.pt | `profiles/los-angeles-us.mobileconfig` | IPv4＋IPv6 | 禁止 |
| OneDNS 纯净旧版（归档） | `profiles/onedns-pure.mobileconfig` | 历史双栈地址 | 允许 |
| AdGuard 无过滤旧版（归档） | `profiles/adguard-unfiltered.mobileconfig` | 历史双栈地址 | 允许 |

> 完整端点、地址与验证状态见 [DoH 配置清单](docs/DOH-PROFILES.md)。

## Safari 安装与回滚

1. 在「DoH 安装」页选择配置并点「Safari 下载」。
2. 允许下载描述文件，在 8 分钟内打开「设置 → 已下载描述文件」。如果没有该入口，到「通用 → VPN 与设备管理」。
3. 点「安装」，输入锁屏密码。描述文件未签名，DoH 仍通过 HTTPS 加密。
4. 一次只启用一个 DNS 配置；切换时先移除旧的。
5. 没网时进入「设置 → 通用 → VPN 与设备管理 → 当前描述文件 → 移除描述文件」，无需联网即可回滚。

## 验证边界

- 9 份 plist 均经过结构、UUID、DoH URL、IP 地址格式与回退字段校验。
- 阿里和 DNSPod 的 IPv4 DoH 查询在当前云主机通过；部分境外与旧版节点在该出口返回 503、连接失败或 DNS 记录异常。
- 当前云主机没有 IPv6 出口，未做 IPv6 实连验证；也未在用户手机或真实 Safari 上安装验收。
- 「无日志、无过滤」等服务商政策均按服务商声明展示，不视为本站独立审计结果。
- 网页不能读取 iOS 系统 DNS、Private DNS 或 VPN Transport，也不会伪造这些项目的检测结果。

## 本地运行

```bash
python3 -m http.server 8080
```

打开 `http://localhost:8080/#install` 进入配置页；`/#detect` 进入检测页。Service Worker 仅在 localhost 或 HTTPS 下注册。

## 文件结构

- `index.html`：检测与 DoH 安装双视图
- `app.js` / `speed.js`：检测、报告和测速逻辑
- `profiles.js` / `hub.js`：配置元数据、分组渲染与视图切换
- `profile-inspector.js`：本地 XML plist 读取、DNS 字段检查与摘要复制；无网络上传
- `styles.css` / `apple.css` / `hub.css`：跟随系统的界面样式
- `profiles/`：9 份 Apple 描述文件
- `manifest.webmanifest` / `sw.js` / `icons/`：PWA 外壳；描述文件不做离线缓存
- `docs/`：检测依据、完整配置清单与预览
- `PRIVACY.md`：第三方请求、Key 与报告隐私说明

原 Apple 检测项目：[haige-network-check-apple](https://github.com/lishihai949/haige-network-check-apple)。Android 原生版：[haige-network-check-android](https://github.com/lishihai949/haige-network-check-android)。
