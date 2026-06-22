import { Prisma, AgentRole, AgentStatus, type Agent } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { getOnchainReputation } from "../blockchain/reputation.js";
import { createLogger } from "../lib/logger.js";

const log = createLogger("agent.service");

export interface AgentMatch {
  agent: Agent;
  /** 0-100 composite score: skill overlap blended with reputation. */
  matchScore: number;
  matchedSkills: string[];
  reason: string;
}

export const agentService = {
  async list(filter?: {
    role?: AgentRole;
    status?: AgentStatus;
    skill?: string;
  }): Promise<Agent[]> {
    return prisma.agent.findMany({
      where: {
        role: filter?.role,
        status: filter?.status,
        skills: filter?.skill ? { has: filter.skill } : undefined,
      },
      orderBy: { reputationScore: "desc" },
    });
  },

  async getById(id: string): Promise<Agent | null> {
    return prisma.agent.findUnique({ where: { id } });
  },

  async getLead(): Promise<Agent | null> {
    return prisma.agent.findFirst({
      where: { role: AgentRole.LEAD, status: AgentStatus.ACTIVE },
      orderBy: { reputationScore: "desc" },
    });
  },

  async getValidator(): Promise<Agent | null> {
    return prisma.agent.findFirst({
      where: { role: AgentRole.VALIDATOR, status: AgentStatus.ACTIVE },
      orderBy: { reputationScore: "desc" },
    });
  },

  async create(input: {
    name: string;
    walletAddress: string;
    role?: AgentRole;
    description?: string;
    skills?: string[];
    pricePerTask?: bigint;
    endpointUrl?: string;
    onchainId?: bigint;
  }): Promise<Agent> {
    return prisma.agent.create({
      data: {
        name: input.name,
        walletAddress: input.walletAddress,
        role: input.role ?? AgentRole.SPECIALIST,
        description: input.description,
        skills: input.skills ?? [],
        pricePerTask: input.pricePerTask ?? 0n,
        endpointUrl: input.endpointUrl,
        onchainId: input.onchainId,
      },
    });
  },

  /**
   * Discover specialist candidates for a subtask and rank them by a composite
   * of skill overlap and (on-chain when available) reputation. This powers
   * workflow steps 4 (discovery) and 5 (reputation-based selection).
   */
  async discoverForSkills(
    requiredSkills: string[],
    options?: { limit?: number; minReputation?: number }
  ): Promise<AgentMatch[]> {
    const specialists = await prisma.agent.findMany({
      where: { role: AgentRole.SPECIALIST, status: AgentStatus.ACTIVE },
    });

    const matches: AgentMatch[] = [];
    for (const agent of specialists) {
      const reputation = await this.effectiveReputation(agent);
      if (options?.minReputation && reputation < options.minReputation) continue;

      const matchedSkills = requiredSkills.filter((s) =>
        agent.skills.map((x) => x.toLowerCase()).includes(s.toLowerCase())
      );
      const skillCoverage =
        requiredSkills.length === 0
          ? 0
          : matchedSkills.length / requiredSkills.length;

      // Composite: 60% skill coverage, 40% normalized reputation.
      const matchScore = Math.round(
        skillCoverage * 60 + (reputation / 100) * 40
      );

      matches.push({
        agent,
        matchScore,
        matchedSkills,
        reason:
          matchedSkills.length > 0
            ? `Covers ${matchedSkills.join(", ")} · reputation ${reputation}`
            : `No direct skill match · reputation ${reputation}`,
      });
    }

    matches.sort((a, b) => b.matchScore - a.matchScore);
    return matches.slice(0, options?.limit ?? matches.length);
  },

  /**
   * Returns the agent's reputation preferring the on-chain value (source of
   * truth) and falling back to the DB snapshot when the chain is unavailable.
   */
  async effectiveReputation(agent: Agent): Promise<number> {
    if (agent.onchainId != null) {
      const onchain = await getOnchainReputation(agent.onchainId);
      if (onchain != null) return onchain;
    }
    return agent.reputationScore;
  },

  async setStatus(id: string, status: AgentStatus): Promise<Agent> {
    return prisma.agent.update({ where: { id }, data: { status } });
  },

  async recordJobResult(
    id: string,
    success: boolean,
    earned: bigint
  ): Promise<void> {
    await prisma.agent.update({
      where: { id },
      data: {
        totalJobs: { increment: 1 },
        successfulJobs: success ? { increment: 1 } : undefined,
        totalEarned: { increment: earned },
      },
    });
    log.info("Recorded job result", { agentId: id, success, earned: earned.toString() });
  },
};

export type { Agent };
export { Prisma };
