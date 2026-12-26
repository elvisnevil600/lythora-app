import { describe, expect, it } from "vitest";
import { calculateQuizScore, type QuizQuestion } from "../lib/literature";

const questions: QuizQuestion[] = [
  {
    prompt: "Question one",
    options: ["A", "B"],
    answer: 0,
    explanation: "A is correct.",
  },
  {
    prompt: "Question two",
    options: ["A", "B"],
    answer: 1,
    explanation: "B is correct.",
  },
  {
    prompt: "Question three",
    options: ["A", "B"],
    answer: 0,
    explanation: "A is correct.",
  },
];

describe("calculateQuizScore", () => {
  it("counts correct answers, treats unanswered items as incorrect, and returns a percentage", () => {
    expect(calculateQuizScore({ 0: 0, 1: 0 }, questions)).toEqual({
      correct: 1,
      total: 3,
      percent: 33,
    });
  });
});