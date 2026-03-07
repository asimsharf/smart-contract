import { expect } from "chai";
import { ethers } from "hardhat";

describe("ChainLaunchSale", function () {
  const RATE = ethers.parseEther("1000"); // 1000 tokens per 1 ETH
  const SOFT_CAP = ethers.parseEther("1");
  const HARD_CAP = ethers.parseEther("10");

  async function deploySale() {
    const [owner, buyer1, buyer2] = await ethers.getSigners();
    const block = await ethers.provider.getBlock("latest");
    const now = block!.timestamp;
    const startTime = now + 60;
    const endTime = now + 3600;

    const Token = await ethers.getContractFactory("ChainLaunchToken");
    const token = await Token.deploy("Test Token", "TST");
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

    return { sale, token, owner, buyer1, buyer2, startTime, endTime };
  }

  async function advanceTime(seconds: number) {
    await ethers.provider.send("evm_increaseTime", [seconds]);
    await ethers.provider.send("evm_mine", []);
  }

  describe("Deployment", function () {
    it("should set token, rate, times, caps", async function () {
      const { sale, token, startTime, endTime } = await deploySale();
      expect(await sale.token()).to.equal(await token.getAddress());
      expect(await sale.rate()).to.equal(RATE);
      expect(await sale.startTime()).to.equal(startTime);
      expect(await sale.endTime()).to.equal(endTime);
      expect(await sale.softCap()).to.equal(SOFT_CAP);
      expect(await sale.hardCap()).to.equal(HARD_CAP);
      expect(await sale.paused()).to.be.false;
    });
  });

  describe("buyTokens", function () {
    it("reverts before start time", async function () {
      const { sale, buyer1 } = await deploySale();
      await expect(
        sale.connect(buyer1).buyTokens({ value: ethers.parseEther("0.5") })
      ).to.be.revertedWith("Sale not started");
    });

    it("reverts after end time", async function () {
      const { sale, buyer1, endTime } = await deploySale();
      await advanceTime(3600);
      await expect(
        sale.connect(buyer1).buyTokens({ value: ethers.parseEther("0.5") })
      ).to.be.revertedWith("Sale ended");
    });

    it("reverts with zero value", async function () {
      const { sale, buyer1 } = await deploySale();
      await advanceTime(120);
      await expect(
        sale.connect(buyer1).buyTokens({ value: 0 })
      ).to.be.revertedWith("Zero contribution");
    });

    it("reverts when hard cap exceeded", async function () {
      const { sale, buyer1 } = await deploySale();
      await advanceTime(120);
      await expect(
        sale.connect(buyer1).buyTokens({ value: ethers.parseEther("11") })
      ).to.be.revertedWith("Hard cap exceeded");
    });

    it("reverts when paused", async function () {
      const { sale, owner, buyer1 } = await deploySale();
      await advanceTime(120);
      await sale.connect(owner).pause();
      await expect(
        sale.connect(buyer1).buyTokens({ value: ethers.parseEther("0.5") })
      ).to.be.revertedWith("Sale paused");
    });

    it("mints tokens and updates totalRaised", async function () {
      const { sale, token, buyer1 } = await deploySale();
      await advanceTime(120);
      const ethAmount = ethers.parseEther("0.5");
      const expectedTokens = (ethAmount * RATE) / ethers.parseEther("1");
      await sale.connect(buyer1).buyTokens({ value: ethAmount });
      expect(await token.balanceOf(buyer1.address)).to.equal(expectedTokens);
      expect(await sale.totalRaised()).to.equal(ethAmount);
      expect(await sale.getContribution(buyer1.address)).to.equal(ethAmount);
    });

    it("emits TokensPurchased", async function () {
      const { sale, buyer1 } = await deploySale();
      await advanceTime(120);
      const ethAmount = ethers.parseEther("0.5");
      const expectedTokens = (ethAmount * RATE) / ethers.parseEther("1");
      await expect(sale.connect(buyer1).buyTokens({ value: ethAmount }))
        .to.emit(sale, "TokensPurchased")
        .withArgs(buyer1.address, ethAmount, expectedTokens);
    });

    it("allows multiple purchases", async function () {
      const { sale, token, buyer1 } = await deploySale();
      await advanceTime(120);
      await sale.connect(buyer1).buyTokens({ value: ethers.parseEther("0.5") });
      await sale.connect(buyer1).buyTokens({ value: ethers.parseEther("0.3") });
      const totalEth = ethers.parseEther("0.8");
      const expectedTokens = (totalEth * RATE) / ethers.parseEther("1");
      expect(await token.balanceOf(buyer1.address)).to.equal(expectedTokens);
      expect(await sale.totalRaised()).to.equal(totalEth);
      expect(await sale.getContribution(buyer1.address)).to.equal(totalEth);
    });
  });

  describe("receive", function () {
    it("accepts direct ETH and mints tokens", async function () {
      const { sale, token, buyer1 } = await deploySale();
      await advanceTime(120);
      const ethAmount = ethers.parseEther("0.2");
      await buyer1.sendTransaction({
        to: await sale.getAddress(),
        value: ethAmount,
      });
      const expectedTokens = (ethAmount * RATE) / ethers.parseEther("1");
      expect(await token.balanceOf(buyer1.address)).to.equal(expectedTokens);
    });
  });

  describe("pause/unpause", function () {
    it("owner can pause and unpause", async function () {
      const { sale, owner } = await deploySale();
      await sale.connect(owner).pause();
      expect(await sale.paused()).to.be.true;
      await sale.connect(owner).unpause();
      expect(await sale.paused()).to.be.false;
    });

    it("reverts unpause when not paused", async function () {
      const { sale, owner } = await deploySale();
      await expect(sale.connect(owner).unpause()).to.be.revertedWith("Not paused");
    });

    it("reverts pause when already paused", async function () {
      const { sale, owner } = await deploySale();
      await sale.connect(owner).pause();
      await expect(sale.connect(owner).pause()).to.be.revertedWith("Already paused");
    });
  });

  describe("withdrawFunds", function () {
    it("owner can withdraw", async function () {
      const { sale, token, owner, buyer1 } = await deploySale();
      await advanceTime(120);
      const ethAmount = ethers.parseEther("1");
      await sale.connect(buyer1).buyTokens({ value: ethAmount });
      const ownerBefore = await ethers.provider.getBalance(owner.address);
      const tx = await sale.connect(owner).withdrawFunds();
      const receipt = await tx.wait();
      const gasUsed = receipt!.gasUsed * receipt!.gasPrice;
      const ownerAfter = await ethers.provider.getBalance(owner.address);
      expect(ownerAfter).to.equal(ownerBefore + ethAmount - gasUsed);
    });

    it("reverts when no funds", async function () {
      const { sale, owner } = await deploySale();
      await expect(sale.connect(owner).withdrawFunds()).to.be.revertedWith("No funds");
    });
  });
});
