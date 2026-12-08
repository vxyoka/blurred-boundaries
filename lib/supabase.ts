import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type Wish = {
  id: string;
  nickname: string;
  wish: string;
  created_at: string;
};

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

export const supabase: SupabaseClient | null =
  url && key ? createClient(url, key) : null;

/** true kalau database bersama aktif; kalau false, game pakai mode lokal. */
export const hasSharedDb = supabase !== null;

const LOCAL_KEY = "bb_wishes_local_v1";

function readLocal(): Wish[] {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_KEY) || "[]") as Wish[];
  } catch {
    return [];
  }
}

export async function listWishes(): Promise<Wish[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from("wishes")
      .select("id, nickname, wish, created_at")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw error;
    return (data || []) as Wish[];
  }
  return readLocal().sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function submitWish(
  nickname: string,
  wish: string,
): Promise<Wish> {
  if (supabase) {
    const { data, error } = await supabase
      .from("wishes")
      .insert({ nickname, wish })
      .select("id, nickname, wish, created_at")
      .single();
    if (error) throw error;
    return data as Wish;
  }
  const w: Wish = {
    id: `local-${Date.now()}`,
    nickname,
    wish,
    created_at: new Date().toISOString(),
  };
  const all = readLocal();
  all.unshift(w);
  localStorage.setItem(LOCAL_KEY, JSON.stringify(all));
  return w;
}
