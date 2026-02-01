# Android 构建问题排查指南

## 当前问题

构建失败的原因是 **SSL/TLS 握手失败**，无法从 Google Maven 仓库下载依赖。

错误信息：
```
Remote host terminated the handshake
The server may not support the client's requested TLS protocol versions: (TLSv1.2, TLSv1.3)
```

## 解决方案

### 方案 1: 配置网络代理（如果使用代理）

在 `android/gradle.properties` 中添加：

```properties
systemProp.http.proxyHost=your.proxy.host
systemProp.http.proxyPort=8080
systemProp.https.proxyHost=your.proxy.host
systemProp.https.proxyPort=8080
systemProp.http.nonProxyHosts=localhost|127.0.0.1
```

### 方案 2: 使用 VPN 或更换网络

如果网络环境限制访问 Google 服务：
- 使用 VPN 连接
- 更换到可访问 Google 服务的网络环境
- 使用移动热点

### 方案 3: 检查防火墙设置

确保防火墙没有阻止 Gradle 的网络访问：
```bash
# 检查防火墙状态
sudo ufw status
# 如果需要，临时关闭防火墙测试
sudo ufw disable
```

### 方案 4: 使用离线模式（如果依赖已下载）

如果之前成功下载过依赖，可以尝试离线构建：

```bash
cd android
./gradlew app:assembleDebug --offline
```

### 方案 5: 手动配置 DNS

如果 DNS 解析有问题，可以尝试：

```bash
# 编辑 /etc/hosts，添加：
# 203.208.40.66 dl.google.com
# 203.208.40.66 dl-ssl.google.com
```

### 方案 6: 检查 Java 版本和 SSL 配置

当前 Java 版本：Java 17.0.15

确保 Java 的 SSL 配置正确：
```bash
# 检查 Java 的信任库
keytool -list -keystore $JAVA_HOME/lib/security/cacerts
```

## 已完成的配置

1. ✅ 添加了 TLS 协议配置到 `gradle.properties`
2. ✅ 配置了阿里云镜像作为备选源
3. ✅ 清理了 Gradle 缓存

## 当前配置

### android/build.gradle
- 已配置阿里云镜像优先
- 已配置官方源作为备选

### android/gradle.properties
- 已配置 JVM 参数和 TLS 协议

## 建议

**最直接的解决方案**：解决网络连接问题（VPN、代理或更换网络），然后重新运行：

```bash
cd android
./gradlew clean
./gradlew app:assembleDebug
```

或者使用 Expo CLI：

```bash
npx expo run:android
```

## 验证网络连接

测试网络连接：

```bash
# 测试 Google Maven 仓库
curl -I https://dl.google.com/dl/android/maven2/

# 测试阿里云镜像
curl -I https://maven.aliyun.com/repository/public

# 测试 DNS 解析
nslookup dl.google.com
```

如果这些测试都失败，说明是网络环境问题，需要先解决网络连接。

