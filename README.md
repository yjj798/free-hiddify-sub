# free-hiddify-sub

每天自动聚合多个公开免费代理源，生成一份 **Hiddify 可直接导入** 的订阅，供个人合法技术学习使用。

## 订阅地址（Hiddify 里填这个）

```
https://raw.githubusercontent.com/yjj798ai/free-hiddify-sub/main/subscription.txt
```

## 使用方法

1. 安装 Hiddify App（[官网](https://gethiddify.com/) / [GitHub](https://github.com/hiddify/hiddify-app/releases)）。
2. 打开 Hiddify → 新建配置（+）→ 从剪贴板添加 / 或粘贴上面的订阅 URL。
3. 连接后开启「自动选择最低延迟」，国内网站建议设「地区=中国」走直连。

## 更新机制

- GitHub Actions 每天 UTC 02:00（北京时间 10:00）自动运行，也可在 Actions 页面手动触发。
- 流程：抓取多个免费源 → 提取 vless/vmess/trojan/ss 链接 → 去重 → 生成订阅并提交。
- [REPORT.md](REPORT.md) 记录每次各来源的状态与节点数。

## 数据源

- roosterkid/openproxylist
- barry-far/V2ray-config
- wuqb2i4f/xray-config-toolkit
- NiceVPN123/NiceVPN

## 免责声明

- 节点来自公开免费源，质量参差不齐、随时失效，**不保证可用性**。
- 流量经过第三方节点，请勿用于敏感登录、支付或隐私内容。
- 仅供个人合法技术学习，请勿用于违反法律法规或服务的用途。
