const { ethers } = require("hardhat");

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying with account:", deployer.address);

  const VotingSystem = await ethers.getContractFactory("VotingSystem");
  const voting = await VotingSystem.deploy();
  await voting.waitForDeployment();

  const address = await voting.getAddress();
  console.log("VotingSystem deployed to:", address);

  // ── Sample election setup ────────────────────────────────────────────────
  console.log("\nSetting up sample election...");
  await voting.addCandidate("Alice Johnson", "Progressive Party");
  await voting.addCandidate("Bob Smith",    "Conservative Party");
  await voting.addCandidate("Carol Lee",    "Green Party");
  console.log("Added 3 candidates.");
  console.log("Run startElection() via the console or a UI to begin voting.");
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
