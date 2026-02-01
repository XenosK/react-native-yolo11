# 崩溃调试指南

## 如何捕获崩溃日志

### 方法 1: 使用实时监控（推荐）

在终端运行：
```bash
adb logcat | grep -E "(FATAL|SIGSEGV|crash|AndroidRuntime|expo|GLView|readImagePixels|tombstone|libc)" --line-buffered
```

### 方法 2: 保存完整日志

```bash
# 清空日志
adb logcat -c

# 触发崩溃后，保存日志
adb logcat -d > crash_log.txt

# 查看崩溃相关日志
grep -A 50 -B 10 -E "(FATAL|SIGSEGV|crash|AndroidRuntime)" crash_log.txt
```

### 方法 3: 查看 tombstone 文件

```bash
adb shell ls -la /data/tombstones/
adb pull /data/tombstones/tombstone_XX /tmp/
```

## 关键信息

崩溃时查找以下信息：

1. **FATAL EXCEPTION**: 主线程崩溃
2. **SIGSEGV**: 段错误（空指针或内存访问违规）
3. **堆栈跟踪**: 显示崩溃发生的具体位置
4. **expo-gl**: 与 expo-gl 相关的错误
5. **GLView**: GLView 相关的错误

## 常见崩溃原因

1. **空指针访问**: `fault addr 0x0`
2. **内存访问违规**: `SEGV_MAPERR`
3. **GL 上下文问题**: GL 上下文未正确初始化
4. **纹理加载失败**: texImage2D 参数错误
5. **资源清理问题**: 未正确清理 GL 资源

## 当前代码检查点

1. ✅ `createContextAsync()` - 已添加错误处理
2. ✅ `viewport()` - 已设置
3. ✅ `createTexture()` - 已检查返回值
4. ✅ `bindTexture()` - 已调用
5. ⚠️ `texImage2D()` - **这是最可能的崩溃点**
6. ✅ `createFramebuffer()` - 已检查返回值
7. ✅ 资源清理 - 已添加

## 下一步

1. 运行应用并触发崩溃
2. 捕获完整的崩溃日志
3. 分析堆栈跟踪
4. 定位具体的崩溃位置

