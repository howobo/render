/**
 * 站点配置
 * - PASSWORD: 访问密码（明文，按需求保存于此）
 * - DEFAULT_SITES: 首次进入时的默认网址列表
 */
window.NAV_CONFIG = {
  PASSWORD: "123456",

  DEFAULT_SITES: [
    { name: "Google",  url: "https://www.google.com",  icon: "🔎" },
    { name: "GitHub",  url: "https://github.com",      icon: "🐙" },
    { name: "YouTube", url: "https://www.youtube.com", icon: "▶️" },
    { name: "Bilibili",url: "https://www.bilibili.com",icon: "📺" },
    { name: "知乎",    url: "https://www.zhihu.com",   icon: "💡" },
    { name: "ChatGPT", url: "https://chat.openai.com", icon: "🤖" }
  ]
};
