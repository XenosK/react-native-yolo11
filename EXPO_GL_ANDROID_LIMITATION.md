# Expo GL Android 限制说明

## 问题

在 Android 平台上，使用 `expo-gl` 的 `gl.texImage2D` 直接从 `file://` URI 加载图片会导致**原生崩溃（SIGSEGV）**。

### 崩溃日志示例

```
Fatal signal 11 (SIGSEGV), code 1 (SEGV_MAPERR), fault addr 0x0 in tid 11421 (mqt_v_js)
```

这发生在调用 `gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, localUri)` 时。

## 原因

`expo-gl` 在 Android 上的 `texImage2D` 实现可能：
1. 不支持直接从 `file://` URI 加载图片
2. 需要特定的 URI 格式或协议
3. 需要先加载图片数据到内存，而不是直接传递 URI

## 当前状态

代码已经**禁用**了直接 URI 加载，以防止崩溃。现在会显示一个友好的错误消息。

## 解决方案

### 方案 1: 使用 base64 数据（推荐）

使用 `react-native-image-crop-picker` 的 `includeBase64: true` 选项：

```typescript
const image = await ImagePicker.openPicker({
  cropping: false,
  includeBase64: true, // 启用 base64
  compressImageQuality: 1,
});

// 然后使用 base64 数据加载到纹理
// 注意：这需要修改 readImagePixels 函数来支持 base64
```

### 方案 2: 使用 expo-image-manipulator

```typescript
import * as ImageManipulator from 'expo-image-manipulator';

const manipulatedImage = await ImageManipulator.manipulateAsync(
  imageUri,
  [{ resize: { width: 640, height: 640 } }],
  { base64: true }
);

// 使用 base64 数据
```

### 方案 3: 使用原生模块

创建一个原生模块来读取图片像素数据，绕过 `expo-gl` 的限制。

### 方案 4: 使用 Web 平台

在 Web 平台上，`expo-gl` 的行为可能不同，可以使用 Canvas API 读取像素数据。

## 代码修改建议

### 修改 `readImagePixels` 函数

添加对 base64 数据的支持：

```typescript
async function readImagePixels(
  imageUri: string,
  width: number,
  height: number,
  base64Data?: string // 新增参数
): Promise<{...}> {
  // 如果提供了 base64 数据，使用它
  if (base64Data) {
    // 使用 base64 数据加载到纹理
    // 需要将 base64 转换为 Image 对象或像素数据
  } else {
    // 当前实现（已禁用）
    throw new Error('Android 上需要提供 base64 数据');
  }
}
```

### 修改图片选择器调用

```typescript
const image = await ImagePicker.openPicker({
  cropping: false,
  includeBase64: true, // ✅ 已启用
  compressImageQuality: 1,
});

// 传递 base64 数据
const pixelData = await readImagePixels(
  image.path,
  640,
  640,
  image.data // base64 数据
);
```

## 相关资源

- [expo-gl 文档](https://docs.expo.dev/versions/latest/sdk/gl-view/)
- [react-native-image-crop-picker 文档](https://github.com/ivpusic/react-native-image-crop-picker)
- [expo-image-manipulator 文档](https://docs.expo.dev/versions/latest/sdk/imagemanipulator/)

## 下一步

1. ✅ 已禁用导致崩溃的代码
2. ✅ 已添加明确的错误提示
3. ⏳ 需要实现 base64 数据支持
4. ⏳ 需要测试替代方案

## 临时解决方案

目前，应用会显示一个错误消息，说明 Android 平台的限制。用户可以选择：
1. 等待实现 base64 支持
2. 使用 Web 平台进行测试
3. 使用其他图片处理库

