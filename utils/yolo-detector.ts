import type { Tensor } from 'react-native-fast-tflite';

type TypedArray = Float32Array | Uint8Array | Int32Array | Uint8ClampedArray;

export interface Detection {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  confidence: number;
  classId: number;
  className: string;
}

export interface YOLODetectorConfig {
  confThreshold?: number;
  iouThreshold?: number;
  inputWidth?: number;
  inputHeight?: number;
}

// COCO 类别名称（YOLO11 使用 COCO 数据集）
const COCO_CLASS_NAMES = [
  'person', 'bicycle', 'car', 'motorcycle', 'airplane', 'bus', 'train', 'truck', 'boat',
  'traffic light', 'fire hydrant', 'stop sign', 'parking meter', 'bench', 'bird', 'cat',
  'dog', 'horse', 'sheep', 'cow', 'elephant', 'bear', 'zebra', 'giraffe', 'backpack',
  'umbrella', 'handbag', 'tie', 'suitcase', 'frisbee', 'skis', 'snowboard', 'sports ball',
  'kite', 'baseball bat', 'baseball glove', 'skateboard', 'surfboard', 'tennis racket',
  'bottle', 'wine glass', 'cup', 'fork', 'knife', 'spoon', 'bowl', 'banana', 'apple',
  'sandwich', 'orange', 'broccoli', 'carrot', 'hot dog', 'pizza', 'donut', 'cake', 'chair',
  'couch', 'potted plant', 'bed', 'dining table', 'toilet', 'tv', 'laptop', 'mouse',
  'remote', 'keyboard', 'cell phone', 'microwave', 'oven', 'toaster', 'sink', 'refrigerator',
  'book', 'clock', 'vase', 'scissors', 'teddy bear', 'hair drier', 'toothbrush',
];

export class YOLODetector {
  private confThreshold: number;
  private iouThreshold: number;
  private inputWidth: number;
  private inputHeight: number;
  private classNames: string[];

  constructor(config: YOLODetectorConfig = {}) {
    this.confThreshold = config.confThreshold ?? 0.25;
    this.iouThreshold = config.iouThreshold ?? 0.45;
    this.inputWidth = config.inputWidth ?? 640;
    this.inputHeight = config.inputHeight ?? 640;
    this.classNames = COCO_CLASS_NAMES;
  }

  /**
   * 预处理图像数据
   * 将图像转换为模型输入格式: [1, 640, 640, 3]
   */
  preprocess(imageData: Uint8Array, width: number, height: number): Float32Array {
    const targetWidth = this.inputWidth;
    const targetHeight = this.inputHeight;
    const channels = 3;

    // 计算缩放比例
    const scaleX = targetWidth / width;
    const scaleY = targetHeight / height;
    const scale = Math.min(scaleX, scaleY);

    // 计算实际缩放后的尺寸（保持宽高比）
    const scaledWidth = Math.round(width * scale);
    const scaledHeight = Math.round(height * scale);

    // 计算填充
    const padX = (targetWidth - scaledWidth) / 2;
    const padY = (targetHeight - scaledHeight) / 2;

    const output = new Float32Array(targetWidth * targetHeight * channels);

    // 缩放和填充图像
    for (let y = 0; y < targetHeight; y++) {
      for (let x = 0; x < targetWidth; x++) {
        // 计算原始图像坐标
        const srcX = Math.floor((x - padX) / scale);
        const srcY = Math.floor((y - padY) / scale);

        if (srcX >= 0 && srcX < width && srcY >= 0 && srcY < height) {
          const srcIdx = (srcY * width + srcX) * 4; // RGBA
          const dstIdx = (y * targetWidth + x) * channels;

          // 转换为 RGB 并归一化到 [0, 1]
          output[dstIdx] = imageData[srcIdx] / 255.0; // R
          output[dstIdx + 1] = imageData[srcIdx + 1] / 255.0; // G
          output[dstIdx + 2] = imageData[srcIdx + 2] / 255.0; // B
        } else {
          // 填充区域设为 0
          const dstIdx = (y * targetWidth + x) * channels;
          output[dstIdx] = 0;
          output[dstIdx + 1] = 0;
          output[dstIdx + 2] = 0;
        }
      }
    }

    return output;
  }

  /**
   * 后处理模型输出
   * 输出格式: [1, 84, 8400] 或 [84, 8400]
   * 84 = 4 (bbox: x_center, y_center, width, height) + 80 (class scores)
   */
  postprocess(
    output: Tensor | TypedArray,
    originalWidth: number,
    originalHeight: number,
    outputShape?: number[]
  ): Detection[] {
    const detections: Detection[] = [];

    // 获取输出数据和形状
    let outputData: Float32Array;
    let shape: number[];

    if (output instanceof Float32Array || output instanceof Uint8Array || output instanceof Int32Array) {
      // 如果是 TypedArray，使用提供的形状或默认形状
      outputData = output instanceof Float32Array ? output : new Float32Array(output);
      shape = outputShape || [1, 84, 8400];
    } else if ('data' in output && 'shape' in output) {
      // 如果是 Tensor 对象
      if (output.data instanceof Float32Array) {
        outputData = output.data;
      } else {
        outputData = new Float32Array(output.data as any);
      }
      shape = output.shape;
    } else {
      throw new Error('Unsupported output format');
    }

    // 处理输出形状
    // 输出格式可能是 [1, 84, 8400] 或 [84, 8400]
    let numDetections = 8400;
    let numFeatures = 84;

    if (shape.length === 3) {
      // [1, 84, 8400] -> [8400, 84]
      numDetections = shape[2];
      numFeatures = shape[1];
    } else if (shape.length === 2) {
      // [84, 8400] -> [8400, 84]
      if (shape[0] === 84) {
        numDetections = shape[1];
        numFeatures = shape[0];
      } else {
        numDetections = shape[0];
        numFeatures = shape[1];
      }
    }

    // 计算缩放比例
    const scaleX = originalWidth / this.inputWidth;
    const scaleY = originalHeight / this.inputHeight;

    // 处理每个检测框
    for (let i = 0; i < numDetections; i++) {
      let baseIdx: number;
      if (output.shape.length === 3) {
        // [1, 84, 8400] 格式
        baseIdx = i * numFeatures;
      } else {
        // [84, 8400] 格式，需要转置访问
        if (output.shape[0] === 84) {
          baseIdx = i * numFeatures;
        } else {
          baseIdx = i * numFeatures;
        }
      }

      // 读取边界框坐标（归一化）
      const xCenterNorm = outputData[baseIdx];
      const yCenterNorm = outputData[baseIdx + 1];
      const widthNorm = outputData[baseIdx + 2];
      const heightNorm = outputData[baseIdx + 3];

      // 读取类别分数
      const classScores = new Array(80);
      let maxScore = 0;
      let maxClassId = 0;

      for (let j = 0; j < 80; j++) {
        const score = outputData[baseIdx + 4 + j];
        classScores[j] = score;
        if (score > maxScore) {
          maxScore = score;
          maxClassId = j;
        }
      }

      // 过滤低置信度检测
      if (maxScore < this.confThreshold) {
        continue;
      }

      // 将归一化坐标转换为相对于 640x640 的像素坐标
      const xCenter = xCenterNorm * this.inputWidth;
      const yCenter = yCenterNorm * this.inputHeight;
      const width = widthNorm * this.inputWidth;
      const height = heightNorm * this.inputHeight;

      // 缩放到原始图像尺寸
      const xCenterScaled = xCenter * scaleX;
      const yCenterScaled = yCenter * scaleY;
      const widthScaled = width * scaleX;
      const heightScaled = height * scaleY;

      // 转换为左上角和右下角坐标
      const x1 = Math.max(0, Math.min(Math.round(xCenterScaled - widthScaled / 2), originalWidth));
      const y1 = Math.max(0, Math.min(Math.round(yCenterScaled - heightScaled / 2), originalHeight));
      const x2 = Math.max(0, Math.min(Math.round(xCenterScaled + widthScaled / 2), originalWidth));
      const y2 = Math.max(0, Math.min(Math.round(yCenterScaled + heightScaled / 2), originalHeight));

      // 确保边界框有效
      if (x2 > x1 && y2 > y1) {
        detections.push({
          x1,
          y1,
          x2,
          y2,
          confidence: maxScore,
          classId: maxClassId,
          className: this.classNames[maxClassId] || `Class ${maxClassId}`,
        });
      }
    }

    // 应用 NMS
    return this.nms(detections);
  }

  /**
   * 非极大值抑制 (NMS)
   */
  private nms(detections: Detection[]): Detection[] {
    if (detections.length === 0) {
      return [];
    }

    // 按置信度排序
    const sorted = [...detections].sort((a, b) => b.confidence - a.confidence);
    const keep: Detection[] = [];

    while (sorted.length > 0) {
      // 保留置信度最高的
      const current = sorted.shift()!;
      keep.push(current);

      // 移除与当前框 IoU 过高的框
      for (let i = sorted.length - 1; i >= 0; i--) {
        if (this.calculateIoU(current, sorted[i]) >= this.iouThreshold) {
          sorted.splice(i, 1);
        }
      }
    }

    return keep;
  }

  /**
   * 计算两个边界框的 IoU
   */
  private calculateIoU(box1: Detection, box2: Detection): number {
    const x1_1 = box1.x1;
    const y1_1 = box1.y1;
    const x2_1 = box1.x2;
    const y2_1 = box1.y2;

    const x1_2 = box2.x1;
    const y1_2 = box2.y1;
    const x2_2 = box2.x2;
    const y2_2 = box2.y2;

    // 计算交集
    const x1_i = Math.max(x1_1, x1_2);
    const y1_i = Math.max(y1_1, y1_2);
    const x2_i = Math.min(x2_1, x2_2);
    const y2_i = Math.min(y2_1, y2_2);

    if (x2_i < x1_i || y2_i < y1_i) {
      return 0.0;
    }

    const intersection = (x2_i - x1_i) * (y2_i - y1_i);

    // 计算并集
    const area1 = (x2_1 - x1_1) * (y2_1 - y1_1);
    const area2 = (x2_2 - x1_2) * (y2_2 - y1_2);
    const union = area1 + area2 - intersection;

    if (union === 0) {
      return 0.0;
    }

    return intersection / union;
  }
}

