// src/config/supabase.js
import { createClient } from "@supabase/supabase-js";

export const SUPABASE_URL = "https://gggkmgsfmyshgkraklwe.supabase.co";
export const SUPABASE_KEY = "sb_publishable_3LhyE9DCCYLNYdzVSD5-dw_mzuzjBXM";
export const SUPABASE_BUCKET = "surfskate";

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);