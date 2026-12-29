# 海哥网络检测 · Apple 🛰️🍎

面向 iPhone / iPad 的网页与 PWA 网络检测工具。无需 IPA、签名、描述文件或自有服务器，用 Safari 打开即可检测，也可以「添加到主屏幕」作为独立 App 外壳运行。

安卓原生版位于：[haige-network-check-android](https://github.com/lishihai949/haige-network-check-android)。

## 打开与安装 📲

- 自定义域名：**https://lishihai66.cc.cd/**
- 推荐浏览器：Safari
- 添加到主屏幕：Safari「分享」→「添加到主屏幕」
- 网络：检测时必须联网；离线缓存只用于打开界面，不用于伪造检测结果

![Apple 版界面预览](docs/app-preview.png)

> 截图来自模拟接口的 UI 自动化测试，IP 使用文档保留地址，不是真实检测结果。

## 检测功能 🔍

| 模块 | Apple 网页 / PWA 实际能力 |
|---|---|
| 🌐 公网 IP | 分别检测 IPv4、IPv6，带备用接口和错误原因 |
| 🛡️ IP 质量 | ipwho.is 的 ASN、组织与 `connection.type`；ipapi.is 的公司、ASN、PTR、Bogon 和粗略归属 |
| 🔐 可选风险增强 | 用户临时输入 ipapi.is Key 后，读取 VPN、Proxy、Tor、机房、Abuser 与 `abuser_score` |
| 🧭 DNS 出口 | 3 次 EDNS 随机子域检测，显示递归 DNS 出口与归属，按预期服务商做一致性提示 |
| ⚡ DoH | 阿里、DNSPod、360、Cloudflare、Google 的 HTTPS 延迟、DNS Status 与 A 记录 |
| 🧬 解析异常 | 多节点比对；识别 NXDOMAIN、私网/保留地址，CDN 差异不直接判为劫持 |
| 📶 网络质量 | 5 次 HTTPS + DoH 请求，计算中位延迟、平均延迟、相邻抖动、成功率与失败率 |
| 🔎 域名查询 | 通过阿里 DoH 查询 A / AAAA |
| 📤 报告 | 复制、Apple 系统分享、JSON 下载和原始字段查看 |

## Apple 网页边界 ⚠️

网页无法读取系统 DNS、Private DNS、VPN Transport，也不能任意发送 UDP。因此苹果版不会伪造这些项目，也不提供虚假的 UDP whoami 结果。需要系统级通道信息时，请使用安卓原生版；原生 iOS App 则需要另行进行 Xcode 工程构建与签名。

部分公共接口可能不允许浏览器跨域读取。Fetch 失败通常无法进一步区分网络不可达、CORS 限制或内容拦截，页面会保留这个不确定性，不直接声称节点宕机。

## 为什么没有默认 proxycheck 风险分？

proxycheck.io 的浏览器端 CORS 查询需要按其官方流程配置公钥和允许的站点来源。苹果版不经过来源不明的公共 CORS 中转站，也不伪造风险分。默认使用可直接跨域读取的 ipwho.is 与 ipapi.is 匿名字段；需要完整风险字段时，可临时使用自己的 ipapi.is Key。

## Key 安全 🔐

- Key 只存在当前页面内存，刷新后清空。
- 不写入 localStorage、Cookie、Service Worker 缓存或检测报告。
- Key 仅通过 HTTPS 放在 ipapi.is 官方查询参数中。
- 页面无第三方脚本、广告或分析 SDK。

## 文件结构

- `index.html`：Apple 风格界面与功能分组
- `app.js`：检测、交叉判断、报告与分享逻辑
- `styles.css` / `apple.css`：圆角卡片、深色主题、emoji 与响应式布局
- `manifest.webmanifest`：PWA 元数据
- `sw.js`：仅缓存同源应用外壳，不代理检测请求
- `icons/`：主屏幕与 PWA 图标
- `tests/ui-smoke.cjs`：模拟接口的端到端界面测试

## 隐私

公网 IP 与 DNS 查询需要由对应第三方服务处理。没有自有后端，报告只有用户主动复制、分享或下载时才离开页面。详见 [PRIVACY.md](PRIVACY.md) 与 [检测依据](docs/DETECTION-METHODS.md)。

## 本地运行与测试 🛠️

这是纯静态项目，可用任意静态 HTTP 服务器运行：

```bash
python3 -m http.server 8080
```

然后访问 `http://localhost:8080`。Service Worker 在 localhost 或 HTTPS 下可用。

UI 测试需要 Node.js、Playwright 和 Chromium：

```bash
node tests/ui-smoke.cjs
CHROMIUM_PATH=/path/to/chromium node tests/ui-smoke.cjs
```

测试覆盖完整风险字段、DNS 一致性、5 个 DoH 节点、复制、系统分享、JSON 下载、域名查询、Key 不进入报告，以及 320/390/768 像素布局。
