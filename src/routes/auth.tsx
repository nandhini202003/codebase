import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";

export const Route = createFileRoute("/auth")({
  component: AuthPage,
  validateSearch: (s: Record<string, unknown>) => ({ mode: (s.mode as string) === "register" ? "register" : "login" }),
});

function AuthPage() {
  const { mode } = Route.useSearch();
  const nav = useNavigate();
  const { user, loading } = useAuth();
  const [isRegister, setIsRegister] = useState(mode === "register");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { setIsRegister(mode === "register"); }, [mode]);
  useEffect(() => { if (!loading && user) nav({ to: "/" }); }, [loading, user, nav]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (isRegister) {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { username: username || email.split("@")[0] },
          },
        });
        if (error) throw error;
        toast.success("Welcome to Vistra");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("Signed in");
      }
      nav({ to: "/" });
    } catch (err: any) {
      toast.error(err.message ?? "Authentication failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[color:var(--color-surface)] flex items-center justify-center px-6 font-sans">
      <div className="w-full max-w-md">
        <Link to="/" className="inline-flex items-center gap-2.5 mb-10">
          <div className="size-9 bg-[color:var(--color-brand)] rounded-full flex items-center justify-center">
            <div className="size-4 bg-[color:var(--color-surface)] rounded-sm rotate-45" />
          </div>
          <span className="font-semibold tracking-tight text-ink">Vistra</span>
        </Link>
        <h1 className="text-3xl font-semibold tracking-tight text-ink text-balance">
          {isRegister ? "Create your account" : "Welcome back"}
        </h1>
        <p className="mt-2 text-sm text-zinc-500">
          {isRegister ? "Start saving inspiration in seconds." : "Pick up where you left off."}
        </p>

        <form onSubmit={submit} className="mt-8 space-y-4">
          {isRegister && (
            <Field label="Username">
              <input value={username} onChange={(e) => setUsername(e.target.value)} required minLength={2}
                className="input" placeholder="studio_arca" />
            </Field>
          )}
          <Field label="Email">
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required
              className="input" placeholder="you@studio.com" />
          </Field>
          <Field label="Password">
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6}
              className="input" placeholder="At least 6 characters" />
          </Field>

          <button
            type="submit"
            disabled={busy}
            className="w-full h-11 bg-ink text-[color:var(--color-surface)] rounded-full text-sm font-semibold hover:opacity-90 disabled:opacity-50"
          >
            {busy ? "Please wait…" : isRegister ? "Create account" : "Sign in"}
          </button>
        </form>

        <p className="mt-6 text-sm text-zinc-500 text-center">
          {isRegister ? "Already have an account?" : "New to Vistra?"}{" "}
          <button onClick={() => setIsRegister((v) => !v)} className="text-ink font-medium hover:underline">
            {isRegister ? "Sign in" : "Create one"}
          </button>
        </p>
      </div>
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