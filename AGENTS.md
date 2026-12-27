# Lorely AI 协作指南

Lorely 用 Markdown 编写游戏词条，通过 Vite 和原生 JavaScript 生成静态 Wiki。当前示例使用 Minecraft Java 版。处理其他游戏时，以用户提供的资料、[站点配置](./src/config.js) 和现有词条为准。

## 先根据任务选择文件

| 用户想做什么 | 从哪里开始 |
| --- | --- |
| 新增或修改词条 | 查看 `content/<分类 ID>/` 下的同类词条。可参考[物品](./content/items/diamond.md)、[装备与配方](./content/equipment/diamond-pickaxe.md)、[图文指南](./content/guides/first-night.md) |
| 修改站名、首页、分类、主题或冒险清单 | 编辑 `src/config.js` 中的 `site`、`categories`、`journeyTasks` |
| 修改侧边栏底部页面 | 在 `src/config.js` 的 `site.about` 设置名称和图标，在 `content/about.md` 编辑正文 |
| 更换图片或标志 | 公开像素图放在 `public/sprites/`，场景图放在 `public/scenes/`，网站图标、侧边栏和加载页共用 `public/favicon.svg`。私有材质见下文“图片混淆” |
| 修改界面或交互 | `src/render.js` 负责站点外框和首页，`src/pages.js` 负责词条、列表等页面，`src/main.js` 负责交互。样式见 `src/style.css` 和 `src/content.css` |
| 扩展 Markdown 或数据格式 | 先读 `src/content.mjs`，再核对 `scripts/wiki-assets.mjs`、`src/data.js` 和对应页面的渲染逻辑 |

先检查工作区已有改动。只改与请求相关的源文件，保留用户已有内容。构建会自动生成词条页面、统计每个分类的词条数并更新反向链接和搜索索引，勿手改 `dist/`。

## 编写词条

1. 从 `categories` 选择已注册的分类。文件放在 `content/<分类 ID>/<slug>.md`，分类下可以再分子目录。未注册的顶层目录不会被扫描。
2. 文件名去掉 `.md` 就是 `slug`，对应页面 `/wiki/<slug>/`。新文件建议用小写英文和连字符。中文和内部空格也可用，避开首尾空白、末尾句点、Windows 保留名和 `index.html`。
3. 检查其他已发布词条的文件名、标题和别名。三者共用一个全站索引，匹配时忽略大小写。不同分类或子目录也不能重名。
4. 沿用同类词条的术语和标签。开头直接说明用途或获取方式，步骤按玩家的操作顺序写。核对游戏版本、配方和数值，缺少依据时省略可选字段，并在交付时说明待确认项。

### 示例词条

在示例数据中，`content/items/torch.md` 可写成下面这样。它引用已有的 `coal` 和 `stick`，无需新增图片。

```markdown
---
title: 火把
summary: 用煤炭和木棍合成，每次得到 4 支，可用于矿道照明。
aliases: [Torch]
tags: [照明, 合成]
stats:
  每份产量: 4 支
recipe:
  - item: coal
    count: 1
  - item: stick
    count: 1
---
# 火把

火把可以照亮矿道，也能用来标记返回入口的方向。

## 合成方法

将 1 个[[coal|煤炭]]放在 1 根[[stick|木棍]]正上方，一次合成 4 支火把。

> [!TIP]
> 进入矿道时沿右墙插火把，返回时让火把始终在左侧。
```

### YAML 字段

文件开头的 YAML 区块和所有字段均可省略。使用时从第一行开始，用两行独立的 `---` 包围字段。用空格缩进，同一层级的键不能重复。

| 字段 | 写法与行为 |
| --- | --- |
| `title`、`summary` | 字符串。标题依次取 `title`、首个一级标题、文件名去掉扩展名后的部分。简介缺省时取首个正文段落 |
| `aliases`、`tags` | 字符串数组。别名可用于双链和搜索，标签可用于分类页筛选和搜索 |
| `sprite`、`image` | 分别为像素图标和封面。填相对 `public/` 的路径，如 `sprites/diamond.png`、`scenes/forest.webp`。没有对应文件时省略 |
| `rarity`、`stats` | 稀有度为字符串。速览属性为键值表，值只接受字符串、有限数字或布尔值，带单位的数值写成字符串 |
| `recipe` | 每份配方的材料列表。`item` 必须是已发布词条的 **slug**，标题和别名不能代替它。`count` 为正整数，默认 `1`。有可视化配方时通常可省略本字段 |
| `drops` | Minecraft 掉落物字符串数组，填在掉落物品的方块或生物词条中。例如在[钻石矿石](./content/blocks/diamond-ore.md)中写 `drops: [diamond]`，钻石的来源就会列出钻石矿石。支持已发布词条的 slug、标题或别名 |
| `updated` | 真实更新日期，如 `"2026-12-18"`。首页最近更新按此字段降序展示前四篇 |
| `featured` | 非负数。打开搜索框且未输入关键词时，正数越小越靠前。省略或填 `0` 表示不置顶 |
| `draft` | 布尔值。设为 `true` 会从页面、搜索和可引用的配方材料中排除该词条 |

### 正文与引用

- 页面会显示标题并移除正文开头的一级标题。章节从 `##` 开始，二级及以下标题自动生成目录。原始 HTML 已禁用。
- 双链支持 `[[钻石]]`、`[[diamond|钻石]]` 和 `[[钻镐]]`。省略显示文字时直接显示输入的目标。也可写相对文件链接，如从 `items/` 链接到 `[工作台](../blocks/crafting-table.md)`。成功解析的词条链接和配方材料都会产生反向链接。
- 正文插图写成 `![森林](/scenes/forest.webp)`，保留开头的 `/`。提示块沿用示例中的引用格式，支持 `NOTE`、`TIP`、`IMPORTANT`、`WARNING` 和 `CAUTION`。
- 只改显示名称时，保留原文件名，并考虑把旧标题加入 `aliases`。重命名文件会改变网址和收藏标识。移动、改名、删除或转为草稿前，查找双链、相对路径、配方、首页入口和清单中的引用。别名不能恢复旧网址。

### 图片混淆

**全站自动混淆**　在 [src/config.js](./src/config.js) 中将 `site.protectImages` 设为 `true`。默认值为 `false`，关闭时 `public/` 中的文件原样发布。开启后继续用 `sprite: sprites/diamond.png` 和 `![森林](/scenes/forest.webp)` 等原有写法。`npm run dev` 按需生成展示图，`npm run build` 自动处理 `public/` 下的内容图片，只向 `dist/` 写入对应的 `.limg` 展示图，如 `sprites/diamond.png.limg`。无需运行手动打包命令，也不要把生成路径写回词条。

- [自动处理脚本](./scripts/protect-images.mjs)按扩展名识别 PNG、JPEG、WebP、GIF、AVIF、SVG 和 TIFF，包含未引用的文件。保留像素尺寸和透明度，大幅不透明 JPEG、WebP 和 AVIF 使用有损压缩，SVG 转为位图。APNG 请先转为动画 WebP。转换失败或与已有文件重名会中止构建。
- 网站图标 `public/favicon.svg`、已有的 `.limg` 和其他文件原样保留。外链不处理。自定义 CSS、手写下载链接和第三方插件中的路径不会自动替换。切换配置后重新构建，核对发布目录和页面显示。

**手动处理私有原图**　全站开关只影响站点输出，公开仓库里的 `public/` 原图仍可被下载。两种方式可以一起使用。需要避免提交原图时，把原图放在项目根目录的 `private-images/`。该目录由 Git 忽略，本地开发服务也拒绝直接访问。已经提交或发布过的原图可能仍留在历史版本和缓存中。

1. 在本地把需要展示的静态 PNG、JPEG 或 WebP 放入 `private-images/`，可分子目录。例如 `private-images/items/sword.png`。只放打算生成展示版的图片，文件名会公开。
2. 运行 `npm run pack:images`。[处理脚本](./scripts/pack-images.mjs)会递归生成 `public/packed/items/sword.limg`，清除元数据、保留透明度，最长边默认限制为 1024 像素，不放大小图。可用 `npm run pack:images -- 256` 将本次所有图片的最长边限制为 256 像素。避免同目录同名不同扩展名。
3. 把脚本输出的路径填入 `sprite: packed/items/sword.limg` 或 `image: packed/items/sword.limg`，正文用 `![长剑](/packed/items/sword.limg)`。分类图、首页横幅、服务器图标、团队头像和皮肤也可用 `.limg`。皮肤展示版的尺寸仍须满足下文的模型要求。
4. 源图更新后重新运行命令。提交 Markdown 和生成的 `.limg` 即可，普通构建无需原图。删除或改名时检查旧的 `public/packed/` 文件，脚本不会自动删除它们。不要将原图副本留在 `public/`，也不要提交原图。

混淆图片依赖 JavaScript。浏览器可以还原展示版，用户仍能截图或提取像素，尤其是原尺寸的小图标和皮肤。对需要保密的材质，只使用可公开的缩略图、带水印的预览图或渲染截图。修改后运行 `node --test tests/packed-images.test.mjs`。

### Minecraft 组件

先检查 `site.minecraft`，设为 `false` 时扩展语法按普通 Markdown 处理。示例见[远行者之镐](./content/equipment/traveler-pickaxe.md)和[服务器状态](./content/guides/server-status.md)。

- 用 `:item[diamond]` 插入图标和词条标题，用 `:item[diamond|钻石材料]` 自定义文字。支持 slug、标题和别名。在 Markdown 表格中把分隔符写成 `\|`。未发布的目标会标为 `wiki-missing`。
- 物品提示框复用 `sprite`、`rarity`、`stats`。在被引用词条的 YAML 中可加 `lore: [矿道尽头，仍有星光。]` 和 `enchantments: [效率 IV, 耐久 III]`，两者均为字符串数组。没有 Lore 时使用简介。
- 修改提示框配色时，编辑 [src/item-tooltip.css](./src/item-tooltip.css) 顶部的 `.item-tooltip` 变量。`--tooltip-bg` 和 `--tooltip-border` 控制背景、边框，`--tooltip-rarity`、`--tooltip-enchantments`、`--tooltip-lore` 控制稀有度、附魔和物品描述的文字颜色。
- 在 `command` 代码块内写单行指令，如 `/help`，或写 YAML。必填 `command`，以 `/` 开头。可选 `description`、`permission`、`cooldown` 为字符串，`args` 为参数名到说明的字符串映射。可用 `<必填>`、`[可选]` 标记参数。按实际插件配置写权限和冷却时间。

#### Minecraft 彩色文本

在词条或关于页用 `:mc[§6§l[向导]§r Fern]` 插入行内文字。方括号可以成对嵌套，单独的方括号写成 `\[`、`\]`。多行消息用 `mc-text` 代码块，也可写 `mc` 或 `minimessage`。两种颜色格式可以混用，完整示例见[彩色聊天与称号](./content/guides/colored-text.md)。

````markdown
```mc-text
§6§l[向导] §r§fFern §8› §a集合！§r 主城东门见。
<bold><gradient:#86efac:#7dd3fc>星光矿道</gradient></bold> · <gold>四人小队</gold>
```
````

- 传统格式支持 `§` 和 `&`，包括下文 MOTD 列出的 RGB 写法、样式和重置。正文、物品提示框和权限组对比使用 Java 版规则。普通段落中未用 `:mc[]` 包裹的文字、行内代码和指令中的颜色标记按原文显示。
- 支持 MiniMessage 的命名色、`<#55ff77>`、`<color:gold>`（别名 `colour`、`c`），以及 `bold/b`、`italic/i/em`、`underlined/u`、`strikethrough/st`。标签可嵌套，用同名结束标签恢复上一层样式。`<!bold>` 或 `<bold:false>` 关闭加粗，`<reset>` 重置，`<newline>` 和 `<br>` 换行。
- `<gradient:red:gold:yellow>` 按字渐变，`<transition:red:gold:0.5>` 取一个过渡色，末尾可选相位范围为 -1 至 1。`<rainbow>` 支持反向和整数相位，如 `<rainbow:!2>`。这些颜色静态显示。
- `\<` 显示字面量 `<`。`obfuscated/obf` 和 `§k` 保留可读文字。仅解析上述显示样式，`click`、`hover` 等不支持的标签按原文显示。消息内部不再解析 Markdown 或双链。
- 物品的 `lore` 和 `enchantments` 每行可直接填颜色代码或标签，无需 `:mc[]`。建议用 YAML 单引号包围，如 `lore: ['&b矿道尽头，<gold>仍有星光。</gold>']`。每行样式独立，未指定颜色时沿用提示框配色。
- 修改[彩色文本解析](./src/minecraft-text.js)或[样式](./src/minecraft-text.css)后运行 `node --test tests/minecraft-text.test.mjs tests/minecraft.test.mjs`。核对深浅主题的对比度、长句换行、纯文本摘要和搜索。

#### 可视化配方

每张配方使用一个 `crafting` 代码块。工作台配方省略 `type`，用 `grid` 指定 2×2 或 3×3 方阵，空格填 `null`。无序配方改用 `ingredients` 列出 1 至 9 个材料，重复材料逐格填写。两种写法互斥。

````markdown
```crafting
grid:
  - [diamond, diamond, diamond]
  - [null, stick, null]
  - [null, stick, null]
result: diamond-pickaxe
count: 1
```
````

其他工作站用 `type` 选择，按下表填写材料，省略 `grid` 和 `ingredients`。完整示例见[工作站配方](./content/guides/workstation-recipes.md)。

| 工作站 | `type` | 必填材料 | 可选燃料 |
| --- | --- | --- | --- |
| 熔炉 | `furnace` | `input` 原料 | `fuel` |
| 酿造台（炼药台） | `brewing` | `ingredient` 药材、`base` 基底药水或水瓶 | `fuel` |
| 锻造台 | `smithing` | `template` 锻造模板、`base` 装备、`addition` 添加材料 | — |
| 切石机 | `stonecutting` | `input` 原料 | — |

````markdown
```crafting
type: furnace
input: cobblestone
fuel: coal
result: stone
```
````

- 所有配方的 `result` 默认是当前词条。在指南中展示其他产物时需明确填写。材料、燃料和产物均可用已发布词条的 slug、标题或别名，建议使用 slug。
- `count` 是每份配方的产量，填正整数，默认 1。酿造台限 1 至 3 瓶。例如 `count: 3` 表示用 1 份药材和 3 瓶基底酿出 3 瓶药水。
- 侧栏优先使用非空的 `recipe`，否则从第一张产出当前词条的配方汇总用量。燃料可供多次使用，`fuel` 会显示在配方中，参与搜索和反向链接，但不计入侧栏用量。

#### 村民交易

每个 `trade` 代码块用 `trades` 列出至少一笔交易。下例取自[村民](./content/mobs/villager.md)词条，价格、等级和次数采用示例服务器的自定义设置。

````markdown
```trade
profession: 工具匠
level: 学徒
trades:
  - cost: { item: iron-ingot, count: 4 }
    result: emerald
    maxUses: 10
  - level: 大师
    cost:
      - { item: emerald, count: 6 }
      - diamond
    result: diamond-pickaxe
    maxUses: 2
```
````

- `profession` 默认为“村民”。可选的 `level` 填新手、学徒、老手、专家、大师，或对应的整数 1 至 5。单笔交易的等级优先于代码块的默认等级。
- 每笔交易必填 `cost` 和 `result`。支付一项时可直接写 `cost: emerald` 或用 `{ item, count }` 指定数量，支付两项时用列表。物品均可用已发布词条的 slug、标题或别名引用。
- 与 `result` 同级的 `count` 表示换得的数量。支付和换得的数量都默认为 1。`count` 和可选的交易次数上限 `maxUses` 均须为正整数。可按职业、等级和物品标题搜索交易所在词条。

#### 物品来源与用途

启用 `site.minecraft` 后，构建时会在相关词条末尾和目录中自动添加“物品来源”和“物品用途”。没有数据的栏目会隐藏。可在[绿宝石](./content/items/emerald.md)页面查看交易示例。

- 已发布词条中的 `recipe`、`crafting` 和 `trade` 会为产物登记来源，为材料、燃料和支付物品登记用途。燃料单独标注。`drops` 只为掉落物登记来源。
- 相同配方或交易自动去重。点击制作方式或职业可跳到对应配方或交易行，重复配方优先链接到产物词条。普通双链、`:item[]` 和 `content/about.md` 中的组件不参与汇总。
- 修改或删除物品时检查上述字段、代码块及 `:item[]` 的引用。配方、交易或掉落物引用未发布词条会导致构建失败。改动组件后运行 `node --test tests/minecraft.test.mjs`。

#### 服务器信息与状态

在 `server` 代码块中用 YAML 选择一种写法。

- **复用配置**时只写 `id: demo`，对应 [src/config.js](./src/config.js) 独立导出的 `servers.demo`。该示例使用 MCStatus.io 的演示地址 `demo.mcstatus.io`，已设 `status: true`。修改 ID 时同步检查引用它的代码块。
- **直接填写**时省略 `id`，必填 `address`（域名或 IP）。可以带 `:端口`，或单独填整数 `port`，两者互斥。可选 `name`、`description`、`icon`（相对 `public/` 的路径）、`edition`（默认 `java`，基岩版用 `bedrock`）、`version`（优先显示此值，未填时取接口返回值）和布尔值 `status`。

`status` 默认关闭。开启后，卡片接近可视区域时，访客浏览器会将服务器地址发送给 MCStatus.io，查询状态、人数、版本和公告（MOTD）。构建时不发请求。结果会短暂缓存，支持手动刷新。验证时分别检查在线、离线和查询失败三种情况。

**彩色公告（MOTD）**

在游戏服务器上配置公告，Wiki 会自动读取颜色。词条只需引用已开启查询的服务器，例如下方的演示服。`description` 是独立的静态简介，按纯文本显示。

````markdown
```server
id: demo
```
````

例如 `§a§l欢迎加入 §bLorely §r· §e生存服` 会依次显示绿色粗体、青色、默认色和黄色。Java 版换色会清除已有文字样式，基岩版保留样式，跨版本需要清除样式时使用 `§r`。

- 支持 `§0` 至 `§9`、`§a` 至 `§f`、RGB 写法 `§#55FF77` 和 `§x§5§5§F§F§7§7`。兼容常见插件的 `&a`、`&#55FF77` 等写法。优先使用 `§`，避免与普通文本中的 `&` 混淆。
- `§l` 加粗，`§o` 斜体，`§r` 重置。Java 版 `§m` 为删除线、`§n` 为下划线，基岩版这两个代码表示材质颜色。`§k` 保留原文，不做随机闪烁。
- [状态查询](./src/server-status.js) 优先读取 `motd.raw`，缺失或为空时回退到 `motd.clean`。[公告渲染](./src/motd.js)也支持上述 MiniMessage 显示样式。只有 `<b>`、`<i>`、`<u>` 这类单字母标签时保留原文，可用 `<bold>` 等完整标签。仅允许预定义样式和六位十六进制颜色，使用 `textContent` 写入文字，忽略 `motd.html`，保留换行。
- [服务器卡片](./src/server.css)中的彩色公告沿用卡片背景，与正文共用[按主题调整文字明度的样式](./src/minecraft-text.css)。验证两种主题下的多行公告、颜色重置、基岩版扩展色，以及刷新后切回纯文本或离线时是否清除了旧样式。

#### 权限组对比

在词条或关于页用 `permissions` 代码块展示各等级的价格和权限。完整示例见[会员等级与权限](./content/guides/permission-groups.md)。价格和权限由作者填写，组件不连接服务器或处理支付。

````markdown
```permissions
title: 会员等级
groups:
  - { name: 普通玩家, price: 免费 }
  - { name: VIP, price: ¥15 / 月, highlight: true }
  - { name: SVIP, price: ¥30 / 月 }
permissions:
  - name: 返回主城
    values: [true, true, true]
  - name: 家园上限
    values: [1, 3, 5]
  - name: 彩色聊天
    node: chat.color
    values: [false, true, true]
  - name: 聊天前缀
    values: ['§7[玩家]', '§a[VIP]', '<gold>[SVIP]</gold>']
```
````

- `title` 默认为“权限组对比”。`groups` 至少列出两个等级，每个等级必填 `name`。可选的 `price` 填非负数字或文字，如 `500 游戏币`、`¥30 / 月`，省略时隐藏该等级的价格。`highlight: true` 用站点强调色突出整列。
- `permissions` 至少有一行，每行填 `name` 和 `values`，可用 `node` 补充插件权限节点。**按 `groups` 的顺序为每个等级填一个值**，调整等级顺序时同步调整每一行。用布尔值 `true` 和 `false` 显示对勾和叉号，也可填数字或文字，如 `30 秒`、`不限`。
- 等级名称和文字型权限值可直接写颜色代码或 MiniMessage，建议用 YAML 单引号包围。等级名去除样式后不能重名，权限项名称也不能重复，比较时忽略大小写和首尾空白。
- 同时存在相同项和差异项时，表格会显示“仅显示差异”开关。筛选按每行的显示内容比较，保留颜色不同的称号，忽略整列高亮。窄屏下可横向滚动，首列固定。修改[组件](./src/permissions.mjs)或[样式](./src/permissions.css)后运行 `node --test tests/minecraft.test.mjs`。

#### 玩家皮肤与团队

`skin` 和 `team` 都由 `site.minecraft` 控制。完整示例见[玩家皮肤与开发团队](./content/guides/player-skins.md)。

````markdown
```skin
name: 林间旅人
src: skins/fern.png
model: auto
```

```team
members:
  - name: Fern
    role: 玩法设计
    skin: skins/fern.png
  - name: Iris
    role: 视觉设计
    skin: skins/iris.png
```
````

- **皮肤预览**　在 `skin` 中用 `src` 指定皮肤，`name` 和 `model` 可省略。也可只写一行 `skins/fern.png`。拖动模型或聚焦后按方向键旋转，按 `Home` 重置视角，点击图层按钮切换外层。
- **团队成员**　在 `team` 中用 `members` 列出至少一名成员，也可直接写 YAML 列表。每人必填 `name`，可选 `role`、`description` 和 `link`（HTTPS 链接）。填 `skin` 可点击头像查看 3D 皮肤，也可改用 `avatar` 指定普通本地头像。两者互斥，都省略时显示姓名首字。只有填写 `skin` 的成员可设置 `model`。
- **文件与模型**　`src`、`skin` 和 `avatar` 均填相对 `public/` 的路径，省略 `public/` 前缀。皮肤使用本地 PNG 或由它生成的 `.limg` 展示文件，支持 64×64、旧版 64×32（仅宽臂）及其等比例整数倍尺寸。`model` 默认用 `auto` 根据手臂贴图的透明留白判断，也可指定 `classic`（宽臂）或 `slim`（细臂）。浏览器按需加载皮肤，预览失败时按页面提示检查路径、格式和尺寸。

## 定制站点

在 `src/config.js` 中优先使用现有配置项。

- **站点信息**　`site.title`、`game`、`version`、`description`、`author` 控制名称、游戏、版本、简介和署名。`site.githubUrl` 填 HTTPS 地址，留空可隐藏按钮。更换游戏时同步核对 `demoNotice` 和首页文案。
- **外观**　`site.accent` 设置强调色。`theme` 默认 `'auto'`，跟随系统并允许手动切换，`'light'` 和 `'dark'` 强制指定配色。`animations` 默认 `'on'`，也可用 `'off'` 禁用或 `'system'` 跟随系统。`backToTop` 使用布尔值。
- **图片混淆**　`site.protectImages` 默认关闭。设为 `true` 自动混淆本地内容图片，详见[图片混淆](#图片混淆)。
- **首页**　`site.home` 中的 `heroImage`、`heroImageSmall` 和 `heroAlt` 控制横幅、小屏横幅和替代文字。`startSlug` 填已发布词条的 slug，`startLabel` 设置按钮文字。目标缺失时按钮会转向最近更新。
- **分类**　在 `categories` 添加包含 `id`、`title`、`icon`、`description` 的对象，按需填 `image`，再创建同名内容目录。`id` 使用唯一的字母、数字、下划线或连字符组合。`icon` 取自 `src/icons.js` 的 `nodes`，新增 Lucide 图标时同时导入并注册。
- **冒险清单**　`journeyTasks` 每项使用 `{ id, title, detail, slug }`。任务进度按 `id` 保存，修改文案时保持 ID 稳定。`slug` 和首页的 `startSlug` 都要与目标文件名大小写一致。空数组可隐藏清单入口。`site.journeyLabel` 和 `site.journeyDescription` 控制清单的标题和说明。

### 侧边栏底部页面

- 在 [src/config.js](./src/config.js) 的 `site.about` 中设置 `title`，默认值为“关于文档”。侧栏、面包屑、页面标题和浏览器标签页共用这个名称。若只想缩短侧栏文字，可另设 `label`，如“关于”。`icon` 填 [src/icons.js](./src/icons.js) 已注册的 Lucide 图标键，如 `book-open`。
- 在 [content/about.md](./content/about.md) 里用 Markdown 写正文，章节从 `##` 开始。页面标题以配置为准，会自动略过正文开头的一级标题。可用 YAML 的 `summary` 设置页面描述，默认取正文首段。
- 支持 `[[钻石]]`、`[工作台](./blocks/crafting-table.md)` 等词条链接，也支持提示块和 Minecraft 组件。可视化配方须用 `result` 指定产物词条。图片路径相对 `public/`，以 `/` 开头，如 `![森林](/scenes/forest.webp)`。
- 改名后页面地址仍为 `/about/`。该页不计入词条总数，也不出现在站内搜索和最近更新中。

## 本地验证与交付

使用 Node.js 20.19 及以上的 20.x 版本，或 22.12 及以上版本。在仓库根目录执行命令。

| 目的 | 命令 |
| --- | --- |
| 首次安装锁文件中的依赖 | `npm ci` |
| 本地生成混淆展示图 | `npm run pack:images` |
| 边编辑边预览 | `npm run dev` |
| 验证内容并生成静态页面 | `npm run build` |
| 本地查看最近一次构建 | `npm run preview` |
| 工作区有 `tests/*.test.mjs` 时运行测试 | `npm test` |

按修改范围检查结果。

- **内容**　运行构建，确认新增词条出现在 `dist/wiki-data.json` 中，目标页面位于 `dist/wiki/<slug>/index.html`。缺失的配方材料会使构建失败。未解析的双链只会标记为 `wiki-missing`，相对链接和图片也可能失效，需单独核对。
- **界面**　检查桌面和手机宽度下的相关页面。改动配色或动效时检查对应设置，改动交互时验证键盘操作和焦点。保留现有像素图的整数倍缩放。
- **框架**　检查直接打开页面和站内跳转两种路径。构建时预渲染 HTML，浏览器按需请求正文 `body.json` 和全文索引 `wiki-search.json`。生成链接时复用 `base` 或 `entry.url`。

交付时简要列出改动文件、实际执行的验证和未确认事项。如果只能通过聊天提供内容，给出目标文件路径和可直接保存的 Markdown 或配置片段。
