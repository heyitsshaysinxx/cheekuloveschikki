/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_ANON_KEY: string;
  readonly VITE_PARTNER_1_NAME?: string;
  readonly VITE_PARTNER_2_NAME?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
