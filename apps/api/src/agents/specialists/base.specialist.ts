import type { Agent } from "@prisma/client";
import { generateText } from "../../gemini/client.js";
import {
  buildSpecialistSystemPrompt,
  buildSpecialistTaskPrompt,
} from "../prompts/specialist.prompt.js";
import { RESEARCH_GUIDANCE, RESEARCH_SKILLS } from "./research.specialist.js";
import { CODE_GUIDANCE, CODE_SKILLS } from "./code.specialist.js";
import {
  WRITER_GUIDANCE,
  WRITER_SKILLS,
  DESIGN_GUIDANCE,
  DESIGN_SKILLS,
} from "./writer.specialist.js";
import type { SpecialistResult } from "../../types/index.js";

/**
 * Selects domain guidance for an agent based on the overlap between its skills
 * and each domain's skill set. Falls back to a generic guidance string.
 */
function domainGuidanceFor(agent: Agent): string {
  const skills = agent.skills.map((s) => s.toLowerCase());
  const overlap = (domain: string[]) =>
    domain.filter((d) => skills.includes(d)).length;

  const ranked: { guidance: string; score: number }[] = [
    { guidance: RESEARCH_GUIDANCE, score: overlap(RESEARCH_SKILLS) },
    { guidance: CODE_GUIDANCE, score: overlap(CODE_SKILLS) },
    { guidance: WRITER_GUIDANCE, score: overlap(WRITER_SKILLS) },
    { guidance: DESIGN_GUIDANCE, score: overlap(DESIGN_SKILLS) },
  ].sort((a, b) => b.score - a.score);

  const top = ranked[0];
  if (!top || top.score === 0) {
    return "You are a generalist specialist. Deliver complete, high-quality work tailored to the subtask.";
  }
  return top.guidance;
}

/**
 * Runs a specialist agent on a subtask using Gemini. Returns the produced
 * deliverable. This is the unit of work behind workflow step 6 (execution).
 */
export async function runSpecialist(params: {
  agent: Agent;
  subtaskTitle: string;
  subtaskDescription: string;
  dependencies: { title: string; output: string }[];
  originalTask: string;
}): Promise<SpecialistResult> {
  const system = buildSpecialistSystemPrompt(
    params.agent,
    domainGuidanceFor(params.agent)
  );
  const prompt = buildSpecialistTaskPrompt({
    subtaskTitle: params.subtaskTitle,
    subtaskDescription: params.subtaskDescription,
    dependencies: params.dependencies,
    originalTask: params.originalTask,
  });

  const { text, tokensUsed } = await generateText({
    system,
    prompt,
    temperature: 0.6,
  });

  return { output: text.trim(), tokensUsed };
}
