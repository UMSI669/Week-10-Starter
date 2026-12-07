import { LoadSkiaWeb } from '@shopify/react-native-skia/lib/module/web';

// Load CanvasKit before Router evaluates any screen importing Skia.
const root = document.getElementById('root');
if (root) root.textContent = 'Loading PantryShare…';
LoadSkiaWeb({ locateFile: () => '/canvaskit.wasm' }).then(() => {
  if (root) root.replaceChildren();
  require('expo-router/entry');
}).catch(() => {
  if (root) {
    root.textContent = 'PantryShare could not load. Check your connection and refresh the page.';
    const retry = document.createElement('button');
    retry.textContent = 'Try again';
    retry.onclick = () => window.location.reload();
    root.appendChild(retry);
  }
});
