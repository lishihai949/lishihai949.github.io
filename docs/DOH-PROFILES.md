# Apple DoH 配置清单

日期：2026-12-29。所有配置均为全局 DNS、DoH（HTTPS）且可手动移除；不同配置不能理解为多服务商负载均衡。

| 文件 | DoH URL | ServerAddresses | AllowFailover | 当前结论 |
|---|---|---|---|---|
| `alidns-balanced.mobileconfig` | `https://dns.alidns.com/dns-query` | `223.5.5.5`、`223.6.6.6`、`2400:3200::1`、`2400:3200:baba::1` | `true` | 两条 IPv4 云端 DoH 查询通过 |
| `alidns-strict.mobileconfig` | `https://dns.alidns.com/dns-query` | 同上 | `false` | 同一节点；禁止回退，故障时可能断网 |
| `dnspod.mobileconfig` | `https://doh.pub/dns-query` | `1.12.12.12`、`120.53.53.53` | `true` | 两条 IPv4 云端 DoH 查询通过；未打包 IPv6 |
| `cloudflare-unfiltered.mobileconfig` | `https://cloudflare-dns.com/dns-query` | `1.1.1.1`、`1.0.0.1`、`2606:4700:4700::1111`、`2606:4700:4700::1001` | `true` | 当前云主机测试未通过，不代表用户网络也不可用 |
| `hong-kong.mobileconfig` | `https://hkg02.dnscry.pt/dns-query` | `216.250.97.148`、`2406:ef80:1:2173::b5f` | `false` | 官方香港节点；当前云主机返回 503 |
| `tokyo-japan.mobileconfig` | `https://tyo03.dnscry.pt/dns-query` | `45.67.86.123`、`2606:fc40:4002:d::a` | `false` | 官方东京节点；当前云主机返回 503 |
| `los-angeles-us.mobileconfig` | `https://lax01.dnscry.pt/dns-query` | `104.156.154.11`、`2602:f7f8:7:d::a` | `false` | 官方洛杉矶节点；当前云主机返回 503 |
| `onedns-pure.mobileconfig` | `https://doh-pure.onedns.net/dns-query` | `117.50.10.10`、`52.80.52.52`、`2400:7fc0:849e:200::8`、`2404:c2c0:85d8:901::8` | `true` | 历史归档；当前云端未通过，主机名 DNS 记录已变化 |
| `adguard-unfiltered.mobileconfig` | `https://dns-unfiltered.adguard-dns.com/dns-query` | `94.140.14.140`、`94.140.14.141`、`2a10:50c0::1:ff`、`2a10:50c0::2:ff` | `true` | 历史归档；旧主机名当前未正常解析，云端查询未通过 |

## 验证边界

- 已验证：plist 可解析、每份只有一个 DNS payload、URL 为 HTTPS、IP 格式正确、未设置 SupplementalMatchDomains、回退字段与表格一致。
- 未验证：用户东莞运营商网络的实际延迟、可用性、IPv6 实连，以及真实 iPhone Safari 的安装交互。
- 地区节点归属与地址以 dnscry.pt 官方节点页为准；无日志、无主动过滤和 DNSSEC 为服务商声明，不是独立审计结论。

## 来源

- Apple 描述文件安装：https://support.apple.com/zh-cn/102400
- Apple DNS Settings：https://support.apple.com/zh-hans/guide/deployment/dep7e19a4b12/web
- 阿里公共 DNS：https://www.alidns.com/knowledge?mobile=2&type=SETTING_DOCS
- DNSPod 公共 DNS：https://www.dnspod.cn/Products/publicdns
- dnscry.pt 香港：https://www.dnscry.pt/public-resolvers/hkg02
- dnscry.pt 东京：https://www.dnscry.pt/public-resolvers/tyo03
- dnscry.pt 洛杉矶：https://www.dnscry.pt/public-resolvers/lax01
