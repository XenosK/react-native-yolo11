const { getDefaultConfig } = require('expo/metro-config');

// Add .tflite files as asset extensions
const config = getDefaultConfig(__dirname);

config.resolver.assetExts.push('tflite');

module.exports = config;