import { expect } from "chai";
import { ethers } from "hardhat";
import {
  AgentRegistry,
  ReputationRegistry,
} from "../typechain-types";

const ROLE = { LEAD: 0, SPECIALIST: 1, VALIDATOR: 2 } as const;
const VERDICT = { FAIL: 0, PARTIAL: 1, PASS: 2 } as const;

describe("ReputationRegistry", () => {
  let agentRegistry: AgentRegistry;
  let reputation: ReputationRegistry;
  let owner: any;
  let client: any;
  let stranger: any;
  let agentWallet: any;

  beforeEach(async () => {
    [owner, client, stranger, agentWallet] = await ethers.getSigners();

    const AR = await ethers.getContractFactory("AgentRegistry");
    agentRegistry = (await AR.deploy()) as unknown as AgentRegistry;
    await agentRegistry.waitForDeployment();

    const RR = await ethers.getContractFactory("ReputationRegistry");
    reputation = (await RR.deploy(
      await agentRegistry.getAddress()
    )) as unknown as ReputationRegistry;
    await reputation.waitForDeployment();

    await agentRegistry.registerAgent(
      agentWallet.address,
      ROLE.SPECIALIST,
      "Sage",
      "uri",
      ["research"]
    );
  });

  it("computes mean reputation across feedback", async () => {
    const ref = ethers.id("task-1");
    await reputation.submitFeedback(1, 80, VERDICT.PASS, ref);
    expect(await reputation.getReputation(1)).to.equal(80n);

    await reputation.submitFeedback(1, 60, VERDICT.PASS, ref);
    expect(await reputation.getReputation(1)).to.equal(70n);
  });

  it("tracks success rate in bps", async () => {
    const ref = ethers.id("task");
    await reputation.submitFeedback(1, 90, VERDICT.PASS, ref);
    await reputation.submitFeedback(1, 40, VERDICT.FAIL, ref);
    const data = await reputation.getReputationData(1);
    expect(data.feedbackCount).to.equal(2n);
    expect(data.successCount).to.equal(1n);
    expect(data.successRateBps).to.equal(5000n); // 50%
  });

  it("rejects feedback from unauthorized clients", async () => {
    await expect(
      reputation
        .connect(stranger)
        .submitFeedback(1, 80, VERDICT.PASS, ethers.id("x"))
    ).to.be.revertedWithCustomError(reputation, "NotAuthorized");
  });

  it("owner can authorize a new client", async () => {
    await reputation.setAuthorizedClient(client.address, true);
    await reputation
      .connect(client)
      .submitFeedback(1, 100, VERDICT.PASS, ethers.id("y"));
    expect(await reputation.getReputation(1)).to.equal(100n);
  });

  it("reverts on invalid score", async () => {
    await expect(
      reputation.submitFeedback(1, 101, VERDICT.PASS, ethers.id("z"))
    ).to.be.revertedWithCustomError(reputation, "InvalidScore");
  });

  it("reverts feedback for unknown agent", async () => {
    await expect(
      reputation.submitFeedback(999, 80, VERDICT.PASS, ethers.id("z"))
    ).to.be.revertedWithCustomError(agentRegistry, "AgentNotFound");
  });

  it("stores feedback history", async () => {
    await reputation.submitFeedback(1, 75, VERDICT.PARTIAL, ethers.id("h"));
    expect(await reputation.getFeedbackCount(1)).to.equal(1n);
    const fb = await reputation.getFeedback(1, 0);
    expect(fb.score).to.equal(75n);
    expect(fb.verdict).to.equal(BigInt(VERDICT.PARTIAL));
  });
});
