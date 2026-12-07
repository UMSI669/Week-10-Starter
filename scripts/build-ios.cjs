const { spawnSync } = require('node:child_process');

if (process.platform !== 'darwin') {
  console.error('Local iOS builds require macOS and Xcode. Use EAS Build on other systems.');
  process.exit(1);
}

const xcode = spawnSync('xcodebuild', ['-version'], { encoding: 'utf8' });
const version = xcode.stdout?.match(/Xcode (\d+)\.(\d+)/);
if (xcode.status !== 0 || !version) {
  console.error('Install Xcode and select it with xcode-select before building iOS locally.');
  process.exit(1);
}

if (Number(version[1]) < 26 || (Number(version[1]) === 26 && Number(version[2]) < 4)) {
  console.error(`Expo SDK 58 requires Xcode 26.4 or later; this Mac has Xcode ${version[1]}.${version[2]}.`);
  console.error('Update Xcode, or build an iOS simulator app in the cloud:');
  console.error('npx eas-cli@latest build --profile development-simulator --platform ios');
  process.exit(1);
}

// A global macOS C++ header override must not leak into iOS compilation.
const buildEnvironment = { ...process.env };
delete buildEnvironment.CPLUS_INCLUDE_PATH;
const result = spawnSync('npx', ['expo', 'run:ios', ...process.argv.slice(2)], {
  stdio: 'inherit', env: buildEnvironment,
});
if (result.error) console.error(result.error.message);
process.exit(result.status ?? 1);
