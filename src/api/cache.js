// Public data cache: makes every page render instantly and stay in step with the admin panel.
//  1. Preload — public/index.html starts fetching /api/bootstrap, /api/home and /api/ads before React loads
//     (window.__SOAR_PRELOAD__); the first request for those paths reuses that in-flight response.
//  2. Stale-while-revalidate — the last good response of each public GET is kept in localStorage, so a repeat
//     visit paints real cards at once and then refreshes them in the background.
//  3. Live updates — when the admin saves anything, `notifyContentChanged()` clears the cache and tells every open
//     tab of the site (BroadcastChannel + storage event) to refetch, so the change shows up without a reload.
import { api } from './client';

const PREFIX = 'soar-cache:';
const VERSION_KEY = 'soar-content-version';
const CHANNEL = 'soar-content';
const MAX_ENTRY = 400 * 1024; // don't keep very large payloads (e.g. long articles) in localStorage
const CACHEABLE = /^\/api\/(bootstrap|home|ads|videos|shows|quotes|donors\/stats|articles|episodes)(\/|\?|$)/;

const memory = new Map();
const listeners = new Set();

const storage = () => {
  try {
    return window.localStorage;
  } catch (e) {
    return null;
  }
};

export function readCache(path) {
  if (!path || !CACHEABLE.test(path)) return undefined;
  if (memory.has(path)) return memory.get(path);
  const ls = storage();
  if (!ls) return undefined;
  try {
    const raw = ls.getItem(PREFIX + path);
    if (!raw) return undefined;
    const data = JSON.parse(raw);
    memory.set(path, data);
    return data;
  } catch (e) {
    return undefined;
  }
}

export function writeCache(path, data) {
  if (!path || !CACHEABLE.test(path) || data === undefined) return;
  memory.set(path, data);
  const ls = storage();
  if (!ls) return;
  try {
    const raw = JSON.stringify(data);
    if (raw.length > MAX_ENTRY) ls.removeItem(PREFIX + path);
    else ls.setItem(PREFIX + path, raw);
  } catch (e) {
    // storage full: drop the cache rather than fail
    clearCache();
  }
}

export function clearCache() {
  memory.clear();
  const ls = storage();
  if (!ls) return;
  try {
    Object.keys(ls)
      .filter((k) => k.startsWith(PREFIX))
      .forEach((k) => ls.removeItem(k));
  } catch (e) {}
}

/** Takes the response index.html started fetching for this path (once), if any. */
function takePreload(path) {
  const pre = typeof window !== 'undefined' && window.__SOAR_PRELOAD__;
  if (!pre || !pre[path]) return null;
  const p = pre[path];
  delete pre[path];
  return p;
}

/** Fetches a public path (reusing the preload when there is one) and stores the result in the cache. */
export async function fetchPublic(path, opts = {}) {
  const pre = takePreload(path);
  let data;
  if (pre) {
    try {
      data = await pre;
    } catch (e) {
      data = undefined;
    }
  }
  if (data === undefined || data === null) data = await api(path, opts);
  writeCache(path, data);
  return data;
}

// ---- live updates -------------------------------------------------------------------------------------------

let channel = null;
function getChannel() {
  if (channel || typeof BroadcastChannel === 'undefined') return channel;
  try {
    channel = new BroadcastChannel(CHANNEL);
    channel.onmessage = () => emitLocal();
  } catch (e) {
    channel = null;
  }
  return channel;
}

function emitLocal() {
  clearCache();
  listeners.forEach((fn) => {
    try {
      fn();
    } catch (e) {}
  });
}

/** Subscribe to "site content changed" (admin saved something). Returns the unsubscribe function. */
export function onContentChanged(fn) {
  listeners.add(fn);
  getChannel();
  return () => listeners.delete(fn);
}

/** Called after every successful admin save: refresh this tab and every other open tab of the site. */
export function notifyContentChanged() {
  emitLocal();
  const ch = getChannel();
  if (ch) {
    try {
      ch.postMessage({ at: Date.now() });
    } catch (e) {}
  }
  const ls = storage();
  if (ls) {
    try {
      ls.setItem(VERSION_KEY, String(Date.now()));
    } catch (e) {}
  }
}

if (typeof window !== 'undefined') {
  // Every successful admin create / update / delete (src/api/client.js) → live-refresh the site everywhere.
  window.addEventListener('soar-content-saved', () => notifyContentChanged());
  // Fallback for browsers without BroadcastChannel; also fires when the admin works in another tab.
  window.addEventListener('storage', (e) => {
    if (e.key === VERSION_KEY && typeof BroadcastChannel === 'undefined') emitLocal();
  });
  // Tab comes back into view after a while: make sure it shows the latest content.
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') hiddenAt = Date.now();
    else if (hiddenAt && Date.now() - hiddenAt > 60 * 1000) {
      hiddenAt = 0;
      listeners.forEach((fn) => {
        try {
          fn();
        } catch (e) {}
      });
    }
  });
}
