window.HAIGE_PROFILE_GROUPS = [
  {
    id: 'mainland', icon: '🇨🇳', title: '国内与全球线路', subtitle: '主用与备用分开；不要把多份配置同时当成融合负载均衡。',
    items: [
      {
        name: '阿里 · 均衡回退', emoji: '✅', file: 'profiles/alidns-balanced.mobileconfig',
        tags: ['IPv4＋IPv6', '允许失败回退'], status: 'good', badge: '当前首选',
        summary: 'DoH 加密，保留双栈；特定失败场景可回退系统 DNS，优先减少断网风险。',
        url: 'https://dns.alidns.com/dns-query', addresses: '223.5.5.5 · 223.6.6.6 · 2400:3200::1 · 2400:3200:baba::1',
        verification: '官方端点已核对；当前云主机两条 IPv4 DoH 查询通过。IPv6 因测试环境无出口，未做实连。'
      },
      {
        name: '阿里 · 严格加密', emoji: '🔒', file: 'profiles/alidns-strict.mobileconfig',
        tags: ['IPv4＋IPv6', '禁止明文回退'], status: 'warn', badge: '严格模式',
        summary: '同一阿里双栈节点，但禁止主动失败回退；节点不可达时可能暂时无法联网。',
        url: 'https://dns.alidns.com/dns-query', addresses: '223.5.5.5 · 223.6.6.6 · 2400:3200::1 · 2400:3200:baba::1',
        verification: 'IPv4 DoH 云端查询通过；IPv6 未实连。东莞本地延迟仍需你的手机实测。'
      },
      {
        name: '腾讯 DNSPod', emoji: '🇨🇳', file: 'profiles/dnspod.mobileconfig',
        tags: ['2×IPv4', '允许失败回退'], status: 'good', badge: '国内备用',
        summary: '国内备用线路；只打包官方两条 IPv4，没有虚构 IPv6 地址。',
        url: 'https://doh.pub/dns-query', addresses: '1.12.12.12 · 120.53.53.53',
        verification: '当前云主机两条 IPv4 DoH 查询通过。未配置 IPv6 不代表设备会失去 IPv6 上网能力。'
      },
      {
        name: 'Cloudflare · 无过滤', emoji: '🌐', file: 'profiles/cloudflare-unfiltered.mobileconfig',
        tags: ['IPv4＋IPv6', '允许失败回退'], status: 'warn', badge: '全球备用',
        summary: '公共无过滤线路，双栈 DoH；在广东的实际连通性和延迟取决于你的本地线路。',
        url: 'https://cloudflare-dns.com/dns-query', addresses: '1.1.1.1 · 1.0.0.1 · 2606:4700:4700::1111 · 2606:4700:4700::1001',
        verification: '当前云主机测试未通过，因此不标为“已验证可用”；这也不等于你的网络一定不可用。'
      }
    ]
  },
  {
    id: 'overseas', icon: '🌏', title: '境外地区线路', subtitle: '香港、日本东京、美国洛杉矶均为严格 DoH；节点故障时可能断网。',
    items: [
      {
        name: '香港 · dnscry.pt', emoji: '🇭🇰', file: 'profiles/hong-kong.mobileconfig',
        tags: ['IPv4＋IPv6', '禁止明文回退'], status: 'warn', badge: '香港 hkg02',
        summary: '香港地区 DoH 双栈。服务商声明无日志、无主动过滤；这是服务商政策，不是本站独立审计。',
        url: 'https://hkg02.dnscry.pt/dns-query', addresses: '216.250.97.148 · 2406:ef80:1:2173::b5f',
        verification: '节点地址与官方 hkg02 页面一致；当前云主机请求返回 HTTP 503，东莞实网可用性未验证。'
      },
      {
        name: '日本东京 · dnscry.pt', emoji: '🇯🇵', file: 'profiles/tokyo-japan.mobileconfig',
        tags: ['IPv4＋IPv6', '禁止明文回退'], status: 'warn', badge: '东京 tyo03',
        summary: '日本东京 DoH 双栈；适合需要明确东京节点的场景，不承诺比国内线路更快。',
        url: 'https://tyo03.dnscry.pt/dns-query', addresses: '45.67.86.123 · 2606:fc40:4002:d::a',
        verification: '节点地址与官方 tyo03 页面一致；当前云主机请求返回 HTTP 503，未通过实网验收。'
      },
      {
        name: '美国洛杉矶 · dnscry.pt', emoji: '🇺🇸', file: 'profiles/los-angeles-us.mobileconfig',
        tags: ['IPv4＋IPv6', '禁止明文回退'], status: 'warn', badge: '洛杉矶 lax01',
        summary: '美国洛杉矶 DoH 双栈；跨境物理距离较远，不把地区名称当成速度保证。',
        url: 'https://lax01.dnscry.pt/dns-query', addresses: '104.156.154.11 · 2602:f7f8:7:d::a',
        verification: '节点地址与官方 lax01 页面一致；当前云主机请求返回 HTTP 503，未通过实网验收。'
      }
    ]
  },
  {
    id: 'archive', icon: '🗄️', title: '历史归档 · 暂不建议安装', subtitle: '保留你之前的文件便于追溯，但当前复核未通过，不用“纯净版”标签暗示现在仍可用。',
    items: [
      {
        name: 'OneDNS · 纯净旧版', emoji: '🗄️', file: 'profiles/onedns-pure.mobileconfig',
        tags: ['历史双栈地址', '允许失败回退'], status: 'bad', badge: '当前不推荐',
        summary: '旧版归档。主机名当前 DNS 记录与旧文件不一致，云端 DoH 复核也未通过。',
        url: 'https://doh-pure.onedns.net/dns-query', addresses: '117.50.10.10 · 52.80.52.52 · 2400:7fc0:849e:200::8 · 2404:c2c0:85d8:901::8',
        verification: '旧 IPv4 云端查询返回 503；主机名当前解析结果未返回文件中的旧 IPv6。只作归档，不作推荐。'
      },
      {
        name: 'AdGuard · 无过滤旧版', emoji: '🗄️', file: 'profiles/adguard-unfiltered.mobileconfig',
        tags: ['历史双栈地址', '允许失败回退'], status: 'bad', badge: '当前不推荐',
        summary: '旧版归档。使用的 dns-unfiltered 主机名当前未正常解析，云端查询未通过。',
        url: 'https://dns-unfiltered.adguard-dns.com/dns-query', addresses: '94.140.14.140 · 94.140.14.141 · 2a10:50c0::1:ff · 2a10:50c0::2:ff',
        verification: '旧主机名当前未正常解析，两个旧 IPv4 的云端 DoH 查询均返回 503；不要将它视为当前可用配置。'
      }
    ]
  }
];
