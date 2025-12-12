// src/routes/magazine/[slug]/+page.server.ts
import { supabase } from "$lib/utils/supabaseClient";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ params }) => {
  const { slug } = params;

  const { data, error } = await supabase
    .from("magazine")
    .select("*")
    .eq("slug_title", slug)
    .single();

  if (error || !data) {
    return {
      error: error?.message ?? "Magazine not found",
      magazine: null
    };
  }

  return {
    magazine: data,
    error: null
  };
};
