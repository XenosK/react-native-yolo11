# Android 模拟器黑屏问题修复指南

## 问题描述
模拟器启动后屏幕全黑，通常是因为：
1. 快照文件损坏（通过 kill 进程强制关闭导致）
2. 模拟器状态文件损坏
3. 显示驱动问题

## 解决方案

### 方案 1: 删除快照并重新启动（推荐，已执行）

```bash
# 1. 停止所有模拟器进程
adb -s emulator-5554 emu kill
# 或者
pkill -f qemu-system-x86_64

# 2. 删除快照文件
rm -rf ~/.android/avd/Medium_Phone.avd/snapshots

# 3. 删除锁文件
rm -f ~/.android/avd/Medium_Phone.avd/*.lock

# 4. 使用 -no-snapshot-load 启动（不加载快照）
/home/xenos/Android/Sdk/emulator/emulator @Medium_Phone_API_36.0 -no-snapshot-load -no-snapshot-save
```

### 方案 2: 完全重置模拟器数据（如果方案1无效）

```bash
# 1. 停止模拟器
adb -s emulator-5554 emu kill

# 2. 使用 -wipe-data 启动（会清除所有用户数据）
/home/xenos/Android/Sdk/emulator/emulator @Medium_Phone_API_36.0 -wipe-data
```

⚠️ **注意**: `-wipe-data` 会清除模拟器中的所有应用和数据，相当于恢复出厂设置。

### 方案 3: 删除并重新创建 AVD（最后手段）

```bash
# 1. 停止模拟器
adb -s emulator-5554 emu kill

# 2. 删除 AVD 目录
rm -rf ~/.android/avd/Medium_Phone.avd
rm -f ~/.android/avd/Medium_Phone_API_36.0.ini

# 3. 通过 Android Studio 或命令行重新创建 AVD
# 使用 Android Studio: Tools > Device Manager > Create Device
# 或使用命令行: avdmanager create avd -n Medium_Phone_API_36.0 -k "system-images;android-36;google_apis;x86_64"
```

### 方案 4: 检查显示设置

如果模拟器已启动但屏幕黑屏，可能是显示问题：

```bash
# 1. 检查模拟器是否真的在运行
adb devices

# 2. 尝试截图（如果能截图说明模拟器正常，只是显示问题）
adb -s emulator-5554 shell screencap -p /sdcard/screenshot.png
adb -s emulator-5554 pull /sdcard/screenshot.png

# 3. 重启模拟器的显示
adb -s emulator-5554 emu kill
# 然后重新启动，并尝试不同的显示选项：
/home/xenos/Android/Sdk/emulator/emulator @Medium_Phone_API_36.0 -gpu host
# 或
/home/xenos/Android/Sdk/emulator/emulator @Medium_Phone_API_36.0 -gpu swiftshader_indirect
```

### 方案 5: 检查日志

```bash
# 查看模拟器日志
adb -s emulator-5554 logcat | grep -i "error\|fatal\|crash"

# 查看系统日志
adb -s emulator-5554 shell dmesg | tail -50
```

## 当前状态

已执行的操作：
- ✅ 删除了快照文件 (`snapshots` 目录)
- ✅ 删除了锁文件
- ✅ 使用 `-no-snapshot-load` 参数启动模拟器
- ✅ 模拟器已启动并显示为 `device` 状态

## 如果问题仍然存在

1. **检查模拟器窗口**: 确保模拟器窗口没有被最小化或隐藏
2. **尝试重启模拟器**: 使用方案 2 的 `-wipe-data` 参数
3. **检查系统资源**: 确保有足够的内存和 CPU 资源
4. **更新模拟器**: 确保使用最新版本的 Android Emulator

## 预防措施

避免强制 kill 模拟器进程，应该：
- 使用 `adb emu kill` 命令正常关闭
- 在 Android Studio 中点击停止按钮
- 使用模拟器窗口的关闭按钮




