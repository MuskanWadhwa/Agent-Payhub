import { expect } from "chai";
import { ethers } from "hardhat";
import { MockUSDC, PaymentEscrow } from "../typechain-types";

const USDC = (n: number) => BigInt(Math.round(n * 1_000_000));

describe("PaymentEscrow", () => {
  let usdc: MockUSDC;
  let escrow: PaymentEscrow;
  let owner: any;
  let payer: any;
  let agent: any;
  let settler: any;

  const id = ethers.id("subtask-1");

  beforeEach(async () => {
    [owner, payer, agent, settler] = await ethers.getSigners();

    const Mock = await ethers.getContractFactory("MockUSDC");
    usdc = (await Mock.deploy()) as unknown as MockUSDC;
    await usdc.waitForDeployment();

    const Escrow = await ethers.getContractFactory("PaymentEscrow");
    escrow = (await Escrow.deploy(
      await usdc.getAddress()
    )) as unknown as PaymentEscrow;
    await escrow.waitForDeployment();

    await usdc.mint(payer.address, USDC(100));
    await usdc
      .connect(payer)
      .approve(await escrow.getAddress(), USDC(100));
    await escrow.setSettler(settler.address, true);
  });

  it("funds an escrow and pulls USDC", async () => {
    await escrow.connect(payer).deposit(id, agent.address, USDC(10));
    const e = await escrow.getEscrow(id);
    expect(e.amount).to.equal(USDC(10));
    expect(e.state).to.equal(1n); // FUNDED
    expect(await usdc.balanceOf(await escrow.getAddress())).to.equal(USDC(10));
  });

  it("releases escrow to the agent", async () => {
    await escrow.connect(payer).deposit(id, agent.address, USDC(10));
    await escrow.connect(settler).release(id);
    expect(await usdc.balanceOf(agent.address)).to.equal(USDC(10));
    expect(await escrow.stateOf(id)).to.equal(2n); // RELEASED
  });

  it("refunds escrow to the payer", async () => {
    await escrow.connect(payer).deposit(id, agent.address, USDC(10));
    await escrow.connect(settler).refund(id);
    expect(await usdc.balanceOf(payer.address)).to.equal(USDC(100));
    expect(await escrow.stateOf(id)).to.equal(3n); // REFUNDED
  });

  it("only settler can release", async () => {
    await escrow.connect(payer).deposit(id, agent.address, USDC(10));
    await expect(
      escrow.connect(payer).release(id)
    ).to.be.revertedWithCustomError(escrow, "NotSettler");
  });

  it("cannot deposit twice with the same id", async () => {
    await escrow.connect(payer).deposit(id, agent.address, USDC(10));
    await expect(
      escrow.connect(payer).deposit(id, agent.address, USDC(5))
    ).to.be.revertedWithCustomError(escrow, "EscrowExists");
  });

  it("cannot release an unfunded escrow", async () => {
    await expect(
      escrow.connect(settler).release(ethers.id("nope"))
    ).to.be.revertedWithCustomError(escrow, "EscrowNotFunded");
  });

  it("cannot release twice", async () => {
    await escrow.connect(payer).deposit(id, agent.address, USDC(10));
    await escrow.connect(settler).release(id);
    await expect(
      escrow.connect(settler).release(id)
    ).to.be.revertedWithCustomError(escrow, "EscrowNotFunded");
  });
});
