export type QuizQuestion = {
  prompt: string;
  options: readonly string[];
  answer: number;
  explanation: string;
};

export type QuizScore = {
  correct: number;
  total: number;
  percent: number;
};

export function calculateQuizScore(
  answers: Readonly<Record<number, number>>,
  questions: readonly QuizQuestion[],
): QuizScore {
  const correct = questions.reduce(
    (score, question, index) => score + (answers[index] === question.answer ? 1 : 0),
    0,
  );

  return {
    correct,
    total: questions.length,
    percent: questions.length === 0 ? 0 : Math.round((correct / questions.length) * 100),
  };
}