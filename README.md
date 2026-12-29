# 海哥网络检测 · Apple 🛰️🍎

面向 iPhone/iPad 的网页与 PWA 网络检测工具。无需 IPA、签名或描述文件，用 Safari 打开即可检测，也可「添加到主屏幕」。结果置顶、自动识别 DNS、跟随系统深浅色。

安卓原生版：[haige-network-check-android](https://github.com/lishihai949/haige-network-check-android)。

## 打开与安装 📲

- 在线地址：**https://lishihai66.cc.cd/**
- 推荐浏览器：Safari
- 主屏幕安装：Safari「分享」→「添加到主屏幕」
- 检测必须联网；离线缓存只打开界面，不伪造新结果

![Apple 版界面预览](docs/app-preview.png)

![Apple 版测速仪表盘](docs/speed-preview.png)

> 截图来自模拟接口的 UI 自动化测试，IP 使用文档保留地址，不是用户真实检测结果。

## 三种使用方式 ⚡

| 入口 | 实际范围 |
|---|---|
| ⚡ 快速检测 | 2 次 EDNS DNS 出口样本、公网 IPv4/IPv6、网页可见的加密状态边界、2 次 HTTPS 质量测量 |
| 🔬 深度检测 | 6 次 EDNS 样本、公网 IP、ipapi.is/ipwho.is 风险与归属、5 个 DoH 节点、5 次 HTTPS 质量测量 |
| 🚀 网速检测 | 3 次小请求延迟、真实 20 MB 下载和 1 MB 上传，显示 Mbps 与动态时速表 |

快速模式未检查的项目明确写“未检测”。测速约消耗 21 MB，只在主动点击后运行，与其他检测互斥。

## 结果与功能 😊

- 绿色笑脸/对勾：本次未见异常；红色：明确异常；灰色：无法确认或未检测。
- 自动识别当前 DNS，不再要求选择“预期 DNS”。
- 首屏展示 DNS 泄露、DNS 加密、IPv4、IPv6、IP 风险与网络质量。
- 原始 JSON、DoH 节点和接口字段默认折叠。
- 深度模式支持可选 ipapi.is Key 增强 VPN、Proxy、Tor、机房、Abuser 等字段。
- 手动 A/AAAA 查询、复制、Apple 系统分享与 JSON 下载。

## Apple 网页边界 ⚠️

网页不能读取系统 DNS、Private DNS 或 VPN Transport，也不能任意发送 UDP。因此 **DNS 加密卡固定为“无法确认”**，不会根据服务商名称猜测已经加密；苹果版也不提供虚假的 UDP whoami 结果。

部分公共接口可能限制浏览器跨域读取。Fetch 失败无法可靠区分网络不可达、CORS 或内容拦截，页面保留不确定性。测速直接连接 `speed.cloudflare.com`，不经过公共 CORS 中转站。

## 测速说明 🚀

下载按实际接收字节和完整耗时计算，上传按真实 POST 计算，延迟取小请求样本中位数。指针动画只呈现实测值，不生成速度。结果是当前设备到 Cloudflare 节点的单次估算，受 Wi‑Fi、VPN、后台任务和节点调度影响，不等于运营商签约带宽。

## Key 与隐私 🔐

- Key 只存在当前页面内存，刷新即清空。
- 不写入 localStorage、Cookie、Service Worker 缓存或报告。
- 页面无第三方脚本、广告或分析 SDK。
- 公网 IP、DNS 查询和测速由对应第三方处理；报告只在主动复制、分享或下载时离开页面。

详见 [PRIVACY.md](PRIVACY.md) 与 [检测依据](docs/DETECTION-METHODS.md)。

## 文件结构

- `index.html`：结果摘要、快速/深度入口与测速仪表盘
- `app.js`：DNS/IP 检测、自动判断、报告与分享
- `speed.js`：浏览器真实下载/上传/延迟测量和指针动画
- `styles.css` / `apple.css`：Apple 风格、系统深浅色与响应式布局
- `manifest.webmanifest`、`sw.js`、`icons/`：PWA 外壳
- `tests/ui-smoke.cjs`：模拟接口的完整 UI 测试
- `tests/speed-live.cjs`：真实网络测速验证，运行约消耗 21 MB

## 本地运行与测试 🛠️

```bash
python3 -m http.server 8080
node tests/ui-smoke.cjs
# 谨慎：下面是真实流量测试
node tests/speed-live.cjs
```

v1.1.0 已验证快速/深度分离、DNS 绿色/红色/灰色判断、测速成功与失败、动态指针、系统深浅色和 320/390/768 像素布局；云主机真实浏览器下载/上传链路也已跑通。云环境测试不代替用户 iPhone Safari 真机验收。
