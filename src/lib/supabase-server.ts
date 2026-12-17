import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export interface SupabaseServerConfig {
  url: string;
  secretKey: string;
}

export function getSupabaseServerConfig(): SupabaseServerConfig | null {
  if (typeof window !== "undefined") {
    throw new Error(
      "getSupabaseServerConfig must only be called on the server.",
    );
  }

  const url = process.env.SUPABASE_URL?.trim();
  const secretKey = process.env.SUPABASE_SECRET_KEY?.trim();

  if (!url || !secretKey) {
    return null;
  }

  return { url, secretKey };
}

/**
 * Creates a server-only Supabase client using SUPABASE_URL and SUPABASE_SECRET_KEY.
 * Never import this module in client components.
 */
export function createSupabaseServerClient(): SupabaseClient {
  if (typeof window !== "undefined") {
    throw new Error(
      "createSupabaseServerClient must only be called on the server.",
    );
  }

  const config = getSupabaseServerConfig();
  if (!config) {
    throw new Error(
      "Supabase is not configured on the server. Missing SUPABASE_URL or SUPABASE_SECRET_KEY.",
    );
  }

  return createClient(config.url, config.secretKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
