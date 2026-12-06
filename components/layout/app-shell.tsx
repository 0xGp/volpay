"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType, ReactNode, SVGProps } from "react";
import {
  Briefcase,
  ClipboardList,
  Coins,
  FilePenLine,
  Handshake,
  LayoutGrid,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  Users,
  Wallet,
} from "lucide-react";
import { useTheme } from "@/components/theme/theme-provider";
import { Pressable } from "@/components/motion/pressable";
import { GithubSessionHydrate } from "@/components/layout/github-session-hydrate";
import { NavAccount } from "@/components/layout/nav-account";
import { LogoMark } from "@/components/brand/logo-mark";

export interface NavItem {
  href: string;
  label: string;
  icon?: ComponentType<SVGProps<SVGSVGElement>>;
}

const iconByHref: Record<string, ComponentType<{ className?: string }>> = {
  "/organiser": LayoutGrid,
  "/organiser/tasks/new": Plus,
  "/organiser/fund": Wallet,
  "/organiser/payouts": Coins,
  "/organiser/ens": Search,
  "/organiser/audit": ClipboardList,
  "/organiser/settings": Settings,
  "/worker": Users,
  "/worker/claims": Handshake,
  "/worker/profile": Users,
  "/worker/submit": FilePenLine,
  "/worker/payouts": Coins,
  "/worker/settings": Settings,
  "/board": LayoutGrid,
};

/**
 * Role-aware desk switch: icon + label match the destination role.
 * Organiser → Worker (Users). Worker / Guest → Organiser (Briefcase).
 */
function roleSwitchMeta(role: "Organiser" | "Worker" | "Guest"): {
  href: string;
  label: string;
  Icon: ComponentType<{ className?: string; strokeWidth?: number }>;
} {
  switch (role) {
    case "Organiser":
      return { href: "/worker", label: "Worker", Icon: Users };
    case "Worker":
      return { href: "/organiser", label: "Organiser", Icon: Briefcase };
    case "Guest":
      return { href: "/organiser", label: "Organiser", Icon: Briefcase };
    default: {
      const _exhaustive: never = role;
      return _exhaustive;
    }
  }
}

/**
 * Dashboard shell: sticky fixed-height sidebar; role switch follows worker vs organiser.
 */
export function AppShell({
  role,
  ens,
  nav,
  children,
}: {
  role: "Organiser" | "Worker" | "Guest";
  ens: string;
  nav: NavItem[];
  children: ReactNode;
}) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const settingsHref =
    role === "Organiser"
      ? "/organiser/settings"
      : role === "Worker"
        ? "/worker/settings"
        : undefined;

  const roleSwitch = roleSwitchMeta(role);
  const SwitchIcon = roleSwitch.Icon;
  const switchAria = `Go to ${roleSwitch.label} desk`;

  const deskCursorClass = role === "Organiser" ? "organiser-desk" : "";

  return (
    <div
      className={`relative z-10 h-screen overflow-hidden bg-mist px-3 py-3 md:px-5 md:py-5 ${deskCursorClass}`.trim()}
    >
      <GithubSessionHydrate />
      <div className="mx-auto flex h-full max-w-[1480px] overflow-hidden border border-mist-line bg-white dark:border-white/10 dark:bg-[#0f172a]">
        {/* Sidebar stays put while the main column scrolls under the white bar */}
        <aside className="hidden h-full w-[236px] shrink-0 flex-col overflow-hidden border-r border-mist-line bg-white dark:border-white/10 dark:bg-[#0f172a] md:flex">
          <div className="border-b border-mist-line px-5 py-4 dark:border-white/10">
            <div className="flex items-center gap-3">
              <LogoMark size={40} />
              <div>

                <p className="text-lg font-semibold text-ink dark:text-white">PAYS</p>
              </div>
            </div>
            <div className="mt-3 rounded-md border border-mist-line bg-mist-inset px-3 py-2 dark:border-white/10 dark:bg-white/5">

              <div className="mt-1 flex items-center gap-2 text-ink-mute">
                <Search className="h-4 w-4" strokeWidth={1.75} />
                <span className="text-[12px]">Task, ENS, payout…</span>
              </div>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
            <p className="text-caption uppercase text-ink-faint">Main menu</p>
            <nav className="mt-2 flex flex-col gap-1">
              {nav.map((item) => {
                const active =
                  item.href === "/organiser" || item.href === "/worker"
                    ? pathname === item.href
                    : pathname === item.href || pathname.startsWith(`${item.href}/`);
                const Icon = item.icon ?? iconByHref[item.href] ?? LayoutGrid;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`nav-row flex cursor-pointer items-center gap-2.5 px-3 py-2 text-body transition duration-200 ${active
                      ? "bg-black-100 text-white-100 dark:bg-white dark:text-ink"
                      : "text-ink-mute hover:bg-mist-inset hover:text-ink dark:hover:bg-white/5 dark:hover:text-white"
                      }`}
                  >
                    <Icon className="h-[17px] w-[17px]" strokeWidth={1.75} />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="shrink-0 border-t border-mist-line px-4 py-4 dark:border-white/10">
            <p className="text-caption uppercase text-ink-faint">Workspace</p>
            <div className="mt-2 flex flex-col gap-1 text-body text-ink-mute">
              {settingsHref ? (
                <Link
                  href={settingsHref}
                  className="nav-row flex cursor-pointer items-center gap-2.5 px-3 py-2 transition hover:bg-mist-inset dark:hover:bg-white/5"
                >
                  <Settings className="h-[17px] w-[17px]" strokeWidth={1.75} />
                  Settings
                </Link>
              ) : (
                <Link
                  href="/"
                  className="nav-row flex cursor-pointer items-center gap-2.5 px-3 py-2 transition hover:bg-mist-inset dark:hover:bg-white/5"
                >
                  <LayoutGrid className="h-[17px] w-[17px]" strokeWidth={1.75} />
                  Choose role
                </Link>
              )}

              <Link
                href={roleSwitch.href}
                aria-label={switchAria}
                title={switchAria}
                className="nav-row flex cursor-pointer items-center gap-2.5 px-3 py-2 transition hover:bg-mist-inset hover:text-ink dark:hover:bg-white/5 dark:hover:text-white"
              >
                <SwitchIcon className="h-[17px] w-[17px]" strokeWidth={1.75} />
                <span className="text-[12px] font-semibold">{roleSwitch.label}</span>
              </Link>

              {role !== "Guest" ? (
                <Link
                  href="/board"
                  className="nav-row flex cursor-pointer items-center gap-2.5 px-3 py-2 transition hover:bg-mist-inset dark:hover:bg-white/5"
                >
                  <Users className="h-[17px] w-[17px]" strokeWidth={1.75} />
                  Public board
                </Link>
              ) : null}

              <Pressable
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle color theme"
                className="nav-row flex w-full cursor-pointer items-center gap-2.5 px-3 py-2 text-left transition hover:bg-mist-inset dark:hover:bg-white/5"
              >
                {theme === "dark" ? (
                  <Sun className="h-[17px] w-[17px]" strokeWidth={1.75} />
                ) : (
                  <Moon className="h-[17px] w-[17px]" strokeWidth={1.75} />
                )}
                {theme === "dark" ? "Light mode" : "Dark mode"}
              </Pressable>

              <p className="mt-2 truncate px-3 font-mono text-[10px] text-ink-faint">{ens}</p>
            </div>
          </div>
        </aside>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-white dark:bg-[#0f172a]">
          <header className="sticky top-0 z-[90] flex shrink-0 items-center justify-between gap-3 overflow-visible border-b border-mist-line bg-white-100 px-4 py-3 text-ink md:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <div className="md:hidden">
                <LogoMark size={28} />
              </div>
              <div className="flex items-center gap-2 md:hidden">
                <Link
                  href={roleSwitch.href}
                  aria-label={switchAria}
                  title={switchAria}
                  className="flex cursor-pointer items-center gap-1.5 border border-black-20 bg-white px-2 py-2 text-ink dark:border-white/10 dark:bg-[#111827] dark:text-white"
                >
                  <SwitchIcon className="h-4 w-4" strokeWidth={1.75} />
                  <span className="text-[11px] font-semibold">{roleSwitch.label}</span>
                </Link>
                <Pressable
                  type="button"
                  onClick={toggleTheme}
                  className="btn-ghost px-2.5"
                  aria-label="Toggle color theme"
                >
                  {theme === "dark" ? (
                    <Sun className="h-4 w-4" strokeWidth={1.75} />
                  ) : (
                    <Moon className="h-4 w-4" strokeWidth={1.75} />
                  )}
                </Pressable>
              </div>
            </div>
            <NavAccount ens={ens} role={role} />
          </header>

          <div className="flex shrink-0 gap-2 overflow-x-auto border-b border-mist-line bg-white-100 px-4 py-2 md:hidden">
            {nav.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`cursor-pointer whitespace-nowrap px-3 py-1.5 text-[12px] font-semibold transition ${active
                    ? "bg-black-100 text-white-100 dark:bg-white dark:text-ink"
                    : "border border-mist-line text-ink-mute"
                    }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>

          <main className="min-h-0 flex-1 overflow-y-auto px-4 py-5 md:px-6 md:py-6">{children}</main>
        </div>
      </div>
    </div>
  );
}
