"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useWorkspace } from "@/lib/workspace-context";
import {
  IconActivity,
  IconBell,
  IconChevronLeft,
  IconChevronRight,
  IconCpu,
  IconDatabase,
  IconGrid,
  IconMenu,
  IconSearch,
  IconX,
  NexusMark,
} from "@/components/ui/Icons";
import { StatusBadge } from "@/components/ui/Primitives";

interface PaletteCommand {
  id: string;
  group: string;
  label: string;
  hint?: string;
  action: () => void;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    token,
    identity,
    signOut,
    theme,
    setThemeMode,
    cycleTheme,
    density,
    toggleDensity,
    cases,
    apiHealth,
    dbReady,
    securityPosture,
    refreshHealth,
    notifications,
    clearNotifications,
    cmdOpen,
    setCmdOpen,
  } = useWorkspace();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [cmdIndex, setCmdIndex] = useState(0);
  const cmdInputRef = useRef<HTMLInputElement | null>(null);

  const activeCaseMatch = pathname.match(/^\/cases\/([^/]+)/);
  const activeCaseId = activeCaseMatch ? decodeURIComponent(activeCaseMatch[1]) : "";
  const activeCase = useMemo(
    () => cases.find((c) => c.id === activeCaseId) ?? null,
    [cases, activeCaseId],
  );

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
        setCmdQuery("");
        setCmdIndex(0);
      } else if (e.key === "Escape") {
        setCmdOpen(false);
        setNotifOpen(false);
        setMobileMenuOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [setCmdOpen]);

  useEffect(() => {
    if (cmdOpen) {
      setTimeout(() => cmdInputRef.current?.focus(), 20);
    }
  }, [cmdOpen]);

  const commands = useMemo<PaletteCommand[]>(() => {
    const base: PaletteCommand[] = [
      {
        id: "nav-home",
        group: "Navigation",
        label: "Open Command Centre (Investigations)",
        hint: "/",
        action: () => {
          router.push("/");
          setCmdOpen(false);
        },
      },
      {
        id: "nav-studios",
        group: "Navigation",
        label: "Open Forensic Studios & Method Register",
        hint: "/studios",
        action: () => {
          router.push("/studios");
          setCmdOpen(false);
        },
      },
      {
        id: "nav-health",
        group: "Navigation",
        label: "Open System Health & Security Posture",
        hint: "/health",
        action: () => {
          router.push("/health");
          setCmdOpen(false);
        },
      },
      {
        id: "theme-dark",
        group: "Appearance",
        label: "Switch Theme: Carbon Dark",
        action: () => {
          setThemeMode("dark");
          setCmdOpen(false);
        },
      },
      {
        id: "theme-light",
        group: "Appearance",
        label: "Switch Theme: Platinum Light",
        action: () => {
          setThemeMode("light");
          setCmdOpen(false);
        },
      },
      {
        id: "theme-hc",
        group: "Appearance",
        label: "Switch Theme: High Contrast",
        action: () => {
          setThemeMode("high-contrast");
          setCmdOpen(false);
        },
      },
      {
        id: "density-toggle",
        group: "Workspace",
        label: `Switch Density to ${density === "comfortable" ? "Compact" : "Comfortable"}`,
        action: () => {
          toggleDensity();
          setCmdOpen(false);
        },
      },
      {
        id: "sidebar-toggle",
        group: "Workspace",
        label: collapsed ? "Expand Navigation Rail" : "Collapse Navigation Rail",
        action: () => {
          setCollapsed((v) => !v);
          setCmdOpen(false);
        },
      },
      {
        id: "health-refresh",
        group: "Operations",
        label: "Re-probe API & Database Readiness",
        action: () => {
          void refreshHealth();
          setCmdOpen(false);
        },
      },
    ];

    const caseCmds: PaletteCommand[] = cases.map((c) => ({
      id: `case-${c.id}`,
      group: "Authorised Investigations",
      label: c.title,
      hint: c.id.slice(0, 8),
      action: () => {
        router.push(`/cases/${c.id}`);
        setCmdOpen(false);
      },
    }));

    const all = [...caseCmds, ...base];
    const q = cmdQuery.trim().toLowerCase();
    if (!q) return all;
    return all.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        c.group.toLowerCase().includes(q) ||
        (c.hint ?? "").toLowerCase().includes(q),
    );
  }, [cases, cmdQuery, collapsed, density, refreshHealth, router, setCmdOpen, setThemeMode, toggleDensity]);

  function handlePaletteKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setCmdIndex((i) => (commands.length ? (i + 1) % commands.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setCmdIndex((i) => (commands.length ? (i - 1 + commands.length) % commands.length : 0));
    } else if (e.key === "Enter" && commands[cmdIndex]) {
      e.preventDefault();
      commands[cmdIndex].action();
    }
  }

  function renderSidebarContent(isDrawer = false) {
    const isCollapsed = !isDrawer && collapsed;
    return (
      <>
        <div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.4rem" }}>
            <Link href="/" className="brand-lockup" aria-label="ForensicNexus Command Centre">
              <NexusMark size={30} />
              {!isCollapsed && (
                <div>
                  <div className="brand-title">ForensicNexus</div>
                  <div className="brand-sub">NEXUS Studio</div>
                </div>
              )}
            </Link>
            {isDrawer ? (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
              >
                <IconX size={14} />
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-sm"
                style={{ padding: "0.26rem 0.42rem" }}
                onClick={() => setCollapsed((v) => !v)}
                aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              >
                {collapsed ? <IconChevronRight size={14} /> : <IconChevronLeft size={14} />}
              </button>
            )}
          </div>

          {!isCollapsed && <div className="nav-group-label">Workstation</div>}
          <nav aria-label="Primary navigation" style={{ display: "grid", gap: "0.2rem", marginTop: isCollapsed ? "0.8rem" : 0 }}>
            <Link
              href="/"
              className={`nav-item ${pathname === "/" ? "nav-item-active" : ""}`}
              title="Command Centre & Investigations"
            >
              <IconGrid size={16} />
              {!isCollapsed && <span>Command Centre</span>}
            </Link>
            <Link
              href="/studios"
              className={`nav-item ${pathname.startsWith("/studios") ? "nav-item-active" : ""}`}
              title="Specialist Forensic Studios & Method Register"
            >
              <IconCpu size={16} />
              {!isCollapsed && <span>Forensic Studios</span>}
            </Link>
            <Link
              href="/health"
              className={`nav-item ${pathname.startsWith("/health") ? "nav-item-active" : ""}`}
              title="System Health & Security Posture"
            >
              <IconActivity size={16} />
              {!isCollapsed && <span>System Health</span>}
            </Link>
            <button
              type="button"
              className="nav-item"
              onClick={() => {
                setMobileMenuOpen(false);
                setCmdOpen(true);
              }}
              title="Command Palette (Ctrl+K)"
            >
              <IconSearch size={16} />
              {!isCollapsed && <span>Command Palette</span>}
            </button>
          </nav>

          {!isCollapsed && token && cases.length > 0 && (
            <>
              <div className="nav-group-label">Authorised Cases ({cases.length})</div>
              <nav aria-label="Authorised cases" style={{ display: "grid", gap: "0.18rem" }}>
                {cases.slice(0, 6).map((c) => (
                  <Link
                    key={c.id}
                    href={`/cases/${c.id}`}
                    className={`nav-item ${activeCaseId === c.id ? "nav-item-active" : ""}`}
                    title={c.title}
                  >
                    <IconDatabase size={14} />
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{c.title}</span>
                  </Link>
                ))}
              </nav>
            </>
          )}

          {!isCollapsed && (
            <>
              <div className="nav-group-label">Security Posture</div>
              <div className="posture-card">
                <div className="posture-row">
                  <span>
                    <span
                      className="posture-dot"
                      style={{
                        background:
                          apiHealth === "healthy"
                            ? "var(--status-verified)"
                            : apiHealth === "offline"
                              ? "var(--status-failed)"
                              : "var(--status-unverified)",
                      }}
                    />
                    Control Plane
                  </span>
                  <strong style={{ color: apiHealth === "healthy" ? "var(--status-verified)" : "var(--text-secondary)" }}>
                    {apiHealth === "healthy" ? "ONLINE" : apiHealth === "offline" ? "OFFLINE" : "PROBING"}
                  </strong>
                </div>
                <div className="posture-row">
                  <span>
                    <span
                      className="posture-dot"
                      style={{ background: dbReady === "ready" ? "var(--status-verified)" : "var(--status-unverified)" }}
                    />
                    Database
                  </span>
                  <strong style={{ color: dbReady === "ready" ? "var(--status-verified)" : "var(--status-unverified)" }}>
                    {dbReady === "ready" ? "READY" : dbReady === "checking" ? "PROBING" : "DEGRADED"}
                  </strong>
                </div>
                {(() => {
                  const rlsCtrl = securityPosture?.controls.find((c) => c.id === "database_rls");
                  const signCtrl = securityPosture?.controls.find((c) => c.id === "custody_signing");
                  const aiCtrl = securityPosture?.controls.find((c) => c.id === "cloud_ai_egress");
                  return (
                    <>
                      <div className="posture-row" title={rlsCtrl?.summary ?? "Authenticate to inspect live RLS telemetry"}>
                        <span>
                          <span
                            className="posture-dot"
                            style={{
                              background:
                                rlsCtrl?.status === "VERIFIED"
                                  ? "var(--status-verified)"
                                  : rlsCtrl
                                    ? "var(--status-unverified)"
                                    : "var(--text-muted)",
                            }}
                          />
                          DB RLS
                        </span>
                        <strong style={{ color: rlsCtrl?.status === "VERIFIED" ? "var(--status-verified)" : "var(--text-secondary)" }}>
                          {rlsCtrl ? rlsCtrl.status : token ? "PROBING" : "AUTH REQ"}
                        </strong>
                      </div>
                      <div className="posture-row" title={signCtrl?.summary ?? "Authenticate to inspect signing key status"}>
                        <span>
                          <span
                            className="posture-dot"
                            style={{ background: signCtrl?.status === "VERIFIED" ? "var(--analysis)" : "var(--text-muted)" }}
                          />
                          Custody Sign
                        </span>
                        <strong style={{ color: signCtrl?.status === "VERIFIED" ? "var(--analysis)" : "var(--text-secondary)" }}>
                          {signCtrl ? signCtrl.status : token ? "PROBING" : "AUTH REQ"}
                        </strong>
                      </div>
                      <div className="posture-row" title={aiCtrl?.summary ?? "Authenticate to inspect AI egress policy"}>
                        <span>
                          <span
                            className="posture-dot"
                            style={{ background: aiCtrl?.status === "CONFIGURED" ? "var(--status-unverified)" : "var(--text-muted)" }}
                          />
                          Cloud AI
                        </span>
                        <strong style={{ color: aiCtrl?.status === "CONFIGURED" ? "var(--status-unverified)" : "var(--text-secondary)" }}>
                          {securityPosture ? (securityPosture.cloud_ai_enabled ? "ENABLED" : "CFG OFF") : token ? "PROBING" : "AUTH REQ"}
                        </strong>
                      </div>
                    </>
                  );
                })()}
              </div>
            </>
          )}
        </div>

        {!isCollapsed && (
          <div style={{ fontSize: "0.71rem", color: "var(--text-muted)", borderTop: "1px solid var(--border-subtle)", paddingTop: "0.7rem" }}>
            <div style={{ color: "var(--text)", fontWeight: 600 }}>Anand Binu Arjun</div>
            <div>Apache-2.0 &middot; v0.1.0-alpha</div>
          </div>
        )}
      </>
    );
  }

  return (
    <div className={`app-shell ${collapsed ? "sidebar-collapsed" : ""}`}>
      <aside className="sidebar" aria-label="Primary workspace sidebar">
        {renderSidebarContent(false)}
      </aside>

      {mobileMenuOpen && (
        <div
          className="mobile-drawer-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation drawer"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div className="mobile-drawer" onClick={(e) => e.stopPropagation()}>
            {renderSidebarContent(true)}
          </div>
        </div>
      )}

      <div className="workspace-main">
        <header className="command-bar">
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap", minWidth: 0 }}>
            <button
              type="button"
              className="btn btn-sm mobile-menu-btn"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
            >
              <IconMenu size={15} />
            </button>

            <nav aria-label="Breadcrumb" className="breadcrumbs">
              <Link href="/">Command Centre</Link>
              {pathname.startsWith("/studios") && (
                <>
                  <span aria-hidden="true">/</span>
                  <span className="breadcrumb-current">Forensic Studios</span>
                </>
              )}
              {pathname.startsWith("/health") && (
                <>
                  <span aria-hidden="true">/</span>
                  <span className="breadcrumb-current">System Health</span>
                </>
              )}
              {activeCaseId && (
                <>
                  <span aria-hidden="true">/</span>
                  <span className="breadcrumb-current">
                    {activeCase ? activeCase.title : `Case ${activeCaseId.slice(0, 8)}`}
                  </span>
                </>
              )}
            </nav>

            {token && cases.length > 0 && (
              <select
                aria-label="Active investigation selector"
                className="select"
                style={{ width: "auto", maxWidth: "220px", padding: "0.26rem 0.55rem", fontSize: "0.76rem" }}
                value={activeCaseId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  if (nextId) router.push(`/cases/${nextId}`);
                  else router.push("/");
                }}
              >
                <option value="">All Investigations ({cases.length})</option>
                {cases.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            )}

            <StatusBadge tone={apiHealth === "healthy" ? "verified" : apiHealth === "offline" ? "failed" : "pending"}>
              API: {apiHealth}
            </StatusBadge>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap" }}>
            <button
              type="button"
              className="cmd-trigger"
              onClick={() => {
                setCmdQuery("");
                setCmdIndex(0);
                setCmdOpen(true);
              }}
              aria-label="Open command palette"
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
                <IconSearch size={13} />
                <span>Search or command...</span>
              </span>
              <span className="kbd">Ctrl+K</span>
            </button>

            <div style={{ position: "relative" }}>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label={`Notifications (${notifications.length})`}
                title="Notification centre"
              >
                <IconBell size={14} />
                {notifications.length > 0 && <span>{notifications.length}</span>}
              </button>
              {notifOpen && (
                <div className="popover-menu" role="region" aria-label="Notification centre">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.55rem" }}>
                    <strong style={{ fontSize: "0.82rem" }}>Notifications</strong>
                    {notifications.length > 0 && (
                      <button type="button" className="btn btn-sm" onClick={clearNotifications}>
                        Clear
                      </button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <div style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                      No session notifications yet.
                    </div>
                  ) : (
                    <div style={{ display: "grid", gap: "0.45rem", maxHeight: "260px", overflowY: "auto" }}>
                      {notifications.map((n) => (
                        <div
                          key={n.id}
                          style={{
                            padding: "0.45rem 0.6rem",
                            borderRadius: "var(--radius-sm)",
                            border: "1px solid var(--border-subtle)",
                            background: "var(--bg)",
                            fontSize: "0.76rem",
                          }}
                        >
                          <div style={{ fontWeight: 600 }}>{n.title}</div>
                          {n.detail && <div style={{ color: "var(--text-muted)", marginTop: "0.15rem" }}>{n.detail}</div>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              className="btn btn-sm"
              onClick={toggleDensity}
              aria-label="Toggle workspace density"
              title="Toggle comfortable / compact density"
            >
              Density: {density}
            </button>

            <button
              type="button"
              className="btn btn-sm"
              onClick={cycleTheme}
              aria-label="Switch theme"
              title="Cycle Carbon Dark / Platinum Light / High Contrast"
            >
              Theme: {theme}
            </button>

            {identity && (
              <span className="badge badge-readonly" title={`Tenant: ${identity.tenantId}`}>
                {identity.subject}
              </span>
            )}

            {token && (
              <button
                type="button"
                className="btn btn-sm btn-danger"
                onClick={() => {
                  signOut();
                  router.push("/");
                }}
              >
                Sign Out
              </button>
            )}
          </div>
        </header>

        <main id="main-content" className="container">
          {children}
        </main>

        <footer className="app-footer">
          <div>
            <strong>ForensicNexus</strong> &middot; NEXUS Evidence Intelligence Studio &middot; Acquire. Preserve. Analyse. Reconstruct. Prove.
          </div>
          <div>Evidence Before Intelligence. Verification Before Conclusion. &middot; Anand Binu Arjun</div>
        </footer>
      </div>

      {cmdOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Command palette"
          onClick={() => setCmdOpen(false)}
        >
          <div className="modal-box" onClick={(e) => e.stopPropagation()} onKeyDown={handlePaletteKeyDown}>
            <div style={{ display: "flex", gap: "0.5rem", marginBottom: "0.75rem" }}>
              <input
                ref={cmdInputRef}
                className="input"
                aria-label="Search commands or authorised investigations"
                placeholder="Search investigations, studios, themes, or actions..."
                value={cmdQuery}
                onChange={(e) => {
                  setCmdQuery(e.target.value);
                  setCmdIndex(0);
                }}
              />
              <button type="button" className="btn btn-sm" onClick={() => setCmdOpen(false)}>
                Esc
              </button>
            </div>
            <div style={{ display: "grid", gap: "0.2rem", maxHeight: "340px", overflowY: "auto" }} role="listbox" aria-label="Available commands">
              {commands.length === 0 ? (
                <div style={{ padding: "0.8rem", fontSize: "0.8rem", color: "var(--text-muted)", textAlign: "center" }}>
                  No matching commands or authorised investigations.
                </div>
              ) : (
                commands.map((c, idx) => (
                  <button
                    key={c.id}
                    type="button"
                    role="option"
                    aria-selected={idx === cmdIndex}
                    className={`nav-item ${idx === cmdIndex ? "nav-item-active" : ""}`}
                    onClick={c.action}
                    onMouseEnter={() => setCmdIndex(idx)}
                    style={{ justifyContent: "space-between" }}
                  >
                    <span>
                      <span style={{ fontSize: "0.68rem", color: "var(--text-muted)", marginRight: "0.5rem", textTransform: "uppercase" }}>
                        {c.group}
                      </span>
                      {c.label}
                    </span>
                    {c.hint && <span className="kbd">{c.hint}</span>}
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
