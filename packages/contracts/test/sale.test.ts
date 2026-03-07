import { expect } from "chai";
import { ethers } from "hardhat";

describe("ChainLaunchSale", function () {
  const RATE = ethers.parseEther("1000");
  const SOFT_CAP = ethers.parseEther("1");
  const HARD_CAP = ethers.parseEther("10");

  async function deploySale() {
    const [owner, buyer1, buyer2] = await ethers.getSigners();
    const startTime = (await ethers.provider.getBlock("latest"))!.timestamp + 1;
    const endTime = startTime + 86400 * 30;

    const Token = await ethers.getContractFactory("ChainLaunchToken");
    const token = await Token.deploy("Sale Token", "SALE");
    await token.waitForDeployment();
    const tokenAddress = await token.getAddress();

    const Sale = await ethers.getContractFactory("ChainLaunchSale");
    const sale = await Sale.deploy(
      tokenAddress,
      RATE,
      startTime,
      endTime,
      SOFT_CAP,
      HARD_CAP
    );
    await sale.waitForDeployment();
    await token.setSaleContract(await sale.getAddress());
    await token.transferOwnership(await sale.getAddress());

    await ethers.provider.send("evm_increaseTime", [2]);
    await ethers.provider.send("evm_mine", []);

    return { token, sale, owner, buyer1, buyer2 };
  }

  describe("Purchase", function () {
    it("should mint tokens on purchase", async function () {
      const { token, sale, buyer1 } = await deploySale();
      const ethAmount = ethers.parseEther("0.5");
      const expectedTokens = (ethAmount * RATE) / ethers.parseEther("1");

      await sale.connect(buyer1).buyTokens({ value: ethAmount });

      expect(await token.balanceOf(buyer1.address)).to.equal(expectedTokens);
      expect(await sale.totalRaised()).to.equal(ethAmount);
      expect(await sale.getContribution(buyer1.address)).to.equal(ethAmount);
    });

    it("should emit TokensPurchased", async function () {
      const { sale, buyer1 } = await deploySale();
      const ethAmount = ethers.parseEther("0.1");
      const expectedTokens = (ethAmount * RATE) / ethers.parseEther("1");

      await expect(sale.connect(buyer1).buyTokens({ value: ethAmount }))
        .to.emit(sale, "TokensPurchased")
        .withArgs(buyer1.address, ethAmount, expectedTokens);
    });

    it("reverts zero contribution", async function () {
      const { sale, buyer1 } = await deploySale();
      await expect(
        sale.connect(buyer1).buyTokens({ value: 0 })
      ).to.be.revertedWith("Zero contribution");
    });

    it("reverts when hard cap exceeded", async function () {
      const { sale, buyer1 } = await deploySale();
      await sale.connect(buyer1).buyTokens({ value: ethers.parseEther("9") });
      await expect(
        sale.connect(buyer1).buyTokens({ value: ethers.parseEther("2") })
      ).to.be.revertedWith("Hard cap exceeded");
    });

    it("reverts when sale not started", async function () {
      const [owner, buyer] = await ethers.getSigners();
      const startTime = (await ethers.provider.getBlock("latest"))!.timestamp + 100;
      const endTime = startTime + 86400;

      const Token = await ethers.getContractFactory("ChainLaunchToken");
      const token = await Token.deploy("T", "T");
      await token.waitForDeployment();

      const Sale = await ethers.getContractFactory("ChainLaunchSale");
      const sale = await Sale.deploy(
        await token.getAddress(),
        RATE,
        startTime,
        endTime,
        SOFT_CAP,
        HARD_CAP
      );
      await sale.waitForDeployment();
      await token.setSaleContract(await sale.getAddress());
      await token.transferOwnership(await sale.getAddress());

      await expect(
        sale.connect(buyer).buyTokens({ value: ethers.parseEther("0.1") })
      ).to.be.revertedWith("Sale not started");
    });

    it("reverts when sale ended", async function () {
      const { sale, buyer1 } = await deploySale();
      await ethers.provider.send("evm_increaseTime", [86400 * 31]);
      await ethers.provider.send("evm_mine", []);

      await expect(
        sale.connect(buyer1).buyTokens({ value: ethers.parseEther("0.1") })
      ).to.be.revertedWith("Sale ended");
    });
  });

  describe("Pause / Unpause", function () {
    it("owner can pause", async function () {
      const { sale, owner, buyer1 } = await deploySale();
      await sale.connect(owner).pause();
      await expect(
        sale.connect(buyer1).buyTokens({ value: ethers.parseEther("0.1") })
      ).to.be.revertedWith("Sale paused");
    });

    it("owner can unpause", async function () {
      const { sale, owner, buyer1 } = await deploySale();
      await sale.connect(owner).pause();
      await sale.connect(owner).unpause();
      await sale.connect(buyer1).buyTokens({ value: ethers.parseEther("0.1") });
      expect(await sale.totalRaised()).to.equal(ethers.parseEther("0.1"));
    });

    it("reverts pause when already paused", async function () {
      const { sale, owner } = await deploySale();
      await sale.connect(owner).pause();
      await expect(sale.connect(owner).pause()).to.be.revertedWith("Already paused");
    });
  });

  describe("Withdraw", function () {
    it("owner can withdraw funds", async function () {
      const { sale, owner, buyer1 } = await deploySale();
      const amount = ethers.parseEther("1");
      await sale.connect(buyer1).buyTokens({ value: amount });

      const balanceBefore = await ethers.provider.getBalance(owner.address);
      const tx = await sale.connect(owner).withdrawFunds();
      const receipt = await tx.wait();
      const gasUsed = receipt!.gasUsed * receipt!.gasPrice;
      const balanceAfter = await ethers.provider.getBalance(owner.address);

      expect(balanceAfter).to.equal(balanceBefore + amount - gasUsed);
    });

    it("emits FundsWithdrawn", async function () {
      const { sale, owner, buyer1 } = await deploySale();
      const amount = ethers.parseEther("0.5");
      await sale.connect(buyer1).buyTokens({ value: amount });

      await expect(sale.connect(owner).withdrawFunds())
        .to.emit(sale, "FundsWithdrawn")
        .withArgs(owner.address, amount);
    });

    it("reverts withdraw when no funds", async function () {
      const { sale, owner } = await deploySale();
      await expect(sale.connect(owner).withdrawFunds()).to.be.revertedWith("No funds");
    });
  });

  describe("Receive", function () {
    it("accepts ETH via receive()", async function () {
      const { token, sale, buyer1 } = await deploySale();
      const ethAmount = ethers.parseEther("0.2");
      await buyer1.sendTransaction({
        to: await sale.getAddress(),
        value: ethAmount,
      });
      const expectedTokens = (ethAmount * RATE) / ethers.parseEther("1");
      expect(await token.balanceOf(buyer1.address)).to.equal(expectedTokens);
    });
  });
});
