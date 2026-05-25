import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Search, Plus, LogOut } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useEffect, useState } from "react";

const CATEGORIES = ["All", "Architecture", "Ceramics", "Industrial Design", "Digital Art", "Typography", "Photography", "Nature"];

export function Header({
  query,
  onQuery,
  category,
  onCategory,
  showFilters = true,
}: {
  query?: string;
  onQuery?: (v: string) => void;
  category?: string;
  onCategory?: (v: string) => void;
  showFilters?: boolean;
}) {
  const { user, signOut } = useAuth();
  const nav = useNavigate();
  const [q, setQ] = useState(query ?? "");
  useEffect(() => { setQ(query ?? ""); }, [query]);

  return (
    <header className="sticky top-0 z-50 bg-[color:var(--color-surface)]/85 backdrop-blur-md border-b border-zinc-950/5">
      <div className="max-w-[1440px] mx-auto px-6 h-20 flex items-center gap-8">
        <Link to="/" className="flex-shrink-0 flex items-center gap-2.5">
          <div className="size-9 bg-[color:var(--color-brand)] rounded-full flex items-center justify-center">
            <div className="size-4 bg-[color:var(--color-surface)] rounded-sm rotate-45" />
          </div>
          <span className="font-semibold tracking-tight text-ink">Vistra</span>
        </Link>

        <form
          className="flex-1 max-w-2xl"
          onSubmit={(e) => {
            e.preventDefault();
            onQuery?.(q);
          }}
        >
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              type="text"
              placeholder="Search visual concepts..."
              className="w-full h-11 pl-11 pr-4 bg-zinc-200/50 border-none ring-1 ring-black/5 rounded-full text-sm focus:ring-2 focus:ring-[color:var(--color-brand)] focus:bg-[color:var(--color-surface)] transition-shadow outline-none"
            />
          </div>
        </form>

        <nav className="flex items-center gap-3">
          {user ? (
            <>
              <Link to="/create" className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-ink text-[color:var(--color-surface)] text-sm font-medium hover:opacity-90">
                <Plus className="size-4" /> Create
              </Link>
              <Link to="/u/$username" params={{ username: "me" }} onClick={(e) => { e.preventDefault(); nav({ to: "/u/$username", params: { username: "me" } }); }} className="text-sm font-medium text-zinc-600 hover:text-ink hidden lg:inline">Profile</Link>
              <button onClick={() => signOut()} title="Sign out" className="size-9 rounded-full bg-zinc-200/60 hover:bg-zinc-200 grid place-items-center">
                <LogOut className="size-4 text-ink" />
              </button>
            </>
          ) : (
            <>
              <Link to="/auth" className="text-sm font-medium text-zinc-600 hover:text-ink">Log in</Link>
              <Link to="/auth" search={{ mode: "register" } as any} className="h-9 px-4 rounded-full bg-ink text-[color:var(--color-surface)] text-sm font-medium hover:opacity-90 inline-flex items-center">Sign up</Link>
            </>
          )}
        </nav>
      </div>

      {showFilters && (
        <div className="max-w-[1440px] mx-auto px-6 pb-4 flex gap-3 overflow-x-auto no-scrollbar">
          {CATEGORIES.map((c) => {
            const active = (category ?? "All") === c;
            return (
              <button
                key={c}
                onClick={() => onCategory?.(c)}
                className={
                  "px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors " +
                  (active
                    ? "bg-ink text-[color:var(--color-surface)]"
                    : "bg-zinc-200/60 hover:bg-zinc-200 text-ink")
                }
              >
                {c}
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
}

export { CATEGORIES };