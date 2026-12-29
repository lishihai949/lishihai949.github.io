# Apple 版检测依据与限制 🧭

## 检测模式

- **快速**：2 次 EDNS DNS 出口样本、公网 IPv4/IPv6、2 次 HTTPS 质量测量；跳过第三方 IP 风险与完整 DoH 节点。
- **深度**：6 次 EDNS 样本、公网 IP、ipapi.is/ipwho.is 数据、5 个 DoH 节点与 5 次 HTTPS 质量测量。
- **测速**：独立手动入口，约 20 MB 下载＋1 MB 上传，不自动运行。

报告记录检测模式与范围，未检测项目不冒充正常。

## 公网 IP

IPv4 优先使用 `api64.ipify.org`，IPv6 优先使用 `api6.ipify.org`，并提供备用路径。IPv6 未获得只说明本次未确认。公网 IP 可见是正常现象，不等于 DNS 泄露。

## IP 质量与风险（深度模式）

匿名的 ipapi.is 响应字段有限；完整 `is_datacenter`、`is_vpn`、`is_proxy`、`is_tor`、`is_abuser` 等标志取决于接口与可选 Key。只有字段实际返回时才显示“是/否”。

ipwho.is 的 `connection.type` 可用于显示 hosting、isp、business 等网络类型，不是“纯净度”证明。页面不合成自创总分。

参考：https://ipapi.is/developers.html · https://ipapi.is/free-tier.html · https://ipwhois.io/documentation · https://proxycheck.io/api/#cors_manipulation

## 自动 DNS 出口

通过随机参数 EDNS HTTPS 请求让系统解析随机主机名，再读取递归 DNS 出口。快速 2 次，深度 6 次。

同一服务商出口显示本次未见异常；多个不同且可识别的服务商出口显示疑似泄露；归属不足时显示未知。负载均衡、回退与分流均可能造成差异，单次结果不是永久证明。

Safari 网页不能读取系统 DNS、Private DNS 或 VPN Transport，也不能任意发送 UDP，因此不伪造系统加密状态或 UDP whoami 结果。

## DoH 与 CORS（深度模式）

5 个节点使用 HTTPS DNS JSON 查询。Fetch 的 TypeError 不能可靠区分 CORS、断网、DNS 失败或拦截，页面不会直接声称节点宕机。不同答案可能由 CDN、调度或 EDNS Client Subnet 导致，不直接判为劫持。

## HTTPS 质量

快速连续 2 次、深度连续 5 次阿里 DoH 请求，使用 `performance.now()` 计时，计算中位数、相邻差与失败率。它不是 ICMP Ping、带宽测速或全网稳定性保证。

## 真实网速与动效

浏览器直接请求 `https://speed.cloudflare.com`：

1. 最多 3 次小下载测应用层延迟，取中位值。
2. 下载约 20,000,000 字节；支持 ReadableStream 时逐块累计，否则使用完整 ArrayBuffer，均按实际字节计时。
3. 通过真实 POST 上传 1,000,000 字节。
4. 按实际字节与耗时计算 Mbps。失败、超时或下载不完整时显示错误，不生成虚假速度。

时速表指针使用 0–1000 Mbps 非线性刻度和 CSS 平滑过渡，角度来自实测值。结果只是当前链路的单次估算，不等于运营商签约带宽。

参考：https://speed.cloudflare.com/ · https://github.com/cloudflare/speedtest

## PWA 边界

Service Worker 仅处理同源静态资源，跨域 API 与测速请求直接交给浏览器，不经过缓存或代理。系统 DNS、Private DNS 与 VPN Transport 均不由网页猜测。
