// sanitize-html >= 2.18 depends on htmlparser2 12 and friends, which ship ESM only.
// Node 20.19+/22 can require() them at runtime, but Jest's module loader cannot
// (before Node 24.9), so transpile just those packages for the test run.
const ESM_DEPS = ['htmlparser2', 'domhandler', 'domutils', 'dom-serializer', 'domelementtype', 'entities'];

module.exports = {
  testEnvironment: 'node',
  setupFilesAfterEnv: ['<rootDir>/tests/setup.js'],
  testTimeout: 60000,
  verbose: true,
  testMatch: ['<rootDir>/tests/**/*.test.js'],
  testPathIgnorePatterns: ['/node_modules/'],
  transform: {
    [`node_modules/(${ESM_DEPS.join('|')})/.+\\.js$`]: [
      'babel-jest',
      { plugins: ['@babel/plugin-transform-export-namespace-from', '@babel/plugin-transform-modules-commonjs'] }
    ]
  },
  transformIgnorePatterns: [`/node_modules/(?!(${ESM_DEPS.join('|')})/)`]
};
