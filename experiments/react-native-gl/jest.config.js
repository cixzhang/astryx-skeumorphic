module.exports = {
  preset: '@react-native/jest-preset',
  transformIgnorePatterns: ['node_modules/(?!(@astryxdesign|astryx-skeuomorphic|(jest-)?react-native|@react-native|expo[\\w-]*|@expo)[/+@])'],
  setupFiles: ['@astryxdesign/react-native/testing/jest-setup'],
};
