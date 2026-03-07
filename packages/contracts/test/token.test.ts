import { expect } from "chai";
import { ethers } from "hardhat";

describe("ChainLaunchToken", function () {
  async function deployToken() {
    const [owner, sale, user] = await ethers.getSigners();
    const Token = await ethers.getContractFactory("ChainLaunchToken");
    const token = await Token.deploy("Test Token", "TST");
    await token.waitForDeployment();
    return { token, owner, sale, user };
  }

  describe("Deployment", function () {
    it("should set name and symbol", async function () {
      const { token } = await deployToken();
      expect(await token.name()).to.equal("Test Token");
      expect(await token.symbol()).to.equal("TST");
    });

    it("should set deployer as owner", async function () {
      const { token, owner } = await deployToken();
      expect(await token.owner()).to.equal(owner.address);
    });
  });

  describe("Mint", function () {
    it("owner can mint", async function () {
      const { token, owner, user } = await deployToken();
      await token.mint(user.address, ethers.parseEther("100"));
      expect(await token.balanceOf(user.address)).to.equal(ethers.parseEther("100"));
    });

    it("sale contract can mint after setSaleContract", async function () {
      const { token, owner, sale, user } = await deployToken();
      await token.setSaleContract(sale.address);
      await token.connect(sale).mint(user.address, ethers.parseEther("50"));
      expect(await token.balanceOf(user.address)).to.equal(ethers.parseEther("50"));
    });

    it("reverts when non-owner and non-sale mint", async function () {
      const { token, user } = await deployToken();
      await expect(
        token.connect(user).mint(user.address, ethers.parseEther("1"))
      ).to.be.revertedWith("Only sale or owner");
    });

    it("reverts mint to zero address", async function () {
      const { token, owner } = await deployToken();
      await expect(
        token.mint(ethers.ZeroAddress, ethers.parseEther("1"))
      ).to.be.revertedWith("Mint to zero");
    });

    it("reverts zero amount mint", async function () {
      const { token, owner, user } = await deployToken();
      await expect(
        token.mint(user.address, 0)
      ).to.be.revertedWith("Zero amount");
    });
  });

  describe("Transfer", function () {
    it("holder can transfer", async function () {
      const { token, owner, user } = await deployToken();
      await token.mint(user.address, ethers.parseEther("100"));
      await token.connect(user).transfer(owner.address, ethers.parseEther("50"));
      expect(await token.balanceOf(user.address)).to.equal(ethers.parseEther("50"));
      expect(await token.balanceOf(owner.address)).to.equal(ethers.parseEther("50"));
    });
  });

  describe("Ownership", function () {
    it("setSaleContract emits event", async function () {
      const { token, sale } = await deployToken();
      await expect(token.setSaleContract(sale.address))
        .to.emit(token, "SaleContractSet")
        .withArgs(sale.address);
    });

    it("reverts setSaleContract from non-owner", async function () {
      const { token, sale, user } = await deployToken();
      await expect(
        token.connect(user).setSaleContract(sale.address)
      ).to.be.revertedWithCustomError(token, "OwnableUnauthorizedAccount");
    });
  });
});
