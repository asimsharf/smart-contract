// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "./ChainLaunchToken.sol";

/**
 * @title ChainLaunchSale
 * @dev Token sale contract. Accepts ETH, mints tokens at configured rate.
 */
contract ChainLaunchSale is Ownable {
    ChainLaunchToken public token;

    uint256 public rate;           // tokens per 1 ETH (18 decimals)
    uint256 public totalRaised;
    uint256 public startTime;
    uint256 public endTime;
    uint256 public softCap;
    uint256 public hardCap;
    bool public paused;

    mapping(address => uint256) public contributions;

    event TokensPurchased(
        address indexed buyer,
        uint256 ethAmount,
        uint256 tokenAmount
    );
    event FundsWithdrawn(address indexed owner, uint256 amount);
    event SalePaused();
    event SaleResumed();

    constructor(
        address _token,
        uint256 _rate,
        uint256 _startTime,
        uint256 _endTime,
        uint256 _softCap,
        uint256 _hardCap
    ) Ownable(msg.sender) {
        require(_token != address(0), "Invalid token");
        require(_rate > 0, "Invalid rate");
        require(_endTime > _startTime, "Invalid time window");
        require(_hardCap >= _softCap, "Invalid caps");

        token = ChainLaunchToken(_token);
        rate = _rate;
        startTime = _startTime;
        endTime = _endTime;
        softCap = _softCap;
        hardCap = _hardCap;
    }

    modifier whenActive() {
        require(!paused, "Sale paused");
        require(block.timestamp >= startTime, "Sale not started");
        require(block.timestamp <= endTime, "Sale ended");
        _;
    }

    /**
     * @dev Internal purchase logic. Shared by buyTokens and receive.
     */
    function _processPurchase() internal {
        require(msg.value > 0, "Zero contribution");

        uint256 newTotal = totalRaised + msg.value;
        require(newTotal <= hardCap, "Hard cap exceeded");

        uint256 tokenAmount = (msg.value * rate) / 1 ether;
        require(tokenAmount > 0, "Amount too small");

        contributions[msg.sender] += msg.value;
        totalRaised = newTotal;

        token.mint(msg.sender, tokenAmount);

        emit TokensPurchased(msg.sender, msg.value, tokenAmount);
    }

    /**
     * @dev Purchase tokens with ETH.
     */
    function buyTokens() external payable whenActive {
        _processPurchase();
    }

    /**
     * @dev Get contribution amount for an address.
     */
    function getContribution(address account) external view returns (uint256) {
        return contributions[account];
    }

    /**
     * @dev Withdraw raised ETH. Owner only.
     */
    function withdrawFunds() external onlyOwner {
        uint256 balance = address(this).balance;
        require(balance > 0, "No funds");

        (bool ok, ) = payable(owner()).call{value: balance}("");
        require(ok, "Transfer failed");

        emit FundsWithdrawn(owner(), balance);
    }

    /**
     * @dev Pause the sale.
     */
    function pause() external onlyOwner {
        require(!paused, "Already paused");
        paused = true;
        emit SalePaused();
    }

    /**
     * @dev Unpause the sale.
     */
    function unpause() external onlyOwner {
        require(paused, "Not paused");
        paused = false;
        emit SaleResumed();
    }

    receive() external payable whenActive {
        _processPurchase();
    }
}
