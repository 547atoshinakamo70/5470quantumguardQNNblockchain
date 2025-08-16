// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract Example {
    string private _greeting;
    event Set(string value);
    constructor(string memory g){ _greeting = g; }
    function setGreeting(string memory g) public { _greeting = g; emit Set(g); }
    function greet() public view returns (string memory) { return _greeting; }
}
