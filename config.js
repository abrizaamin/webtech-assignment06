// config.js - Connects plain JS pages to your Supabase project
const SUPABASE_URL = 'https://czatiwmplnbugehwrqxr.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_IY5zr7rxXAWDKqCYqGjGSA_B3oKsPzp';

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);