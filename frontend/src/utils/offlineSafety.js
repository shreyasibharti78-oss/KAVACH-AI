import { useState, useEffect } from 'react';

const CACHE_KEY = 'kavach_offline_safety_cache';
const QUEUE_KEY = 'kavach_offline_sos_queue';

export const saveOfflineCache = (partial) => {
  try {
    const existing = getOfflineCache();
    const next = {
      ...existing,
      ...partial,
      cachedAt: new Date().toISOString(),
    };
    localStorage.setItem(CACHE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
};

export const getOfflineCache = () => {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

export const queueOfflineSosAction = (payload) => {
  try {
    const existing = getOfflineSosQueue();
    existing.push({ ...payload, queuedAt: new Date().toISOString() });
    localStorage.setItem(QUEUE_KEY, JSON.stringify(existing));
    return existing.length;
  } catch {
    return 0;
  }
};

export const getOfflineSosQueue = () => {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

export const clearOfflineSosQueue = () => {
  try {
    localStorage.removeItem(QUEUE_KEY);
  } catch {
    // ignore
  }
};

export const useNetworkStatus = () => {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  return { isOnline };
};
