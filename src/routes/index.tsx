import { createFileRoute } from "@tanstack/react-router";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bookmark,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Flame,
  GraduationCap,
  Home,
  Library,
  Lightbulb,
  ListChecks,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Search,
  Settings,
  Sparkles,
  Sun,
  Target,
  TrendingUp,
  Trophy,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { calculateQuizScore, type QuizQuestion } from "../lib/literature";
import { AuthControls } from "../components/auth-controls";
import { LearnerDashboard } from "../components/learner-dashboard";
import { supabase } from "../lib/supabase";

const optionalSearchText = z.coerce.string().optional();

export const routeSearchSchema = z.object({
  view: optionalSearchText,
  q: optionalSearchText,
  language: optionalSearchText,
  grade: optionalSearchText,
  book: optionalSearchText,
  section: optionalSearchText,
  saved: optionalSearchText,
});

export const Route = createFileRoute("/")({
  validateSearch: routeSearchSchema,
  head: () => ({
    meta: [
      { title: "Lythora | Read, reflect, revise" },
      {
        name: "description",
        content:
          "A welcoming literature learning space for Kenyan secondary-school readers, with original practice prompts and demonstrations.",
      },
      { property: "og:title", content: "Lythora | Read, reflect, revise" },
      {
        property: "og:description",
        content: "Explore a demo literature library and build close-reading confidence.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type Screen = "dashboard" | "library" | "study" | "revision" | "progress" | "settings";
type StudySection = "overview" | "themes" | "characters" | "plot" | "style" | "revision";
type ReaderSize = "compact" | "comfortable" | "spacious";
type RouteSearch = {
  view?: string | undefined;
  q?: string | undefined;
  language?: string | undefined;
  grade?: string | undefined;
  book?: string | undefined;
  section?: string | undefined;
  saved?: string | undefined;
};

type Book = {
  id: string;
  title: string;
  language: "English" | "Kiswahili";
  grade: string;
  kind: string;
  lens: string;
  progress: number;
  cover: string;
  coverWord: string;
};

const screens: Screen[] = ["dashboard", "library", "study", "revision", "progress", "settings"];

const books: Book[] = [
  {
    id: "fathers-of-nations",
    title: "Fathers of Nations",
    language: "English",
    grade: "Grade 11",
    kind: "Demonstration novel",
    lens: "Voice, community & change",
    progress: 58,
    cover: "cover--ochre",
    coverWord: "Fathers\nof Nations",
  },
  {
    id: "silent-song",
    title: "A Silent Song and Other Stories",
    language: "English",
    grade: "Grade 10",
    kind: "Demonstration stories",
    lens: "Perspective & close reading",
    progress: 26,
    cover: "cover--blue",
    coverWord: "A Silent\nSong",
  },
  {
    id: "safari-mwangaza",
    title: "Safari ya Mwangaza",
    language: "Kiswahili",
    grade: "Grade 10",
    kind: "Original sample title",
    lens: "Sauti, jamii na mabadiliko",
    progress: 0,
    cover: "cover--green",
    coverWord: "Safari ya\nMwangaza",
  },
  {
    id: "mango-tree-journal",
    title: "The Mango Tree Journal",
    language: "Kiswahili",
    grade: "Grade 12",
    kind: "Original sample title",
    lens: "Kumbukumbu, sauti na mandhari",
    progress: 0,
    cover: "cover--plum",
    coverWord: "The Mango\nTree Journal",
  },
];

const studySections: { id: StudySection; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "themes", label: "Themes" },
  { id: "characters", label: "Characters" },
  { id: "plot", label: "Plot" },
  { id: "style", label: "Style" },
  { id: "revision", label: "Revision" },
];

const quizQuestions: QuizQuestion[] = [
  {
    prompt: "Which detail is the strongest evidence for an interpretation?",
    options: [
      "A precise moment or phrase from the text, explained in context",
      "A broad statement about what most readers probably think",
      "A summary of the whole chapter with no link to the claim",
    ],
    answer: 0,
    explanation:
      "A focused detail, followed by your explanation of how it supports the claim, makes an interpretation convincing.",
  },
  {
    prompt: "When exploring a character's change, what is most useful to compare?",
    options: [
      "The character's first appearance and final page number",
      "Their early choices with later choices, and what may have influenced them",
      "Only what other characters say about them",
    ],
    answer: 1,
    explanation:
      "Comparing choices over time helps you explain change and consider its causes using evidence.",
  },
  {
    prompt: "What should a theme paragraph do?",
    options: [
      "List several themes without explaining any of them",
      "Retell every event in order",
      "State an idea, support it with a moment, and explain its significance",
    ],
    answer: 2,
    explanation:
      "A clear idea plus relevant evidence and your reasoning turns a theme label into an interpretation.",
  },
];

const navItems = [
  { id: "dashboard" as const, label: "Home", icon: Home },
  { id: "library" as const, label: "Library", icon: Library },
  { id: "revision" as const, label: "Revision", icon: ListChecks },
  { id: "progress" as const, label: "My progress", icon: TrendingUp },
];

function Index() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [readerSize, setReaderSize] = useState<ReaderSize>("comfortable");
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("literature-theme");
    if (savedTheme === "dark" || savedTheme === "light") setTheme(savedTheme);

    const savedSize = window.localStorage.getItem("literature-reader-size");
    if (savedSize === "compact" || savedSize === "comfortable" || savedSize === "spacious") {
      setReaderSize(savedSize);
    }

    const savedBookmarks = window.localStorage.getItem("literature-bookmarks");
    if (savedBookmarks) {
      try {
        const parsed: unknown = JSON.parse(savedBookmarks);
        if (Array.isArray(parsed) && parsed.every((item) => typeof item === "string")) {
          setBookmarks(parsed);
        }
      } catch {
        window.localStorage.removeItem("literature-bookmarks");
      }
    }

    if (supabase) {
      void supabase.auth.getUser().then(async ({ data }) => {
        if (!data.user) return;
        const { data: rows, error } = await supabase
          .from("bookmarks")
          .select("book_id")
          .eq("user_id", data.user.id);
        if (!error && rows) {
          const savedIds = rows.map((row) => row.book_id);
          setBookmarks(savedIds);
          window.localStorage.setItem("literature-bookmarks", JSON.stringify(savedIds));
        }
      });
    }
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    window.localStorage.setItem("literature-theme", theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset["readerSize"] = readerSize;
    window.localStorage.setItem("literature-reader-size", readerSize);
  }, [readerSize]);

  const screen = screens.find((item) => item === search.view) ?? "dashboard";
  const activeBook = books.find((book) => book.id === search.book);
  const section =
    studySections.find((item) => item.id === search.section)?.id ?? "overview";
  const isSavedFilter = search.saved === "true";

  const changeSearch = (patch: Partial<RouteSearch>) => {
    void navigate({
      search: (previous) => ({ ...previous, ...patch }),
      replace: true,
    });
  };

  const goTo = (view: Screen) => {
    changeSearch({ view, book: undefined, section: undefined });
  };

  const openBook = (book: Book) => {
    changeSearch({ view: "study", book: book.id, section: "overview" });
    if (supabase) {
      void supabase.auth.getUser().then(async ({ data }) => {
        if (!data.user) return;
        await supabase.from("learning_activity").insert({
          user_id: data.user.id,
          activity_type: "study",
          book_id: book.id,
        });
      });
    }
  };

  const toggleBookmark = (bookId: string) => {
    const wasSaved = bookmarks.includes(bookId);
    const next = wasSaved
      ? bookmarks.filter((savedId) => savedId !== bookId)
      : [...bookmarks, bookId];
    setBookmarks(next);
    window.localStorage.setItem("literature-bookmarks", JSON.stringify(next));

    if (supabase) {
      void supabase.auth.getUser().then(async ({ data }) => {
        const user = data.user;
        if (!user) return;
        if (wasSaved) {
          await supabase.from("bookmarks").delete().eq("user_id", user.id).eq("book_id", bookId);
        } else {
          const { error } = await supabase.from("bookmarks").upsert(
            { user_id: user.id, book_id: bookId },
            { onConflict: "user_id,book_id" },
          );
          if (!error) {
            await supabase.from("learning_activity").insert({
              user_id: user.id,
              activity_type: "bookmark",
              book_id: bookId,
            });
          }
        }
      });
    }
  };

  const filteredBooks = useMemo(() => {
    const query = (search.q ?? "").trim().toLocaleLowerCase();
    return books.filter((book) => {
      const matchesText =
        !query ||
        [book.title, book.language, book.grade, book.lens].some((value) =>
          value.toLocaleLowerCase().includes(query),
        );
      const matchesLanguage = !search.language || search.language === book.language;
      const matchesGrade = !search.grade || search.grade === book.grade;
      const matchesSaved = !isSavedFilter || bookmarks.includes(book.id);
      return matchesText && matchesLanguage && matchesGrade && matchesSaved;
    });
  }, [bookmarks, isSavedFilter, search.grade, search.language, search.q]);

  const score = calculateQuizScore(answers, quizQuestions);
  const allQuestionsAnswered = quizQuestions.every((_, index) => answers[index] !== undefined);

  const pageTitle: Record<Screen, string> = {
    dashboard: "Home",
    library: "Reading library",
    study: "Study centre",
    revision: "Revision room",
    progress: "My progress",
    settings: "Settings",
  };

  return (
    <div className={`app-shell reader-${readerSize}`}>
      <aside className="sidebar">
        <button className="brand-lockup" type="button" onClick={() => goTo("dashboard")}>
          <span className="brand-symbol" aria-hidden="true">
            <BookOpen size={19} strokeWidth={2.2} />
          </span>
          <span className="brand-copy">
            <strong>Lythora</strong>
            <span>READ · REFLECT · GROW</span>
          </span>
        </button>

        <div className="sidebar-label">YOUR SPACE</div>
        <nav className="sidebar-nav" aria-label="Main navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = screen === item.id || (screen === "study" && item.id === "library");
            return (
              <button
                type="button"
                className={`nav-link${active ? " is-active" : ""}`}
                key={item.id}
                onClick={() => goTo(item.id)}
                aria-current={active ? "page" : undefined}
              >
                <Icon size={18} strokeWidth={1.8} />
                <span>{item.label}</span>
                {item.id === "revision" && <span className="nav-dot" aria-hidden="true" />}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-study-card">
            <span className="sidebar-study-icon"><Sparkles size={16} /></span>
            <p>A little progress<br />adds up.</p>
            <span className="sidebar-study-note">Keep your reading rhythm.</span>
          </div>
          <button
            type="button"
            className={`nav-link${screen === "settings" ? " is-active" : ""}`}
            onClick={() => goTo("settings")}
            aria-current={screen === "settings" ? "page" : undefined}
          >
            <Settings size={18} strokeWidth={1.8} />
            <span>Settings</span>
          </button>
          <div className="sidebar-footnote">Lythora learning space <span>·</span> Demo content</div>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <div className="mobile-brand">
            <span className="brand-symbol" aria-hidden="true"><BookOpen size={18} /></span>
            <span>Lythora</span>
          </div>
          <div className="topbar-breadcrumb"><span>Learning space</span><ChevronRight size={14} />{pageTitle[screen]}</div>
          <div className="topbar-actions">
            <AuthControls />
            <button
              type="button"
              className="icon-button theme-toggle"
              onClick={() => setTheme((current) => (current === "light" ? "dark" : "light"))}
              aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
              title={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
            >
              {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
            </button>
            <button type="button" className="profile-chip" onClick={() => goTo("settings")} aria-label="Open learner settings">
              <span className="profile-avatar">R</span>
              <span className="profile-name">Reader</span>
              <ChevronDown size={14} />
            </button>
          </div>
        </header>

        <div className="page-content">
          {screen === "dashboard" && (
            <DashboardScreen openBook={openBook} goTo={goTo} />
          )}

          {screen === "library" && (
            <LibraryScreen
              books={filteredBooks}
              query={search.q ?? ""}
              language={search.language ?? ""}
              grade={search.grade ?? ""}
              savedOnly={isSavedFilter}
              bookmarks={bookmarks}
              changeSearch={changeSearch}
              openBook={openBook}
              toggleBookmark={toggleBookmark}
            />
          )}

          {screen === "study" && activeBook && (
            <StudyScreen
              book={activeBook}
              section={section}
              bookmarked={bookmarks.includes(activeBook.id)}
              onBack={() => goTo("library")}
              onSection={(nextSection) => changeSearch({ section: nextSection })}
              onBookmark={() => toggleBookmark(activeBook.id)}
              onRevision={() => goTo("revision")}
            />
          )}

          {screen === "revision" && (
            <RevisionScreen
              answers={answers}
              submitted={quizSubmitted}
              score={score}
              allAnswered={allQuestionsAnswered}
              onAnswer={(question, answer) => setAnswers((current) => ({ ...current, [question]: answer }))}
              onSubmit={() => {
                setQuizSubmitted(true);
                if (supabase) {
                  void supabase.auth.getUser().then(async ({ data }) => {
                    const user = data.user;
                    if (!user) return;
                    const { error } = await supabase.from("quiz_attempts").insert({
                      user_id: user.id,
                      quiz_id: "close-reading-basics",
                      score: score.correct,
                      total: score.total,
                    });
                    if (!error) {
                      await supabase.from("learning_activity").insert({
                        user_id: user.id,
                        activity_type: "revision",
                        book_id: activeBook?.id ?? null,
                      });
                    }
                  });
                }
              }}
              onReset={() => {
                setAnswers({});
                setQuizSubmitted(false);
              }}
            />
          )}

          {screen === "progress" && <ProgressScreen goTo={goTo} />}

          {screen === "settings" && (
            <SettingsScreen
              theme={theme}
              setTheme={setTheme}
              readerSize={readerSize}
              setReaderSize={setReaderSize}
              bookmarkCount={bookmarks.length}
            />
          )}
        </div>

        <footer className="page-footer">
          <span>Made for curious readers</span>
          <span>All titles and learning activity are demonstration content.</span>
        </footer>
      </main>

      <nav className="mobile-nav" aria-label="Quick navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = screen === item.id || (screen === "study" && item.id === "library");
          return (
            <button
              type="button"
              key={item.id}
              className={`mobile-nav-link${active ? " is-active" : ""}`}
              onClick={() => goTo(item.id)}
              aria-current={active ? "page" : undefined}
            >
              <Icon size={19} strokeWidth={1.8} />
              <span>{item.label === "My progress" ? "Progress" : item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

function DashboardScreen({ openBook, goTo }: { openBook: (book: Book) => void; goTo: (screen: Screen) => void }) {
  const featuredBook = books[0];
  const secondBook = books[1];

  return (
    <div className="screen-stack">
      <section className="welcome-row">
        <div>
          <p className="eyebrow"><span className="eyebrow-line" /> YOUR READING JOURNEY</p>
          <h1>Welcome to Lythora<span className="title-period">.</span></h1>
          <p className="welcome-copy">Build confidence in literature, one thoughtful reading session at a time.</p>
        </div>
        <LiveClock />
      </section>

      <LearnerDashboard />

      <section className="stats-grid" aria-label="Lythora learning resources">
        <StatCard label="Library titles" value={String(books.length).padStart(2, "0")} detail="titles to explore" icon={<BookOpen size={18} />} tone="navy" />
        <StatCard label="Languages" value="02" detail="English & Kiswahili" icon={<GraduationCap size={18} />} tone="gold" />
        <StatCard label="Study areas" value="06" detail="ways to explore literature" icon={<Lightbulb size={18} />} tone="lavender" />
        <StatCard label="Practice questions" value={String(quizQuestions.length).padStart(2, "0")} detail="original questions" icon={<Target size={18} />} tone="mint" />
      </section>

      <section className="dashboard-main-grid">
        <div className="dashboard-primary">
          <div className="section-heading-row">
            <div>
              <p className="eyebrow">A GOOD PLACE TO BEGIN</p>
              <h2>Explore your literature library</h2>
            </div>
            <button className="text-action" type="button" onClick={() => goTo("library")}>Open library <ArrowRight size={15} /></button>
          </div>

          {featuredBook && (
            <article className="continue-card">
              <div className="continue-card-copy">
                <span className="continue-kicker"><span className="gold-dot" /> FEATURED TITLE</span>
                <h3>{featuredBook.title}</h3>
                <p>Open its study space to practise close reading, explore literary techniques and organise your own ideas.</p>
                <div className="continue-progress-label"><span>Study tools</span><strong>Explore</strong></div>
                <div className="progress-track"><span style={{ width: "100%" }} /></div>
                <button className="button button-gold" type="button" onClick={() => openBook(featuredBook)}>Explore study space <ArrowRight size={16} /></button>
              </div>
              <div className="continue-art" aria-hidden="true">
                <div className="art-orbit art-orbit-one" />
                <div className="art-orbit art-orbit-two" />
                <div className="art-sun" />
                <div className="art-book"><BookOpen size={53} strokeWidth={1.15} /></div>
                <span className="art-caption">READ · NOTICE · REFLECT</span>
              </div>
            </article>
          )}

          <div className="section-heading-row recent-heading">
            <div><p className="eyebrow">YOUR NEXT STEP</p><h2>Choose how to learn</h2></div>
          </div>
          <div className="activity-list">
            <button className="activity-row" type="button" onClick={() => goTo("library")}>
              <span className="activity-icon activity-icon--blue"><Library size={16} /></span>
              <span className="activity-copy"><strong>Browse the reading library</strong><small>Explore available titles and save the ones you want to study.</small></span>
              <ChevronRight size={16} className="activity-chevron" aria-hidden="true" />
            </button>
            <button className="activity-row" type="button" onClick={() => featuredBook && openBook(featuredBook)}>
              <span className="activity-icon activity-icon--green"><BookOpen size={16} /></span>
              <span className="activity-copy"><strong>Build your literature skills</strong><small>Practise themes, character analysis, plot and style.</small></span>
              <ChevronRight size={16} className="activity-chevron" aria-hidden="true" />
            </button>
            <button className="activity-row" type="button" onClick={() => goTo("revision")}>
              <span className="activity-icon activity-icon--gold"><ListChecks size={16} /></span>
              <span className="activity-copy"><strong>Try a revision activity</strong><small>Answer original close-reading questions and check your reasoning.</small></span>
              <ChevronRight size={16} className="activity-chevron" aria-hidden="true" />
            </button>
          </div>
        </div>

        <aside className="dashboard-secondary">
          <FocusTimer />
          <section className="weekly-card">
            <div className="section-heading-row compact-heading"><div><p className="eyebrow">YOUR LEARNING TOOLKIT</p><h2>Study areas</h2></div><span className="weekly-icon"><BookOpen size={17} /></span></div>
            <div className="milestone-list">
              {studySections.map((item, index) => (
                <div className="milestone-row" key={item.id}>
                  <span><strong>{String(index + 1).padStart(2, "0")}</strong></span>
                  <div><strong>{item.label}</strong><small>Available in the study centre</small></div>
                  <ChevronRight size={15} />
                </div>
              ))}
            </div>
          </section>

          <section className="prompt-card">
            <span className="prompt-icon"><Lightbulb size={17} /></span>
            <p className="eyebrow">A QUESTION TO THINK ABOUT</p>
            <h3>Who gets to tell the story?</h3>
            <p>As you read, consider whose voice is heard and how perspective shapes what the reader understands.</p>
            <button type="button" className="prompt-link" onClick={() => goTo("revision")}>Try a practice question <ArrowRight size={14} /></button>
            <span className="prompt-ornament" aria-hidden="true">“</span>
          </section>

          {secondBook && (
            <button className="mini-book-link" type="button" onClick={() => openBook(secondBook)}>
              <BookCover book={secondBook} small />
              <span><strong>Explore another title</strong><small>{secondBook.title}</small></span>
              <ChevronRight size={17} />
            </button>
          )}
        </aside>
      </section>
    </div>
  );
}


function LiveClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const interval = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(interval);
  }, []);

  const time = new Intl.DateTimeFormat("en-KE", {
    timeZone: "Africa/Nairobi",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(now);
  const date = new Intl.DateTimeFormat("en-KE", {
    timeZone: "Africa/Nairobi",
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(now);

  return (
    <div className="live-clock" aria-label={`Kenya local time: ${time}, ${date}`}>
      <span className="live-clock-pulse" aria-hidden="true" />
      <span className="live-clock-copy">
        <strong>{time}</strong>
        <small>{date} · EAT</small>
      </span>
    </div>
  );
}

function FocusTimer() {
  const duration = 15 * 60;
  const [remaining, setRemaining] = useState(duration);
  const [running, setRunning] = useState(false);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    if (!running) return;
    if (remaining === 0) {
      setRunning(false);
      setCompleted(true);
      return;
    }
    const timeout = window.setTimeout(() => setRemaining((current) => Math.max(0, current - 1)), 1000);
    return () => window.clearTimeout(timeout);
  }, [remaining, running]);

  const minutes = Math.floor(remaining / 60).toString().padStart(2, "0");
  const seconds = (remaining % 60).toString().padStart(2, "0");
  const progress = ((duration - remaining) / duration) * 100;

  const reset = () => {
    setRunning(false);
    setRemaining(duration);
    setCompleted(false);
  };

  return (
    <section className="focus-card" aria-label="Reading focus timer">
      <div className="focus-card-heading">
        <div>
          <p className="eyebrow">MAKE SPACE TO THINK</p>
          <h2>Focus session</h2>
        </div>
        <span className="focus-live-tag"><span /> 15 MIN</span>
      </div>
      <div className="focus-timer-layout">
        <div
          className="focus-timer-ring"
          style={{ "--timer-progress": `${progress}%` } as React.CSSProperties}
          role="timer"
          aria-live="off"
          aria-label={`${minutes} minutes and ${seconds} seconds remaining`}
        >
          <div className="focus-timer-inner">
            <strong>{minutes}:{seconds}</strong>
            <small>{completed ? "COMPLETE" : running ? "FOCUSING" : "READY WHEN YOU ARE"}</small>
          </div>
        </div>
        <div className="focus-timer-copy">
          <strong>{completed ? "Well done." : running ? "Stay with one idea." : "A quiet quarter-hour."}</strong>
          <p>{completed ? "Your focus session is complete. Take a short pause before your next task." : "Put distractions aside and spend 15 minutes reading or revising."}</p>
          <div className="focus-actions">
            <button
              type="button"
              className="focus-start-button"
              onClick={() => {
                if (completed) reset();
                else setRunning((value) => !value);
              }}
            >
              {running ? <Pause size={14} /> : <Play size={14} />}
              {running ? "Pause" : completed ? "Again" : remaining === duration ? "Start focus" : "Resume"}
            </button>
            <button type="button" className="focus-reset-button" onClick={reset} aria-label="Reset focus timer" title="Reset timer">
              <RotateCcw size={15} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function StatCard({ label, value, detail, icon, tone }: { label: string; value: string; detail: string; icon: React.ReactNode; tone: string }) {
  return (
    <article className="stat-card">
      <span className={`stat-icon stat-icon--${tone}`}>{icon}</span>
      <div className="stat-copy"><span className="stat-label">{label}</span><strong>{value}</strong><small>{detail}</small></div>
      <span className="stat-spark" aria-hidden="true">✳</span>
    </article>
  );
}

function ActivityRow({ icon, tone, title, meta }: { icon: React.ReactNode; tone: string; title: string; meta: string }) {
  return (
    <div className="activity-row">
      <span className={`activity-icon activity-icon--${tone}`}>{icon}</span>
      <span className="activity-copy"><strong>{title}</strong><small>{meta}</small></span>
      <ChevronRight size={16} className="activity-chevron" aria-hidden="true" />
    </div>
  );
}

function LibraryScreen({
  books: visibleBooks,
  query,
  language,
  grade,
  savedOnly,
  bookmarks,
  changeSearch,
  openBook,
  toggleBookmark,
}: {
  books: Book[];
  query: string;
  language: string;
  grade: string;
  savedOnly: boolean;
  bookmarks: string[];
  changeSearch: (patch: Partial<RouteSearch>) => void;
  openBook: (book: Book) => void;
  toggleBookmark: (bookId: string) => void;
}) {
  const resetFilters = () => changeSearch({ q: undefined, language: undefined, grade: undefined, saved: undefined });

  return (
    <div className="screen-stack">
      <section className="page-heading library-heading">
        <div>
          <p className="eyebrow"><span className="eyebrow-line" /> A SHELF OF POSSIBILITIES</p>
          <h1>Find your next read<span className="title-period">.</span></h1>
          <p className="welcome-copy">Browse a small collection of clearly marked demonstration titles.</p>
        </div>
        <div className="library-count"><strong>{visibleBooks.length.toString().padStart(2, "0")}</strong><span>titles shown<br />in this demo</span></div>
      </section>

      <div className="demo-notice"><Sparkles size={16} /><span><strong>Demonstration catalogue.</strong> Titles are examples only—not verified official set texts.</span></div>

      <section className="library-controls" aria-label="Search and filter the library">
        <label className="search-box">
          <Search size={18} aria-hidden="true" />
          <span className="sr-only">Search titles, language, grade, or focus</span>
          <input
            type="search"
            value={query}
            onChange={(event) => changeSearch({ view: "library", q: event.target.value || undefined })}
            placeholder="Search titles, language, or focus…"
          />
          {query && <button type="button" className="search-clear" aria-label="Clear search" onClick={() => changeSearch({ q: undefined })}><X size={15} /></button>}
          {!query && <kbd>⌘ K</kbd>}
        </label>
        <button
          type="button"
          className={`saved-filter${savedOnly ? " is-selected" : ""}`}
          aria-pressed={savedOnly}
          onClick={() => changeSearch({ saved: savedOnly ? undefined : "true" })}
        >
          <Bookmark size={16} fill={savedOnly ? "currentColor" : "none"} /> Saved <span>{bookmarks.length}</span>
        </button>
      </section>

      <section className="filter-groups" aria-label="Library filters">
        <div className="filter-group"><span className="filter-label">LANGUAGE</span><div className="filter-options">
          {["All", "English", "Kiswahili"].map((value) => {
            const selected = value === "All" ? !language : language === value;
            return <button type="button" className={`filter-chip${selected ? " is-selected" : ""}`} key={value} aria-pressed={selected} onClick={() => changeSearch({ language: value === "All" ? undefined : value })}>{value}</button>;
          })}
        </div></div>
        <div className="filter-divider" />
        <div className="filter-group"><span className="filter-label">GRADE</span><div className="filter-options">
          {["All", "Grade 10", "Grade 11", "Grade 12"].map((value) => {
            const selected = value === "All" ? !grade : grade === value;
            return <button type="button" className={`filter-chip${selected ? " is-selected" : ""}`} key={value} aria-pressed={selected} onClick={() => changeSearch({ grade: value === "All" ? undefined : value })}>{value}</button>;
          })}
        </div></div>
        {(query || language || grade || savedOnly) && <button className="clear-filters" type="button" onClick={resetFilters}>Clear filters</button>}
      </section>

      <section className="book-grid" aria-label="Demonstration books">
        {visibleBooks.map((book) => (
          <BookCard key={book.id} book={book} saved={bookmarks.includes(book.id)} onOpen={() => openBook(book)} onBookmark={() => toggleBookmark(book.id)} />
        ))}
      </section>

      {visibleBooks.length === 0 && (
        <div className="empty-state">
          <span className="empty-icon"><Search size={20} /></span>
          <h2>No titles found</h2>
          <p>Try a different search or clear the filters to see all demonstration titles.</p>
          <button className="button button-primary" type="button" onClick={resetFilters}>Show all titles</button>
        </div>
      )}

      <p className="library-footnote">Study prompts are original learning activities. No book text or published guide is reproduced here.</p>
    </div>
  );
}

function BookCard({ book, saved, onOpen, onBookmark }: { book: Book; saved: boolean; onOpen: () => void; onBookmark: () => void }) {
  return (
    <article className="book-card">
      <div className="book-card-cover-wrap">
        <button type="button" className="book-card-open" onClick={onOpen} aria-label={`Open ${book.title} study centre`}>
          <BookCover book={book} />
        </button>
        <button type="button" className={`bookmark-button${saved ? " is-saved" : ""}`} onClick={onBookmark} aria-label={saved ? `Remove ${book.title} from saved titles` : `Save ${book.title}`} aria-pressed={saved}>
          <Bookmark size={17} fill={saved ? "currentColor" : "none"} />
        </button>
        <span className="cover-demo-tag">DEMO</span>
      </div>
      <div className="book-card-body">
        <div className="book-meta-row"><span>{book.language}</span><span className="meta-separator">·</span><span>{book.grade}</span></div>
        <button type="button" className="book-title-button" onClick={onOpen}>{book.title}</button>
        <p className="book-kind">{book.kind}</p>
        <div className="book-card-footer"><span className="book-lens"><Sparkles size={13} /> {book.lens}</span><button type="button" className="card-arrow" aria-label={`Open ${book.title} study centre`} onClick={onOpen}><ArrowRight size={16} /></button></div>
      </div>
    </article>
  );
}

function BookCover({ book, small = false }: { book: Book; small?: boolean }) {
  return (
    <div className={`book-cover ${book.cover}${small ? " book-cover--small" : ""}`} aria-hidden="true">
      <span className="cover-topline">LITERATURE · DEMO</span>
      <span className="cover-motif" />
      <span className="cover-title">{book.coverWord.split("\n").map((line) => <span key={line}>{line}</span>)}</span>
      <span className="cover-bottomline">PRACTICE EDITION</span>
    </div>
  );
}

function StudyScreen({ book, section, bookmarked, onBack, onSection, onBookmark, onRevision }: {
  book: Book;
  section: StudySection;
  bookmarked: boolean;
  onBack: () => void;
  onSection: (section: StudySection) => void;
  onBookmark: () => void;
  onRevision: () => void;
}) {
  return (
    <div className="screen-stack study-screen">
      <button className="back-link" type="button" onClick={onBack}><ArrowLeft size={16} /> Back to library</button>
      <div className="study-heading-grid">
        <div className="study-book-cover"><BookCover book={book} /></div>
        <div className="study-book-intro">
          <div className="book-meta-row"><span>{book.language}</span><span className="meta-separator">·</span><span>{book.grade}</span><span className="demo-record-pill">DEMONSTRATION RECORD</span></div>
          <h1>{book.title}<span className="title-period">.</span></h1>
          <p>{book.lens}. Use this centre to practise how you read, notice, and explain.</p>
          <p className="study-boundary-note"><Lightbulb size={15} /> Original prompts only—not a plot summary or a guide to this title.</p>
          <div className="study-intro-actions">
            <button type="button" className="button button-primary" onClick={onRevision}>Start a practice quiz <ArrowRight size={16} /></button>
            <button type="button" className={`button button-outline${bookmarked ? " is-bookmarked" : ""}`} onClick={onBookmark} aria-pressed={bookmarked}><Bookmark size={16} fill={bookmarked ? "currentColor" : "none"} />{bookmarked ? "Saved" : "Save title"}</button>
          </div>
        </div>
      </div>

      <nav className="study-tabs" aria-label="Study centre sections">
        {studySections.map((item) => <button key={item.id} type="button" className={`study-tab${section === item.id ? " is-active" : ""}`} aria-current={section === item.id ? "page" : undefined} onClick={() => onSection(item.id)}>{item.label}</button>)}
      </nav>

      <StudySectionContent book={book} section={section} onRevision={onRevision} />
    </div>
  );
}

function StudySectionContent({ book, section, onRevision }: { book: Book; section: StudySection; onRevision: () => void }) {
  if (section === "themes") {
    return <StudyContent title="Look for ideas that connect" intro="These original practice lenses are prompts for your own reading, not claims about the demonstration title.">
      <div className="theme-practice-grid">
        <PracticeCard number="01" title="Voice & perspective" question="Whose point of view shapes what the reader knows?" />
        <PracticeCard number="02" title="Belonging & community" question="How do relationships shape the choices people make?" />
        <PracticeCard number="03" title="Change & consequence" question="What shifts, and what might have brought it about?" />
      </div>
    </StudyContent>;
  }

  if (section === "characters") {
    return <StudyContent title="Build a character map" intro="Use a character's choices and relationships as evidence. Add your own notes as you read.">
      <div className="character-map"><div><span>01</span><strong>Desire</strong><small>What do they want?</small></div><ArrowRight /><div><span>02</span><strong>Choice</strong><small>What do they decide?</small></div><ArrowRight /><div><span>03</span><strong>Change</strong><small>What shifts over time?</small></div></div>
      <div className="reflection-callout"><Lightbulb size={18} /><p><strong>Try this:</strong> Choose one moment where a character makes a decision. What does it reveal—and what might another reader notice differently?</p></div>
    </StudyContent>;
  }

  if (section === "plot") {
    return <StudyContent title="Trace the story's movement" intro="A plot map helps you explain how one moment leads to another without retelling every event.">
      <div className="plot-steps">{["Starting point", "Rising tension", "Turning point", "After-effect", "New understanding"].map((item, index) => <div className="plot-step" key={item}><span>{String(index + 1).padStart(2, "0")}</span><strong>{item}</strong><small>{["What feels settled?", "What starts to change?", "Which moment matters?", "What follows from it?", "What now looks different?"][index]}</small></div>)}</div>
      <p className="study-note">Choose moments from your own reading of <em>{book.title}</em> to complete this original organizer.</p>
    </StudyContent>;
  }

  if (section === "style") {
    return <StudyContent title="Notice how meaning is made" intro="A writer's choices shape pace, mood, and the reader's attention. Try noticing one choice at a time.">
      <div className="style-grid">
        <PracticeCard number="A" title="Word choice" question="Which words carry a strong feeling or association?" />
        <PracticeCard number="B" title="Imagery" question="What can you picture, hear, or sense—and why?" />
        <PracticeCard number="C" title="Dialogue & silence" question="What is said openly, and what is left unsaid?" />
        <PracticeCard number="D" title="Structure" question="How does the order or pace affect your response?" />
      </div>
    </StudyContent>;
  }

  if (section === "revision") {
    return <StudyContent title="Turn reading into a strong response" intro="Try a small, repeatable structure when you explain an idea.">
      <div className="response-formula"><span className="formula-letter">I</span><div><strong>Interpret</strong><small>State one clear idea in your own words.</small></div><ChevronRight /><span className="formula-letter">E</span><div><strong>Evidence</strong><small>Choose a relevant detail from your reading.</small></div><ChevronRight /><span className="formula-letter">E</span><div><strong>Explain</strong><small>Show how the detail supports your idea.</small></div></div>
      <div className="revision-cta"><div><span className="eyebrow">READY TO PRACTISE?</span><h3>Check your close-reading toolkit</h3></div><button className="button button-primary" type="button" onClick={onRevision}>Open revision room <ArrowRight size={16} /></button></div>
    </StudyContent>;
  }

  return <StudyContent title="Start with a curious question" intro="This demonstration centre gives you a simple way to organise your own observations as you read.">
    <div className="overview-grid">
      <div className="overview-main-card"><span className="overview-icon"><BookOpen size={19} /></span><p className="eyebrow">A SIMPLE READING ROUTINE</p><h3>Read. Notice. Connect. Explain.</h3><p>Choose a small moment that interests you. Notice a detail, connect it to a bigger idea, and explain what made you see it that way.</p><button type="button" className="text-action" onClick={() => onRevision()}>Try a practice quiz <ArrowRight size={15} /></button></div>
      <div className="overview-side-card"><span className="side-card-label">YOUR PRACTICE LENS</span><strong>{book.lens}</strong><span className="side-card-rule" /><span className="side-card-label">A QUESTION TO START</span><p>What did you notice on a second look that you missed the first time?</p></div>
    </div>
    <div className="study-principles"><span><Check size={15} /> Use your own reading notes</span><span><Check size={15} /> Support ideas with evidence</span><span><Check size={15} /> Leave room for another interpretation</span></div>
  </StudyContent>;
}

function StudyContent({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  return <section className="study-content"><div className="study-content-heading"><div><p className="eyebrow">STUDY NOTES · DEMO</p><h2>{title}</h2><p>{intro}</p></div><span className="study-content-mark"><BookOpen size={20} /></span></div>{children}</section>;
}

function PracticeCard({ number, title, question }: { number: string; title: string; question: string }) {
  return <article className="practice-card"><span className="practice-number">{number}</span><h3>{title}</h3><p>{question}</p><span className="practice-line" /></article>;
}

function RevisionScreen({ answers, submitted, score, allAnswered, onAnswer, onSubmit, onReset }: {
  answers: Record<number, number>;
  submitted: boolean;
  score: { correct: number; total: number; percent: number };
  allAnswered: boolean;
  onAnswer: (question: number, answer: number) => void;
  onSubmit: () => void;
  onReset: () => void;
}) {
  return (
    <div className="screen-stack">
      <section className="page-heading">
        <div><p className="eyebrow"><span className="eyebrow-line" /> SMALL STEPS, STRONG IDEAS</p><h1>Revision room<span className="title-period">.</span></h1><p className="welcome-copy">Try an original close-reading quiz. Each answer includes a short explanation.</p></div>
        <div className="quiz-progress-badge"><span><ListChecks size={18} /></span><strong>03</strong><small>practice questions</small></div>
      </section>

      <div className="demo-notice"><Lightbulb size={16} /><span><strong>Practice set.</strong> These questions are original demonstrations, not exam or textbook content.</span></div>

      {submitted && (
        <section className="quiz-result" aria-live="polite">
          <span className="result-icon"><Trophy size={21} /></span>
          <div><p className="eyebrow">YOUR PRACTICE RESULT</p><h2>{score.correct} out of {score.total} correct <span>· {score.percent}%</span></h2><p>Take a look at the explanations below, then try again whenever you like.</p></div>
          <button type="button" className="button button-outline" onClick={onReset}><Activity size={16} /> Try again</button>
        </section>
      )}

      <section className="quiz-list" aria-label="Close-reading practice questions">
        {quizQuestions.map((question, questionIndex) => (
          <article className="quiz-question-card" key={question.prompt}>
            <div className="question-topline"><span>QUESTION {String(questionIndex + 1).padStart(2, "0")}</span><span>{answers[questionIndex] === undefined ? "Not answered" : "Answer selected"}</span></div>
            <h2>{question.prompt}</h2>
            <div className="answer-list" role="group" aria-label={`Answer choices for question ${questionIndex + 1}`}>
              {question.options.map((option, optionIndex) => {
                const selected = answers[questionIndex] === optionIndex;
                const correct = submitted && question.answer === optionIndex;
                const incorrect = submitted && selected && !correct;
                return (
                  <button
                    type="button"
                    className={`answer-option${selected ? " is-selected" : ""}${correct ? " is-correct" : ""}${incorrect ? " is-incorrect" : ""}`}
                    key={option}
                    aria-pressed={selected}
                    disabled={submitted}
                    onClick={() => onAnswer(questionIndex, optionIndex)}
                  >
                    <span className="answer-letter">{String.fromCharCode(65 + optionIndex)}</span><span>{option}</span>{correct && <Check size={17} className="answer-check" />}
                  </button>
                );
              })}
            </div>
            {submitted && <div className={`answer-explanation${answers[questionIndex] === question.answer ? " is-positive" : ""}`}><Lightbulb size={16} /><p><strong>{answers[questionIndex] === question.answer ? "That's it." : "Keep this in mind."}</strong> {question.explanation}</p></div>}
          </article>
        ))}
      </section>

      {!submitted && <div className="quiz-submit-row"><span>{Object.keys(answers).length} of {quizQuestions.length} answers selected</span><button type="button" className="button button-primary" onClick={onSubmit} disabled={!allAnswered}>Check my answers <ArrowRight size={16} /></button></div>}
    </div>
  );
}

function ProgressScreen({ goTo }: { goTo: (screen: Screen) => void }) {
  return (
    <div className="screen-stack">
      <section className="page-heading">
        <div><p className="eyebrow"><span className="eyebrow-line" /> EVERY PAGE ADDS UP</p><h1>Your progress<span className="title-period">.</span></h1><p className="welcome-copy">A gentle snapshot of sample learning activity in this prototype.</p></div>
        <div className="progress-celebration"><span><Trophy size={19} /></span><strong>Keep going</strong><small>Small steps count.</small></div>
      </section>

      <div className="demo-notice"><Activity size={16} /><span><strong>Demonstration statistics.</strong> These sample numbers aren't linked to a real learner account.</span></div>

      <section className="progress-overview-grid">
        <article className="progress-total-card"><div><p className="eyebrow">SAMPLE LEARNING PATH</p><h2>You're building a thoughtful reading habit.</h2><p>Use your own notes and take each activity at your pace.</p></div><div className="progress-ring" aria-label="Sample learning progress 68 percent"><span><strong>68</strong><small>%</small></span></div></article>
        <StatCard label="Study sessions" value="12" detail="demo sessions" icon={<Clock3 size={18} />} tone="navy" />
        <StatCard label="Practice checks" value="08" detail="sample activities" icon={<Check size={18} />} tone="mint" />
        <StatCard label="Reading rhythm" value="3 days" detail="demonstration streak" icon={<Flame size={18} />} tone="gold" />
      </section>

      <div className="progress-details-grid">
        <section className="panel-card"><div className="section-heading-row"><div><p className="eyebrow">PRACTICE AREAS</p><h2>Skills in focus</h2></div><span className="sample-label">Sample</span></div><SkillProgress label="Close reading" value={76} color="gold" /><SkillProgress label="Theme & interpretation" value={62} color="blue" /><SkillProgress label="Evidence & explanation" value={54} color="green" /><SkillProgress label="Character thinking" value={71} color="plum" /></section>
        <section className="panel-card"><div className="section-heading-row"><div><p className="eyebrow">RECENT MILESTONES</p><h2>Little wins</h2></div><span className="milestone-icon"><Sparkles size={17} /></span></div><div className="milestone-list"><Milestone title="First reflection saved" detail="A sample reading moment" /><Milestone title="Three-day reading rhythm" detail="A steady start" /><Milestone title="Close-reading warm-up" detail="Practice complete" /></div><button type="button" className="text-action progress-action" onClick={() => goTo("revision")}>Practise a little more <ArrowRight size={15} /></button></section>
      </div>
    </div>
  );
}

function SkillProgress({ label, value, color }: { label: string; value: number; color: string }) {
  return <div className="skill-progress"><div><span>{label}</span><strong>{value}%</strong></div><div className="progress-track"><span className={`skill-fill skill-fill--${color}`} style={{ width: `${value}%` }} /></div></div>;
}

function Milestone({ title, detail }: { title: string; detail: string }) {
  return <div className="milestone-row"><span><Check size={14} /></span><div><strong>{title}</strong><small>{detail}</small></div><ChevronRight size={15} /></div>;
}

function SettingsScreen({ theme, setTheme, readerSize, setReaderSize, bookmarkCount }: {
  theme: "light" | "dark";
  setTheme: (theme: "light" | "dark") => void;
  readerSize: ReaderSize;
  setReaderSize: (size: ReaderSize) => void;
  bookmarkCount: number;
}) {
  return (
    <div className="screen-stack">
      <section className="page-heading"><div><p className="eyebrow"><span className="eyebrow-line" /> MAKE YOUR SPACE YOURS</p><h1>Settings<span className="title-period">.</span></h1><p className="welcome-copy">Choose the look and reading comfort that work for you.</p></div><div className="settings-illustration"><Settings size={24} /></div></section>

      <div className="settings-grid">
        <section className="settings-card"><div className="settings-card-heading"><span className="settings-icon"><Sun size={18} /></span><div><h2>Appearance</h2><p>Set a theme for your reading space.</p></div></div><div className="theme-options" role="group" aria-label="Choose theme">
          <button type="button" className={`theme-option${theme === "light" ? " is-selected" : ""}`} onClick={() => setTheme("light")} aria-pressed={theme === "light"}><span className="theme-preview theme-preview--light"><i /><i /><i /></span><span>Light</span>{theme === "light" && <Check size={16} />}</button>
          <button type="button" className={`theme-option${theme === "dark" ? " is-selected" : ""}`} onClick={() => setTheme("dark")} aria-pressed={theme === "dark"}><span className="theme-preview theme-preview--dark"><i /><i /><i /></span><span>Dark</span>{theme === "dark" && <Check size={16} />}</button>
        </div></section>

        <section className="settings-card"><div className="settings-card-heading"><span className="settings-icon settings-icon--gold"><BookOpen size={18} /></span><div><h2>Reading comfort</h2><p>Adjust the text size used in study notes.</p></div></div><div className="reading-size-options" role="group" aria-label="Choose study note text size">
          {([{ id: "compact", label: "Compact", sample: "Aa" }, { id: "comfortable", label: "Comfortable", sample: "Aa" }, { id: "spacious", label: "Spacious", sample: "Aa" }] as const).map((option) => <button key={option.id} type="button" className={`reading-size-option${readerSize === option.id ? " is-selected" : ""}`} onClick={() => setReaderSize(option.id)} aria-pressed={readerSize === option.id}><strong className={`size-sample size-sample--${option.id}`}>{option.sample}</strong><span>{option.label}</span></button>)}
        </div></section>

        <section className="settings-card settings-card-wide"><div className="settings-card-heading"><span className="settings-icon settings-icon--blue"><Bookmark size={18} /></span><div><h2>Saved titles</h2><p>Your bookmarks stay on this device in this demonstration.</p></div></div><div className="settings-summary-row"><span>{bookmarkCount} {bookmarkCount === 1 ? "title" : "titles"} saved</span><span className="local-only-pill"><Check size={13} /> Stored locally</span></div></section>
      </div>

      <div className="privacy-note"><span><GraduationCap size={19} /></span><p><strong>Prototype, not a student account.</strong> This experience doesn't ask for or collect real student information. Your theme, reading-size choice, and saved titles stay in this browser.</p></div>
    </div>
  );
}