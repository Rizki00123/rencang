
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

console.log('Supabase URL tersedia:', Boolean(supabaseUrl))
console.log('Supabase Key tersedia:', Boolean(supabasePublishableKey))

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error('Konfigurasi Supabase belum lengkap. Periksa file .env.local')
}

export const supabase = createClient(
  supabaseUrl,
  supabasePublishableKey
)
