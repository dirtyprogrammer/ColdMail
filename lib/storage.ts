"use client";

import { useCallback, useSyncExternalStore } from "react";

export const STORAGE_KEYS = {
  leads: "coldmail-leads",
  campaigns: "coldmail-campaigns",
  sequences: "coldmail-sequences",
  templates: "coldmail-templates",
  drafts: "coldmail-saved-emails",
  activity: "coldmail-activity",
  readNotifications: "coldmail-read-notifications",
  settings: "coldmail-settings",
  emailAccounts: "coldmail-email-accounts",
  supportRequests: "coldmail-support-requests",
} as const;

const CHANGE_EVENT = "coldmail-local-storage-change";

const cache = new Map<string, { raw: string | null; value: unknown }>();
const subscribers = new Set<() => void>();

function notifyAll() {
  subscribers.forEach((listener) => listener());
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key) {
      cache.delete(event.key);
    } else {
      cache.clear();
    }
    notifyAll();
  });
  window.addEventListener(CHANGE_EVENT, () => {
    notifyAll();
  });
}

function subscribe(listener: () => void): () => void {
  subscribers.add(listener);
  return () => {
    subscribers.delete(listener);
  };
}

export function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    const parsed = JSON.parse(raw) as T;
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export function writeStorage<T>(key: string, value: T): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = JSON.stringify(value);
    window.localStorage.setItem(key, raw);
    cache.set(key, { raw, value });
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: { key } }));
    return true;
  } catch (error) {
    console.error(`Failed to write localStorage key "${key}":`, error);
    return false;
  }
}

export function removeStorage(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
    cache.delete(key);
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: { key } }));
  } catch (error) {
    console.error(`Failed to remove localStorage key "${key}":`, error);
  }
}

export function notifyStorageChange(key?: string): void {
  if (typeof window === "undefined") return;
  if (key) {
    cache.delete(key);
  } else {
    cache.clear();
  }
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: { key } }));
}

export function useLocalStorageValue<T>(
  key: string,
  fallback: T
): [T, (next: T | ((prev: T) => T)) => void] {
  const getSnapshot = useCallback((): T => {
    if (typeof window === "undefined") return fallback;
    try {
      const raw = window.localStorage.getItem(key);
      const cached = cache.get(key);
      if (cached && cached.raw === raw) {
        return cached.value as T;
      }
      if (raw === null) {
        return fallback;
      }
      const parsed = JSON.parse(raw) as T;
      const resolved = parsed ?? fallback;
      cache.set(key, { raw, value: resolved });
      return resolved;
    } catch {
      return fallback;
    }
  }, [key, fallback]);

  const getServerSnapshot = useCallback((): T => fallback, [fallback]);

  const value = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const setValue = useCallback(
    (next: T | ((prev: T) => T)) => {
      const current = readStorage<T>(key, fallback);
      const updated =
        typeof next === "function"
          ? (next as (prev: T) => T)(current)
          : next;
      writeStorage(key, updated);
    },
    [key, fallback]
  );

  return [value, setValue];
}

export function useIsClient(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
}
