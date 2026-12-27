---
title: 称号系统
summary: 通过 /title 自由切换佩戴活动或成就获得的称号，全面接入全服三档界面风格。
aliases: [称号, 称号仓库]
tags: [称号, 个性, 社交]
updated: "2026-12-27"
sprite: sprites/plains.png
stats:
  主指令: "/title"
  别名: "/prefix"
  界面支持: 箱子 / 原生 / 扩展图形
---
# 称号系统

通过活动或成就获得的称号可随时自由切换展示。输入 `/title` 会按照你在[[ui|/ui]]中设置的界面风格自动打开对应称号界面（经典箱子 / 原生对话框 / 扩展图形界面）。

```command
command: /title
description: 按当前全服界面风格打开称号仓库界面（别名 /prefix）
```

## 常用称号指令

| 指令 | 说明 |
| --- | --- |
| `/title`（别名 `/prefix`） | 按当前全服界面风格打开称号仓库界面 |
| `/title gui` | 强制以经典箱子界面打开称号仓库 |
| `/title dialog` | 强制以原生对话框打开称号界面 |
| `/title select <称号>` | 直接切换佩戴指定称号 |
| `/title info` | 查看当前佩戴称号与有效期 |
| `/title list [页]` / `/title group <分组> [页]` | 按页或按分组在聊天栏浏览称号列表 |
