// Valeurs publiques de Supabase (sans danger côté navigateur).
// Les variables Vercel, si elles existent, ont la priorité.
export const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL || "https://lbujklruiepiwntdjpyx.supabase.co").replace(/\/+$/, "");
export const SUPABASE_CLE_PUBLIQUE =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_XlA-fLRXedBA3xrfN5wDLw_KSYATkNV";
