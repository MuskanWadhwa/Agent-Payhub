import { expect } from "chai";
import { ethers } from "hardhat";
import { AgentRegistry } from "../typechain-types";

const ROLE = { LEAD: 0, SPECIALIST: 1, VALIDATOR: 2 } as const;

describe("AgentRegistry", () => {
  let registry: AgentRegistry;
  let owner: any;
  let other: any;
  let wallet1: any;
  let wallet2: any;

  beforeEach(async () => {
    [owner, other, wallet1, wallet2] = await ethers.getSigners();
    const Factory = await ethers.getContractFactory("AgentRegistry");
    registry = (await Factory.deploy()) as unknown as AgentRegistry;
    await registry.waitForDeployment();
  });

  it("registers an agent and assigns incrementing ids", async () => {
    await registry.registerAgent(
      wallet1.address,
      ROLE.SPECIALIST,
      "Sage",
      "ipfs://sage",
      ["research", "analysis"]
    );
    expect(await registry.agentIdByWallet(wallet1.address)).to.equal(1n);

    await registry.registerAgent(
      wallet2.address,
      ROLE.VALIDATOR,
      "Verit",
      "ipfs://verit",
      ["validation"]
    );
    expect(await registry.agentIdByWallet(wallet2.address)).to.equal(2n);
    expect(await registry.totalAgents()).to.equal(2n);
  });

  it("stores agent data and skills", async () => {
    await registry.registerAgent(
      wallet1.address,
      ROLE.SPECIALIST,
      "Forge",
      "ipfs://forge",
      ["code", "solidity"]
    );
    const agent = await registry.getAgent(1);
    expect(agent.name).to.equal("Forge");
    expect(agent.wallet).to.equal(wallet1.address);
    expect(agent.role).to.equal(BigInt(ROLE.SPECIALIST));
    expect(agent.active).to.equal(true);

    const skills = await registry.getSkills(1);
    expect(skills).to.deep.equal(["code", "solidity"]);
  });

  it("reverts on duplicate wallet registration", async () => {
    await registry.registerAgent(
      wallet1.address,
      ROLE.SPECIALIST,
      "A",
      "uri",
      []
    );
    await expect(
      registry.registerAgent(wallet1.address, ROLE.SPECIALIST, "B", "uri", [])
    ).to.be.revertedWithCustomError(registry, "WalletAlreadyRegistered");
  });

  it("only owner can update metadata and skills", async () => {
    await registry.registerAgent(
      wallet1.address,
      ROLE.SPECIALIST,
      "A",
      "uri",
      []
    );
    await expect(
      registry.connect(other).updateMetadata(1, "ipfs://new")
    ).to.be.revertedWithCustomError(registry, "NotAgentOwner");

    await registry.updateSkills(1, ["x", "y"]);
    expect(await registry.getSkills(1)).to.deep.equal(["x", "y"]);
  });

  it("toggles active status", async () => {
    await registry.registerAgent(
      wallet1.address,
      ROLE.SPECIALIST,
      "A",
      "uri",
      []
    );
    expect(await registry.isActive(1)).to.equal(true);
    await registry.setActive(1, false);
    expect(await registry.isActive(1)).to.equal(false);
  });

  it("changes wallet and updates reverse lookup", async () => {
    await registry.registerAgent(
      wallet1.address,
      ROLE.SPECIALIST,
      "A",
      "uri",
      []
    );
    await registry.changeWallet(1, wallet2.address);
    expect(await registry.agentIdByWallet(wallet2.address)).to.equal(1n);
    expect(await registry.agentIdByWallet(wallet1.address)).to.equal(0n);
  });

  it("reverts getAgent for unknown id", async () => {
    await expect(registry.getAgent(99)).to.be.revertedWithCustomError(
      registry,
      "AgentNotFound"
    );
  });
});
