---
title: 三端互通语音系统
summary: 免装模组浏览器语音、Plasmo Voice 与 Simple Voice Chat 三端完整桥接互通，支持 128 格联盟语音叠加。
aliases: [语音系统, 浏览器语音, 语音]
tags: [语音, 社交, 联盟, 模组]
updated: "2026-12-27"
sprite: sprites/voice.png
stats:
  主指令: "/voice"
  浏览器听距: 32 格 + 128 格联盟
  Plasmo Voice: 8 / 16 / 32 格（2.0.0+）
  Simple Voice: 48 格（低语 24 格）
---
# 三端互通语音系统

服务器同时支持**免装模组浏览器语音**、**Plasmo Voice** 与 **Simple Voice Chat**，且**三端已完整桥接互通**——使用不同客户端或只开浏览器的玩家可以直接互相听见并对话！

```command
command: /voice
description: 获取免装模组浏览器语音个人面板链接（别名 /pv、/peppervoice；支持 join / leave / status）
```

## 接入方式与语音范围

| 使用方式 | 接入方法 | 听距与频道规则 |
| --- | --- | --- |
| **浏览器语音（推荐，免装模组）** | 游戏内输入 `/voice`（别名 `/pv`、`/peppervoice`）获取个人面板链接，在浏览器中打开即可语音；支持 `/voice join` / `leave` / `status` | 近距离听距 **32 格** + 叠加**联盟频道 128 格**（同联盟成员 128 格内互通，且不影响听见身边路人） |
| **Plasmo Voice** | 客户端安装 Plasmo Voice **2.0.0+** 模组 | 支持 **8 / 16 / 32 格**近距离语音（默认 16 格） |
| **Simple Voice Chat** | 客户端安装 Simple Voice Chat 模组 | 最大听距 **48 格**（低语 **24 格**），支持群组语音 |

## 联盟语音频道说明

语音范围由「近距离层」与「联盟频道层」**叠加**而成，而非二选一：加入[[union|联盟]]后，你在 128 格内可以与同联盟成员清晰通话，同时依然能够听见身边 32 格内的其他玩家。
