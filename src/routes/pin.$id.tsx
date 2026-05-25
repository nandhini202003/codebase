import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Header } from "@/components/Header";
import { toast } from "sonner";
import { Heart, Bookmark, Trash2, ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/pin/$id")({ component: PinDetail });

type Pin = {
  id: string;
  title: string;
  description: string | null;
  image_url: string;
  category: string | null;
  user_id: string;
  created_at: string;
  profiles: { username: string; display_name: string | null; avatar_url: string | null } | null;
};

type Comment = {
  id: string;
  body: string;
  created_at: string;
  user_id: string;
  profiles: { username: string; display_name: string | null } | null;
};

function PinDetail() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const [pin, setPin] = useState<Pin | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [body, setBody] = useState("");
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [likeCount, setLikeCount] = useState(0);

  const refresh = useCallback(async () => {
    const { data } = await supabase
      .from("pins")
      .select("*, profiles!pins_user_id_fkey(username, display_name, avatar_url)")
      .eq("id", id)
      .maybeSingle();
    setPin(data as any);

    const { data: cs } = await supabase
      .from("comments")
      .select("id, body, created_at, user_id, profiles!comments_user_id_fkey(username, display_name)")
      .eq("pin_id", id)
      .order("created_at", { ascending: false });
    setComments((cs ?? []) as any);

    const { count } = await supabase.from("likes").select("*", { count: "exact", head: true }).eq("pin_id", id);
    setLikeCount(count ?? 0);

    if (user) {
      const [{ data: l }, { data: s }] = await Promise.all([
        supabase.from("likes").select("user_id").eq("pin_id", id).eq("user_id", user.id).maybeSingle(),
        supabase.from("saves").select("user_id").eq("pin_id", id).eq("user_id", user.id).maybeSingle(),
      ]);
      setLiked(!!l);
      setSaved(!!s);
    }
  }, [id, user]);

  useEffect(() => { refresh(); }, [refresh]);

  async function toggleLike() {
    if (!user) { toast.error("Sign in to like pins"); return; }
    if (liked) {
      await supabase.from("likes").delete().eq("user_id", user.id).eq("pin_id", id);
      setLiked(false); setLikeCount((c) => c - 1);
    } else {
      await supabase.from("likes").insert({ user_id: user.id, pin_id: id });
      setLiked(true); setLikeCount((c) => c + 1);
    }
  }
  async function toggleSave() {
    if (!user) { toast.error("Sign in to save pins"); return; }
    if (saved) {
      await supabase.from("saves").delete().eq("user_id", user.id).eq("pin_id", id);
      setSaved(false);
    } else {
      await supabase.from("saves").insert({ user_id: user.id, pin_id: id });
      setSaved(true);
    }
  }
  async function postComment(e: React.FormEvent) {
    e.preventDefault();
    if (!user) { toast.error("Sign in to comment"); return; }
    if (!body.trim()) return;
    const { error } = await supabase.from("comments").insert({ pin_id: id, user_id: user.id, body: body.trim() });
    if (error) { toast.error(error.message); return; }
    setBody("");
    refresh();
  }
  async function deletePin() {
    if (!confirm("Delete this pin?")) return;
    await supabase.from("pins").delete().eq("id", id);
    toast.success("Pin deleted");
    nav({ to: "/" });
  }

  if (!pin) {
    return (
      <div className="min-h-screen bg-[color:var(--color-surface)] font-sans">
        <Header showFilters={false} />
        <div className="max-w-5xl mx-auto px-6 py-20 text-sm text-zinc-500">Loading…</div>
      </div>
    );
  }

  const isOwner = user?.id === pin.user_id;

  return (
    <div className="min-h-screen bg-[color:var(--color-surface)] text-ink font-sans">
      <Header showFilters={false} />
      <main className="max-w-5xl mx-auto px-6 py-8">
        <Link to="/" className="inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-ink mb-6">
          <ArrowLeft className="size-4" /> Back to feed
        </Link>
        <article className="bg-white rounded-3xl ring-1 ring-black/5 overflow-hidden grid md:grid-cols-2">
          <div className="bg-zinc-100">
            <img src={pin.image_url} alt={pin.title} className="w-full h-full object-cover" />
          </div>
          <div className="p-8 flex flex-col">
            <div className="flex justify-between items-start gap-4">
              <div>
                {pin.category && (
                  <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">{pin.category}</span>
                )}
                <h1 className="mt-1 text-2xl font-semibold text-balance leading-tight">{pin.title}</h1>
              </div>
              <div className="flex gap-2">
                <button onClick={toggleLike} className={
                  "size-10 rounded-full grid place-items-center ring-1 ring-black/10 hover:bg-zinc-100 " +
                  (liked ? "text-[color:var(--color-brand)]" : "text-ink")
                }>
                  <Heart className={"size-4 " + (liked ? "fill-current" : "")} />
                </button>
                <button onClick={toggleSave} className={
                  "h-10 px-4 rounded-full text-sm font-semibold inline-flex items-center gap-1.5 " +
                  (saved
                    ? "bg-ink text-[color:var(--color-surface)]"
                    : "bg-[color:var(--color-brand)] text-[color:var(--color-surface)]")
                }>
                  <Bookmark className="size-4" /> {saved ? "Saved" : "Save"}
                </button>
              </div>
            </div>

            {pin.description && <p className="mt-4 text-sm text-zinc-600 leading-relaxed">{pin.description}</p>}

            <div className="mt-6 flex items-center gap-3 pb-6 border-b border-zinc-200">
              <div className="size-9 rounded-full bg-zinc-200 grid place-items-center text-xs font-medium">
                {(pin.profiles?.display_name ?? pin.profiles?.username ?? "?").slice(0, 1).toUpperCase()}
              </div>
              <div className="flex-1">
                {pin.profiles && (
                  <Link to="/u/$username" params={{ username: pin.profiles.username }} className="text-sm font-medium hover:underline">
                    {pin.profiles.display_name ?? pin.profiles.username}
                  </Link>
                )}
                <p className="text-xs text-zinc-500">{likeCount} like{likeCount === 1 ? "" : "s"}</p>
              </div>
              {isOwner && (
                <button onClick={deletePin} className="size-9 rounded-full grid place-items-center text-zinc-500 hover:text-red-600 hover:bg-red-50">
                  <Trash2 className="size-4" />
                </button>
              )}
            </div>

            <div className="mt-6 flex-1 flex flex-col min-h-0">
              <h2 className="text-xs font-mono uppercase tracking-widest text-zinc-500 mb-3">Comments ({comments.length})</h2>
              <div className="flex-1 overflow-y-auto space-y-4 pr-1 max-h-[40vh]">
                {comments.length === 0 && <p className="text-sm text-zinc-400">No comments yet — start the conversation.</p>}
                {comments.map((c) => (
                  <div key={c.id} className="text-sm">
                    <span className="font-medium">{c.profiles?.display_name ?? c.profiles?.username ?? "user"}</span>{" "}
                    <span className="text-zinc-600">{c.body}</span>
                  </div>
                ))}
              </div>
              <form onSubmit={postComment} className="mt-4 flex gap-2">
                <input value={body} onChange={(e) => setBody(e.target.value)}
                  placeholder={user ? "Add a comment…" : "Sign in to comment"}
                  disabled={!user}
                  className="flex-1 h-10 px-4 rounded-full bg-zinc-100 text-sm outline-none focus:bg-white focus:ring-2 focus:ring-[color:var(--color-brand)]"
                />
                <button disabled={!user || !body.trim()} className="h-10 px-4 rounded-full bg-ink text-[color:var(--color-surface)] text-sm font-medium disabled:opacity-40">
                  Post
                </button>
              </form>
            </div>
          </div>
        </article>
      </main>
    </div>
  );
}