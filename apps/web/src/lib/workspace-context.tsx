"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  API_BASE,
  apiFetch,
  CaseItem,
  decodeJwtDisplayClaims,
  DensityMode,
  MethodRegisterItem,
  NotificationItem,
  SessionIdentity,
  ThemeMode,
} from "@/lib/api";

interface WorkspaceContextValue {
  token: string;
  identity: SessionIdentity | null;
  setSessionToken: (token: string) => void;
  signOut: () => void;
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
  const [theme, setTheme] = useState<ThemeMode>("dark");
  const [density, setDensity] = useState<DensityMode>("comfortable");
  const [cases, setCases] = useState<CaseItem[]>([]);
  const [casesLoading, setCasesLoading] = useState<boolean>(false);
  const [methods, setMethods] = useState<MethodRegisterItem[]>([]);
  const [apiHealth, setApiHealth] = useState<"checking" | "healthy" | "offline">("checking");
  const [dbReady, setDbReady] = useState<"checking" | "ready" | "degraded">("checking");
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [cmdOpen, setCmdOpen] = useState<boolean>(false);

  const identity = useMemo(() => decodeJwtDisplayClaims(token), [token]);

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
  }, []);

  const refreshCases = useCallback(async (overrideToken?: string) => {
    const activeToken = overrideToken ?? token;
    if (!activeToken) {
      setCases([]);
      return;
    }
    setCasesLoading(true);
    try {
      const data = await apiFetch<CaseItem[]>("/api/v1/cases", activeToken);
      setCases(data);
    } catch {
      // Surface errors on the consuming page
    } finally {
      setCasesLoading(false);
    }
  }, [token]);

  const setSessionToken = useCallback(
    (newToken: string) => {
      const cleaned = newToken.trim();
      if (cleaned) {
        window.sessionStorage.setItem("fn_bearer_token", cleaned);
      } else {
        window.sessionStorage.removeItem("fn_bearer_token");
      }
      setToken(cleaned);
      if (cleaned) {
        void refreshCases(cleaned);
      } else {
        setCases([]);
      }
    },
    [refreshCases],
  );

  const signOut = useCallback(() => {
    window.sessionStorage.removeItem("fn_bearer_token");
    setToken("");
    setCases([]);
    setNotifications([]);
  }, []);

  useEffect(() => {
    const savedToken = window.sessionStorage.getItem("fn_bearer_token") ?? "";
    const savedTheme = (window.localStorage.getItem("fn_theme") as ThemeMode | null) ?? "dark";
    const savedDensity = (window.localStorage.getItem("fn_density") as DensityMode | null) ?? "comfortable";
    setToken(savedToken);
    setTheme(savedTheme);
    setDensity(savedDensity);
    document.documentElement.setAttribute("data-theme", savedTheme);
    document.documentElement.setAttribute("data-density", savedDensity);
    void refreshHealth();
    if (savedToken) {
      void refreshCases(savedToken);
    }
    // Run strictly once on initial mount to prevent duplicate health/case fetches on token change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      token,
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
      refreshHealth,
      notifications,
      pushNotification,
      clearNotifications,
      cmdOpen,
      setCmdOpen,
    }),
    [
      token,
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
