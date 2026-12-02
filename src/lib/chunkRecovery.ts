// After a new version is published, a phone that kept Life OS open still runs
// the old code, whose page files no longer exist on the server. Loading such a
// page used to fail silently and leave a blank screen. These helpers retry the
// download once and, if it still fails, reload to pick up the new version
// (at most once per minute, so a real outage can't cause a reload loop).

const RELOAD_KEY = 'lifeos:chunk-reload-at';

export function isChunkLoadError(error: unknown) {
  const text = String((error as { message?: string })?.message ?? error ?? '');
  return /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|Loading chunk|ChunkLoadError|Unable to preload CSS|text\/html.*MIME type/i.test(text);
}

/** Reload once to fetch the newest version. Returns false when a reload was already tried recently. */
export function reloadForNewVersion() {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) || 0);
    if (Date.now() - last < 60_000) return false;
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch { /* storage unavailable: still try once */ }
  window.location.reload();
  return true;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Wrap a dynamic import: retry once, then reload for the new version. */
export function withRetry<T>(importer: () => Promise<T>): () => Promise<T> {
  return async () => {
    try { return await importer(); } catch (first) {
      await wait(450);
      try { return await importer(); } catch (second) {
        if (isChunkLoadError(second) && navigator.onLine !== false && reloadForNewVersion()) return new Promise<T>(() => undefined);
        throw second ?? first;
      }
    }
  };
}
