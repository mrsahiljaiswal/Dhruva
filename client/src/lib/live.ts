import { useEffect, useRef } from "react";

type LiveSocket = {
  connected: boolean;
  emit(event: string, payload?: unknown): void;
  on(event: string, handler: (...args: unknown[]) => void): void;
  onAny(handler: (event: string, payload: unknown) => void): void;
  disconnect(): void;
};

type Listener = (event: string, payload: unknown) => void;

const listeners = new Set<Listener>();
const joins = new Map<string, number>();
let socket: LiveSocket | null = null;
let connecting = false;
let closeTimer: number | undefined;

function joinRooms(target: LiveSocket) {
  target.emit("notification.subscribe");
  for (const conversationId of joins.keys()) {
    target.emit("conversation.join", { conversationId });
  }
}

function connect() {
  if (socket || connecting || import.meta.env.VITEST) {
    return;
  }
  connecting = true;
  void import("socket.io-client").then(({ io }) => {
    connecting = false;
    if (listeners.size === 0) {
      return;
    }
    const next = io({ withCredentials: true, path: "/socket.io" }) as unknown as LiveSocket;
    next.on("connect", () => {
      joinRooms(next);
      for (const listener of listeners) listener("connect", null);
    });
    next.onAny((event, payload) => {
      for (const listener of listeners) listener(event, payload);
    });
    socket = next;
  });
}

export function subscribeLive(listener: Listener): () => void {
  window.clearTimeout(closeTimer);
  listeners.add(listener);
  connect();
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      closeTimer = window.setTimeout(() => {
        if (listeners.size === 0) {
          socket?.disconnect();
          socket = null;
        }
      }, 1000);
    }
  };
}

export function emitLive(event: string, payload?: unknown) {
  if (socket?.connected) {
    socket.emit(event, payload);
  }
}

export function joinConversation(conversationId: string): () => void {
  joins.set(conversationId, (joins.get(conversationId) ?? 0) + 1);
  emitLive("conversation.join", { conversationId });
  return () => {
    const count = (joins.get(conversationId) ?? 1) - 1;
    if (count <= 0) joins.delete(conversationId);
    else joins.set(conversationId, count);
  };
}

/** `reload` must refetch without clearing what is on screen; it runs after any change on the server. */
export function useLiveRefresh(reload: () => void) {
  const latest = useRef(reload);
  latest.current = reload;

  useEffect(() => {
    let timer: number | undefined;
    let seenConnect = false;
    const schedule = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => latest.current(), 300);
    };
    const unsubscribe = subscribeLive((event, payload) => {
      if (event === "connect") {
        if (seenConnect) schedule();
        seenConnect = true;
      } else if (event === "data.changed" || event === "notification.new") {
        schedule();
      }
    });
    const onVisible = () => {
      if (document.visibilityState === "visible") schedule();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      window.clearTimeout(timer);
      unsubscribe();
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, []);
}
