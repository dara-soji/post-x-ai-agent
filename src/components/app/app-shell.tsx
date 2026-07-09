"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  BarChart3,
  Megaphone,
  CheckCircle2,
  History,
  Inbox,
  LogOut,
  Menu,
  PenLine,
  PlugZap,
  RadioTower,
  Send,
  Settings2,
  Sparkles,
  UploadCloud,
  X,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const primaryNav = [
  { href: "/dashboard", label: "Dashboard", icon: BarChart3 },
  { href: "/inbox", label: "Input Inbox", icon: Inbox },
  { href: "/inbox/new", label: "New Input", icon: UploadCloud },
  { href: "/drafts", label: "Drafts", icon: PenLine },
  { href: "/campaigns", label: "Campaigns", icon: Megaphone },
  { href: "/scheduled", label: "Scheduled", icon: Send },
  { href: "/posted", label: "Posted", icon: CheckCircle2 },
  { href: "/trends", label: "Trends", icon: RadioTower },
];

const secondaryNav = [
  { href: "/settings/brand", label: "Brand Voice", icon: Settings2 },
  { href: "/settings/integrations", label: "Integrations", icon: PlugZap },
  { href: "/settings/ai-providers", label: "AI Providers", icon: Sparkles },
  { href: "/logs", label: "Logs", icon: History },
];

export function AppShell({
  children,
  user,
}: {
  children: ReactNode;
  user: { name?: string | null; email?: string | null };
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="app-theme min-h-screen text-zinc-100">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 border-r border-white/10 bg-[#080a10]/95 text-white shadow-[28px_0_80px_rgba(0,0,0,0.32)] backdrop-blur-xl lg:flex lg:flex-col">
        <div className="border-b border-white/10 px-5 py-5">
          <Link href="/dashboard" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-md bg-gradient-to-br from-blue-500 via-violet-500 to-amber-400 text-sm font-black text-white shadow-[0_12px_28px_rgba(59,130,246,0.25)]">
              PX
            </span>
            <span>
              <span className="block text-sm font-semibold tracking-tight">PostPilot X</span>
              <span className="block text-xs text-zinc-400">AI command center for X</span>
            </span>
          </Link>
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
          <NavSection items={primaryNav} pathname={pathname} />
          <div>
            <p className="px-3 text-xs font-medium uppercase tracking-wide text-zinc-500">
              Settings
            </p>
            <NavSection items={secondaryNav} pathname={pathname} />
          </div>
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="mb-4 rounded-md border border-white/10 bg-white/[0.04] p-3">
            <p className="text-xs font-bold uppercase text-zinc-500">System</p>
            <div className="mt-2 flex items-center gap-2 text-xs text-zinc-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_18px_rgba(52,211,153,0.7)]" />
              Scheduler armed
            </div>
          </div>
          <div className="mb-3 min-w-0">
            <p className="truncate text-sm font-medium">{user.name || "Creator"}</p>
            <p className="truncate text-xs text-zinc-400">{user.email}</p>
          </div>
          <Button
            type="button"
            variant="ghost"
            className="w-full justify-start border-white/10 text-zinc-300 hover:bg-white/10 hover:text-white"
            onClick={() => signOut({ callbackUrl: "/sign-in" })}
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </Button>
        </div>
      </aside>

      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#080a10]/88 px-4 py-3 backdrop-blur-xl lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <Link href="/dashboard" className="flex items-center gap-2 font-semibold text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-gradient-to-br from-blue-500 via-violet-500 to-amber-400 text-xs text-white">
              PX
            </span>
            PostPilot X
          </Link>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-label="Open navigation"
            onClick={() => setMobileOpen(true)}
          >
            <Menu className="h-4 w-4" />
          </Button>
        </div>
      </header>

      {mobileOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            aria-label="Close navigation"
            onClick={() => setMobileOpen(false)}
          />
          <div className="motion-pop absolute left-3 right-3 top-3 max-h-[calc(100dvh-1.5rem)] overflow-y-auto rounded-lg border border-white/10 bg-[#0a0d14] p-4 shadow-2xl">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-md bg-gradient-to-br from-blue-500 via-violet-500 to-amber-400 text-xs font-bold text-white">
                  PX
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">PostPilot X</p>
                  <p className="text-xs text-zinc-400">Navigation</p>
                </div>
              </div>
              <Button type="button" size="icon" variant="ghost" aria-label="Close navigation" onClick={() => setMobileOpen(false)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            <nav className="grid gap-1">
              {[...primaryNav, ...secondaryNav].map((item) => (
                <MobileNavItem
                  key={item.href}
                  item={item}
                  active={isActive(pathname, item.href)}
                  onNavigate={() => setMobileOpen(false)}
                />
              ))}
            </nav>
            <Button
              type="button"
              variant="ghost"
              className="mt-4 w-full justify-start border-white/10 text-zinc-300 hover:bg-white/10 hover:text-white"
              onClick={() => signOut({ callbackUrl: "/sign-in" })}
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </Button>
          </div>
        </div>
      ) : null}

      <main className="lg:pl-72">
        <div id="main-content" className="app-page-enter mx-auto flex min-h-screen w-full max-w-7xl flex-col px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </div>
      </main>
    </div>
  );
}

function NavSection({
  items,
  pathname,
}: {
  items: typeof primaryNav;
  pathname: string;
}) {
  return (
    <div className="space-y-1">
      {items.map((item) => (
        <NavItem key={item.href} item={item} active={isActive(pathname, item.href)} />
      ))}
    </div>
  );
}

function NavItem({
  item,
  active,
}: {
  item: (typeof primaryNav)[number];
  active: boolean;
}) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      className={cn(
        "group relative flex min-h-11 items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition duration-200",
        active
          ? "bg-white/[0.09] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]"
          : "text-zinc-400 hover:bg-white/[0.06] hover:text-white",
      )}
    >
      <span className={cn("absolute left-0 top-2 h-7 w-0.5 rounded-full bg-blue-400 opacity-0 transition", active && "opacity-100")} />
      <Icon className={cn("h-4 w-4 transition", active ? "text-blue-300" : "text-zinc-500 group-hover:text-zinc-300")} />
      {item.label}
    </Link>
  );
}

function MobileNavItem({
  item,
  active,
  onNavigate,
}: {
  item: (typeof primaryNav)[number];
  active: boolean;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      className={cn(
        "inline-flex min-h-11 shrink-0 items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition",
        active ? "bg-white/[0.09] text-white" : "text-zinc-400 hover:bg-white/[0.06] hover:text-white",
      )}
    >
      <Icon className="h-4 w-4" />
      {item.label}
    </Link>
  );
}

function isActive(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === href || pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
