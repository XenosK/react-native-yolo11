# Android 模拟器内存设置指南

## 内存使用分析

在处理 640x640 图片时，应用会创建多个大数组：

1. **pixels (RGBA)**: 640 × 640 × 4 = **1.6 MB**
2. **rgbPixels (RGB)**: 640 × 640 × 3 = **1.2 MB**
3. **resizedRgbPixels (RGB)**: 640 × 640 × 3 = **1.2 MB**
4. **normalized (Float32)**: 640 × 640 × 3 × 4 = **4.9 MB**
5. **array3D (三维数组)**: 约 **10-20 MB**（包含数组结构开销）

**总计**: 约 **20-30 MB** 的 JavaScript 堆内存，加上 OpenGL 纹理和帧缓冲，可能达到 **50-100 MB**。

## 增加 Android 模拟器内存

### 方法 1: 通过 Android Studio AVD Manager

1. 打开 **Android Studio**
2. 点击 **Tools** → **Device Manager** (或 **AVD Manager**)
3. 找到你的模拟器，点击 **编辑** (铅笔图标)
4. 点击 **Show Advanced Settings**
5. 找到 **Memory and Storage** 部分
6. 增加以下设置：
   - **RAM**: 至少 **2048 MB** (推荐 4096 MB)
   - **VM heap**: 至少 **512 MB** (推荐 1024 MB)
7. 点击 **Finish** 保存
8. **重新启动模拟器**

### 方法 2: 通过命令行

```bash
# 查看当前模拟器列表
emulator -list-avds

# 启动模拟器时指定内存（RAM）
emulator -avd Medium_Phone_API_36.0 -memory 4096

# 或者设置 VM heap
emulator -avd Medium_Phone_API_36.0 -memory 4096 -partition-size 2048
```

### 方法 3: 编辑 AVD 配置文件

1. 找到 AVD 配置文件位置：
   ```bash
   ~/.android/avd/Medium_Phone_API_36.0.avd/config.ini
   ```

2. 编辑 `config.ini` 文件：
   ```ini
   hw.ramSize = 4096
   vm.heapSize = 1024
   ```

3. 重新启动模拟器

## 检查当前内存设置

在模拟器中：
1. 打开 **Settings** → **About phone**
2. 查看 **Memory** 信息

或通过 adb：
```bash
adb shell getprop dalvik.vm.heapsize
adb shell getprop dalvik.vm.heapgrowthlimit
```

## 代码优化

代码已经进行了以下优化：

1. ✅ **添加了内存使用日志**：显示每个数组的内存占用
2. ✅ **提前释放不需要的数组**：在不再使用时设置为 null
3. ✅ **添加了错误处理**：捕获内存不足的错误

## 推荐设置

对于图片处理应用，推荐：

- **RAM**: **4096 MB** (4 GB)
- **VM heap**: **1024 MB** (1 GB)
- **Internal Storage**: 至少 **2 GB**

## 如果仍然崩溃

如果增加内存后仍然崩溃，可能需要：

1. **减小图片尺寸**：将 640x640 改为 320x320 或 256x256
2. **分批处理**：将大图片分成小块处理
3. **使用原生模块**：使用 C++ 原生代码处理，减少 JavaScript 堆内存压力
4. **优化算法**：避免同时创建多个大数组

## 监控内存使用

在代码中添加了内存使用日志，可以在控制台查看：
- 每个数组的大小（MB）
- 总内存使用估算

如果看到内存使用超过 50 MB，建议增加模拟器内存或优化代码。

