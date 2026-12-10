"use client";

import { useCallback, useEffect, useState } from "react";
import { DEFAULT_DATA, type Data } from "./types.ts";

// Version 1 keeps data on this device. Sync between phone and computer
// arrives with the server (together with Strava, Yazio and the AI).
const KEY = "life-dashboard-v1";

function load(): Data {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return structuredClone(DEFAULT_DATA);
    const parsed = JSON.parse(raw) as Partial<Data>;
    return {
      ...structuredClone(DEFAULT_DATA),
      ...parsed,
      settings: { ...DEFAULT_DATA.settings, ...parsed.settings },
    };
  } catch {
    return structuredClone(DEFAULT_DATA);
  }
}

export function useData() {
  const [data, setData] = useState<Data | null>(null);

  useEffect(() => {
    setData(load());
  }, []);

  const update = useCallback((fn: (d: Data) => Data) => {
    setData((prev) => {
      if (!prev) return prev;
      const next = fn(prev);
      localStorage.setItem(KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const replace = useCallback((next: Data) => {
    localStorage.setItem(KEY, JSON.stringify(next));
    setData(next);
  }, []);

  return { data, update, replace };
}

export function newId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}
