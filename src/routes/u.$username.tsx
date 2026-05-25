import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Header } from "@/components/Header";
import { PinCard, type PinCardData } from "@/components/PinCard";

export const Route = createFileRoute("/u/$username")({ component: Profile });

type Profile = { id: string; username: string; display_name: string | null; bio: string | null };

function Profile() {
  const { username } = Route.useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [tab, setTab] = useState<"created" | "saved">("created");
  const [pins, setPins] = useState<PinCardData[]>([]);
  const [loading, setLoading] = useState(true);

  // Resolve "me" alias
  useEffect(() => {
    if (username !== "me") return;
    if (!user) { nav({ to: "/auth" }); return; }
    supabase.from("profiles").select("username").eq("id", user.id).maybeSingle()
      .then(({ data }) => { if (data) nav({ to: "/u/$username", params: { username: data.username }, replace: true }); });
  }, [username, user, nav]);

  useEffect(() => {
    if (username === "me") return;
    (async () => {
      setLoading(true);
      const { data: p } = await supabase.from("profiles").select("*").eq("username", username).maybeSingle();
      setProfile(p as any);
      if (!p) { setPins([]); setLoading(false); return; }
      if (tab === "created") {
        const { data } = await supabase
          .from("pins")
          .select("id, title, image_url, profiles!pins_user_id_fkey(username, display_name)")
          .eq("user_id", p.id)
          .order("created_at", { ascending: false });
        setPins((data ?? []) as any);
      } else {
        const { data } = await supabase
          .from("saves")
          .select("pins(id, title, image_url, profiles!pins_user_id_fkey(username, display_name))")
          .eq("user_id", p.id)
          .order("created_at", { ascending: false });
        setPins(((data ?? []).map((r: any) => r.pins).filter(Boolean)) as any);
      }
      setLoading(false);
    })();
  }, [username, tab]);

  return (
    <div className="min-h-screen bg-[color:var(--color-surface)] text-ink font-sans">
      <Header showFilters={false} />
      <main className="max-w-[1440px] mx-auto px-6 py-10">
        {!profile ? (
          <div className="text-center py-20 text-sm text-zinc-500">{loading ? "Loading…" : "Profile not found"}</div>
        ) : (
          <>
            <header className="text-center max-w-xl mx-auto mb-10">
              <div className="size-20 rounded-full bg-zinc-200 mx-auto grid place-items-center text-2xl font-semibold">
                {(profile.display_name ?? profile.username).slice(0, 1).toUpperCase()}
              </div>
              <h1 className="mt-4 text-3xl font-semibold tracking-tight">{profile.display_name ?? profile.username}</h1>
              <p className="text-sm text-zinc-500 mt-1">@{profile.username}</p>
              {profile.bio && <p className="mt-3 text-sm text-zinc-600">{profile.bio}</p>}
            </header>
            <div className="flex justify-center gap-1 mb-8 bg-zinc-100 p-1 rounded-full w-fit mx-auto">
              {(["created", "saved"] as const).map((t) => (
                <button key={t} onClick={() => setTab(t)}
                  className={"px-5 h-9 rounded-full text-sm font-medium transition-colors " +
                    (tab === t ? "bg-ink text-[color:var(--color-surface)]" : "text-zinc-600 hover:text-ink")}>
                  {t === "created" ? "Pins" : "Saved"}
                </button>
              ))}
            </div>
            {pins.length === 0 ? (
              <p className="text-center text-sm text-zinc-500 py-20">Nothing here yet.</p>
            ) : (
              <div className="masonry-grid">
                {pins.map((p) => <PinCard key={p.id} pin={p} />)}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}