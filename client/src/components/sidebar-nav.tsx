import type { Role } from "@dhruva/shared";
import {
  Bell,
  BookOpen,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  Library,
  MessageCircle,
  MessagesSquare,
  Route,
  ScrollText,
  Settings,
  Shield,
  SunMedium,
  type LucideIcon,
} from "lucide-react";
import { NavLink } from "react-router-dom";
import { useAuth } from "@/features/auth/auth-context";
import { cn } from "@/lib/utils";

const NAV_ITEMS: { to: string; label: string; role: Role; author?: boolean; icon: LucideIcon }[] = [
  { to: "/student/dashboard", label: "Today", role: "STUDENT", icon: SunMedium },
  { to: "/student/assignments", label: "Assignments", role: "STUDENT", icon: ClipboardList },
  { to: "/student/assessments", label: "Assessments", role: "STUDENT", icon: GraduationCap },
  { to: "/student/resources", label: "Library", role: "STUDENT", icon: Library },
  { to: "/messages", label: "Messages", role: "STUDENT", icon: MessageCircle },
  { to: "/announcements", label: "Announcements", role: "STUDENT", icon: Bell },
  { to: "/forum", label: "Forum", role: "STUDENT", icon: MessagesSquare },
  { to: "/mentor/dashboard", label: "Mentor", role: "MENTOR", icon: LayoutDashboard },
  { to: "/mentor/assignments", label: "Assignments", role: "MENTOR", icon: ClipboardList },
  { to: "/mentor/assessments", label: "Assessments", role: "MENTOR", icon: GraduationCap },
  { to: "/mentor/resources", label: "Library", role: "MENTOR", author: true, icon: Library },
  { to: "/messages", label: "Messages", role: "MENTOR", icon: MessageCircle },
  { to: "/announcements", label: "Announcements", role: "MENTOR", icon: Bell },
  { to: "/forum", label: "Forum", role: "MENTOR", icon: MessagesSquare },
  { to: "/admin/dashboard", label: "Admin", role: "ADMIN", icon: LayoutDashboard },
  { to: "/admin/learning-paths", label: "Paths", role: "ADMIN", icon: Route },
  { to: "/admin/assignments", label: "Assignments", role: "ADMIN", icon: ClipboardList },
  { to: "/admin/assessments", label: "Assessments", role: "ADMIN", icon: GraduationCap },
  { to: "/admin/resources", label: "Library", role: "ADMIN", icon: BookOpen },
  { to: "/admin/messages", label: "Messages", role: "ADMIN", icon: Shield },
  { to: "/announcements", label: "Announcements", role: "ADMIN", icon: Bell },
  { to: "/admin/reports", label: "Reports", role: "ADMIN", icon: ScrollText },
  { to: "/admin/audit", label: "Audit", role: "ADMIN", icon: ScrollText },
  { to: "/admin/settings", label: "Settings", role: "ADMIN", icon: Settings },
  { to: "/forum", label: "Forum", role: "ADMIN", icon: MessagesSquare },
];

export function SidebarNav({ onNavigate, tone = "light" }: { onNavigate?: () => void; tone?: "light" | "dark" }) {
  const { user } = useAuth();
  const items = NAV_ITEMS.filter((item) => {
    if (item.role !== user?.role) {
      return false;
    }
    if (item.author && !user.capabilities.canCreateResources) {
      return false;
    }
    return true;
  });
  const dark = tone === "dark";

  return (
    <nav className="flex flex-col gap-1 px-3" aria-label="Primary">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
                dark
                  ? isActive
                    ? "bg-white font-semibold text-primary shadow-sm dark:bg-primary dark:text-primary-foreground"
                    : "text-white/75 hover:bg-white/10 hover:text-white"
                  : isActive
                    ? "bg-primary/10 font-semibold text-primary"
                    : "text-foreground/80 hover:bg-accent",
              )
            }
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden />
            {item.label}
          </NavLink>
        );
      })}
    </nav>
  );
}
