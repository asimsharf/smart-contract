// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title ChainLaunchToken
 * @dev ERC20 token for ChainLaunch project launches. Mintable by sale contract or owner.
 */
contract ChainLaunchToken is ERC20, Ownable {
    address public saleContract;

    event SaleContractSet(address indexed saleContract);

    constructor(
        string memory name_,
        string memory symbol_
    ) ERC20(name_, symbol_) Ownable(msg.sender) {}

    /**
     * @dev Set the sale contract as the sole minter. Call after deploying sale.
     */
    function setSaleContract(address _saleContract) external onlyOwner {
        require(_saleContract != address(0), "Invalid sale contract");
        saleContract = _saleContract;
        emit SaleContractSet(_saleContract);
    }

    /**
     * @dev Mint tokens. Only sale contract or owner.
     */
    function mint(address to, uint256 amount) external {
        require(
            msg.sender == saleContract || msg.sender == owner(),
            "Only sale or owner"
        );
        require(to != address(0), "Mint to zero");
        require(amount > 0, "Zero amount");
        _mint(to, amount);
    }
}
