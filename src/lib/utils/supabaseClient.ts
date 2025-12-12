// src/lib/utils/supabaseClient.ts
import { createClient } from '@supabase/supabase-js';

// These should be defined in your .env file with the 'VITE_PUBLIC_' prefix
const supabaseUrl = import.meta.env.VITE_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY; 

if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Supabase URL and Anon Key must be defined in environment variables.');
}

// Ensure you are using the public key here:
export const supabase = createClient(supabaseUrl as string, supabaseAnonKey as string);
