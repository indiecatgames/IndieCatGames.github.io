---
title: 安装说明
published: 2026-04-10
description: IndieCat Games 插件的详细安装指南：引擎兼容性对照表与常见安装问题排查。
image: "/assets/images/covers/guide/installation.jpg"
tags: [Unreal Engine, 指南, 安装]
category: 指南
lang: zh-CN
series: 入门指南
seriesOrder: 2
---

IndieCat Games 插件的详细安装指南。

## 引擎兼容性

| UE 版本 | ImGui | 未来插件 |
|---------|-------|----------|
| 4.26 | ✅ | — |
| 4.27 | ✅ | — |
| 5.0 | ✅ | — |
| 5.1 | ✅ | — |
| 5.2 | ✅ | — |
| 5.3 | ✅ | — |
| 5.4 | ✅ | — |
| 5.5 | ✅ | — |
| 5.6 | ✅ | — |
| 5.7 | ✅ | — |

## 常见安装问题

### 插件列表中没有显示

1. 确认插件文件夹在正确位置（`<项目>/Plugins/<插件名>/`）
2. 检查 `<插件名>.uplugin` 文件是否在插件根目录中
3. 重启编辑器

### 编译错误

1. 确认安装了 Visual Studio C++ 工具链
2. 验证引擎版本兼容性
3. 查看 [常见问题](/posts/guide/faq/) 了解特定版本问题
