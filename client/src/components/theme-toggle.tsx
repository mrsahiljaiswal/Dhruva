import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { setColorMode, useColorMode } from "@/lib/color-mode";
import { cn } from "@/lib/utils";

export function ThemeToggle({ className }: { className?: string }) {
  const mode = useColorMode();
  const dark = mode === "dark";
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={cn("relative", className)}
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      title={dark ? "Light theme" : "Dark theme"}
      onClick={() => setColorMode(dark ? "light" : "dark")}
    >
      <Sun className={cn("h-4 w-4 transition-all", dark ? "rotate-0 scale-100" : "absolute rotate-90 scale-0")} aria-hidden />
      <Moon className={cn("h-4 w-4 transition-all", dark ? "absolute -rotate-90 scale-0" : "rotate-0 scale-100")} aria-hidden />
    </Button>
  );
}
