---
title: 快速使用
published: 2026-05-18
description: 几分钟内上手 Unreal ImGui：从 Fab 商店或手动安装、快速测试与输入模式配置。
image: "/assets/images/covers/imgui/quickstart.jpg"
tags: [Unreal Engine, ImGui, 快速开始, 安装]
category: ImGui
lang: zh-CN
series: Unreal ImGui 手册
seriesOrder: 2
---

几分钟内即可上手 Unreal ImGui。

## 安装

### 从 Fab 商店安装

1. 打开 **Epic Games Launcher** → **Fab**
2. 搜索 **Unreal ImGui**
3. 点击 **安装到引擎** 或 **添加到项目**
4. 重启 Unreal Editor
5. 前往 **编辑 → 插件** 并启用 ImGui

### 手动安装

1. 从 [GitHub Releases](https://github.com/indiecatgames) 下载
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
4. 在 **编辑 → 插件** 中启用

## 快速测试

安装后测试 ImGui 是否正常工作：

1. 在 Unreal Editor 中打开任意关卡
2. 找到 **ImGui** 工具栏按钮或菜单
3. 点击打开 ImGui 演示窗口

## 输入模式

ImGui 支持多种输入模式：

- **键盘鼠标**：默认桌面输入
- **手柄**：使用手柄导航
- **触摸**：移动端触屏输入

在 **项目设置 → ImGui** 中配置输入模式。

## 下一步

- [配置](/posts/imgui/config/) — 自定义插件设置
- [ImGui Demo](https://github.com/ocornut/imgui) — 学习 Dear ImGui API
