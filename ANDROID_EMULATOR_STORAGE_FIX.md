# Android Emulator Storage Fix Guide

## Problem

Error: `INSTALL_FAILED_INSUFFICIENT_STORAGE: Failed to override installation location`

The Android emulator's root filesystem (`/`) is **100% full**, preventing APK installation.

Current status:
- Root filesystem (`/dev/block/dm-5`): **561M / 561M (100% full)** ⚠️
- Data partition (`/data`): **5.1G / 5.8G (91% full)** - 557M available
- Installed packages: **253 apps**

## Quick Fix Solutions

### Solution 1: Free Up Space by Clearing Caches (Fastest)

```bash
# Clear all app caches
adb shell pm trim-caches 500M

# Clear system caches
adb shell rm -rf /data/dalvik-cache/*
adb shell rm -rf /cache/*

# Restart the emulator
adb reboot
```

### Solution 2: Uninstall Unused Apps

```bash
# List all installed packages
adb shell pm list packages

# Uninstall specific apps (replace PACKAGE_NAME)
adb uninstall PACKAGE_NAME

# Uninstall multiple common apps that might not be needed:
adb uninstall com.android.chrome
adb uninstall com.google.android.youtube
adb uninstall com.google.android.apps.photos
# ... (be careful not to uninstall system-critical apps)
```

### Solution 3: Increase Emulator Storage Size (Recommended)

#### Method A: Through Android Studio AVD Manager

1. Open **Android Studio**
2. Go to **Tools** → **Device Manager**
3. Find your emulator (`Medium_Phone_API_36.0`)
4. Click the **Edit** (pencil) icon
5. Click **Show Advanced Settings**
6. Under **Memory and Storage**:
   - **Internal Storage**: Increase to at least **8 GB** (recommended: 16 GB)
   - **SD Card**: Optional, but can add 4-8 GB
7. Click **Finish**
8. **Wipe data** (if needed) or restart emulator

#### Method B: Edit AVD Config File

1. Stop the emulator:
   ```bash
   adb emu kill
   ```

2. Edit the AVD config file:
   ```bash
   nano ~/.android/avd/Medium_Phone_API_36.0.avd/config.ini
   ```

3. Add or modify these lines:
   ```ini
   disk.dataPartition.size = 8192M
   hw.sdCard = yes
   sdcard.size = 4096M
   ```

4. Restart the emulator

### Solution 4: Wipe Data and Start Fresh (Nuclear Option)

⚠️ **Warning**: This will delete all apps and data on the emulator.

```bash
# Stop the emulator
adb emu kill

# Start with wipe-data flag
emulator -avd Medium_Phone_API_36.0 -wipe-data

# Or use the full path:
/home/xenos/Android/Sdk/emulator/emulator @Medium_Phone_API_36.0 -wipe-data
```

### Solution 5: Clean Up APK Cache on Host Machine

The APK cache on your host machine might be taking space:

```bash
# Clear Expo APK cache
rm -rf ~/.expo/android-apk-cache/*

# Clear Android SDK cache
rm -rf ~/.android/cache/*
```

## Recommended Action Plan

1. **Immediate**: Try Solution 1 (clear caches) - fastest and safest
2. **If that doesn't work**: Try Solution 2 (uninstall unused apps)
3. **Long-term**: Use Solution 3 (increase storage size) - prevents future issues
4. **Last resort**: Solution 4 (wipe data) if nothing else works

## Check Storage After Fix

```bash
# Check filesystem usage
adb shell df -h

# Check available space on /data
adb shell df -h /data

# Check package count
adb shell pm list packages | wc -l
```

## Prevention

To prevent this issue in the future:

1. **Increase emulator storage** when creating/editing AVD:
   - Internal Storage: **16 GB** minimum
   - SD Card: **8 GB** optional

2. **Regular cleanup**:
   ```bash
   # Run periodically to free up space
   adb shell pm trim-caches 500M
   ```

3. **Monitor storage**:
   ```bash
   # Add to your workflow
   adb shell df -h | grep -E "Filesystem|/data|/"
   ```

## Current Emulator Info

- **AVD Name**: `Medium_Phone_API_36.0`
- **Emulator Path**: `/home/xenos/Android/Sdk/emulator/emulator`
- **AVD Config**: `~/.android/avd/Medium_Phone.avd/config.ini`

## ✅ Applied Fix

**Storage configuration updated:**
- Data partition: **6GB → 16GB** ✅
- SD card: **1GB → 4GB** ✅

**Next step required:**
To apply the new storage settings, you need to **wipe the emulator data**:

```bash
# Stop the emulator
adb emu kill

# Start with wipe-data to apply new storage size
emulator -avd Medium_Phone_API_36.0 -wipe-data

# Or use full path:
/home/xenos/Android/Sdk/emulator/emulator @Medium_Phone_API_36.0 -wipe-data
```

⚠️ **Note**: Wiping data will delete all apps and data on the emulator, but this is necessary to free up the root filesystem and apply the new storage configuration.
