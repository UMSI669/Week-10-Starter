// Serve the exact CanvasKit version installed by Skia, with no CDN dependency.
const { copyFileSync, mkdirSync } = require('node:fs');
const { createRequire } = require('node:module');
const { join } = require('node:path');

const fromSkia = createRequire(require.resolve('@shopify/react-native-skia/package.json'));
const output = join(__dirname, '..', 'public');
mkdirSync(output, { recursive: true });
copyFileSync(fromSkia.resolve('canvaskit-wasm/bin/full/canvaskit.wasm'), join(output, 'canvaskit.wasm'));
