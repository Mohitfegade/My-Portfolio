"use client";

import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  isBookTurningActive,
  subscribeBookTurnLifecycle,
} from "@/components/book/useFlipController";
import type { StampInfo, StampsApi } from "@/lib/story/types";
import { recordVisitorStamp } from "@/lib/story/visitorPassport";

const STAMP_DEBOUNCE_MS = 300;
const STAMP_FETCH_DEFER_MS = 250;
const EMPTY_IDS: readonly string[] = [];

export interface StampsTransport {
  getStamps(ids: string[]): Promise<StampsApi>;
  setStamp(
    id: string,
    on: boolean,
  ): Promise<{ ok: boolean; stamp?: StampInfo }>;
}

export interface UseStampsResult {
  enabled: boolean;
  loading: boolean;
  stamps: Record<string, StampInfo>;
  toggleStamp: (id: string) => void;
}

const defaultTransport: StampsTransport = {
  async getStamps(ids: string[]): Promise<StampsApi> {
    if (ids.length === 0) {
      return { enabled: false, stamps: {} };
    }
    try {
      const query = encodeURIComponent(ids.join(","));
      const response = await fetch(`/api/stamps?ids=${query}`, {
        method: "GET",
        cache: "no-store",
      });
      if (!response.ok) {
        return { enabled: false, stamps: {} };
      }
      const data = (await response.json()) as Partial<StampsApi> | null;
      return {
        enabled: Boolean(data?.enabled),
        stamps: data?.stamps ?? {},
      };
    } catch {
      return { enabled: false, stamps: {} };
    }
  },

  async setStamp(
    id: string,
    on: boolean,
  ): Promise<{ ok: boolean; stamp?: StampInfo }> {
    try {
      const response = await fetch("/api/stamps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, on }),
      });
      if (!response.ok) {
        return { ok: false };
      }
      const data = (await response.json()) as {
        ok?: boolean;
        stamp?: StampInfo;
      } | null;
      return {
        ok: Boolean(data?.ok ?? true),
        stamp: data?.stamp,
      };
    } catch {
      return { ok: false };
    }
  },
};

const StampsTransportContext =
  createContext<StampsTransport>(defaultTransport);

const StampsStagingDisabledContext = createContext<boolean>(false);

export function StampsStagingProvider({
  disabled = true,
  children,
}: {
  disabled?: boolean;
  children: ReactNode;
}) {
  return createElement(
    StampsStagingDisabledContext.Provider,
    { value: disabled },
    children,
  );
}

const noopToggle = () => {};

const fallbackChapterStamps: UseStampsResult = {
  enabled: false,
  loading: false,
  stamps: {},
  toggleStamp: noopToggle,
};

const StampChapterContext = createContext<UseStampsResult>(
  fallbackChapterStamps,
);

export function StampsTransportProvider({
  transport,
  children,
}: {
  transport: StampsTransport;
  children: ReactNode;
}) {
  return createElement(
    StampsTransportContext.Provider,
    { value: transport },
    children,
  );
}

export function useStamps(ids: readonly string[]): UseStampsResult {
  const transport = useContext(StampsTransportContext);
  const stagingDisabled = useContext(StampsStagingDisabledContext);

  const rawKey = ids.join("\u0000");
  const normalizedIds = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const part of rawKey.split("\u0000")) {
      if (part && !seen.has(part)) {
        seen.add(part);
        list.push(part);
      }
    }
    return list;
  }, [rawKey]);

  const [enabled, setEnabled] = useState(false);
  const [loading, setLoading] = useState(
    () => !stagingDisabled && normalizedIds.length > 0,
  );
  const [stamps, setStamps] = useState<Record<string, StampInfo>>({});

  const mountedRef = useRef(true);
  const enabledRef = useRef(enabled);
  const stampsRef = useRef(stamps);
  const transportRef = useRef(transport);
  const baselinesRef = useRef<Record<string, StampInfo>>({});
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map(),
  );
  const genRef = useRef<Record<string, number>>({});
  const fetchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fetchGenRef = useRef<number>(0);

  useEffect(() => {
    enabledRef.current = enabled;
  }, [enabled]);

  useEffect(() => {
    transportRef.current = transport;
  }, [transport]);

  useEffect(() => {
    mountedRef.current = true;
    const timers = timersRef.current;
    return () => {
      mountedRef.current = false;
      if (fetchTimerRef.current !== null) {
        clearTimeout(fetchTimerRef.current);
        fetchTimerRef.current = null;
      }
      for (const timer of timers.values()) {
        clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  useEffect(() => {
    if (stagingDisabled || normalizedIds.length === 0) {
      if (fetchTimerRef.current !== null) {
        clearTimeout(fetchTimerRef.current);
        fetchTimerRef.current = null;
      }
      fetchGenRef.current += 1;
      let cancelled = false;
      queueMicrotask(() => {
        if (cancelled || !mountedRef.current) return;
        enabledRef.current = false;
        stampsRef.current = {};
        baselinesRef.current = {};
        setEnabled(false);
        setStamps({});
        setLoading(false);
      });
      return () => {
        cancelled = true;
      };
    }

    let active = true;
    let completed = false;

    const clearDeferredTimer = () => {
      if (fetchTimerRef.current !== null) {
        clearTimeout(fetchTimerRef.current);
        fetchTimerRef.current = null;
      }
    };

    const scheduleDeferredFetch = () => {
      clearDeferredTimer();
      if (!active || completed || isBookTurningActive()) return;

      const myGen = ++fetchGenRef.current;
      fetchTimerRef.current = setTimeout(() => {
        fetchTimerRef.current = null;
        if (
          !active ||
          !mountedRef.current ||
          fetchGenRef.current !== myGen ||
          isBookTurningActive()
        ) {
          return;
        }

        transport
          .getStamps(normalizedIds)
          .then((data) => {
            if (
              !active ||
              !mountedRef.current ||
              fetchGenRef.current !== myGen
            ) {
              return;
            }
            completed = true;
            const nextEnabled = Boolean(data?.enabled);
            const nextStamps = data?.stamps ?? {};
            enabledRef.current = nextEnabled;
            stampsRef.current = nextStamps;
            baselinesRef.current = { ...nextStamps };
            setEnabled(nextEnabled);
            setStamps(nextStamps);
            setLoading(false);
          })
          .catch(() => {
            if (
              !active ||
              !mountedRef.current ||
              fetchGenRef.current !== myGen
            ) {
              return;
            }
            completed = true;
            enabledRef.current = false;
            stampsRef.current = {};
            baselinesRef.current = {};
            setEnabled(false);
            setStamps({});
            setLoading(false);
          });
      }, STAMP_FETCH_DEFER_MS);
    };

    queueMicrotask(() => {
      if (active && mountedRef.current) {
        setLoading(true);
      }
    });

    const unsubscribe = subscribeBookTurnLifecycle((turning) => {
      if (turning) {
        clearDeferredTimer();
        fetchGenRef.current += 1;
      } else if (!completed) {
        scheduleDeferredFetch();
      }
    });

    if (!isBookTurningActive()) {
      scheduleDeferredFetch();
    }

    return () => {
      active = false;
      unsubscribe();
      clearDeferredTimer();
      fetchGenRef.current += 1;
    };
  }, [normalizedIds, stagingDisabled, transport]);

  const commitStamp = useCallback(
    async (id: string, desiredOn: boolean, commitGen: number) => {
      const baseline = baselinesRef.current[id] ?? { count: 0, mine: false };

      try {
        const result = await transportRef.current.setStamp(id, desiredOn);
        if (!mountedRef.current) return;
        if (genRef.current[id] !== commitGen) return;

        if (!result?.ok) {
          const rolledBack = { ...stampsRef.current, [id]: baseline };
          stampsRef.current = rolledBack;
          setStamps(rolledBack);
          recordVisitorStamp(id, baseline.mine);
          return;
        }

        const confirmed: StampInfo = result.stamp ?? {
          count: stampsRef.current[id]?.count ?? baseline.count,
          mine: desiredOn,
        };
        baselinesRef.current[id] = confirmed;
        const updated = { ...stampsRef.current, [id]: confirmed };
        stampsRef.current = updated;
        setStamps(updated);
        recordVisitorStamp(id, confirmed.mine);
      } catch {
        if (!mountedRef.current) return;
        if (genRef.current[id] !== commitGen) return;

        const rolledBack = { ...stampsRef.current, [id]: baseline };
        stampsRef.current = rolledBack;
        setStamps(rolledBack);
        recordVisitorStamp(id, baseline.mine);
      }
    },
    [],
  );

  const toggleStamp = useCallback(
    (id: string) => {
      if (!id || !enabledRef.current) return;

      const current = stampsRef.current[id] ?? { count: 0, mine: false };
      if (!(id in baselinesRef.current)) {
        baselinesRef.current[id] = current;
      }

      const nextOn = !current.mine;
      const nextCount = Math.max(0, current.count + (nextOn ? 1 : -1));
      const optimistic: StampInfo = { count: nextCount, mine: nextOn };

      const nextStamps = { ...stampsRef.current, [id]: optimistic };
      stampsRef.current = nextStamps;
      setStamps(nextStamps);
      recordVisitorStamp(id, nextOn);

      const nextGen = (genRef.current[id] ?? 0) + 1;
      genRef.current[id] = nextGen;

      const existingTimer = timersRef.current.get(id);
      if (existingTimer !== undefined) {
        clearTimeout(existingTimer);
      }

      const timer = setTimeout(() => {
        timersRef.current.delete(id);
        void commitStamp(id, nextOn, nextGen);
      }, STAMP_DEBOUNCE_MS);
      timersRef.current.set(id, timer);
    },
    [commitStamp],
  );

  return useMemo(
    () => ({ enabled, loading, stamps, toggleStamp }),
    [enabled, loading, stamps, toggleStamp],
  );
}

export function StampChapterProvider({
  ids,
  itemIds,
  children,
}: {
  ids?: readonly string[];
  itemIds?: readonly string[];
  children: ReactNode;
}) {
  const value = useStamps(ids ?? itemIds ?? EMPTY_IDS);
  return createElement(StampChapterContext.Provider, { value }, children);
}

export function useChapterStamps(): UseStampsResult {
  return useContext(StampChapterContext);
}
