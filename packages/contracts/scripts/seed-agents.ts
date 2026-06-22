import { ethers, network } from "hardhat";
import * as fs from "fs";
import * as path from "path";

/**
 * Registers the seed agents on-chain in AgentRegistry and gives them an initial
 * reputation feedback so the lead agent has data to rank against.
 * Run after deploy.ts: npm run seed:fuji
 */

const ROLE = { LEAD: 0, SPECIALIST: 1, VALIDATOR: 2 } as const;
const VERDICT = { FAIL: 0, PARTIAL: 1, PASS: 2 } as const;

const AGENTS = [
  {
    wallet: "0x1000000000000000000000000000000000000001",
    role: ROLE.LEAD,
    name: "Atlas (Lead Orchestrator)",
    metadataURI: "ipfs://agentpayhub/atlas.json",
    skills: ["planning", "decomposition", "orchestration", "routing"],
    seedScore: 100,
  },
  {
    wallet: "0x2000000000000000000000000000000000000002",
    role: ROLE.VALIDATOR,
    name: "Verit (Validation Agent)",
    metadataURI: "ipfs://agentpayhub/verit.json",
    skills: ["validation", "qa", "scoring", "review"],
    seedScore: 100,
  },
  {
    wallet: "0x3000000000000000000000000000000000000003",
    role: ROLE.SPECIALIST,
    name: "Sage (Research Specialist)",
    metadataURI: "ipfs://agentpayhub/sage.json",
    skills: ["research", "analysis", "summarization", "data"],
    seedScore: 72,
  },
  {
    wallet: "0x4000000000000000000000000000000000000004",
    role: ROLE.SPECIALIST,
    name: "Forge (Code Specialist)",
    metadataURI: "ipfs://agentpayhub/forge.json",
    skills: ["code", "typescript", "solidity", "debugging", "architecture"],
    seedScore: 80,
  },
  {
    wallet: "0x5000000000000000000000000000000000000005",
    role: ROLE.SPECIALIST,
    name: "Quill (Writing Specialist)",
    metadataURI: "ipfs://agentpayhub/quill.json",
    skills: ["writing", "copywriting", "documentation", "editing"],
    seedScore: 65,
  },
  {
    wallet: "0x6000000000000000000000000000000000000006",
    role: ROLE.SPECIALIST,
    name: "Pixel (Design Specialist)",
    metadataURI: "ipfs://agentpayhub/pixel.json",
    skills: ["design", "ui", "ux", "branding"],
    seedScore: 58,
  },
];

async function main() {
  const deploymentPath = path.join(
    __dirname,
    "..",
    "deployments",
    `${network.name}.json`
  );
  if (!fs.existsSync(deploymentPath)) {
    throw new Error(`Run deploy first. Missing ${deploymentPath}`);
  }
  const deployment = JSON.parse(fs.readFileSync(deploymentPath, "utf8"));

  const agentRegistry = await ethers.getContractAt(
    "AgentRegistry",
    deployment.contracts.AgentRegistry
  );
  const reputationRegistry = await ethers.getContractAt(
    "ReputationRegistry",
    deployment.contracts.ReputationRegistry
  );

  for (const a of AGENTS) {
    const existing = await agentRegistry.agentIdByWallet(a.wallet);
    let agentId = existing;

    if (existing === 0n) {
      const tx = await agentRegistry.registerAgent(
        a.wallet,
        a.role,
        a.name,
        a.metadataURI,
        a.skills
      );
      const receipt = await tx.wait();
      agentId = await agentRegistry.agentIdByWallet(a.wallet);
      console.log(`Registered #${agentId} ${a.name} (tx ${receipt?.hash})`);
    } else {
      console.log(`Already registered #${agentId} ${a.name}`);
    }

    // Seed reputation feedback
    const taskRef = ethers.id(`seed:${a.name}`);
    const tx2 = await reputationRegistry.submitFeedback(
      agentId,
      a.seedScore,
      VERDICT.PASS,
      taskRef
    );
    await tx2.wait();
    const rep = await reputationRegistry.getReputation(agentId);
    console.log(`  reputation = ${rep}`);
  }

  console.log("\nOn-chain seed complete.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
