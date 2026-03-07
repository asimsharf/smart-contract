import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying with account:", deployer.address);

  const tokenName = "ChainLaunch Demo Token";
  const tokenSymbol = "CLDT";
  const rate = ethers.parseEther("1000"); // 1000 tokens per 1 ETH
  const startTime = Math.floor(Date.now() / 1000);
  const endTime = startTime + 30 * 24 * 60 * 60; // 30 days
  const softCap = ethers.parseEther("1");
  const hardCap = ethers.parseEther("100");

  const Token = await ethers.getContractFactory("ChainLaunchToken");
  const token = await Token.deploy(tokenName, tokenSymbol);
  await token.waitForDeployment();
  const tokenAddress = await token.getAddress();
  console.log("ChainLaunchToken:", tokenAddress);

  const Sale = await ethers.getContractFactory("ChainLaunchSale");
  const sale = await Sale.deploy(
    tokenAddress,
    rate,
    startTime,
    endTime,
    softCap,
    hardCap
  );
  await sale.waitForDeployment();
  const saleAddress = await sale.getAddress();
  console.log("ChainLaunchSale:", saleAddress);

  await token.setSaleContract(saleAddress);
  await token.transferOwnership(saleAddress);
  console.log("Token ownership transferred to sale contract");

  console.log("\n--- Deployment Summary ---");
  console.log("Token:", tokenAddress);
  console.log("Sale:", saleAddress);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
