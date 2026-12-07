declare global {
  interface Window {
    __pantryShareMapsReady?: () => void;
    gm_authFailure?: () => void;
  }
}

let loading: Promise<typeof google.maps> | undefined;
const authListeners = new Set<() => void>();

export function onGoogleMapsAuthFailure(listener: () => void) {
  authListeners.add(listener);
  return () => { authListeners.delete(listener); };
}

/** One script per page; a rejected download can be retried. Called only in effects. */
export function loadGoogleMaps(apiKey: string): Promise<typeof google.maps> {
  if (typeof google !== 'undefined' && google.maps?.Map) return Promise.resolve(google.maps);
  if (loading) return loading;
  loading = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    let timeout: ReturnType<typeof setTimeout>;
    const cleanup = () => {
      clearTimeout(timeout);
      delete window.__pantryShareMapsReady;
    };
    const fail = () => {
      cleanup();
      script.remove();
      loading = undefined;
      reject(new Error('Google Maps could not load'));
    };
    const previousAuthFailure = window.gm_authFailure;
    window.gm_authFailure = () => {
      previousAuthFailure?.();
      for (const listener of authListeners) listener();
      fail();
    };
    window.__pantryShareMapsReady = () => {
      cleanup();
      resolve(google.maps);
    };
    const query = new URLSearchParams({ key: apiKey, v: 'quarterly', loading: 'async', callback: '__pantryShareMapsReady' });
    script.src = `https://maps.googleapis.com/maps/api/js?${query}`;
    script.async = true;
    script.onerror = fail;
    timeout = setTimeout(fail, 20000);
    document.head.appendChild(script);
  });
  return loading;
}
