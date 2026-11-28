import type { Notification } from "@dhruva/shared";
import { Bell, BellOff, ClipboardList, Megaphone, MessageCircle, MessagesSquare, Star, type LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useAuth } from "@/features/auth/auth-context";
import { timeAgo } from "@/lib/time";
import { cn } from "@/lib/utils";
import {
  getNotificationPreferences,
  listNotifications,
  markNotificationRead,
  updateNotificationPreferences,
} from "./api";

function destination(item: Notification, role: string | undefined): string | null {
  if (item.payload.conversationId) {
    return role === "ADMIN" ? `/admin/messages?conversation=${item.payload.conversationId}` : `/messages?conversation=${item.payload.conversationId}`;
  }
  if (item.payload.postId) {
    return `/forum/${item.payload.postId}`;
  }
  if (item.payload.announcementId) {
    return "/announcements";
  }
  if (item.type === "DISCUSSION_REPORTED" && role === "ADMIN") {
    return "/admin/reports";
  }
  if (item.type === "ASSIGNMENT_PUBLISHED" || item.type === "DEADLINE_UPCOMING" || item.type === "MENTOR_FEEDBACK") {
    if (role === "STUDENT") return "/student/assignments";
    if (role === "MENTOR") return "/mentor/assignments";
  }
  return null;
}

function iconFor(item: Notification): LucideIcon {
  if (item.payload.conversationId) return MessageCircle;
  if (item.payload.postId) return MessagesSquare;
  if (item.payload.announcementId) return Megaphone;
  if (item.type === "MENTOR_FEEDBACK") return Star;
  if (item.type === "ASSIGNMENT_PUBLISHED" || item.type === "DEADLINE_UPCOMING") return ClipboardList;
  return Bell;
}

export function NotificationTray() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState<Notification[] | null>(null);
  const [email, setEmail] = useState<boolean | null>(null);

  async function reload() {
    try {
      const page = await listNotifications();
      setItems(page.data);
    } catch {
      setItems([]);
    }
  }

  useEffect(() => {
    void reload();
    void getNotificationPreferences()
      .then((preferences) => setEmail(preferences.email))
      .catch(() => setEmail(null));
    if (import.meta.env.VITEST) {
      return;
    }
    let connection: { disconnect(): void } | undefined;
    let cancelled = false;
    void import("socket.io-client").then(({ io }) => {
      if (cancelled) {
        return;
      }
      const socket = io({ withCredentials: true, path: "/socket.io" });
      socket.emit("notification.subscribe");
      socket.on("notification.new", () => {
        void reload();
      });
      connection = socket;
    });
    return () => {
      cancelled = true;
      connection?.disconnect();
    };
  }, []);

  const unread = items?.filter((item) => !item.readAt).length ?? 0;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label="Notifications">
          <Bell className="h-4 w-4" />
          {unread > 0 ? (
            <span aria-hidden="true" className="absolute right-1 top-1 h-2 w-2 rounded-full bg-primary" />
          ) : null}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[22rem] p-2">
        <div className="flex items-center justify-between px-2 pb-2 pt-1">
          <p className="font-serif text-lg font-semibold">Notifications</p>
          {unread > 0 ? <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground">{unread} new</span> : null}
        </div>
        {items === null || items.length === 0 ? (
          <div className="px-2 py-8 text-center">
            <BellOff className="mx-auto mb-2 h-6 w-6 text-muted-foreground/60" aria-hidden />
            <p className="text-sm text-muted-foreground">No notifications yet</p>
          </div>
        ) : (
          <ul className="max-h-96 space-y-1 overflow-y-auto">
            {items.map((item) => {
              const Icon = iconFor(item);
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className={cn(
                      "flex w-full items-start gap-3 rounded-xl px-2.5 py-2.5 text-left text-sm transition-colors hover:bg-primary/5",
                      !item.readAt && "bg-primary/[0.04]",
                    )}
                    onClick={() => {
                      void markNotificationRead(item.id).then(reload);
                      const target = destination(item, user?.role);
                      if (target) {
                        navigate(target);
                      }
                    }}
                  >
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="h-4 w-4" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={cn("block leading-snug", item.readAt ? "text-muted-foreground" : "font-semibold")}>{item.text}</span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">{timeAgo(item.createdAt)}</span>
                    </span>
                    {!item.readAt ? <span aria-hidden className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" /> : null}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {email === null ? null : (
          <label className="mt-2 flex cursor-pointer items-center gap-2 border-t px-2 pb-1 pt-3 text-sm text-muted-foreground">
            <input
              type="checkbox"
              className="h-4 w-4 accent-[hsl(var(--primary))]"
              checked={email}
              onChange={(event) => {
                const next = event.target.checked;
                setEmail(next);
                void updateNotificationPreferences(next).catch(() => setEmail(!next));
              }}
            />
            Email me notifications
          </label>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
