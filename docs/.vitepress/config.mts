import { defineConfig } from 'vitepress'

export default defineConfig({
  title: 'PepperCraft',
  description: 'PepperCraft 玩家文档',
  lang: 'zh-CN',
  base: '/',

  // 内部设计稿，不属于玩家文档，从站点构建中排除
  srcExclude: [
    'placeholder-engine-design.md',
    'placeholder-engine-phase2-proposal.md',
  ],

  head: [
    ['link', { rel: 'icon', href: '/favicon.ico' }],
    ['meta', { property: 'og:image', content: '/docusaurus-social-card.jpg' }],
  ],

  themeConfig: {
    logo: '/logo.svg',
    siteTitle: 'PepperCraft',

    nav: [
      { text: '开始', link: '/intro' },
      { text: '指令速查', link: '/commands' },
      {
        text: '领地与联盟',
        items: [
          { text: '个人领地', link: '/claims' },
          { text: '联盟系统', link: '/union' },
          { text: '联盟领地与繁荣度', link: '/union-claims' },
        ],
      },
      {
        text: '社区与链接',
        items: [
          {
            text: '官方 QQ 群 (754966689)',
            link: 'http://qm.qq.com/cgi-bin/qm/qr?_wv=1027&k=BNDtGXRLBByex13wKAbcFHKLuNgiJZ7J&authKey=luNiluenZMRaSc37Z3NFAexAJUuNLkJBzPV90DtDookyJ3hqNGfUw7AO7u2zNAtd&noverify=0&group_code=754966689',
          },
          {
            text: '官方网站',
            link: 'https://www.pepper.ltd',
          },
        ],
      },
      { text: 'GitHub', link: 'https://github.com/nullpepper/PepperServer-Document' },
    ],

    sidebar: [
      { text: '文档首页', link: '/intro' },
      {
        text: '快速开始',
        collapsed: false,
        items: [
          { text: '连接、账号与 QQ 群互通', link: '/connection' },
          { text: '世界设定与进服约定', link: '/rules' },
          { text: '主菜单、界面风格与资源包', link: '/ui' },
        ],
      },
      {
        text: '出行与主城',
        collapsed: false,
        items: [
          { text: '主城椒谷与高空弹射', link: '/eject' },
          { text: '传送、家与公共地标', link: '/teleport' },
        ],
      },
      {
        text: '经济、领地与联盟',
        collapsed: false,
        items: [
          { text: '经济与钻石银行', link: '/economy' },
          { text: '个人领地', link: '/claims' },
          { text: '联盟系统', link: '/union' },
          { text: '联盟领地与繁荣度核心', link: '/union-claims' },
        ],
      },
      {
        text: '特色玩法',
        collapsed: false,
        items: [
          { text: '连锁采集', link: '/harvest' },
          { text: '万能方块矿车', link: '/minecart' },
        ],
      },
      {
        text: '社交、语音与个性',
        collapsed: false,
        items: [
          { text: '聊天、物品展示与图片预览', link: '/chat' },
          { text: 'AI 伙伴：小椒', link: '/peppy' },
          { text: '三端互通语音系统', link: '/voice' },
          { text: '称号系统', link: '/titles' },
          { text: '人物动作', link: '/actions' },
        ],
      },
      {
        text: '速查与帮助',
        collapsed: false,
        items: [
          { text: '常用指令速查表', link: '/commands' },
          { text: '常见问题', link: '/faq' },
          { text: '本服未开放的功能', link: '/unavailable' },
        ],
      },
    ],

    search: {
      provider: 'local',
      options: {
        translations: {
          button: { buttonText: '搜索文档', buttonAriaLabel: '搜索文档' },
          modal: {
            noResultsText: '未找到相关结果',
            resetButtonTitle: '清除查询',
            footer: { selectText: '选择', navigateText: '切换', closeText: '关闭' },
          },
        },
      },
    },

    docFooter: {
      prev: '上一篇',
      next: '下一篇',
    },

    outline: {
      label: '本页目录',
    },

    darkModeSwitchLabel: '外观',
    lightModeSwitchTitle: '切换到浅色模式',
    darkModeSwitchTitle: '切换到深色模式',
    sidebarMenuLabel: '菜单',
    returnToTopLabel: '回到顶部',
    langMenuLabel: '语言',
    externalLinkIcon: true,

    footer: {
      message: 'Pepper❤️Craft 服务器文档',
      copyright: 'Copyright © Pepper, All Rights Reserved.',
    },
  },
})
