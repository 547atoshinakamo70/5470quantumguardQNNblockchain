// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract DeployerSMRT {
    event Deployed(address addr, bytes32 salt);
    function deploy(bytes memory bytecode, bytes32 salt) external returns (address addr) {
        require(bytecode.length != 0, "empty");
        assembly {
            let encoded_data := add(bytecode, 0x20)
            let encoded_size := mload(bytecode)
            addr := create2(0, encoded_data, encoded_size, salt)
            if iszero(extcodesize(addr)) { revert(0, 0) }
        }
        emit Deployed(addr, salt);
    }
}
