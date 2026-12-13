/**
 * 个人主页配置文件
 * 修改以下内容即可直接更新页面信息。
 */
window.SITE_CONFIG = {
  // 浏览器标签页标题
  pageTitle: "YYY — 个人主页",

  // 名字
  name: "YYY",

  // 一句话签名
  signature: "“人真的可以改变彼此。”——萨莉·鲁尼《正常人》",

  // 关于我正文在 index.html，这样 GitHub 和 X 可以保持为链接。
  bio: "我正在尝试做些有意思的项目，发布在GitHub和X上。",

  // 联系邮箱（点击“邮箱”链接时自动复制）
  email: "g2951815584@gmail.com",

  // 相册由 import-moments.cmd 生成，详见 MOMENTS.md。不要将原图放入网站目录。

  // 首屏社交入口；正文中的 GitHub 和 X 链接也从这里读取。
  socials: [
    {
      name: "GitHub",
      url: "https://github.com/g2951815584",
      icon: "github",
    },
    {
      name: "X",
      url: "https://x.com/Sturt_YYY",
      icon: "x",
    },
    {
      name: "邮箱",
      action: "copy-email",
      icon: "email",
    },
  ],
};
