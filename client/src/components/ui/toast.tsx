import type { ComponentProps } from "react";
import { Toaster as Sonner } from "sonner";
import { useColorMode } from "@/lib/color-mode";

export { toast } from "sonner";

export function Toaster(props: ComponentProps<typeof Sonner>) {
  return <Sonner theme={useColorMode()} {...props} />;
}
