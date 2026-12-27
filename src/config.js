export const site = {
  title: 'PepperCraft',
  author: 'PepperCraft',
  game: 'Minecraft',
  description: 'PepperCraft 玩家 Wiki —— 基于原版，忠于原版 · 简洁，创新。涵盖服务器连接、账号绑定、主城椒谷、经济银行、个人与联盟领地、特色玩法及常用指令。',
  accent: '#72cf52',
  theme: 'auto',
  animations: 'on',
  backToTop: true,
  protectImages: false,
  minecraft: true,
  githubUrl: 'https://github.com/nullpepper/PepperServer-Document',
  journeyLabel: '新手五步上手',
  journeyDescription: '从连接服务器与绑定 QQ 起步，五步完成开荒准备，开启原版生存之旅。',
  searchHint: '搜索指令、玩法、领地或常见问题…',
  demoNotice: 'PepperCraft 服务器玩家文档 · 基于原版，忠于原版 · 非官方 Minecraft 项目，与 Mojang 或 Microsoft 无关。',
  version: 'Java 1.21.6+ · 服务端 26.3',
  about: {
    title: '关于与链接',
    label: '关于与链接',
    icon: 'book-open',
  },
  home: {
    heroImage: 'scenes/vale.webp',
    heroImageSmall: 'scenes/vale-mobile.webp',
    heroAlt: 'PepperCraft 主城椒谷全景',
    startSlug: 'intro',
    startLabel: '新手快速上手',
  },
};

export function aboutTitle() {
  return site.about?.title?.trim() || '关于文档';
}

export const servers = {
  main: {
    name: 'PepperCraft 正版主服',
    description: '正版玩家直连地址，基于原版、忠于原版的纯净生存体验。',
    address: 'pepper.ltd',
    edition: 'java',
    version: '1.21.6+ (26.3)',
    icon: 'sprites/pepper.png',
    status: true,
  },
  offline: {
    name: 'PepperCraft 离线专用',
    description: '离线玩家专用连接地址，使用 1–13 位普通用户名即可直连，无需手动加前缀。',
    address: 'offline.pepper.ltd',
    edition: 'java',
    version: '1.21.6+ (26.3)',
    icon: 'sprites/grass.png',
    status: true,
  },
};

export const categories = [
  { id: 'start', title: '快速开始', icon: 'compass', image: 'sprites/pepper.png', description: '服务器地址、账号绑定、世界规则与界面风格' },
  { id: 'travel', title: '出行与主城', icon: 'map', image: 'sprites/compass.png', description: '主城椒谷导览、高空弹射与传送家点' },
  { id: 'economy', title: '经济、领地与联盟', icon: 'gem', image: 'sprites/diamond.png', description: '物理钻石银行、个人领地、联盟系统与繁荣度核心' },
  { id: 'gameplay', title: '特色玩法', icon: 'pickaxe', image: 'sprites/pick.png', description: '潜行连锁采集与万能方块矿车' },
  { id: 'social', title: '社交、语音与个性', icon: 'users-round', image: 'sprites/voice.png', description: '聊天展示、图片预览、AI 伙伴小椒、语音、称号与动作' },
  { id: 'reference', title: '速查与帮助', icon: 'book-open', image: 'sprites/book.png', description: '全服常用指令速查、常见问题与未开放功能说明' },
];

export const storageKeys = {
  saved: 'peppercraft:wiki:saved:v1',
  progress: 'peppercraft:wiki:progress:v1',
  theme: 'peppercraft:wiki:theme:v1',
};

export const legacyKeys = {
  'peppercraft:wiki:saved:v1': 'lorely:minecraft:saved:v1',
  'peppercraft:wiki:progress:v1': 'lorely:minecraft:progress:v1',
  'peppercraft:wiki:theme:v1': 'lorely:theme:v1',
};

export const journeyTasks = [
  { id: 'bind-account', title: '连接服务器并绑定 QQ', detail: '正版连 pepper.ltd，离线连 offline.pepper.ltd 并在 QQ 主群 754966689 完成绑定。', slug: 'connection' },
  { id: 'read-rules', title: '阅读进服公告与世界设定', detail: '了解全维度死亡不掉落、荒野防炸防烧及进服约定。', slug: 'rules' },
  { id: 'setup-ui', title: '打开 /menu 主菜单并设置界面风格', detail: '使用 /ui 在经典箱子、原生界面与扩展图形界面间自由切换。', slug: 'ui' },
  { id: 'eject-world', title: '在主城输入 /ej 高空弹射出发', detail: '等待 5 秒倒计时空投至主世界随机安全点，自带 20 秒摔落保护。', slug: 'eject' },
  { id: 'claim-and-bank', title: '设家、用金锄圈地并认识钻石银行', detail: '输入 /sethome 设家，用金锄选区执行 /pclaim 保护基地，/bank 存取钻石。', slug: 'claims' },
];
