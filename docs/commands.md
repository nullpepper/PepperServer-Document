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
| `/pclaim info [领地]` | 领地信息 |
| `/pclaim list` | 领地列表 |
| `/pclaim rename <领地> <新名>` | 领地改名 |
| `/pclaim select <领地>` | 选中领地范围 |
| `/pclaim quota` | 额度 |
| `/pclaim buy <格数>` | 购买额度 |
| `/pclaim expand <格数> [方向]` | 扩边 |
| `/pclaim resize <领地>` | 重划 |
| `/pclaim set flag <领地> <旗标> <值>` | 领地级旗标 |
| `/pclaim group <领地> list` | 查看成员组 |
| `/pclaim group <领地> create <组名>` | 新建成员组 |
| `/pclaim group <领地> assign <玩家> <组名> [时长]` | 把玩家加入组 |
| `/pclaim group <领地> unassign <玩家>` | 移出成员组 |
| `/pclaim group <领地> setflag <组> <旗标> <值>` | 设置组权限 |
| `/pclaim group <领地> delete <组名>` | 删除成员组 |
| `/pclaim ban <玩家> [领地]` | 禁止某人进入/使用领地 |
| `/pclaim unban <玩家> [领地]` | 解除封禁 |
| `/pclaim settp` | 设置领地传送点 |
| `/pclaim home` | 回自己的领地 |
| `/pclaim home transfer <玩家>` | 转让 |
| `/pclaim home accept` | 接受转让 |
| `/pclaim delete <领地>` | 删除 |
| `/pclaim map` | 打开领地地图 |
| `/pclaim borders` | 显示领地边界 |
| `/pclaim trapped` | 脱困 |
| `/pclaim gui` | 图形界面 |
| `/pclaim help` | 游戏内帮助 |

## 15.6 联盟

| 命令 | 作用 |
| --- | --- |
| `/union` | 联盟界面 |
| `/union create <名字>` | 创建（64 钻石） |
| `/union confirm` | 二次确认 |
| `/union invite <玩家>` | 邀请 |
| `/union accept <联盟编号>` | 接受邀请 |
| `/union join <联盟编号> [留言]` / `/union apply <联盟编号> [留言]` | 申请加入 |
| `/union audit` | 申请审核界面 |
| `/union info [联盟编号]` | 联盟信息 |
| `/union list` | 联盟列表与编号 |
| `/union chat <消息>` | 联盟频道 |
| `/union account` | 金库 |
| `/union account deposit <金额>` | 从个人余额存入联盟金库 |
| `/union account withdraw <金额>` | 从联盟金库取到个人余额 |
| `/union rank` | 职位管理 |
| `/union kick <玩家>` | 踢人 |
| `/union ban <玩家> [原因]` | 封禁成员 |
| `/union unban <玩家>` | 解除封禁 |
| `/union transfer <玩家>` | 转让盟主 |
| `/union leave` | 退出 |
| `/union disband` | 解散 |
| `/union rename <新名>` | 改名 |
| `/union help` | 帮助 |

## 15.7 联盟领地

| 命令 | 作用 |
| --- | --- |
| `/gclaim` | 联盟领地界面 |
| `/gclaim create <名字>` | 金锄选区创建 |
| `/gclaim info [领地]` | 信息 |
| `/gclaim list` | 列表 |
| `/gclaim quota` | 额度 |
| `/gclaim buy <格数>` | 购买额度（当前实际 100/格） |
| `/gclaim expand <格数> [方向]` | 扩边 |
| `/gclaim resize <领地>` | 重划 |
| `/gclaim settp` | 设置联盟领地传送点 |
| `/gclaim tp` | 传送到联盟领地 |
| `/gclaim flag <领地> <旗标> <值>` | 旗标 |
| `/gclaim perms <领地>` | 查看职位权限 |
| `/gclaim perm <领地> <职位> <旗标> <值>` | 设置职位权限 |
| `/gclaim ban <玩家> [领地]` | 禁止某人进入/使用联盟领地 |
| `/gclaim unban <玩家> [领地]` | 解除封禁 |
| `/gclaim sub create <名字>` | 子领地 |
| `/gclaim map` | 打开联盟领地地图 |
| `/gclaim borders` | 显示联盟领地边界 |
| `/gclaim delete <领地>` | 删除 |

## 15.8 玩法与社交

| 命令 | 作用 |
| --- | --- |
| `/ej` | 主城弹射到主世界 |
| `/harvest status` | 连锁采集状态 |
| `/title` | 称号界面 |
| `/title list` | 称号列表 |
| `/title select <称号>` | 佩戴称号 |
| `/sit` | 坐下 |
| `/lay` | 躺下 |
| `/legsup` | 抬腿坐 |
| `/spin` | 旋转 |
| `/crawl` | 匍匐前进 |
| `/msg <玩家> <消息>` | 私聊 |
| `/reply <消息>` | 回复私聊 |
| `/ignore <玩家>` | 屏蔽 |
| `/channel` | 聊天频道 |
