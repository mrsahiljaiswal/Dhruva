import { useSyncExternalStore } from "react";

const KEY = "dhruva-courses-theme";
const EVENT = "dhruva-theme";

export type ColorMode = "light" | "dark";

function snapshot(): ColorMode {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function subscribe(onStoreChange: () => void) {
  window.addEventListener(EVENT, onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener(EVENT, onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

export function useColorMode() {
  return useSyncExternalStore(subscribe, snapshot, () => "light" as ColorMode);
}

export function setColorMode(mode: ColorMode) {
  document.documentElement.classList.toggle("dark", mode === "dark");
  document.documentElement.style.colorScheme = mode;
  localStorage.setItem(KEY, mode);
  window.dispatchEvent(new Event(EVENT));
}
