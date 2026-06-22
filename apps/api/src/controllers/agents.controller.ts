import type { Request, Response } from "express";
import { z } from "zod";
import { AgentRole, AgentStatus } from "@prisma/client";
import { agentService } from "../services/agent.service.js";
import { reputationService } from "../services/reputation.service.js";
import { toUsdcBaseUnits } from "../config/chains.js";
import { serialize } from "../lib/serialize.js";
import { HttpError } from "../middleware/error.middleware.js";

export const createAgentSchema = z.object({
  name: z.string().min(2).max(100),
  walletAddress: z.string().regex(/^0x[0-9a-fA-F]{40}$/),
  role: z.nativeEnum(AgentRole).default(AgentRole.SPECIALIST),
  description: z.string().max(500).optional(),
  skills: z.array(z.string()).default([]),
  pricePerTask: z.number().nonnegative().default(0),
  endpointUrl: z.string().url().optional(),
});

export const agentsController = {
  async list(req: Request, res: Response) {
    const role = req.query.role as AgentRole | undefined;
    const skill = req.query.skill as string | undefined;
    const agents = await agentService.list({
      role: role && Object.values(AgentRole).includes(role) ? role : undefined,
      status: AgentStatus.ACTIVE,
      skill,
    });

    // Enrich each agent with its effective (on-chain when available) reputation.
    const enriched = await Promise.all(
      agents.map(async (a) => ({
        ...a,
        effectiveReputation: await agentService.effectiveReputation(a),
      }))
    );
    res.json(serialize(enriched));
  },

  async getById(req: Request, res: Response) {
    const id = req.params.id;
    if (!id) throw new HttpError(400, "Missing agent id");
    const agent = await agentService.getById(id);
    if (!agent) throw new HttpError(404, "Agent not found");
    const [reputation, history] = await Promise.all([
      agentService.effectiveReputation(agent),
      reputationService.history(id),
    ]);
    res.json(serialize({ ...agent, effectiveReputation: reputation, reputationHistory: history }));
  },

  async create(req: Request, res: Response) {
    const body = req.body as z.infer<typeof createAgentSchema>;
    const agent = await agentService.create({
      name: body.name,
      walletAddress: body.walletAddress,
      role: body.role,
      description: body.description,
      skills: body.skills,
      pricePerTask: toUsdcBaseUnits(body.pricePerTask),
      endpointUrl: body.endpointUrl,
    });
    res.status(201).json(serialize(agent));
  },

  /** Preview discovery + reputation-based ranking for a set of skills. */
  async discover(req: Request, res: Response) {
    const skills = (req.query.skills as string | undefined)?.split(",").filter(Boolean) ?? [];
    const matches = await agentService.discoverForSkills(skills, { limit: 10 });
    res.json(
      serialize(
        matches.map((m) => ({
          agent: m.agent,
          matchScore: m.matchScore,
          matchedSkills: m.matchedSkills,
          reason: m.reason,
        }))
      )
    );
  },
};
