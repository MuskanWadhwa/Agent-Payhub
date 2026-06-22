import { expect } from "chai";
import { ethers } from "hardhat";
import {
  AgentRegistry,
  ValidationRegistry,
} from "../typechain-types";

const ROLE = { LEAD: 0, SPECIALIST: 1, VALIDATOR: 2 } as const;
const VERDICT = { FAIL: 0, PARTIAL: 1, PASS: 2 } as const;

describe("ValidationRegistry", () => {
  let agentRegistry: AgentRegistry;
  let validation: ValidationRegistry;
  let owner: any;
  let validatorAcct: any;
  let stranger: any;
  let agentWallet: any;

  beforeEach(async () => {
    [owner, validatorAcct, stranger, agentWallet] = await ethers.getSigners();

    const AR = await ethers.getContractFactory("AgentRegistry");
    agentRegistry = (await AR.deploy()) as unknown as AgentRegistry;
    await agentRegistry.waitForDeployment();

    const VR = await ethers.getContractFactory("ValidationRegistry");
    validation = (await VR.deploy(
      await agentRegistry.getAddress()
    )) as unknown as ValidationRegistry;
    await validation.waitForDeployment();

    await agentRegistry.registerAgent(
      agentWallet.address,
      ROLE.SPECIALIST,
      "Forge",
      "uri",
      ["code"]
    );
  });

  it("records a validation attestation", async () => {
    const taskRef = ethers.id("task-1");
    const dataHash = ethers.keccak256(ethers.toUtf8Bytes("the output"));
    await validation.recordValidation(1, 2, 98, VERDICT.PASS, taskRef, dataHash);

    expect(await validation.totalValidations()).to.equal(1n);
    expect(await validation.validationCount(1)).to.equal(1n);

    const v = await validation.getValidation(1);
    expect(v.subjectAgentId).to.equal(1n);
    expect(v.score).to.equal(98n);
    expect(v.verdict).to.equal(BigInt(VERDICT.PASS));
    expect(v.dataHash).to.equal(dataHash);
  });

  it("verifies output data against the recorded hash", async () => {
    const data = ethers.toUtf8Bytes("specialist output artifact");
    const dataHash = ethers.keccak256(data);
    await validation.recordValidation(
      1,
      2,
      90,
      VERDICT.PASS,
      ethers.id("t"),
      dataHash
    );
    expect(await validation.verifyData(1, data)).to.equal(true);
    expect(
      await validation.verifyData(1, ethers.toUtf8Bytes("tampered"))
    ).to.equal(false);
  });

  it("lists validations for an agent", async () => {
    await validation.recordValidation(1, 2, 80, VERDICT.PASS, ethers.id("a"), ethers.id("d1"));
    await validation.recordValidation(1, 2, 40, VERDICT.FAIL, ethers.id("b"), ethers.id("d2"));
    const ids = await validation.getValidationsForAgent(1);
    expect(ids.map((x) => Number(x))).to.deep.equal([1, 2]);
  });

  it("rejects unauthorized validators", async () => {
    await expect(
      validation
        .connect(stranger)
        .recordValidation(1, 2, 80, VERDICT.PASS, ethers.id("x"), ethers.id("d"))
    ).to.be.revertedWithCustomError(validation, "NotAuthorized");
  });

  it("owner can authorize a validator", async () => {
    await validation.setAuthorizedValidator(validatorAcct.address, true);
    await validation
      .connect(validatorAcct)
      .recordValidation(1, 2, 100, VERDICT.PASS, ethers.id("y"), ethers.id("d"));
    expect(await validation.totalValidations()).to.equal(1n);
  });

  it("reverts on invalid score", async () => {
    await expect(
      validation.recordValidation(1, 2, 101, VERDICT.PASS, ethers.id("z"), ethers.id("d"))
    ).to.be.revertedWithCustomError(validation, "InvalidScore");
  });

  it("reverts for an unknown subject agent", async () => {
    await expect(
      validation.recordValidation(999, 2, 80, VERDICT.PASS, ethers.id("z"), ethers.id("d"))
    ).to.be.revertedWithCustomError(agentRegistry, "AgentNotFound");
  });
});
