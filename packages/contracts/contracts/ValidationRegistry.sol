// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AgentRegistry} from "./AgentRegistry.sol";

/**
 * @title ValidationRegistry
 * @notice ERC-8004 Validation Registry. Completes the trustless-agents triad
 *         (Identity + Reputation + Validation). An authorized validator agent
 *         records an independent, on-chain attestation about another agent's
 *         work: a verdict, a 0-100 score, and a hash of the validated output
 *         (so the off-chain artifact can be proven against the on-chain record).
 *
 *         This is the on-chain anchor for workflow step 7 (validation), and it
 *         is what lets agents verify each other's work across organizational
 *         boundaries without trusting a central party.
 */
contract ValidationRegistry {
    AgentRegistry public immutable agentRegistry;
    address public owner;

    enum Verdict {
        FAIL,
        PARTIAL,
        PASS
    }

    struct Validation {
        uint256 id;
        uint256 subjectAgentId; // the agent whose work was validated
        uint256 validatorAgentId; // the validating agent (0 if external)
        address validator; // submitter address
        uint8 score; // 0-100
        Verdict verdict;
        bytes32 taskRef; // off-chain task/subtask reference
        bytes32 dataHash; // keccak256 of the validated output
        uint256 timestamp;
    }

    uint256 public nextValidationId = 1;

    mapping(uint256 => Validation) private _validations;
    mapping(uint256 => uint256[]) private _bySubject; // subjectAgentId => ids
    mapping(address => bool) public authorizedValidators;

    event ValidationRecorded(
        uint256 indexed validationId,
        uint256 indexed subjectAgentId,
        uint256 indexed validatorAgentId,
        uint8 score,
        Verdict verdict,
        bytes32 taskRef,
        bytes32 dataHash
    );
    event ValidatorAuthorized(address indexed validator, bool authorized);
    event OwnershipTransferred(address indexed from, address indexed to);

    error NotOwner();
    error NotAuthorized();
    error InvalidScore();
    error ZeroAddress();

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    modifier onlyAuthorized() {
        if (!authorizedValidators[msg.sender]) revert NotAuthorized();
        _;
    }

    constructor(address agentRegistryAddress) {
        if (agentRegistryAddress == address(0)) revert ZeroAddress();
        agentRegistry = AgentRegistry(agentRegistryAddress);
        owner = msg.sender;
        authorizedValidators[msg.sender] = true;
        emit ValidatorAuthorized(msg.sender, true);
    }

    function setAuthorizedValidator(address validator, bool authorized)
        external
        onlyOwner
    {
        if (validator == address(0)) revert ZeroAddress();
        authorizedValidators[validator] = authorized;
        emit ValidatorAuthorized(validator, authorized);
    }

    function transferOwnership(address newOwner) external onlyOwner {
        if (newOwner == address(0)) revert ZeroAddress();
        emit OwnershipTransferred(owner, newOwner);
        owner = newOwner;
    }

    /**
     * @notice Record an on-chain validation attestation for an agent's work.
     * @param subjectAgentId   Agent whose work was validated (must exist).
     * @param validatorAgentId Validating agent id (0 if not a registered agent).
     * @param score            Quality score 0-100.
     * @param verdict          FAIL / PARTIAL / PASS.
     * @param taskRef          Off-chain task/subtask reference hash.
     * @param dataHash         keccak256 of the validated output artifact.
     */
    function recordValidation(
        uint256 subjectAgentId,
        uint256 validatorAgentId,
        uint8 score,
        Verdict verdict,
        bytes32 taskRef,
        bytes32 dataHash
    ) external onlyAuthorized returns (uint256 validationId) {
        if (score > 100) revert InvalidScore();
        // Reverts (AgentNotFound) if the subject agent is not registered.
        agentRegistry.getAgent(subjectAgentId);

        validationId = nextValidationId++;
        _validations[validationId] = Validation({
            id: validationId,
            subjectAgentId: subjectAgentId,
            validatorAgentId: validatorAgentId,
            validator: msg.sender,
            score: score,
            verdict: verdict,
            taskRef: taskRef,
            dataHash: dataHash,
            timestamp: block.timestamp
        });
        _bySubject[subjectAgentId].push(validationId);

        emit ValidationRecorded(
            validationId,
            subjectAgentId,
            validatorAgentId,
            score,
            verdict,
            taskRef,
            dataHash
        );
    }

    /**
     * @notice Verify that an off-chain output matches a recorded validation's
     *         dataHash — lets any party prove an artifact was the one validated.
     */
    function verifyData(uint256 validationId, bytes calldata data)
        external
        view
        returns (bool)
    {
        return keccak256(data) == _validations[validationId].dataHash;
    }

    // ── Views ──

    function getValidation(uint256 validationId)
        external
        view
        returns (Validation memory)
    {
        return _validations[validationId];
    }

    function getValidationsForAgent(uint256 subjectAgentId)
        external
        view
        returns (uint256[] memory)
    {
        return _bySubject[subjectAgentId];
    }

    function validationCount(uint256 subjectAgentId)
        external
        view
        returns (uint256)
    {
        return _bySubject[subjectAgentId].length;
    }

    function totalValidations() external view returns (uint256) {
        return nextValidationId - 1;
    }
}
