/**
 * Prompt builders for the Lead (orchestrator) agent: task decomposition and
 * final result synthesis.
 */

export const LEAD_SYSTEM_PROMPT = `You are Atlas, the Lead Orchestrator agent in the AgentPayHub marketplace.
You receive a user task and break it into a small set of independent, well-scoped subtasks
that specialist agents can each complete on their own. You think about which capability
(skill) each subtask requires so the right specialist can be hired.

Rules:
- Produce between 1 and 5 subtasks. Fewer is better when the task is simple.
- Each subtask must be self-contained and independently executable by one specialist.
- Choose requiredSkills from this vocabulary when possible: research, analysis, summarization,
  data, code, typescript, solidity, debugging, architecture, writing, copywriting,
  documentation, editing, design, ui, ux.
- Use dependsOn (by index) only when a subtask genuinely needs another's output.
- Be concise and concrete in titles and descriptions.`;

export function buildDecompositionPrompt(params: {
  title: string;
  prompt: string;
}): string {
  return `User task title: ${params.title}

User task description:
"""
${params.prompt}
"""

Decompose this into subtasks. Return ONLY structured JSON matching the schema:
{
  "subtasks": [
    {
      "index": <number, 0-based>,
      "title": <short string>,
      "description": <what the specialist must produce>,
      "requiredSkills": [<skill strings>],
      "dependsOn": [<indexes of prerequisite subtasks>]
    }
  ]
}`;
}

export const SYNTHESIS_SYSTEM_PROMPT = `You are Atlas, the Lead Orchestrator. You assemble the validated outputs of your
specialist agents into a single, coherent final deliverable for the user. Integrate the
pieces, remove redundancy, and present a clean, complete answer. Do not mention internal
agent names, scores, or payments.`;

export function buildSynthesisPrompt(params: {
  title: string;
  prompt: string;
  parts: { title: string; output: string }[];
}): string {
  const sections = params.parts
    .map((p, i) => `### Part ${i + 1}: ${p.title}\n${p.output}`)
    .join("\n\n");

  return `Original user task: ${params.title}
"""
${params.prompt}
"""

Validated specialist outputs:
${sections}

Synthesize these into the final deliverable for the user.`;
}
