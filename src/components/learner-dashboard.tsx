import { useEffect, useState } from "react";
import { Activity, ArrowRight, Bookmark, BookOpen, CheckCircle2, Clock3, Sparkles } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { supabase, isSupabaseConfigured } from "../lib/supabase";

type LearnerSnapshot = {
  displayName: string;
  bookmarkCount: number;
  quizCount: number;
  activity: { id: string; activity_type: string; book_id: string | null; created_at: string }[];
};

function relativeDate(value: string) {
  const elapsed = Math.max(0, Date.now() - new Date(value).getTime());
  const minutes = Math.floor(elapsed / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "Yesterday" : `${days} days ago`;
}

export function LearnerDashboard() {
  const [snapshot, setSnapshot] = useState<LearnerSnapshot | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase || !isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    let active = true;

    async function loadLearner(userId: string) {
      setLoading(true);
      setError(null);
      const [profileResult, bookmarksResult, quizzesResult, activityResult] = await Promise.all([
        supabase!.from("profiles").select("display_name").eq("id", userId).maybeSingle(),
        supabase!.from("bookmarks").select("id", { count: "exact", head: true }).eq("user_id", userId),
        supabase!.from("quiz_attempts").select("id", { count: "exact", head: true }).eq("user_id", userId),
        supabase!.from("learning_activity").select("id, activity_type, book_id, created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(4),
      ]);

      if (!active) return;
      const failure = profileResult.error ?? bookmarksResult.error ?? quizzesResult.error ?? activityResult.error;
      if (failure) {
        setError("Your learning data could not be loaded. Please refresh and try again.");
        setLoading(false);
        return;
      }

      setSnapshot({
        displayName: profileResult.data?.display_name?.trim() || "Reader",
        bookmarkCount: bookmarksResult.count ?? 0,
        quizCount: quizzesResult.count ?? 0,
        activity: activityResult.data ?? [],
      });
      setLoading(false);
    }

    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return;
      if (sessionError) {
        setError("We couldn't check your account session. Please refresh.");
        setLoading(false);
        return;
      }
      const user = data.session?.user;
      setSignedIn(Boolean(user));
      if (user) void loadLearner(user.id);
      else setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user;
      setSignedIn(Boolean(user));
      if (user) void loadLearner(user.id);
      else {
        setSnapshot(null);
        setLoading(false);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  if (!isSupabaseConfigured || !supabase) return null;

  if (!signedIn) {
    return (
      <section className="learner-welcome-card learner-welcome-guest">
        <span className="learner-welcome-icon"><BookOpen size={20} /></span>
        <div className="learner-welcome-copy">
          <p className="eyebrow">YOUR PERSONAL LEARNING SPACE</p>
          <h2>Make your progress yours.</h2>
          <p>Sign in to keep your saved titles and learning activity connected to your account.</p>
        </div>
        <Link to="/login" className="button button-gold">Sign in <ArrowRight size={15} /></Link>
      </section>
    );
  }

  return (
    <section className="learner-welcome-card" aria-live="polite">
      <div className="learner-welcome-top">
        <div className="learner-welcome-copy">
          <p className="eyebrow"><span className="eyebrow-line" /> YOUR PERSONAL LEARNING SPACE</p>
          <h2>{loading ? "Preparing your space…" : `Welcome back, ${snapshot?.displayName ?? "Reader"}.`}</h2>
          <p>{loading ? "Loading your saved learning data from your account." : "Your learning journey, collected in one place."}</p>
        </div>
        <span className="learner-live-mark"><Sparkles size={17} /> ACCOUNT SYNC</span>
      </div>

      {error ? (
        <p className="learner-data-message" role="status">{error}</p>
      ) : (
        <div className="learner-metrics">
          <div className="learner-metric"><span><Bookmark size={16} /></span><strong>{loading ? "—" : snapshot?.bookmarkCount ?? 0}</strong><small>Saved titles</small></div>
          <div className="learner-metric"><span><CheckCircle2 size={16} /></span><strong>{loading ? "—" : snapshot?.quizCount ?? 0}</strong><small>Quiz attempts</small></div>
          <div className="learner-metric"><span><Activity size={16} /></span><strong>{loading ? "—" : snapshot?.activity.length ?? 0}</strong><small>Recent activities</small></div>
        </div>
      )}

      {!loading && !error && snapshot && (
        <div className="learner-recent">
          <div className="learner-recent-heading"><span>RECENT ACTIVITY</span><span><Clock3 size={13} /> LIVE ACCOUNT DATA</span></div>
          {snapshot.activity.length ? snapshot.activity.map((item) => (
            <div className="learner-activity-item" key={item.id}>
              <span className="learner-activity-dot" />
              <strong>{item.activity_type === "study" ? "Study session" : item.activity_type === "revision" ? "Revision activity" : "Title bookmarked"}</strong>
              <small>{relativeDate(item.created_at)}</small>
            </div>
          )) : <p className="learner-empty-state">Your recent learning activity will appear here as you use Lythora.</p>}
        </div>
      )}
    </section>
  );
}
