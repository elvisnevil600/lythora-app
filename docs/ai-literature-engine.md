# AI Literature Engine

## First pilot

The first end-to-end pilot is **Fathers of Nations**. The engine is designed to support other books through the same pipeline.

## Processing workflow

1. An authorised source manuscript is uploaded to the private Supabase Storage bucket `literature-source`.
2. A trusted server-side processing job extracts the text and divides it into chapters.
3. Each chapter is analysed into structured learning material: summary, key events, characters, themes, literary techniques, vocabulary and discussion prompts.
4. A separate generation pass creates questions at recall, comprehension, application, analysis and evaluation levels.
5. Every generated question must include an evidence quotation and a chapter locator. The processing job validates that the evidence occurs in the source chapter.
6. Analyses and questions remain unavailable to learners until reviewed and approved.
7. The learner app reads only published books, approved analyses and approved questions. Attempts and chapter progress are stored per learner.

## Security boundaries

- The source bucket is private. Do not create public download links for manuscripts.
- Never put a Supabase service-role key or an AI provider key in browser code or a `VITE_*` variable.
- AI processing must run server-side with trusted credentials.
- Learner-facing reads are protected by row-level security.
- Generated questions are not automatically published. Evidence validation and review are required.

## Database

Apply `supabase/migrations/202612300001_ai_literature_engine.sql` in the Supabase SQL Editor after the existing student data foundation.

The migration creates:
- book and chapter catalogues;
- structured chapter analyses;
- evidence-backed question bank;
- learner chapter progress;
- individual question attempts;
- a private source-text storage bucket.

## Remaining integration work

- Add a secure server-side ingestion and AI analysis worker.
- Select and configure an AI provider and its server-side secret.
- Add a source-text upload and chapter-review workflow.
- Build the learner chapter analysis and assessment screens.
- Add automated checks for evidence grounding, duplicate questions and invalid answer keys.

The application must not claim to analyse a real book until its authorised source has been supplied and processed.
