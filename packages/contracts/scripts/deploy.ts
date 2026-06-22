import { ethers, network } from "hardhat";
import * as fs from "fs";
import * as path from "path";

/**
 * Deploys AgentRegistry, ReputationRegistry and PaymentEscrow to the target
 * network and authorizes the orchestrator as a reputation client + escrow
 * settler. Writes deployed addresses + ABIs to ./deployments/<network>.json
 * and copies ABIs into the API package.
 */
async function main() {
  const [deployer] = await ethers.getSigners();
  console.log(`Network:  ${network.name}`);
  console.log(`Deployer: ${deployer.address}`);
  console.log(
    `Balance:  ${ethers.formatEther(
      await ethers.provider.getBalance(deployer.address)
    )} AVAX\n`
  );

  const orchestrator =
    process.env.ORCHESTRATOR_ADDRESS && process.env.ORCHESTRATOR_ADDRESS !== ""
      ? process.env.ORCHESTRATOR_ADDRESS
      : deployer.address;

  // ── Resolve USDC ──
  let usdcAddress = process.env.USDC_ADDRESS ?? "";
  const useMock =
    process.env.USE_MOCK_USDC === "true" || network.name === "hardhat";

  if (useMock) {
    const MockUSDC = await ethers.getContractFactory("MockUSDC");
    const mock = await MockUSDC.deploy();
    await mock.waitForDeployment();
    usdcAddress = await mock.getAddress();
    console.log(`MockUSDC deployed:           ${usdcAddress}`);
  } else {
    if (!usdcAddress) throw new Error("USDC_ADDRESS not set");
    console.log(`Using USDC:                  ${usdcAddress}`);
  }

  // ── AgentRegistry ──
  const AgentRegistry = await ethers.getContractFactory("AgentRegistry");
  const agentRegistry = await AgentRegistry.deploy();
  await agentRegistry.waitForDeployment();
  const agentRegistryAddress = await agentRegistry.getAddress();
  console.log(`AgentRegistry deployed:      ${agentRegistryAddress}`);

  // ── ReputationRegistry ──
  const ReputationRegistry = await ethers.getContractFactory(
    "ReputationRegistry"
  );
  const reputationRegistry = await ReputationRegistry.deploy(
    agentRegistryAddress
  );
  await reputationRegistry.waitForDeployment();
  const reputationRegistryAddress = await reputationRegistry.getAddress();
  console.log(`ReputationRegistry deployed: ${reputationRegistryAddress}`);

  // ── PaymentEscrow ──
  const PaymentEscrow = await ethers.getContractFactory("PaymentEscrow");
  const paymentEscrow = await PaymentEscrow.deploy(usdcAddress);
  await paymentEscrow.waitForDeployment();
  const paymentEscrowAddress = await paymentEscrow.getAddress();
  console.log(`PaymentEscrow deployed:      ${paymentEscrowAddress}`);

  // ── ValidationRegistry (ERC-8004 third registry) ──
  const ValidationRegistry = await ethers.getContractFactory(
    "ValidationRegistry"
  );
  const validationRegistry = await ValidationRegistry.deploy(
    agentRegistryAddress
  );
  await validationRegistry.waitForDeployment();
  const validationRegistryAddress = await validationRegistry.getAddress();
  console.log(`ValidationRegistry deployed: ${validationRegistryAddress}\n`);

  // ── Authorize orchestrator ──
  if (orchestrator.toLowerCase() !== deployer.address.toLowerCase()) {
    await (
      await reputationRegistry.setAuthorizedClient(orchestrator, true)
    ).wait();
    await (
      await validationRegistry.setAuthorizedValidator(orchestrator, true)
    ).wait();
    await (await paymentEscrow.setSettler(orchestrator, true)).wait();
    console.log(`Authorized orchestrator ${orchestrator}\n`);
  }

  // ── Persist deployment ──
  const deployment = {
    network: network.name,
    chainId: Number((await ethers.provider.getNetwork()).chainId),
    deployer: deployer.address,
    orchestrator,
    contracts: {
      USDC: usdcAddress,
      AgentRegistry: agentRegistryAddress,
      ReputationRegistry: reputationRegistryAddress,
      ValidationRegistry: validationRegistryAddress,
      PaymentEscrow: paymentEscrowAddress,
    },
    deployedAt: new Date().toISOString(),
  };

  const outDir = path.join(__dirname, "..", "deployments");
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(
    path.join(outDir, `${network.name}.json`),
    JSON.stringify(deployment, null, 2)
  );
  console.log(`Saved deployments/${network.name}.json`);

  // ── Export ABIs to the API package ──
  exportAbis([
    "AgentRegistry",
    "ReputationRegistry",
    "ValidationRegistry",
    "PaymentEscrow",
  ]);

  console.log("\nAdd these to apps/api/.env and apps/web/.env.local:");
  console.log(`AGENT_REGISTRY_ADDRESS=${agentRegistryAddress}`);
  console.log(`REPUTATION_REGISTRY_ADDRESS=${reputationRegistryAddress}`);
  console.log(`VALIDATION_REGISTRY_ADDRESS=${validationRegistryAddress}`);
  console.log(`PAYMENT_ESCROW_ADDRESS=${paymentEscrowAddress}`);
  console.log(`USDC_ADDRESS=${usdcAddress}`);
}

function exportAbis(names: string[]) {
  const apiAbiDir = path.join(
    __dirname,
    "..",
    "..",
    "..",
    "apps",
    "api",
    "src",
    "blockchain",
    "abis"
  );
  fs.mkdirSync(apiAbiDir, { recursive: true });

  for (const name of names) {
    const artifactPath = path.join(
      __dirname,
      "..",
      "artifacts",
      "contracts",
      `${name}.sol`,
      `${name}.json`
    );
    const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
    fs.writeFileSync(
      path.join(apiAbiDir, `${name}.json`),
      JSON.stringify(artifact.abi, null, 2)
    );
    console.log(`Exported ABI -> apps/api/src/blockchain/abis/${name}.json`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
