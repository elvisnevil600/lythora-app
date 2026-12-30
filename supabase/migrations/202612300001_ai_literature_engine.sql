-- Lythora AI Literature Engine foundation
-- Apply after the existing student data foundation. Source text stays private;
-- learners can only read published chapter analysis and approved questions.

create table if not exists public.literature_books (
  id text primary key check (char_length(id) between 1 and 100),
  title text not null check (char_length(title) between 1 and 200),
  author text,
  language text not null default 'English',
  grade text,
  publication_status text not null default 'draft'
    check (publication_status in ('draft', 'processing', 'review', 'published', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.literature_chapters (
  id uuid primary key default gen_random_uuid(),
  book_id text not null references public.literature_books(id) on delete cascade,
  chapter_number integer not null check (chapter_number > 0),
  title text,
  source_storage_path text not null,
  source_checksum text,
  analysis_status text not null default 'pending'
    check (analysis_status in ('pending', 'processing', 'analysed', 'failed', 'needs_review')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (book_id, chapter_number)
);

create table if not exists public.chapter_analyses (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null unique references public.literature_chapters(id) on delete cascade,
  summary text not null,
  key_events jsonb not null default '[]'::jsonb,
  characters jsonb not null default '[]'::jsonb,
  themes jsonb not null default '[]'::jsonb,
  literary_techniques jsonb not null default '[]'::jsonb,
  vocabulary jsonb not null default '[]'::jsonb,
  discussion_prompts jsonb not null default '[]'::jsonb,
  model_name text,
  prompt_version text not null default 'v1',
  review_status text not null default 'pending'
    check (review_status in ('pending', 'approved', 'rejected')),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.literature_questions (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.literature_chapters(id) on delete cascade,
  question_type text not null
    check (question_type in ('recall', 'comprehension', 'application', 'analysis', 'evaluation')),
  difficulty text not null default 'developing'
    check (difficulty in ('foundation', 'developing', 'advanced')),
  prompt text not null,
  options jsonb not null default '[]'::jsonb,
  correct_answer text not null,
  explanation text not null,
  evidence_quote text not null,
  evidence_locator text not null,
  generation_version text not null default 'v1',
  review_status text not null default 'pending'
    check (review_status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.learner_chapter_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  chapter_id uuid not null references public.literature_chapters(id) on delete cascade,
  status text not null default 'started'
    check (status in ('started', 'studied', 'needs_revision', 'mastered')),
  latest_score integer check (latest_score is null or latest_score between 0 and 100),
  attempts integer not null default 0 check (attempts >= 0),
  last_studied_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, chapter_id)
);

create table if not exists public.question_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  question_id uuid not null references public.literature_questions(id) on delete cascade,
  submitted_answer text not null,
  is_correct boolean not null,
  answered_at timestamptz not null default now()
);

create index if not exists literature_chapters_book_idx
  on public.literature_chapters(book_id, chapter_number);
create index if not exists chapter_analyses_review_idx
  on public.chapter_analyses(review_status);
create index if not exists literature_questions_chapter_review_idx
  on public.literature_questions(chapter_id, review_status);
create index if not exists learner_chapter_progress_user_idx
  on public.learner_chapter_progress(user_id, updated_at desc);
create index if not exists question_attempts_user_answered_idx
  on public.question_attempts(user_id, answered_at desc);

alter table public.literature_books enable row level security;
alter table public.literature_chapters enable row level security;
alter table public.chapter_analyses enable row level security;
alter table public.literature_questions enable row level security;
alter table public.learner_chapter_progress enable row level security;
alter table public.question_attempts enable row level security;

drop policy if exists "Learners can read published books" on public.literature_books;
create policy "Learners can read published books"
  on public.literature_books for select to authenticated
  using (publication_status = 'published');

drop policy if exists "Learners can read chapters in published books" on public.literature_chapters;
create policy "Learners can read chapters in published books"
  on public.literature_chapters for select to authenticated
  using (
    exists (
      select 1 from public.literature_books b
      where b.id = book_id and b.publication_status = 'published'
    )
  );

drop policy if exists "Learners can read approved chapter analyses" on public.chapter_analyses;
create policy "Learners can read approved chapter analyses"
  on public.chapter_analyses for select to authenticated
  using (
    review_status = 'approved'
    and exists (
      select 1
      from public.literature_chapters c
      join public.literature_books b on b.id = c.book_id
      where c.id = chapter_id and b.publication_status = 'published'
    )
  );

drop policy if exists "Learners can read approved questions" on public.literature_questions;
create policy "Learners can read approved questions"
  on public.literature_questions for select to authenticated
  using (
    review_status = 'approved'
    and exists (
      select 1
      from public.literature_chapters c
      join public.literature_books b on b.id = c.book_id
      where c.id = chapter_id and b.publication_status = 'published'
    )
  );

drop policy if exists "Learners can manage their chapter progress" on public.learner_chapter_progress;
create policy "Learners can manage their chapter progress"
  on public.learner_chapter_progress for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Learners can manage their question attempts" on public.question_attempts;
create policy "Learners can manage their question attempts"
  on public.question_attempts for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- The AI processing service uses server-side credentials to access this private bucket.
-- No client storage policies are added, so learners cannot download source manuscripts.
insert into storage.buckets (id, name, public)
values ('literature-source', 'literature-source', false)
on conflict (id) do update set public = false;
