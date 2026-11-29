import { useSyncExternalStore } from "react";

export type ColorMode = "light" | "dark";

const KEY = "dhruva-color-mode";
const listeners = new Set<() => void>();

function saved(): ColorMode | null {
  try {
    const value = localStorage.getItem(KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
}

function systemMode(): ColorMode {
  return typeof window.matchMedia === "function" && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function current(): ColorMode {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function apply(mode: ColorMode) {
  document.documentElement.classList.toggle("dark", mode === "dark");
  document.documentElement.style.colorScheme = mode;
  for (const listener of listeners) listener();
}

export function initColorMode() {
  apply(saved() ?? systemMode());
  if (typeof window.matchMedia === "function") {
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
      if (!saved()) apply(systemMode());
    });
  }
}

export function setColorMode(mode: ColorMode) {
  try {
    localStorage.setItem(KEY, mode);
  } catch {
    // Private windows can refuse storage; the mode still applies for this visit.
  }
  apply(mode);
}

export function useColorMode(): ColorMode {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    current,
    () => "light",
  );
}
