import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { supabase, isSupabaseConfigured } from "../lib/supabase";

type AuthMode = "sign-in" | "sign-up";

export function AuthControls() {
  const [mode, setMode] = useState<AuthMode>("sign-in");
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    supabase.auth.getSession().then(({ data }) => {
      if (alive) setUserEmail(data.session?.user.email ?? null);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user.email ?? null);
    });
    return () => {
      alive = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setMessage("");
    try {
      if (mode === "sign-up") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { display_name: displayName.trim() || "Reader" } },
        });
        if (error) throw error;
        setMessage(data.session
          ? "Your account is ready. You're signed in."
          : "Account created. Check your email for the confirmation link.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        setOpen(false);
        setPassword("");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    setMessage(error?.message ?? "You have signed out.");
  }

  if (!isSupabaseConfigured || !supabase) {
    return <span className="demo-chip">Account setup required</span>;
  }

  return (
    <>
      {userEmail ? (
        <div className="auth-user">
          <span className="demo-chip">{userEmail}</span>
          <button type="button" className="text-action" onClick={signOut}>Sign out</button>
        </div>
      ) : (
        <button type="button" className="button button-gold auth-open" onClick={() => { setOpen(true); setMessage(""); }}>
          Sign in
        </button>
      )}
      {open && (
        <div className="auth-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setOpen(false);
        }}>
          <section className="auth-dialog" role="dialog" aria-modal="true" aria-labelledby="auth-title">
            <button type="button" className="auth-close" aria-label="Close" onClick={() => setOpen(false)}>×</button>
            <p className="eyebrow">YOUR LYTHORA ACCOUNT</p>
            <h2 id="auth-title">{mode === "sign-in" ? "Welcome back." : "Create your account."}</h2>
            <p className="welcome-copy">Save your learning activity and continue where you left off.</p>
            <form className="auth-form" onSubmit={submit}>
              {mode === "sign-up" && (
                <label>Display name
                  <input value={displayName} onChange={(event) => setDisplayName(event.target.value)} maxLength={60} autoComplete="nickname" />
                </label>
              )}
              <label>Email
                <input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" />
              </label>
              <label>Password
                <input type="password" required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={mode === "sign-in" ? "current-password" : "new-password"} />
              </label>
              <button className="button button-gold" type="submit" disabled={busy}>
                {busy ? "Please wait…" : mode === "sign-in" ? "Sign in" : "Create account"}
              </button>
            </form>
            {message && <p className="auth-message" role="status">{message}</p>}
            <button className="text-action auth-switch" type="button" onClick={() => {
              setMode(mode === "sign-in" ? "sign-up" : "sign-in");
              setMessage("");
            }}>
              {mode === "sign-in" ? "New to Lythora? Create an account" : "Already registered? Sign in"}
            </button>
          </section>
        </div>
      )}
    </>
  );
}
