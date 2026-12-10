import bankJson from "./generated/bank.json";
import type { ClientQuestion } from "./schema";

/**
 * The client bank written by `pnpm bank` (scripts/validate.mts). Imported on
 * the server only; the test page passes the questions to the runner.
 */
const bank = bankJson as unknown as { generated: string; sample?: boolean; questions: ClientQuestion[] };

export const questions = bank.questions;
export const isSampleBank = Boolean(bank.sample);
export const bankGenerated = bank.generated;
