import { Link } from "@tanstack/react-router";
import { Bookmark } from "lucide-react";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";

export type PinCardData = {
  id: string;
  title: string;
  image_url: string;
  profiles?: { username: string; display_name: string | null } | null;
  saved?: boolean;
};

export function PinCard({ pin }: { pin: PinCardData }) {
  const { user } = useAuth();
  const [saved, setSaved] = useState(!!pin.saved);
  const [busy, setBusy] = useState(false);

  async function toggleSave(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!user) { toast.error("Sign in to save pins"); return; }
    setBusy(true);
    if (saved) {
      await supabase.from("saves").delete().eq("user_id", user.id).eq("pin_id", pin.id);
      setSaved(false);
    } else {
      await supabase.from("saves").insert({ user_id: user.id, pin_id: pin.id });
      setSaved(true);
    }
    setBusy(false);
  }

  return (
    <div className="masonry-item group relative">
      <Link to="/pin/$id" params={{ id: pin.id }} className="block">
        <div className="relative overflow-hidden rounded-xl ring-1 ring-black/5 bg-zinc-100">
          <img
            src={pin.image_url}
            alt={pin.title}
            loading="lazy"
            className="w-full h-auto object-cover block"
          />
          <div className="absolute inset-0 bg-ink/20 opacity-0 group-hover:opacity-100 transition-opacity p-4 flex justify-end items-start">
            <button
              onClick={toggleSave}
              disabled={busy}
              className={
                "h-9 px-4 rounded-full text-sm font-semibold ring-2 inline-flex items-center gap-1.5 " +
                (saved
                  ? "bg-ink text-[color:var(--color-surface)] ring-ink"
                  : "bg-[color:var(--color-brand)] text-[color:var(--color-surface)] ring-[color:var(--color-brand)]")
              }
            >
              <Bookmark className="size-4" />
              {saved ? "Saved" : "Save"}
            </button>
          </div>
        </div>
        <div className="mt-3">
          <h3 className="text-sm font-medium text-ink truncate">{pin.title}</h3>
          {pin.profiles && (
            <p className="text-xs text-zinc-500 mt-0.5 truncate">
              {pin.profiles.display_name ?? pin.profiles.username}
            </p>
          )}
        </div>
      </Link>
    </div>
  );
}