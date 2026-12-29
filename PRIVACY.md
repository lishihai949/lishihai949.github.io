# Apple 版隐私说明 🔐

## 数据流

本项目没有自有服务器、账号系统、广告或分析 SDK。检测请求从用户当前浏览器直接发往相应公共服务，不经过公共 CORS 中转站。

| 服务 | 用途 | 数据 |
|---|---|---|
| ipify、icanhazip | 公网 IPv4 / IPv6 | 被访问服务自然可见的出口 IP |
| ipwho.is | ASN、组织、网络类型与粗略归属 | 被查询的公网 IP |
| ipapi.is | ASN、公司、PTR、Bogon；可选完整风险字段 | 被查询的公网 IP；用户主动提供时还包含其 Key |
| edns.ip-api.com | DNS 递归出口检测 | 随机子域解析、HTTPS 请求与 EDNS 出口 |
| 阿里、DNSPod、360、Cloudflare、Google | DoH 测速和 `example.com` 比对 | 固定域名的 DNS 查询 |
| 阿里 DoH | 手动 A / AAAA 查询 | 用户主动输入的域名 |

第三方服务可能按其政策记录 IP、时间戳、请求或反滥用信息，服务可用性和额度以其当前规则为准。

## 可选 Key

ipapi.is Key 仅保存在当前页面输入框和本次检测的内存变量中，刷新页面即清空。它不会写入 localStorage、Cookie、Service Worker 缓存、报告文字或 JSON。请只通过本页 HTTPS 连接使用，不要把 Key 发到聊天或公开仓库。

## PWA 缓存

Service Worker 只缓存本站的 HTML、CSS、JavaScript、manifest 和图标，不缓存跨域检测响应，也不把旧检测数据作为新结果。离线时只能打开应用外壳，真正检测必须联网。

## 分享报告

报告可能包含公网 IP、递归 DNS 出口、ASN、运营商和粗略地区。复制、系统分享和 JSON 下载均由用户主动触发；公开分享前请自行删减或打码。
