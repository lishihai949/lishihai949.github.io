# Apple 版隐私说明 🔐

## 数据流

本项目没有自有服务器、账号、广告或分析 SDK。检测请求从当前浏览器直接发往公共服务，不经过公共 CORS 中转站。

| 服务 | 用途 | 数据 |
|---|---|---|
| ipify、icanhazip | 公网 IPv4/IPv6 | 被访问服务自然可见的出口 IP |
| ipwho.is | 深度模式的 ASN、组织、网络类型与归属 | 被查询的公网 IP |
| ipapi.is | 深度模式的 ASN、公司、PTR/Bogon；可选风险字段 | 被查询的公网 IP；主动提供时还包含其 Key |
| edns.ip-api.com | 快速/深度 DNS 递归出口 | 随机子域解析、HTTPS 请求与 EDNS 出口 |
| 阿里、DNSPod、360、Cloudflare、Google | 深度 DoH 比对及基础 HTTPS 测量 | 固定域名的 DNS/HTTPS 请求 |
| 阿里 DoH | 手动 A/AAAA 查询 | 用户主动输入的域名 |
| speed.cloudflare.com | 用户主动发起的网速检测 | 约 20 MB 下载、1 MB 上传和延迟请求；服务自然可见出口 IP |

第三方可能按自身政策记录 IP、时间戳、请求或反滥用信息，可用性和额度以其当前规则为准。

## 可选 Key

ipapi.is Key 仅保存在当前输入框和本次检测的内存变量中，刷新即清空。不会写入 localStorage、Cookie、Service Worker 缓存、报告文字或 JSON。不要把 Key 发到聊天或公开仓库。

## PWA 缓存

Service Worker 只缓存本站 HTML、CSS、JavaScript、manifest 和图标，包括测速界面脚本；不缓存跨域检测或测速响应，不把旧数据作为新结果。离线只能打开外壳。

## 测速流量

测速只在主动点击后运行，每次约 21 MB，另有少量延迟请求和协议开销。测速与 DNS 检测互斥，结果不自动写入 DNS 检测报告。

## 分享报告

报告可能包含公网 IP、递归 DNS 出口、ASN、运营商和粗略地区。复制、系统分享和 JSON 下载均由用户主动触发；公开分享前请删减或打码。
