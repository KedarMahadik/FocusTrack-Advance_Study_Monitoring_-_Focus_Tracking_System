import { createBrowserClient } from '@supabase/ssr'
// If you haven't generated types yet, you can remove '<Database>' and the import below temporarily.
// But since your previous code had it, we'll keep it for type safety.
import { Database } from './database.types' 

// 1. Load Keys
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

// 2. Safety Check
if (!supabaseUrl || !supabaseKey) {
  throw new Error(
    'Missing Supabase environment variables. Please check your .env.local file.'
  )
}

// 3. Create & Export the Client (optimized for Next.js Cookies)
export const supabase = createBrowserClient<Database>(
  supabaseUrl,
  supabaseKey
)