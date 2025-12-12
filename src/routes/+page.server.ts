// +page.server.ts
import { supabase } from "$lib/utils/supabaseClient";

export async function load() {
  const { data, error } = await supabase
    .from("magazine")
    .select("id, title, publish_date, file_url, thumbnail_url, slug_title")
    .order("publish_date", { ascending: false });

  return {
    magazines: data ?? [],
    error: error?.message ?? null
  };
}
