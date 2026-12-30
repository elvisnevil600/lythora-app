import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { supabase, isSupabaseConfigured } from "../lib/supabase";

type AuthPageProps = { mode: "login" | "signup" };

export function AuthPage({ mode }: AuthPageProps) {
  const navigate = useNavigate();
  const isSignup = mode === "signup";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) {
      setMessage("Account services are not configured yet. Please try again later.");
      return;
    }
    if (isSignup && password !== confirmPassword) {
      setMessage("Your passwords do not match.");
      return;
    }
    setBusy(true);
    setMessage("");
    setSuccess(false);
    try {
      if (isSignup) {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { display_name: name.trim() || "Reader" },
            emailRedirectTo: window.location.origin,
          },
        });
        if (error) throw error;
        if (data.session) {
          await navigate({ to: "/" });
        } else {
          setSuccess(true);
          setMessage("Your account has been created. Check your inbox for the verification link, then sign in.");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        await navigate({ to: "/" });
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "We couldn't complete that request. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword() {
    if (!supabase) return;
    if (!email.trim()) {
      setMessage("Enter your email address first, then choose Forgot password.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: window.location.origin,
      });
      if (error) throw error;
      setSuccess(true);
      setMessage("If an account exists for that email, a password reset link will be sent.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to request a password reset.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-visual" aria-label="About Lythora">
        <Link to="/" className="auth-brand">
          <span className="auth-brand-icon"><BookOpen size={21} /></span>
          <span><strong>Lythora</strong><small>READ · REFLECT · GROW</small></span>
        </Link>
        <div className="auth-visual-content">
          <span className="auth-overline">A SPACE FOR CURIOUS MINDS</span>
          <h1>Every great idea begins with a page.</h1>
          <p>Make room for thoughtful reading, stronger interpretation and confident learning.</p>
          <div className="auth-editorial-note">
            <span className="auth-editorial-index">A BETTER WAY TO STUDY LITERATURE</span>
            <div className="auth-editorial-rule" />
            <div className="auth-editorial-words"><span>Read closely.</span><span>Think deeply.</span><span>Write clearly.</span></div>
          </div>
          <div className="auth-edition-mark"><span>LYTHORA</span><strong>01</strong><span>LEARNING EDITION</span></div>
        </div>
        <div className="auth-visual-footer"><span>Thoughtful learning, at your pace.</span><span>01 / 01</span></div>
      </section>

      <section className="auth-form-side">
        <Link to="/" className="auth-back-link"><ArrowLeft size={16} /> Back to Lythora</Link>
        <div className="auth-form-wrap">
          <div className="auth-mobile-brand"><span className="auth-brand-icon"><BookOpen size={20} /></span><strong>Lythora</strong></div>
          <span className="auth-form-kicker">{isSignup ? "START YOUR JOURNEY" : "YOUR LEARNING SPACE"}</span>
          <h2>{isSignup ? "Create your account" : "Welcome back"}</h2>
          <p className="auth-form-intro">{isSignup ? "Join Lythora and keep your learning journey in one place." : "Sign in to pick up where your curiosity left off."}</p>

          {!isSupabaseConfigured && <div className="auth-alert" role="alert">Account services are temporarily unavailable. Please try again later.</div>}

          <form className="auth-page-form" onSubmit={submit}>
            {isSignup && <label>Your name<input value={name} onChange={(event) => setName(event.target.value)} maxLength={60} placeholder="How should we address you?" autoComplete="name" /></label>}
            <label>Email address<input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" autoComplete="email" /></label>
            <label>Password
              <span className="auth-password-field">
                <input type={showPassword ? "text" : "password"} required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" autoComplete={isSignup ? "new-password" : "current-password"} />
                <button type="button" className="auth-password-toggle" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
              </span>
            </label>
            {isSignup && <label>Confirm password<input type="password" required minLength={8} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Enter your password again" autoComplete="new-password" /></label>}
            {!isSignup && <div className="auth-forgot-row"><button type="button" onClick={resetPassword} disabled={busy}>Forgot password?</button></div>}
            <button className="auth-submit" type="submit" disabled={busy || !isSupabaseConfigured}>{busy ? "Please wait…" : isSignup ? "Create account" : "Sign in"} <ArrowRight size={17} /></button>
          </form>

          {message && <div className={success ? "auth-feedback auth-feedback-success" : "auth-feedback"} role="status">{success && <CheckCircle2 size={18} />}{message}</div>}
          <p className="auth-switch-copy">{isSignup ? "Already have an account?" : "New to Lythora?"} <Link to={isSignup ? "/login" : "/signup"}>{isSignup ? "Sign in" : "Create an account"}</Link></p>
          <div className="auth-security-note"><ShieldCheck size={16} /><span>Your account details are protected by secure authentication.</span></div>
        </div>
        <p className="auth-legal-note">By continuing, you agree to use Lythora respectfully and responsibly.</p>
      </section>
    </main>
  );
}
