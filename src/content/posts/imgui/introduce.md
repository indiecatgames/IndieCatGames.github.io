---
title: 使用手册
published: 2026-05-18
description: Unreal ImGui 使用手册：项目背景、Fork 改进、进阶用法、自定义字体与许可证。
image: "/assets/images/covers/imgui/introduce.jpg"
tags: [Unreal Engine, ImGui, 使用手册, C++]
category: ImGui
lang: zh-CN
series: Unreal ImGui 手册
seriesOrder: 1
---

Unreal ImGui 是一个 Unreal Engine 插件，集成了由 Omar Cornut 开发的 [Dear ImGui](https://github.com/ocornut/imgui)。

Dear ImGui 是一个即时模式图形用户界面库，轻量且易用，非常适合用于创建调试工具。

## 🛑 阅读须知

本项目 fork 自 [benui-dev/UnrealImGui](https://github.com/benui-dev/UnrealImGui)。不声称对其在 Unreal Engine 中集成 Dear ImGui 的工作拥有任何权利。本 fork 的改进内容如下所列。

已重构输入系统以适配较新版本。如需阅读原始 README，请参见：[UnrealImGui ReadMe.md](https://github.com/benui-dev/UnrealImGui/blob/master/README.md)。

NetImGui 分支尚未与本 fork 的更改同步。

## Fork 改进与修复

- 更新核心源文件以支持 Unreal Engine 5.5+
- 更新 Dear ImGui 至 1.91.6
- `ImGui::IsKey*` 现已支持所有已知 ImGui 按键
- 更新输入处理流程以符合 Dear ImGui 1.87 [标准](https://github.com/ocornut/imgui/issues/4921)，低 FPS 下响应更好
- 纹理管理器支持 `UTexture`，Render Target 也可渲染至四边形，不限于 `UTexture2D`
- 支持构建自定义字体（如 FontAwesome）

## 状态

| 项目 | 版本 |
|------|------|
| UnrealImGui | **1.22** |
| Dear ImGui | **1.91.6** |
| ImPlot | **v0.17 WIP** |
| 支持 UE 版本 | **4.26 – 5.7** |

## 安装设置

除阅读原始仓库的[安装设置](https://github.com/segross/UnrealImGui/blob/master/README.md#how-to-set-up)部分外，需要在 `[GameName].Build.cs` 文件中添加以下行，否则会出现链接错误：

```cpp
// 告诉编译器链接 ImGui 插件时导入 ImPlot 符号
PrivateDefinitions.Add(string.Format("IMPLOT_API=DLLIMPORT"));
```

## 进阶知识

### 使用 ImPlot

使用 ImPlot 非常简单，与在 UnrealImGui 插件中使用 Dear ImGui 基本一致。可在此查看 ImPlot 文档：[ImPlot](https://github.com/epezent/implot)。

唯一不需要做的是调用 `ImPlot::CreateContext()` 和 `ImPlot::DestroyContext()`，因为它们在 ImGui 上下文创建/销毁时已被 UnrealImGui 内部自动调用。

### 渲染 UTextureRenderTarget2D

有时需要在 ImGui 窗口中渲染世界视口。可以通过生成 `UTextureRenderTarget2D` 并分配给场景中的 `ASceneCapture2D` Actor 来实现。以下是正确管理 `UTextureRenderTarget2D` 的示例代码：

```cpp
void Init()
{
    TextureRenderTarget = NewObject<UTextureRenderTarget2D>();
    if(IsValid(TextureRenderTarget))
    {
        TextureRenderTarget->InitAutoFormat(512, 512);
        TextureRenderTarget->UpdateResourceImmediate(true);
    }

    // 在此处生成唯一的 TextureName
    // 将此 Render Target 注册为 ImGui 互操作纹理
    ImGuiTextureHandle = FImGuiModule::Get().FindTextureHandle(TextureName);
    if(!ImGuiTextureHandle.IsValid())
    {
        if(IsValid(TextureRenderTarget))
        {
            ImGuiTextureHandle = FImGuiModule::Get().RegisterTexture(TextureName, TextureRenderTarget, true);
        }
    }
}

~Class()
{
    // 需要释放以避免内存泄漏
    FImGuiModule::Get().ReleaseTexture(ImGuiTextureHandle);
}

void Render()
{
    // 实际提交绘制命令给 ImGui 以渲染带纹理的四边形
    if(ImGuiTextureHandle.IsValid())
    {
        ImGui::Image(ImGuiTextureHandle.GetTextureId(), {512.f, 512.f});
    }
}
```

生成 `ASceneCapture2D`：

```cpp
void Init()
{
    FActorSpawnParameters SpawnInfo;
    SceneCapture2D = World->SpawnActor<ASceneCapture2D>(FVector::ZeroVector, FRotator::ZeroRotator, SpawnInfo);
    SceneCaptureComponent2D->TextureTarget = TextureRenderTarget;
    SceneCaptureComponent2D->UpdateContent();

    // 需要使用这个来强制捕获使用色调曲线并设置 alpha 为场景 alpha (1)
    SceneCaptureComponent2D->CaptureSource = ESceneCaptureSource::SCS_FinalToneCurveHDR;
}
```

#### 故障排除

如果场景捕获后四边形完全不显示，请确保场景捕获的 "Capture Source" 设置为 "Final Color (with tone curve) in Linear sRGB gamut"，以避免 alpha 被设为 0（因为在不修改核心 UnrealImGui 插件的情况下无法让 ImGui 忽略 alpha）。

如果渲染时出现崩溃或段错误，请确保在类变量上使用 `UPROPERTY()`！

### 添加自定义字体

#### FontAwesome

添加自定义字体相当简单。作为更复杂且更常见的操作，我们将 FontAwesome 6 嵌入并构建到字体图集中。首先需要一个二进制的 C 版本 FontAwesome 字体文件以及必要的[配套描述符](https://github.com/juliettef/IconFontCppHeaders/blob/main/IconsFontAwesome6.h)。描述符是预生成的，但如果要使用新版本的 FA，可以使用该仓库中的 Python 脚本生成。至于二进制 C 文件，需要编译 Dear ImGui 的 [binary_to_compressed_c.cpp](https://github.com/ocornut/imgui/blob/master/misc/fonts/binary_to_compressed_c.cpp)。

拥有必要文件后，使用以下命令编码 FontAwesome 字体：

```
binary_to_compressed_c.exe -nocompress fa-solid-900.ttf FontAwesomeFont > FontAwesomeFont.h
```

唯一的必填字段是 `-nocompress`，它指示编码器创建未压缩的二进制文件（1:1），因为目前还没有对压缩字体的即时支持。

将描述符和二进制 C 字体文件移到 Unreal Engine 项目中合适的位置以便包含。以下代码用于指示 ImGui 使用 FontAwesome 字体构建字体图集：

```cpp
#include "FontAwesomeFont.h"
#include "IconsFontAwesome6.h"

// 从内存中添加 FontAwesome 字体字形
if(TSharedPtr<ImFontConfig> FAFontConfig = MakeShareable(new ImFontConfig()))
{
    static const ImWchar IconRange[] = { ICON_MIN_FA, ICON_MAX_FA, 0 };
    
    FAFontConfig->FontDataOwnedByAtlas = false; // 全局字体数据生命周期
    FAFontConfig->FontData             = (void*)FontAwesomeData; // 在二进制 C .h 文件中声明
    FAFontConfig->FontDataSize         = FontAwesomeSize; // 在二进制 C .h 文件中声明
    FAFontConfig->SizePixels           = 16;
    FAFontConfig->MergeMode            = true; // 强制 ImGui 将此字体放入与上一字体相同的图集中
    FAFontConfig->GlyphRanges          = IconRange; // 必需；指示 ImGui 使用这些字形
    FAFontConfig->GlyphMinAdvanceX     = 16.f; // 用于等宽图标
    FAFontConfig->PixelSnapH           = true; // 更好的渲染（对齐到像素网格）
    FAFontConfig->GlyphOffset          = {0, 3}; // 移动图标位置，用于与一般字体对齐

    FImGuiModule::Get().GetProperties().AddCustomFont("FontAwesome", FAFontConfig);
    FImGuiModule::Get().RebuildFontAtlas();
}
```

这样就完成了。确保在第一个 ImGui 帧开始时（或框架中 ImGui 上下文已正确初始化的任意时刻）执行一次上述代码，即可将 FontAwesome 图标嵌入到主字体图集中。ImFontConfig 的生命周期目前通过引用计数（`TSharedPtr`）管理。

#### 使用图标

```cpp
#include "IconsFontAwesome6.h"

void OnPaint()
{
    ImGui::Text(ICON_FA_AWARD);
}
```

构建包含 FontAwesome 图标的 FString 稍复杂一些：

```cpp
FString Str = "Hello " + FString(UTF8_TO_TCHAR(ICON_FA_WAVE_SQUARE)) " World";
ImGui::TextUnformatted(TCHAR_TO_UTF8(*Str));
```

#### 更多信息

- [Dear ImGui: 使用字体](https://github.com/ocornut/imgui/blob/master/docs/FONTS.md)
- [IconFontCppHeaders](https://github.com/juliettef/IconFontCppHeaders)
- [FontAwesome 与 Dear ImGui 通用教程](https://pixtur.github.io/mkdocs-for-imgui/site/FONTS/)

## 其他

### 参见

- [原始项目 segross/UnrealImGui](https://github.com/segross/UnrealImGui)
- [Dear ImGui](https://github.com/ocornut/imgui)
- [ImPlot](https://github.com/epezent/implot)

### 许可证

Unreal ImGui（及本 fork）基于 MIT License 发布，详见 LICENSE 文件。
