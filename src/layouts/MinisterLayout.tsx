// src/layouts/MinisterLayout.tsx
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ChevronDown, LayoutDashboard, LogOut, Settings } from "lucide-react";
import {
  getRole,
  LOCAL_MINISTER_INITIALS,
  LOCAL_MINISTER_NAME,
  LOCAL_MINISTER_TITLE,
} from "../app/auth";
import nediLogo from "../shared/assets/nedi-logo.png";

type LayoutTab = {
  key: string;
  label: string;
};

export default function MinisterLayout({
  children,
  onLogout,
  onOpenSettings,
  onGoDashboard,
  currentPage = "dashboard",
  topTabs = [],
  activeTopTab,
  onSelectTopTab,
}: {
  children: ReactNode;
  onLogout: () => void;
  onOpenSettings: () => void;
  onGoDashboard: () => void;
  /** Controls whether dashboard top tabs are shown. */
  currentPage?: "dashboard" | "settings";
  topTabs?: LayoutTab[];
  activeTopTab?: string;
  onSelectTopTab?: (key: string) => void;
}) {
  const role = getRole();
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const storedUserName = localStorage.getItem("user_name") || "";

  const profileName =
    role === "MINISTER"
      ? LOCAL_MINISTER_NAME
      : storedUserName || "State Administrator";
  const profileTitle =
    role === "MINISTER" ? LOCAL_MINISTER_TITLE : "State Administrator";
  const initials = useMemo(() => {
    if (role === "MINISTER") return LOCAL_MINISTER_INITIALS;

    const parts = profileName.split(" ").filter(Boolean);
    const first = parts[0]?.[0] ?? "S";
    const last = parts[parts.length - 1]?.[0] ?? "A";
    return `${first}${last}`.toUpperCase();
  }, [profileName, role]);

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (!profileMenuRef.current?.contains(event.target as Node)) {
        setProfileMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setProfileMenuOpen(false);
      }
    };

    window.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <div className="sticky top-0 z-[70] bg-[#020617] text-white shadow-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4">
          <div className="flex shrink-0 items-center gap-3">
            <img src={nediLogo} alt="NEDI" className="h-10 w-auto" />
          </div>

          {currentPage === "dashboard" && topTabs.length > 0 ? (
            <div className="flex min-w-0 flex-1 justify-center">
              <div className="flex max-w-full items-center gap-1 overflow-x-auto rounded-full bg-white/10 p-1 scrollbar-none">
                {topTabs.map((tab) => {
                  const isActive = tab.key === activeTopTab;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => onSelectTopTab?.(tab.key)}
                      className={[
                        "whitespace-nowrap rounded-full px-5 py-2 text-sm font-medium transition-colors",
                        isActive
                          ? "bg-emerald-500 text-slate-950 shadow-sm"
                          : "text-white/70 hover:bg-white/10 hover:text-white",
                      ].join(" ")}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex-1" />
          )}

          <div ref={profileMenuRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setProfileMenuOpen((open) => !open)}
              aria-haspopup="menu"
              aria-expanded={profileMenuOpen}
              className="inline-flex min-h-11 items-center gap-3 rounded-full border border-white/10 bg-white/6 px-2 py-1.5 text-left transition hover:bg-white/10"
            >
              <div className="hidden min-w-0 text-right leading-tight sm:block">
                <div className="max-w-[190px] truncate text-[12px] font-medium text-white">
                  {profileName}
                </div>
                <div className="max-w-[190px] truncate text-[11px] text-white/62">
                  {profileTitle}
                </div>
              </div>

              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#67c96d] text-[11px] font-bold text-[#08111f]">
                {initials}
              </div>

              <ChevronDown
                className={[
                  "h-4 w-4 text-white/70 transition-transform",
                  profileMenuOpen ? "rotate-180" : "",
                ].join(" ")}
              />
            </button>

            {profileMenuOpen ? (
              <div
                role="menu"
                className="absolute right-0 top-[calc(100%+0.75rem)] w-[272px] rounded-[16px] border border-slate-200 bg-white p-2 text-slate-900 shadow-[0_18px_48px_rgba(15,23,42,0.18)]"
              >
                <div className="border-b border-slate-100 px-3 py-2">
                  <div className="truncate text-sm font-semibold">
                    {profileName}
                  </div>
                  <div className="truncate text-xs text-slate-500">
                    {profileTitle}
                  </div>
                </div>

                <div className="pt-2">
                  {currentPage === "settings" ? (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        onGoDashboard();
                      }}
                      className="flex w-full items-center gap-3 rounded-[10px] px-3 py-2 text-sm text-slate-700 transition hover:bg-slate-100 hover:text-slate-950"
                    >
                      <LayoutDashboard className="h-4 w-4" />
                      Dashboard
                    </button>
                  ) : (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        onOpenSettings();
                      }}
                      className="flex w-full items-center gap-3 rounded-[10px] px-3 py-2 text-sm text-slate-700 transition hover:bg-slate-100 hover:text-slate-950"
                    >
                      <Settings className="h-4 w-4" />
                      Settings
                    </button>
                  )}

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onLogout();
                    }}
                    className="mt-1 flex w-full items-center gap-3 rounded-[10px] px-3 py-2 text-sm text-rose-600 transition hover:bg-rose-50 hover:text-rose-700"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {children}
    </div>
  );
}
