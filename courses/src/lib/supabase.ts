import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL ?? "";
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY ?? "";

function configuredUrl(value: string) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
  } catch {
    return false;
  }
}

export const supabaseConfigured = configuredUrl(url) && anonKey.length > 20;

export const supabase: SupabaseClient | null = supabaseConfigured ? createClient(url, anonKey) : null;

export function requireClient() {
  if (!supabase) throw new Error("Supabase is not configured.");
  return supabase;
}
