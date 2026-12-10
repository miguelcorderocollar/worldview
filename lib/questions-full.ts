import fullJson from "./generated/questions-full.json";
import type { Question } from "./schema";

/** Full question records with every source, written by `pnpm bank`. Server only (question bank page). */
const full = fullJson as unknown as { generated: string; sample?: boolean; questions: Question[] };
export const fullQuestions = full.questions;
