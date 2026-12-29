# Apple 版检测依据与限制 🧭

## 公网 IP

IPv4 优先使用 `api64.ipify.org`，IPv6 优先使用 `api6.ipify.org`，并提供 ipify / icanhazip 备用路径。IPv6 未获得只说明本次未确认，不直接推断设备、路由器或运营商不支持。

## IP 质量与风险

匿名的 ipapi.is 响应只包含有限字段；`is_datacenter`、`is_vpn`、`is_proxy`、`is_tor`、`is_abuser` 等完整检测标志需要 API Key。页面只有在字段实际存在时才显示“是/否”，否则统一显示“未读取”。

ipwho.is 的 `connection.type` 可用于显示 hosting、isp、business、education、government 等网络类型。它不是“纯净度”证明。页面不合成自创总分。

参考：

- https://ipapi.is/developers.html
- https://ipapi.is/free-tier.html
- https://ipwhois.io/documentation
- https://proxycheck.io/api/#cors_manipulation

## DNS 出口

3 次随机参数 EDNS HTTPS 请求让系统实际解析随机主机名，再读取服务返回的递归 DNS 出口。归属过于笼统时显示无法确认；与预期服务商不一致时，只提示配置未生效、回退、负载均衡或分流等可能，不作绝对泄露断言。

Safari 网页不能任意发送 UDP，所以苹果版不执行安卓版中的 `whoami.akamai.net` UDP 对照。

## DoH 与 CORS

5 个节点均使用 HTTPS DNS JSON 查询。请求成功但浏览器不允许跨域读取时，网页无法获得结果；Fetch 的 TypeError 也不能可靠区分 CORS、断网、DNS 失败或拦截。页面保留这一限制，不将失败直接写成节点宕机。

不同节点答案不一致可能由 CDN、调度或 EDNS Client Subnet 导致。NXDOMAIN、私网、回环、链路本地和未指定地址会作为异常提示，但单次结果仍不是长期结论。

## HTTPS 质量

连续 5 次阿里 DoH 请求使用 `performance.now()` 计时。中位数在排序副本上计算，抖动使用原始成功样本的相邻差，失败率按 5 次计算。它不是 ICMP Ping、带宽测速或全网稳定性保证。

## PWA 边界

Service Worker 仅处理同源静态资源，跨域 API 请求直接交给浏览器，不经过缓存或代理。系统 DNS、Private DNS 与 VPN Transport 均不由网页猜测或编造。
