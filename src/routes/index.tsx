import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Header } from "@/components/Header";
import { PinCard, type PinCardData } from "@/components/PinCard";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/")({
  component: Index,
});

const PAGE = 18;

function Index() {
  const { user } = useAuth();
  const [pins, setPins] = useState<PinCardData[]>([]);
  const [page, setPage] = useState(0);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const sentinel = useRef<HTMLDivElement | null>(null);

  const load = useCallback(
    async (reset = false) => {
      if (loading) return;
      setLoading(true);
      const from = reset ? 0 : page * PAGE;
      let q = supabase
        .from("pins")
        .select("id, title, image_url, user_id, profiles!pins_user_id_fkey(username, display_name)")
        .order("created_at", { ascending: false })
        .range(from, from + PAGE - 1);
      if (category && category !== "All") q = q.eq("category", category);
      if (query.trim()) q = q.ilike("title", `%${query.trim()}%`);
      const { data, error } = await q;
      if (error) console.error(error);
      const rows = (data ?? []) as any as PinCardData[];
      let saved: Record<string, boolean> = {};
      if (user && rows.length) {
        const ids = rows.map((r) => r.id);
        const { data: s } = await supabase.from("saves").select("pin_id").in("pin_id", ids).eq("user_id", user.id);
        saved = Object.fromEntries((s ?? []).map((x: any) => [x.pin_id, true]));
      }
      const withSaved = rows.map((r) => ({ ...r, saved: !!saved[r.id] }));
      setPins((p) => (reset ? withSaved : [...p, ...withSaved]));
      setPage((p) => (reset ? 1 : p + 1));
      setDone(rows.length < PAGE);
      setLoading(false);
    },
    [loading, page, category, query, user],
  );

  useEffect(() => {
    setPage(0);
    setDone(false);
    load(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, query]);

  useEffect(() => {
    if (!sentinel.current || done) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !loading && !done) load();
      },
      { rootMargin: "600px" },
    );
    obs.observe(sentinel.current);
    return () => obs.disconnect();
  }, [load, done, loading]);

  return (
    <div className="min-h-screen bg-[color:var(--color-surface)] text-ink font-sans">
      <Header query={query} onQuery={setQuery} category={category} onCategory={setCategory} />
      <main className="max-w-[1440px] mx-auto px-6 py-8">
        {pins.length === 0 && !loading ? (
          <div className="text-center py-32">
            <h1 className="text-2xl font-semibold text-balance">No pins yet</h1>
            <p className="mt-2 text-sm text-zinc-500 max-w-md mx-auto">
              Be the first to share something visual. Sign in and upload a pin to seed the feed.
            </p>
          </div>
        ) : (
          <div className="masonry-grid">
            {pins.map((p) => (
              <PinCard key={p.id} pin={p} />
            ))}
          </div>
        )}
        <div ref={sentinel} className="h-20 flex items-center justify-center text-xs text-zinc-400">
          {loading ? "Loading…" : done && pins.length > 0 ? "You've reached the end" : ""}
        </div>
      </main>
    </div>
  );
}
