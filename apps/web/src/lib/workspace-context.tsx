"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  API_BASE,
  ApiClientError,
  apiFetch,
  CaseItem,
  decodeJwtDisplayClaims,
  DensityMode,
  MethodRegisterItem,
  NotificationItem,
  SecurityPostureResponse,
  SessionIdentity,
  ThemeMode,
} from "@/lib/api";

interface WorkspaceContextValue {
  token: string;
  sessionGeneration: number;
  identity: SessionIdentity | null;
  setSessionToken: (token: string) => void;
  signOut: (reason?: string) => void;
  theme: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  cycleTheme: () => void;
  density: DensityMode;
  toggleDensity: () => void;
  cases: CaseItem[];
  casesLoading: boolean;
  refreshCases: () => Promise<void>;
  methods: MethodRegisterItem[];
  apiHealth: "checking" | "healthy" | "offline";
  dbReady: "checking" | "ready" | "degraded";
  securityPosture: SecurityPostureResponse | null;
  refreshHealth: () => Promise<void>;
  notifications: NotificationItem[];
  pushNotification: (n: Omit<NotificationItem, "id" | "timestamp">) => void;
  clearNotifications: () => void;
  cmdOpen: boolean;
  setCmdOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string>("");
  const [sessionGeneration, setSessionGeneration] = useState<number>(0);
  const [theme, setTheme] = useState<ThemeMode>("dark");
  const [density, setDensity] = useState<DensityMode>("comfortable");
  const [cases, setCases] = useState<CaseItem[]>([]);
  const [casesLoading, setCasesLoading] = useState<boolean>(false);
  const [methods, setMethods] = useState<MethodRegisterItem[]>([]);
  const [apiHealth, setApiHealth] = useState<"checking" | "healthy" | "offline">("checking");
  const [dbReady, setDbReady] = useState<"checking" | "ready" | "degraded">("checking");
  const [securityPosture, setSecurityPosture] = useState<SecurityPostureResponse | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [cmdOpen, setCmdOpen] = useState<boolean>(false);

  // Monotonic session & request guards to eliminate cross-session race conditions
  const sessionGenRef = useRef<number>(0);
  const casesReqIdRef = useRef<number>(0);
  const casesAbortRef = useRef<AbortController | null>(null);
  const postureAbortRef = useRef<AbortController | null>(null);
  const tokenRef = useRef<string>("");

  const identity = useMemo(() => decodeJwtDisplayClaims(token), [token]);

  const abortSessionRequests = useCallback(() => {
    casesAbortRef.current?.abort();
    casesAbortRef.current = null;
    postureAbortRef.current?.abort();
    postureAbortRef.current = null;
  }, []);

  const pushNotification = useCallback((n: Omit<NotificationItem, "id" | "timestamp">) => {
    const item: NotificationItem = {
      ...n,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
    };
    setNotifications((prev) => [item, ...prev].slice(0, 25));
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const signOut = useCallback(
    (reason?: string) => {
      sessionGenRef.current += 1;
      setSessionGeneration(sessionGenRef.current);
      abortSessionRequests();
      tokenRef.current = "";
      if (typeof window !== "undefined") {
        window.sessionStorage.removeItem("fn_bearer_token");
      }
      setToken("");
      setCases([]);
      setCasesLoading(false);
      setSecurityPosture(null);
      setNotifications(
        reason
          ? [
              {
                id: `${Date.now()}-signout`,
                level: "warning",
                title: "Session ended",
                detail: reason,
                timestamp: new Date().toISOString(),
              },
            ]
          : [],
      );
    },
    [abortSessionRequests],
  );

  const setThemeMode = useCallback((mode: ThemeMode) => {
    setTheme(mode);
    window.localStorage.setItem("fn_theme", mode);
    document.documentElement.setAttribute("data-theme", mode);
  }, []);

  const cycleTheme = useCallback(() => {
    const order: ThemeMode[] = ["dark", "light", "high-contrast"];
    const next = order[(order.indexOf(theme) + 1) % order.length];
    setThemeMode(next);
  }, [theme, setThemeMode]);

  const toggleDensity = useCallback(() => {
    setDensity((prev) => {
      const next: DensityMode = prev === "comfortable" ? "compact" : "comfortable";
      window.localStorage.setItem("fn_density", next);
      document.documentElement.setAttribute("data-density", next);
      return next;
    });
  }, []);

  const fetchSecurityPosture = useCallback(
    async (activeToken: string, expectedSessionGen: number) => {
      if (!activeToken) {
        setSecurityPosture(null);
        return;
      }
      postureAbortRef.current?.abort();
      const controller = new AbortController();
      postureAbortRef.current = controller;
      try {
        const posture = await apiFetch<SecurityPostureResponse>(
          "/api/v1/system/security-posture",
          activeToken,
          { signal: controller.signal },
        );
        if (sessionGenRef.current !== expectedSessionGen || controller.signal.aborted) {
          return;
        }
        setSecurityPosture(posture);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (sessionGenRef.current !== expectedSessionGen) return;
        if (err instanceof ApiClientError && err.status === 401) {
          signOut("Your OIDC bearer token expired or was rejected (HTTP 401). Please sign in again.");
          return;
        }
        setSecurityPosture(null);
      }
    },
    [signOut],
  );

  const refreshHealth = useCallback(async () => {
    try {
      const [h, r] = await Promise.all([
        fetch(`${API_BASE}/healthz`),
        fetch(`${API_BASE}/readyz`),
      ]);
      setApiHealth(h.ok ? "healthy" : "offline");
      setDbReady(r.ok ? "ready" : "degraded");
    } catch {
      setApiHealth("offline");
      setDbReady("degraded");
    }
    try {
      const resp = await fetch(`${API_BASE}/api/v1/methods`);
      if (resp.ok) {
        const data = (await resp.json()) as MethodRegisterItem[];
        setMethods(data);
      }
    } catch {
      // Method catalog unavailable when offline
    }
    if (tokenRef.current) {
      await fetchSecurityPosture(tokenRef.current, sessionGenRef.current);
    }
  }, [fetchSecurityPosture]);

  const refreshCases = useCallback(
    async (overrideToken?: string, overrideGen?: number) => {
      const activeToken = overrideToken ?? tokenRef.current;
      const expectedGen = overrideGen ?? sessionGenRef.current;
      if (!activeToken) {
        setCases([]);
        setCasesLoading(false);
        return;
      }

      casesAbortRef.current?.abort();
      const controller = new AbortController();
      casesAbortRef.current = controller;
      const reqId = ++casesReqIdRef.current;

      setCasesLoading(true);
      try {
        const data = await apiFetch<CaseItem[]>("/api/v1/cases", activeToken, {
          signal: controller.signal,
        });
        // Reject stale responses if session changed, user signed out, or a newer request superseded this one
        if (
          sessionGenRef.current !== expectedGen ||
          casesReqIdRef.current !== reqId ||
          controller.signal.aborted
        ) {
          return;
        }
        setCases(data);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (sessionGenRef.current !== expectedGen || casesReqIdRef.current !== reqId) return;
        if (err instanceof ApiClientError && err.status === 401) {
          signOut("Your OIDC bearer token expired or was rejected (HTTP 401). Please sign in again.");
        }
      } finally {
        if (sessionGenRef.current === expectedGen && casesReqIdRef.current === reqId) {
          setCasesLoading(false);
        }
      }
    },
    [signOut],
  );

  const setSessionToken = useCallback(
    (newToken: string) => {
      const cleaned = newToken.trim();
      // Immediately advance session generation, abort any previous user's requests, and purge previous session data
      sessionGenRef.current += 1;
      const nextGen = sessionGenRef.current;
      setSessionGeneration(nextGen);
      abortSessionRequests();
      setCases([]);
      setSecurityPosture(null);
      setNotifications([]);

      tokenRef.current = cleaned;
      if (cleaned) {
        window.sessionStorage.setItem("fn_bearer_token", cleaned);
      } else {
        window.sessionStorage.removeItem("fn_bearer_token");
      }
      setToken(cleaned);

      if (cleaned) {
        void refreshCases(cleaned, nextGen);
        void fetchSecurityPosture(cleaned, nextGen);
      } else {
        setCasesLoading(false);
      }
    },
    [abortSessionRequests, fetchSecurityPosture, refreshCases],
  );

  useEffect(() => {
    const savedToken = window.sessionStorage.getItem("fn_bearer_token") ?? "";
    const savedTheme = (window.localStorage.getItem("fn_theme") as ThemeMode | null) ?? "dark";
    const savedDensity = (window.localStorage.getItem("fn_density") as DensityMode | null) ?? "comfortable";
    tokenRef.current = savedToken;
    setToken(savedToken);
    setTheme(savedTheme);
    setDensity(savedDensity);
    document.documentElement.setAttribute("data-theme", savedTheme);
    document.documentElement.setAttribute("data-density", savedDensity);
    const initialGen = sessionGenRef.current;
    void refreshHealth();
    if (savedToken) {
      void refreshCases(savedToken, initialGen);
    }

    // Protect against browser back-navigation (bfcache) restoring a logged-out page with stale state
    function onPageShow() {
      const current = window.sessionStorage.getItem("fn_bearer_token") ?? "";
      if (!current && tokenRef.current) {
        signOut();
      }
    }
    window.addEventListener("pageshow", onPageShow);
    return () => {
      window.removeEventListener("pageshow", onPageShow);
      abortSessionRequests();
    };
    // Run strictly once on initial mount to prevent duplicate fetches on token change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      token,
      sessionGeneration,
      identity,
      setSessionToken,
      signOut,
      theme,
      setThemeMode,
      cycleTheme,
      density,
      toggleDensity,
      cases,
      casesLoading,
      refreshCases: () => refreshCases(),
      methods,
      apiHealth,
      dbReady,
      securityPosture,
      refreshHealth,
      notifications,
      pushNotification,
      clearNotifications,
      cmdOpen,
      setCmdOpen,
    }),
    [
      token,
      sessionGeneration,
      identity,
      setSessionToken,
      signOut,
      theme,
      setThemeMode,
      cycleTheme,
      density,
      toggleDensity,
      cases,
      casesLoading,
      refreshCases,
      methods,
      apiHealth,
      dbReady,
      securityPosture,
      refreshHealth,
      notifications,
      pushNotification,
      clearNotifications,
      cmdOpen,
    ],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error("useWorkspace must be used within WorkspaceProvider");
  }
  return ctx;
}
