window.HAIGE_PROFILE_GROUPS = [
  {
    title: '🇨🇳 国内线路',
    subtitle: '广东东莞日常优先测试；实际延迟以你的运营商为准。',
    profiles: [
      {
        icon: '✅', title: '阿里 · 均衡回退', provider: 'AliDNS · 推荐日常使用',
        file: 'profiles/alidns-balanced.mobileconfig', url: 'https://dns.alidns.com/dns-query',
        addresses: ['223.5.5.5', '223.6.6.6', '2400:3200::1', '2400:3200:baba::1'],
        tags: ['DoH', '2×IPv4', '2×IPv6'], mode: '允许失败回退',
        description: '兼顾国内访问与断网风险；DoH 不可用时允许系统回退默认 DNS。',
        test: '当前云主机两条 IPv4 的标准 DoH 查询均通过；未在你的手机实测。', testClass: 'good',
        official: 'https://www.alidns.com/knowledge?mobile=2&type=SETTING_DOCS'
      },
      {
        icon: '🔒', title: '阿里 · 严格加密', provider: 'AliDNS · 禁止明文回退',
        file: 'profiles/alidns-strict.mobileconfig', url: 'https://dns.alidns.com/dns-query',
        addresses: ['223.5.5.5', '223.6.6.6', '2400:3200::1', '2400:3200:baba::1'],
        tags: ['DoH', '2×IPv4', '2×IPv6'], mode: '禁止失败回退',
        description: '与推荐配置使用相同节点，但 DoH 失败时不主动回落到系统默认 DNS。',
        test: '当前云主机两条 IPv4 的标准 DoH 查询均通过；严格模式存在断网风险。', testClass: 'warn',
        official: 'https://www.alidns.com/knowledge?mobile=2&type=SETTING_DOCS'
      },
      {
        icon: '🐧', title: '腾讯 DNSPod', provider: 'DNSPod · 国内备用',
        file: 'profiles/dnspod.mobileconfig', url: 'https://doh.pub/dns-query',
        addresses: ['1.12.12.12', '120.53.53.53'],
        tags: ['DoH', '2×IPv4'], mode: '允许失败回退',
        description: '国内备用线路；此配置只含 IPv4 入口，不冒充双栈 DoH。',
        test: '当前云主机两条 IPv4 的标准 DoH 查询均通过；未在你的手机实测。', testClass: 'good',
        official: 'https://www.dnspod.cn/Products/publicdns'
      }
    ]
  },
  {
    title: '🌍 全球与地区节点',
    subtitle: '用于切换测试，不承诺在东莞你的网络中一定可用。',
    profiles: [
      {
        icon: '☁️', title: 'Cloudflare · 无过滤', provider: '1.1.1.1 · 全球 Anycast',
        file: 'profiles/cloudflare-unfiltered.mobileconfig', url: 'https://cloudflare-dns.com/dns-query',
        addresses: ['1.1.1.1', '1.0.0.1', '2606:4700:4700::1111', '2606:4700:4700::1001'],
        tags: ['DoH', '2×IPv4', '2×IPv6'], mode: '允许失败回退',
        description: '标准无过滤线路；Anycast 自动分配节点，不保证固定国家或地区。',
        test: '当前云主机测试未通过；不代表你的手机网络也不可用。', testClass: 'warn',
        official: 'https://developers.cloudflare.com/1.1.1.1/'
      },
      {
        icon: '🇭🇰', title: '香港 · dnscry.pt', provider: 'hkg02 · 官方香港独立节点',
        file: 'profiles/hong-kong.mobileconfig', url: 'https://hkg02.dnscry.pt/dns-query',
        addresses: ['216.250.97.148', '2406:ef80:1:2173::b5f'],
        tags: ['DoH', 'IPv4', 'IPv6'], mode: '禁止失败回退',
        description: '固定香港节点；服务商声明不存查询日志、不主动过滤并支持 DNSSEC。',
        test: '官方地址与 DNS 记录一致；当前云主机返回 503，未在手机实测。', testClass: 'warn',
        official: 'https://www.dnscry.pt/public-resolvers/hkg02'
      },
      {
        icon: '🇯🇵', title: '日本东京 · dnscry.pt', provider: 'tyo03 · 官方东京独立节点',
        file: 'profiles/tokyo-japan.mobileconfig', url: 'https://tyo03.dnscry.pt/dns-query',
        addresses: ['45.67.86.123', '2606:fc40:4002:d::a'],
        tags: ['DoH', 'IPv4', 'IPv6'], mode: '禁止失败回退',
        description: '固定东京节点；适合与香港线路交叉测试延迟和可用性。',
        test: '官方地址与 DNS 记录一致；当前云主机返回 503，未在手机实测。', testClass: 'warn',
        official: 'https://www.dnscry.pt/public-resolvers/tyo03'
      },
      {
        icon: '🇺🇸', title: '美国洛杉矶 · dnscry.pt', provider: 'lax01 · 官方洛杉矶独立节点',
        file: 'profiles/los-angeles-us.mobileconfig', url: 'https://lax01.dnscry.pt/dns-query',
        addresses: ['104.156.154.11', '2602:f7f8:7:d::a'],
        tags: ['DoH', 'IPv4', 'IPv6'], mode: '禁止失败回退',
        description: '固定洛杉矶节点；从东莞使用时通常需要重点观察延迟与稳定性。',
        test: '官方地址与 DNS 记录一致；当前云主机返回 503，未在手机实测。', testClass: 'warn',
        official: 'https://www.dnscry.pt/public-resolvers/lax01'
      }
    ]
  },
  {
    title: '🗄️ 历史归档',
    subtitle: '仅用于保存你之前的整套配置，当前复核未通过，不建议安装。',
    archived: true,
    profiles: [
      {
        icon: '🧭', title: 'OneDNS · 纯净版', provider: '旧版备选 · 当前不推荐',
        file: 'profiles/onedns-pure.mobileconfig', url: 'https://doh-pure.onedns.net/dns-query',
        addresses: ['117.50.10.10', '52.80.52.52', '2400:7fc0:849e:200::8', '2404:c2c0:85d8:901::8'],
        tags: ['DoH', '历史双栈地址'], mode: '允许失败回退',
        description: '保留旧配置作归档；当前主机名 DNS 记录已变化，不能继续当作已验证主力。',
        test: '当前云主机查询未通过，且主机名当前未返回文件中的 IPv6 地址。', testClass: 'bad',
        official: 'https://onedns.net/personal'
      },
      {
        icon: '🛡️', title: 'AdGuard · 无过滤旧版', provider: '旧版备选 · 当前不推荐',
        file: 'profiles/adguard-unfiltered.mobileconfig', url: 'https://dns-unfiltered.adguard-dns.com/dns-query',
        addresses: ['94.140.14.140', '94.140.14.141', '2a10:50c0::1:ff', '2a10:50c0::2:ff'],
        tags: ['DoH', '历史双栈地址'], mode: '允许失败回退',
        description: '保留旧配置作归档；旧主机名当前无法正常解析，不建议继续安装使用。',
        test: '旧主机名当前未正常解析，两个 IPv4 的云端 DoH 查询均未通过。', testClass: 'bad',
        official: 'https://adguard-dns.io/en/public-dns.html'
      }
    ]
  }
];
