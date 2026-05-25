import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Header, CATEGORIES } from "@/components/Header";
import { toast } from "sonner";
import { Upload } from "lucide-react";

export const Route = createFileRoute("/create")({ component: CreatePin });

function CreatePin() {
  const { user, loading } = useAuth();
  const nav = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState(CATEGORIES[1]);
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (!loading && !user) nav({ to: "/auth", search: { mode: "register" } as any }); }, [loading, user, nav]);

  function pick(f: File | null) {
    setFile(f);
    setPreview(f ? URL.createObjectURL(f) : null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !file) { toast.error("Pick an image"); return; }
    setBusy(true);
    try {
      const ext = file.name.split(".").pop() || "jpg";
      const path = `${user.id}/${crypto.randomUUID()}.${ext}`;
      const up = await supabase.storage.from("pins").upload(path, file, { cacheControl: "3600", upsert: false });
      if (up.error) throw up.error;
      const { data: pub } = supabase.storage.from("pins").getPublicUrl(path);
      const ins = await supabase.from("pins").insert({
        user_id: user.id,
        title: title.trim(),
        description: description.trim() || null,
        category,
        image_url: pub.publicUrl,
      }).select("id").single();
      if (ins.error) throw ins.error;
      toast.success("Pin published");
      nav({ to: "/pin/$id", params: { id: ins.data!.id } });
    } catch (err: any) {
      toast.error(err.message ?? "Upload failed");
    } finally { setBusy(false); }
  }

  return (
    <div className="min-h-screen bg-[color:var(--color-surface)] text-ink font-sans">
      <Header showFilters={false} />
      <main className="max-w-3xl mx-auto px-6 py-10">
        <h1 className="text-3xl font-semibold tracking-tight">Create a pin</h1>
        <p className="text-sm text-zinc-500 mt-1">Drop a high-resolution image and a few words of context.</p>

        <form onSubmit={submit} className="mt-8 grid md:grid-cols-[1fr_1fr] gap-8">
          <label className="block aspect-[3/4] rounded-2xl ring-1 ring-black/10 bg-zinc-100 overflow-hidden relative cursor-pointer hover:bg-zinc-200/60 transition-colors">
            {preview ? (
              <img src={preview} className="w-full h-full object-cover" />
            ) : (
              <div className="absolute inset-0 grid place-items-center text-center px-6">
                <div>
                  <Upload className="size-8 mx-auto text-zinc-400" />
                  <p className="mt-3 text-sm font-medium">Click to upload</p>
                  <p className="text-xs text-zinc-500 mt-1">JPG, PNG, WEBP — up to 20MB</p>
                </div>
              </div>
            )}
            <input type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0] ?? null)} />
          </label>

          <div className="space-y-4">
            <Field label="Title">
              <input required value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120}
                className="input" placeholder="Obsidian Structure Study" />
            </Field>
            <Field label="Description">
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} maxLength={500}
                className="input !h-auto !rounded-2xl !py-3" placeholder="What inspired this?" />
            </Field>
            <Field label="Category">
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="input">
                {CATEGORIES.filter((c) => c !== "All").map((c) => <option key={c}>{c}</option>)}
              </select>
            </Field>

            <div className="flex gap-2 pt-2">
              <button type="submit" disabled={busy || !file}
                className="flex-1 h-11 bg-ink text-[color:var(--color-surface)] rounded-full text-sm font-semibold hover:opacity-90 disabled:opacity-50">
                {busy ? "Publishing…" : "Publish pin"}
              </button>
              <Link to="/" className="h-11 px-5 grid place-items-center rounded-full bg-zinc-200/60 hover:bg-zinc-200 text-sm font-medium">Cancel</Link>
            </div>
          </div>
        </form>
      </main>
      <style>{`.input{display:block;width:100%;height:2.75rem;padding:0 1rem;border-radius:9999px;background:rgba(228,228,231,.5);border:none;outline:none;font-size:0.875rem;color:#18181b;transition:box-shadow .15s}.input:focus{box-shadow:0 0 0 2px #be123c;background:#fafafa}`}</style>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-zinc-600 uppercase tracking-wider mb-1.5 block pl-1">{label}</span>
      {children}
    </label>
  );
}