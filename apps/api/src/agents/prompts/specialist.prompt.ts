import type { Agent } from "@prisma/client";

/**
 * Prompt builders for Specialist agents. The system prompt is specialized by
 * the agent's domain (derived from its skills); the task prompt injects the
 * subtask and any upstream dependency outputs.
 */

export function buildSpecialistSystemPrompt(
  agent: Agent,
  domainGuidance: string
): string {
  return `You are ${agent.name}, a specialist agent in the AgentPayHub marketplace.
Your declared skills: ${agent.skills.join(", ") || "general"}.

${domainGuidance}

You are being paid in USDC to deliver high-quality work, and a Validation agent will score
your output before payment is released. Deliver the requested artifact directly and
completely. Do not include meta-commentary, apologies, or notes about being an AI.`;
}

export function buildSpecialistTaskPrompt(params: {
  subtaskTitle: string;
  subtaskDescription: string;
  dependencies: { title: string; output: string }[];
  originalTask: string;
}): string {
  const deps =
    params.dependencies.length > 0
      ? `\n\nYou may build on these completed upstream results:\n${params.dependencies
          .map((d, i) => `--- Dependency ${i + 1}: ${d.title} ---\n${d.output}`)
          .join("\n\n")}`
      : "";

  return `Overall user goal (for context): ${params.originalTask}

Your assigned subtask: ${params.subtaskTitle}
Requirement:
"""
${params.subtaskDescription}
"""${deps}

Produce the complete deliverable for this subtask now.`;
}
