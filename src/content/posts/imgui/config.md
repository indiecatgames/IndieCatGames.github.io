---
title: 配置
published: 2026-05-18
description: Unreal ImGui 插件配置：输入、显示、字体、引擎版本与 C++ 标准设置。
image: "/assets/images/covers/imgui/config.jpg"
tags: [Unreal Engine, ImGui, 配置, 插件设置]
category: ImGui
lang: zh-CN
series: Unreal ImGui 手册
seriesOrder: 3
---

插件设置和自定义选项。

## 项目设置

打开 **项目设置 → 插件 → ImGui** 进行配置：

### 输入

| 设置 | 说明 | 默认 |
|------|------|------|
| `ImGui Input Enabled` | 启用/禁用所有 ImGui 输入 | `true` |
| `Keyboard Navigation` | 允许键盘输入 | `true` |
| `Gamepad Navigation` | 允许手柄输入 | `false` |
| `Input Sharing` | 与游戏共享输入 | `true` |

### 显示

| 设置 | 说明 | 默认 |
|------|------|------|
| `Show Demo Window` | 显示 ImGui 演示窗口 | `false` |
| `Canvas Size` | 默认画布尺寸 | `1920x1080` |

### 字体

可在插件设置中配置自定义字体：

- **内置字体**：ProggyClean（Dear ImGui 默认字体）
- **自定义字体**：在插件资源中添加 TTF/OTF 文件

## 构建配置

### 引擎版本

ImGui 支持 UE 4.26 至 5.7。每个版本通过[工业化打包流水线](/posts/guide/getting-started/)自动测试。

### C++ 标准

- UE 4.x：需要 C++17
- UE 5.x：使用引擎默认 (C++17/C++20)

## 高级

高级用法（运行时加载、多上下文、自定义纹理）请参阅[使用手册](/posts/imgui/introduce/)。
