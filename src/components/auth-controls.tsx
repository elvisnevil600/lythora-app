import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { supabase, isSupabaseConfigured } from "../lib/supabase";

export function AuthControls() {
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

  async function signOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
  }

  if (!isSupabaseConfigured || !supabase) {
    return <span className="demo-chip">Account setup required</span>;
  }

  return userEmail ? (
    <div className="auth-user">
      <span className="demo-chip">{userEmail}</span>
      <button type="button" className="text-action" onClick={signOut}>Sign out</button>
    </div>
  ) : (
    <div className="auth-entry-actions">
      <Link to="/login" className="auth-header-login">Sign in</Link>
      <Link to="/signup" className="button button-gold auth-open">Create account</Link>
    </div>
  );
}
