---
title: 快速开始
published: 2026-04-10
description: 在 Unreal Engine 项目中安装并开始使用 IndieCat Games 插件的完整步骤。
image: "/assets/images/covers/guide/getting-started.jpg"
tags: [Unreal Engine, 指南, 快速开始]
category: 指南
lang: zh-CN
series: 入门指南
seriesOrder: 1
---

本指南将帮助你在 Unreal Engine 项目中安装和开始使用 IndieCat Games 插件。

## 前置条件

- Unreal Engine 4.26 或更高版本（最高 5.7）
- Windows 10/11 (64位)
- Visual Studio 2019 或 2022（含 C++ 工具链）

## 安装

### 从 Fab 商店安装

1. 打开 **Epic Games Launcher** → **Fab**
2. 搜索插件（如 "Unreal ImGui"）
3. 点击 **安装到引擎** 或 **添加到项目**
4. 重启 Unreal Editor

### 手动安装

1. 从 [GitHub Releases](https://github.com/indiecatgames) 下载插件
2. 解压到项目的 `Plugins/` 文件夹：

```
YourProject/
└── Plugins/
    └── ImGui/
        ├── ImGui.uplugin
        ├── Binaries/
        ├── Resources/
        └── Source/
```

3. 重启 Unreal Editor
4. 前往 **编辑 → 插件** 并启用插件

## 验证

安装后验证插件是否正确加载：

1. 打开 **编辑 → 插件**
2. 搜索插件名称
3. 确认显示为 **已启用** 且无错误

## 下一步

- 阅读插件专属文档
- 查看 [常见问题](/posts/guide/faq/)
