# YOLO 检测功能设置指南

## 概述

本项目已实现 YOLO 物体检测功能，参考了 Python 版本的实现逻辑。主要包含以下组件：

1. **YOLO 检测工具类** (`utils/yolo-detector.ts`) - 实现预处理、后处理、NMS 等核心逻辑
2. **YOLO 检测页面** (`app/(tabs)/yolo.tsx`) - 用户界面和交互逻辑

## 安装依赖

项目已安装以下依赖：
- `react-native-fast-tflite` - TFLite 模型加载和推理
- `expo-image-picker` - 图像选择功能
- `expo-image-manipulator` - 图像处理功能

## 模型文件准备

1. 将 YOLO 模型文件（`.tflite` 格式）放在 `assets/models/` 目录下
2. 推荐使用 `yolo11n_float16.tflite` 或类似的轻量级模型

## 配置模型加载

在 `app/(tabs)/yolo.tsx` 文件中，找到模型加载代码（约第 45-64 行），取消注释并调整模型路径：

```typescript
const model = await loadTensorflowModel(
  require('../../assets/models/yolo11n_float16.tflite')
);
```

## 图像处理说明

当前实现中的图像预处理部分需要进一步完善。由于 React Native 的限制，获取图像像素数据比较复杂。建议的解决方案：

### 方案 1: 使用 Canvas API（推荐）

如果项目支持 Canvas API，可以使用以下方法获取像素数据：

```typescript
import { Canvas } from 'react-native-canvas';

// 在 Canvas 上绘制图像并获取像素数据
const canvas = new Canvas();
const ctx = canvas.getContext('2d');
const img = new Image();
img.src = imageUri;
img.onload = () => {
  ctx.drawImage(img, 0, 0, 640, 640);
  const imageData = ctx.getImageData(0, 0, 640, 640);
  const pixels = new Uint8Array(imageData.data);
  // 使用 pixels 进行预处理
};
```

### 方案 2: 使用 react-native-image-to-base64

```bash
npm install react-native-image-to-base64
```

然后解码 base64 数据获取像素信息。

### 方案 3: 使用原生模块

创建一个原生模块来处理图像数据转换，这是最可靠的方法。

## 模型输入输出格式

- **输入**: `[1, 640, 640, 3]` - RGB 图像，归一化到 [0, 1]
- **输出**: `[1, 84, 8400]` 或 `[84, 8400]`
  - 84 = 4 (bbox坐标) + 80 (类别分数)
  - 8400 = 检测框数量

## 检测流程

1. **图像选择**: 用户从相册选择或拍照
2. **图像预处理**: 调整大小到 640x640，转换为 RGB，归一化
3. **模型推理**: 使用 TFLite 模型进行推理
4. **后处理**: 解析检测框，应用 NMS，缩放回原始尺寸
5. **结果可视化**: 在图像上绘制检测框和标签

## 配置参数

在 `YOLODetector` 构造函数中可以调整以下参数：

- `confThreshold`: 置信度阈值（默认 0.25）
- `iouThreshold`: IoU 阈值，用于 NMS（默认 0.45）
- `inputWidth`: 模型输入宽度（默认 640）
- `inputHeight`: 模型输入高度（默认 640）

## 注意事项

1. **模型文件大小**: YOLO 模型文件可能较大，注意应用体积
2. **性能优化**: 考虑使用量化模型（float16 或 int8）以提高推理速度
3. **GPU 加速**: 可以在 iOS 上启用 CoreML，在 Android 上启用 GPU 加速
4. **图像处理**: 当前图像预处理实现需要进一步完善，特别是像素数据获取部分

## 故障排除

### 模型加载失败
- 检查模型文件路径是否正确
- 确认模型文件格式为 `.tflite`
- 检查模型文件是否包含在应用 bundle 中

### 推理错误
- 检查输入数据格式是否正确
- 确认输入数据已归一化到 [0, 1]
- 检查模型输入输出形状是否匹配

### 检测结果不准确
- 调整置信度阈值
- 调整 IoU 阈值
- 检查图像预处理是否正确

## 参考

- Python 实现: https://github.com/XenosK/google-ai-edge/blob/main/main_picture.py
- react-native-fast-tflite: https://github.com/mrousavy/react-native-fast-tflite

