import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_ZORA_SUPABASE_URL;
const publishableKey =
  import.meta.env.VITE_ZORA_SUPABASE_PUBLISHABLE_KEY ??
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

function isValidSupabaseUrl(value: string | undefined): value is string {
  if (!value) return false;
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

export const supabaseConfigured = isValidSupabaseUrl(supabaseUrl) && Boolean(publishableKey);

export const supabase = supabaseConfigured
  ? createClient(supabaseUrl, publishableKey!, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    })
  : null;
