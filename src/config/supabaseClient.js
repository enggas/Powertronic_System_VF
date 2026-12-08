import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key =
  import.meta.env.VITE_SUPABASE_ANON_KEY

if (!url || !key) {
  throw new Error(
    'Faltan variables de entorno de Supabase. Revisa tu archivo .env.local y reinicia Vite.'
  )
}

export const supabase = createClient(url.trim(), key.trim())