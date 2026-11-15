# 15. 命令速查表

## 15.1 账号与登录

只有离线账号（`OF-`）需要这些命令；正版和基岩版不用密码。首次进入的完整流程见[连接与登录](connection.md)的 1.3。

| 命令 | 作用 |
| --- | --- |
| `/register <密码> <密码>` | 首次注册（在登录大厅） |
| `/login <密码>` | 登录（每次进入） |
| `/changepassword <旧密码> <新密码>` | 修改密码 |

> 登录大厅里只能使用认证命令；注册或登录成功后会自动进入服务器。

## 15.2 基础与传送

| 命令 | 作用 |
| --- | --- |
| `/spawn` | 回主城 |
| `/back` | 回上一个位置/死亡点 |
| `/warp court` | 主城观景台 |
| `/warps` | 公共传送点列表 |
| `/tpa <玩家>` | 请求传送到对方 |
| `/tpahere <玩家>` | 请求对方传送到你 |
| `/tpaccept` / `/tpyes` | 接受传送请求 |
| `/tpdeny` / `/tpno` | 拒绝传送请求 |
| `/tpignore` | 忽略传送请求 |

## 15.3 传送点

| 命令 | 作用 |
| --- | --- |
| `/sethome <名字>` | 设置传送点 |
| `/home <名字>` | 前往传送点 |
| `/home` | 传送点列表 |
| `/delhome <名字>` | 删除传送点 |
| `/homelist` | 列出传送点 |
| `/homes` | 传送点界面 |
| `/phome <玩家>.<传送点>` | 访问公开传送点 |

## 15.4 经济

| 命令 | 作用 |
| --- | --- |
| `/balance` | 查看余额 |
| `/pay <玩家> <金额>` | 转账 |
| `/baltop` | 余额排行 |
| `/paytoggle` | 开关接收转账 |
| `/bank` | 银行界面 |
| `/bank add <数量>` | 存钻石 |
| `/bank takeout <数量>` | 取钻石 |

## 15.5 个人领地

| 命令 | 作用 |
| --- | --- |
| `/pclaim` | 领地界面 |
| `/pclaim create <名字>` | 金锄选区创建 |
| `/pclaim auto-create <名字>` | 以站立位置为中心自动创建 21×21 领地 |
| `/pclaim info [领地]` | 领地信息 |
| `/pclaim list [页码]` | 领地列表 |
| `/pclaim rename <领地> <新名>` | 领地改名 |
| `/pclaim select <领地>` | 把领地载入金锄选区 |
| `/pclaim expand <格数> [方向]` | 扩大/收缩选区（不改实际范围） |
| `/pclaim resize <领地>` | 把当前选区应用到领地 |
| `/pclaim quota` | 查看额度 |
| `/pclaim buy <格数>` | 购买额度（当前实际 5 钻石/格） |
| `/pclaim flag <领地> <旗标> <值>` | 玩家级旗标（谁能建造、开箱、进入……） |
| `/pclaim set flag <领地> <旗标> <值>` | 领地级（环境）旗标 |
| `/pclaim explain <领地> <旗标> [player <玩家>]` | 查看某条规则的最终值与来源 |
| `/pclaim set describe <领地> <文本>` | 领地描述（≤128 字） |
| `/pclaim set welcome <领地> <文本>` | 进入提示（≤64 字） |
| `/pclaim set farewell <领地> <文本>` | 离开提示（≤64 字） |
| `/pclaim group <领地> list` | 查看成员组 |
| `/pclaim group <领地> create <组名>` | 新建成员组（上限 4 个） |
| `/pclaim group <领地> assign <玩家> <组名> [时长]` | 把玩家加入组 |
| `/pclaim group <领地> unassign <玩家>` | 移出成员组 |
| `/pclaim group <领地> setflag <组> <旗标> <值>` | 设置组权限 |
| `/pclaim group <领地> delete <组名>` | 删除成员组 |
| `/pclaim member <领地> setflag <玩家> <旗标> <值>` | 单人权限覆盖（需服务器授权） |
| `/pclaim member <领地> clear <玩家>` | 清除单人覆盖（需服务器授权） |
| `/pclaim template list` | 查看权限模板（管理组） |
| `/pclaim template setflag <模板> <旗标> <值>` | 新建/修改模板（管理组） |
| `/pclaim template delete <模板>` | 删除模板（管理组） |
| `/pclaim template apply <领地> <模板> <玩家>` | 给成员套用模板（需服务器授权） |
| `/pclaim ban <玩家> [领地]` | 禁止某人进入/使用领地 |
| `/pclaim unban <玩家> [领地]` | 解除封禁 |
| `/pclaim settp` | 设置领地传送点 |
| `/pclaim home` | 回自己的领地 |
| `/pclaim home transfer <玩家>` | 转让领地 |
| `/pclaim home accept` | 接受转让 |
| `/pclaim delete <领地>` | 删除（10 秒内 `/pclaim confirm`） |
| `/pclaim map` | 领地地图 |
| `/pclaim borders [on\|off]` | 显示/隐藏领地边界（不写=切换） |
| `/pclaim trapped` | 卡住时脱困 |
| `/pclaim gui` | 图形界面 |
| `/pclaim lang <语言>` | 切换领地系统的提示语言 |
| `/pclaim help [all]` | 游戏内帮助 |

> 手里拿**木棍**右键方块，可以在聊天栏直接看到所在领地的摘要。

## 15.6 联盟

| 命令 | 作用 |
| --- | --- |
| `/union` | 联盟界面 |
| `/union create <名字>` | 创建（64 钻石） |
| `/union confirm` | 二次确认 |
| `/union invite <玩家>` | 邀请 |
| `/union accept <联盟编号>` | 接受邀请 |
| `/union join <联盟编号> [留言]` | 申请加入（按对方联盟的加入方式处理） |
| `/union audit list` | 查看待审核申请 |
| `/union audit accept <玩家>` | 通过申请 |
| `/union audit reject <玩家>` | 拒绝申请 |
| `/union info [联盟编号]` | 联盟信息 |
| `/union list` | 联盟列表与编号 |
| `/union chat <消息>` | 联盟频道 |
| `/union account` | 查看金库余额 |
| `/union account deposit <金额>` | 从个人余额存入金库（需存款权限） |
| `/union account withdraw <金额>` | 从金库取到个人余额（需取款权限） |
| `/union rank list` | 查看职位 |
| `/union rank create <职位ID> <等级> [显示名]` | 新建职位 |
| `/union rank delete <职位ID>` | 删除职位 |
| `/union rank setperm <职位ID> <权限> <on|off>` | 设置职位权限 |
| `/union rank set <玩家> <职位ID>` | 调整成员职位 |
| `/union config list` | 查看联盟设置 |
| `/union config get <键>` | 查看单项设置 |
| `/union config set <键> <值>` | 修改设置 |
| `/union kick <玩家>` | 踢人 |
| `/union ban <玩家> [原因]` | 封禁成员 |
| `/union unban <玩家>` | 解除封禁 |
| `/union transfer <玩家>` | 转让盟主 |
| `/union leave` | 退出 |
| `/union disband` | 解散（金库需先取空） |
| `/union rename <新名>` | 改名 |
| `/union logs [条数]` | 联盟审计记录（需「查看审计」权限） |
| `/union setitem` | 设置联盟展示图标 |
| `/union gui` | 打开联盟界面 |
| `/union help` | 帮助 |

> `/union account give`（拨款）、`/union account set`（设定余额）、`/union account log`（流水）目前暂时关闭，执行会提示「金库升级中」或「尚未开放」。
>
> `/union apply` 仍可使用，等同于 `/union join`。
>
> 联盟等级靠活跃度自动升级，不需要也不能由玩家手动调整（见 [7.8 联盟等级](/union#_7-8-联盟等级)）。

## 15.7 联盟领地

| 命令 | 作用 |
| --- | --- |
| `/gclaim` | 联盟领地界面 |
| `/gclaim create <名字>` | 金锄选区创建 |
| `/gclaim auto-create <名字>` | 以站立位置为中心自动创建 21×21 |
| `/gclaim info [领地]` | 信息 |
| `/gclaim list` | 列表 |
| `/gclaim rename <领地> <新名>` | 改名 |
| `/gclaim quota` | 额度 |
| `/gclaim buy <格数>` | 购买额度（当前实际 100 钻石/格，从金库扣） |
| `/gclaim select <领地>` | 把领地载入选区 |
| `/gclaim expand <格数> [方向]` | 扩大/收缩选区 |
| `/gclaim resize <领地>` | 把当前选区应用到领地 |
| `/gclaim flag <领地> <旗标> <值>` | 玩家级默认旗标 |
| `/gclaim set flag <领地> <旗标> <值>` | 领地级（环境）旗标 |
| `/gclaim perm <领地> <职位> <旗标> <值>` | 按职位设置权限 |
| `/gclaim perms <领地>` | 查看职位权限 |
| `/gclaim explain <领地> <旗标> [player <玩家>]` | 查看最终生效的规则与来源 |
| `/gclaim set describe <领地> <文本>` | 领地描述 |
| `/gclaim set welcome <领地> <文本>` | 进入提示 |
| `/gclaim set farewell <领地> <文本>` | 离开提示 |
| `/gclaim ban <玩家> [领地]` | 禁止某人进入/使用联盟领地 |
| `/gclaim unban <玩家> [领地]` | 解除封禁 |
| `/gclaim settp` | 设置联盟领地传送点 |
| `/gclaim tp` | 传送到联盟领地 |
| `/gclaim sub create <名字>` | 子领地 |
| `/gclaim map` | 联盟领地地图 |
| `/gclaim borders [on\|off]` | 显示/隐藏边界 |
| `/gclaim delete <领地>` | 删除（10 秒内 `/gclaim confirm`） |

## 15.8 玩法与社交

| 命令 | 作用 |
| --- | --- |
| `/ej` | 主城弹射到主世界 |
| `/harvest status` | 连锁采集状态 |
| `/title` | 称号界面 |
| `/title list` | 称号列表 |
| `/title select <称号>` | 佩戴称号 |
| `/sit` | 坐下（`/sit toggle` 开关右键自动坐、`/sit playertoggle` 开关坐玩家） |
| `/lay` | 躺下 |
| `/legsup` | 抬腿坐 |
| `/bellyflop` | 趴下 |
| `/spin` | 旋转 |
| `/crawl` | 匍匐前进 |
| `/msg <玩家> <消息>` | 私聊 |
| `/reply <消息>` | 回复私聊 |
| `/ignore <玩家>` | 屏蔽 |
| `/preview cancel` / `/preview history` | 取消/查看图片预览 |
| `/channel` | 聊天频道 |
| `/global` / `/all` / `/shout` | 切到全球频道说话 |
| `/staff <消息>` | 管理组频道（仅管理员） |
| `/interactionvisualizer` / `/iv` | 开关互动可视化显示 |

## 15.9 基岩版表单

这些命令是给基岩版玩家用的表单入口；Java 版玩家也能用，但效果是打开一个图形菜单。

| 命令 | 作用 |
| --- | --- |
| `/tpgui` | 传送菜单 |
| `/msggui` | 私信菜单 |
| `/homegui` | 自己的传送点菜单 |
| `/phomegui` | 公开传送点菜单 |
| `/warpgui` | 公共传送点菜单 |
| `/paygui` | 转账菜单 |

> 死亡后会自动弹出「返回死亡点」表单，不用手动输入。完整说明见[基岩版与跨版本](bedrock.md)的 14.2。
