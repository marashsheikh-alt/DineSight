// metro.config.js
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Tell Metro to look at the "browser" field before "main"
config.resolver.resolverMainFields = [
  'react-native',
  'browser',
  'main'
];

module.exports = config;
