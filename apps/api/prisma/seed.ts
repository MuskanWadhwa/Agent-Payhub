// AgentPayHub — Prisma seed
// Seeds the registry with a Lead agent, a Validator, and Specialist agents.
// Run: npx prisma db seed

import { PrismaClient, AgentRole, AgentStatus } from "@prisma/client";

const prisma = new PrismaClient();

// USDC has 6 decimals on Avalanche Fuji. Prices below are in base units.
const USDC = (whole: number) => BigInt(Math.round(whole * 1_000_000));

// Placeholder Fuji wallets — replace payout addresses with funded test wallets.
const AGENTS = [
  {
    name: "Atlas (Lead Orchestrator)",
    role: AgentRole.LEAD,
    walletAddress: "0x1000000000000000000000000000000000000001",
    description:
      "Lead agent. Decomposes tasks, discovers specialists, selects by ERC-8004 reputation, and orchestrates payments.",
    skills: ["planning", "decomposition", "orchestration", "routing"],
    pricePerTask: USDC(0),
    reputationScore: 100,
    onchainId: BigInt(1),
  },
  {
    name: "Verit (Validation Agent)",
    role: AgentRole.VALIDATOR,
    walletAddress: "0x2000000000000000000000000000000000000002",
    description:
      "Validation agent. Scores specialist output against acceptance criteria and gates x402 payments.",
    skills: ["validation", "qa", "scoring", "review"],
    pricePerTask: USDC(0),
    reputationScore: 100,
    onchainId: BigInt(2),
  },
  {
    name: "Sage (Research Specialist)",
    role: AgentRole.SPECIALIST,
    walletAddress: "0x3000000000000000000000000000000000000003",
    description: "Research, fact-finding, summarization and analysis.",
    skills: ["research", "analysis", "summarization", "data"],
    pricePerTask: USDC(0.25),
    reputationScore: 72,
    onchainId: BigInt(3),
  },
  {
    name: "Forge (Code Specialist)",
    role: AgentRole.SPECIALIST,
    walletAddress: "0x4000000000000000000000000000000000000004",
    description: "Code generation, refactoring, debugging and technical design.",
    skills: ["code", "typescript", "solidity", "debugging", "architecture"],
    pricePerTask: USDC(0.5),
    reputationScore: 80,
    onchainId: BigInt(4),
  },
  {
    name: "Quill (Writing Specialist)",
    role: AgentRole.SPECIALIST,
    walletAddress: "0x5000000000000000000000000000000000000005",
    description: "Long-form writing, copy, documentation and content editing.",
    skills: ["writing", "copywriting", "documentation", "editing"],
    pricePerTask: USDC(0.2),
    reputationScore: 65,
    onchainId: BigInt(5),
  },
  {
    name: "Pixel (Design Specialist)",
    role: AgentRole.SPECIALIST,
    walletAddress: "0x6000000000000000000000000000000000000006",
    description: "UX/UI specs, design systems, and structured layout planning.",
    skills: ["design", "ui", "ux", "branding"],
    pricePerTask: USDC(0.3),
    reputationScore: 58,
    onchainId: BigInt(6),
  },
];

async function main() {
  console.log("Seeding AgentPayHub registry...");

  for (const agent of AGENTS) {
    const record = await prisma.agent.upsert({
      where: { walletAddress: agent.walletAddress },
      update: {
        name: agent.name,
        role: agent.role,
        status: AgentStatus.ACTIVE,
        description: agent.description,
        skills: agent.skills,
        pricePerTask: agent.pricePerTask,
        reputationScore: agent.reputationScore,
        onchainId: agent.onchainId,
      },
      create: {
        name: agent.name,
        role: agent.role,
        status: AgentStatus.ACTIVE,
        description: agent.description,
        skills: agent.skills,
        pricePerTask: agent.pricePerTask,
        reputationScore: agent.reputationScore,
        onchainId: agent.onchainId,
        walletAddress: agent.walletAddress,
      },
    });
    console.log(`  ✓ ${record.role.padEnd(10)} ${record.name}`);
  }

  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
