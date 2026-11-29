import { KeyRound, LogOut, Menu } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, Outlet, useNavigate } from "react-router-dom";
import { CircuitLines, DhruvaMark } from "@/components/art/code-art";
import { SidebarNav } from "@/components/sidebar-nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/features/auth/auth-context";
import { NotificationTray } from "@/features/notifications/tray";

function roleLabel(role: string | undefined) {
  if (role === "ADMIN") return "Administrator";
  if (role === "MENTOR") return "Mentor";
  if (role === "STUDENT") return "Student";
  return "";
}

function firstName(name: string | undefined) {
  return name?.trim().split(/\s+/)[0] ?? "";
}

export function AppLayout() {
  const [navOpen, setNavOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const initial = user?.name?.trim().charAt(0).toUpperCase() ?? "D";

  useEffect(() => {
    const root = document.documentElement;
    if (user?.role === "MENTOR") {
      root.dataset.theme = "mentor";
    } else if (user?.role === "ADMIN") {
      root.dataset.theme = "admin";
    } else {
      delete root.dataset.theme;
    }
    return () => {
      delete root.dataset.theme;
    };
  }, [user?.role]);

  return (
    <div className="min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50">
        Skip to content
      </a>
      <aside className="bg-grid-dark fixed inset-y-0 hidden w-72 flex-col overflow-hidden bg-[hsl(var(--ink))] text-white md:flex">
        <CircuitLines className="pointer-events-none absolute -left-10 bottom-0 w-[420px] text-[hsl(var(--glow)/0.15)]" />
        <div className="relative px-5 py-6">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/10 ring-1 ring-white/15">
              <DhruvaMark className="h-7 w-7 text-[hsl(var(--glow))]" />
            </span>
            <div>
              <p className="font-serif text-2xl leading-none">Dhruva</p>
              <p className="mt-1 font-mono text-[11px] text-white/60">{`role: "${roleLabel(user?.role).toLowerCase()}"`}</p>
            </div>
          </div>
        </div>
        <div className="relative">
          <SidebarNav tone="dark" />
        </div>
        <div className="relative mt-auto px-5 py-6 font-mono text-[11px] leading-relaxed text-white/55">
          {user?.role === "STUDENT"
            ? "// one commit a day, with your mentor beside you"
            : user?.role === "MENTOR"
              ? "// review kindly. your feedback ships with them"
              : "// invite, assign, and keep the build green"}
        </div>
      </aside>
      <div className="md:pl-72">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b bg-background/80 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              aria-label="Open navigation"
              onClick={() => setNavOpen(true)}
            >
              <Menu className="h-4 w-4" />
            </Button>
            <div>
              <p className="flex items-center gap-1.5 font-serif text-lg leading-none md:hidden">
                <DhruvaMark className="h-5 w-5 text-primary" />
                Dhruva
              </p>
              <p className="text-sm text-muted-foreground">
                {user?.role === "STUDENT" ? `Hi, ${firstName(user.name)}` : roleLabel(user?.role)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <NotificationTray />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-10 rounded-full pl-1.5 pr-3" aria-label="Open profile menu">
                  <span aria-hidden className="grid h-7 w-7 place-items-center rounded-full bg-primary text-xs text-primary-foreground">
                    {initial}
                  </span>
                  <span className="max-w-[9rem] truncate">{user?.name}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <div className="flex items-center gap-3 px-3 pb-2 pt-2.5">
                  <span aria-hidden className="grid h-9 w-9 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                    {initial}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{user?.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
                  </div>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/account/password">
                    <KeyRound aria-hidden />
                    Change password
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="focus:bg-rose-50 focus:text-rose-700 focus:[&_svg]:text-rose-700 dark:focus:bg-rose-500/15 dark:focus:text-rose-300 dark:focus:[&_svg]:text-rose-300"
                  onSelect={() => {
                    void logout().then(() => navigate("/login"));
                  }}
                >
                  <LogOut aria-hidden />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <main id="main" className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
          <Outlet />
        </main>
      </div>
      <Dialog open={navOpen} onOpenChange={setNavOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Navigation</DialogTitle>
          </DialogHeader>
          <SidebarNav onNavigate={() => setNavOpen(false)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
