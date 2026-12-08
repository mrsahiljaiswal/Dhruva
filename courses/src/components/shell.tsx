import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/auth/auth-context";
import { Mark } from "@/components/mark";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui";
import { displayName } from "@/lib/format";
import { cn } from "@/lib/cn";

function Item({ to, children, active }: { to: string; children: string; active?: (path: string) => boolean }) {
  const path = useLocation().pathname;
  const on = active ? active(path) : undefined;
  return (
    <NavLink
      to={to}
      className={() =>
        cn(
          "rounded-md border px-2.5 py-1 font-mono text-[11px] transition",
          (on ?? (path === to || path.startsWith(`${to}/`)))
            ? "border-primary/40 bg-primary/10 text-primary"
            : "border-transparent text-muted-foreground hover:border-border hover:text-foreground",
        )
      }
    >
      {children}
    </NavLink>
  );
}

export function Shell() {
  const { person, preview, signOut } = useAuth();
  const name = person ? displayName(person) : "";

  return (
    <div className="min-h-screen">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:border focus:border-border focus:bg-panel focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      {preview ? (
        <div className="border-b border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-200">
          <p className="mx-auto max-w-6xl px-4 py-2 font-mono text-[11px]">
            preview mode · progress stays in this browser until Supabase is connected
          </p>
        </div>
      ) : null}
      <header className="sticky top-0 z-20 border-b border-border bg-panel/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5">
          <Link to={person?.role === "admin" ? "/admin" : "/cohorts"} className="flex shrink-0 items-center gap-2">
            <Mark className="h-7 w-7 text-primary" />
            <span className="text-sm font-semibold tracking-tight">
              dhruva
              <span className="ml-1.5 hidden font-mono text-[11px] font-normal text-muted-foreground sm:inline">~/learn</span>
            </span>
          </Link>
          <nav className="flex items-center gap-1">
            <Item to="/cohorts">cohorts</Item>
            <Item to="/profile">profile</Item>
            {person?.role === "admin" ? (
              <Item to="/admin" active={(path) => path === "/admin" || path.startsWith("/admin/students")}>
                roster
              </Item>
            ) : null}
            {person?.role === "admin" ? <Item to="/admin/catalog">catalog</Item> : null}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            {person?.avatarUrl ? (
              <img src={person.avatarUrl} alt="" className="h-7 w-7 rounded-full object-cover ring-1 ring-border" />
            ) : null}
            <span className="hidden max-w-[10rem] truncate font-mono text-[11px] text-muted-foreground md:inline">{name}</span>
            <ThemeToggle />
            <Button variant="subtle" type="button" onClick={() => void signOut()}>
              sign out
            </Button>
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-6xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
