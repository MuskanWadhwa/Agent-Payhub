// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AgentRegistry} from "./AgentRegistry.sol";

/**
 * @title ReputationRegistry
 * @notice ERC-8004 style Reputation Registry. Authorized clients (the
 *         orchestrator / validation agent) submit feedback for an agent after a
 *         validated job. Each feedback carries a 0-100 score and a verdict.
 *         The contract maintains a rolling reputation score per agent and emits
 *         an on-chain trail consumed by the lead agent during selection.
 *
 *         Reputation model:
 *           - reputation = round(sum(score) / feedbackCount)  (simple mean, 0-100)
 *           - successCount / jobCount tracked for success-rate ranking
 */
contract ReputationRegistry {
    AgentRegistry public immutable agentRegistry;
    address public owner;

    enum Verdict {
        FAIL,
        PARTIAL,
        PASS
    }

    struct Feedback {
        uint256 agentId;
        address client; // who submitted (orchestrator/validator)
        uint8 score; // 0-100
        Verdict verdict;
        bytes32 taskRef; // off-chain task/subtask reference
        uint256 timestamp;
    }

    struct Reputation {
        uint256 scoreSum; // sum of all scores
        uint64 feedbackCount;
        uint64 successCount; // verdict == PASS
        uint256 lastUpdated;
    }

    // agentId => aggregate reputation
    mapping(uint256 => Reputation) private _reputation;
    // agentId => feedback history
    mapping(uint256 => Feedback[]) private _history;
    // addresses allowed to submit feedback
    mapping(address => bool) public authorizedClients;

    event FeedbackSubmitted(
        uint256 indexed agentId,
        address indexed client,
        uint8 score,
        Verdict verdict,
        bytes32 taskRef,
        uint256 newReputation
    );
    event ClientAuthorized(address indexed client, bool authorized);
    event OwnershipTransferred(address indexed from, address indexed to);

    error NotAuthorized();
    error NotOwner();
    error InvalidScore();
    error UnknownAgent();
    error ZeroAddress();

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    modifier onlyAuthorized() {
        if (!authorizedClients[msg.sender]) revert NotAuthorized();
        _;
    }

    constructor(address agentRegistryAddress) {
        if (agentRegistryAddress == address(0)) revert ZeroAddress();
        agentRegistry = AgentRegistry(agentRegistryAddress);
        owner = msg.sender;
        authorizedClients[msg.sender] = true;
        emit ClientAuthorized(msg.sender, true);
    }

    function setAuthorizedClient(address client, bool authorized)
        external
        onlyOwner
    {
        if (client == address(0)) revert ZeroAddress();
        authorizedClients[client] = authorized;
        emit ClientAuthorized(client, authorized);
    }

    function transferOwnership(address newOwner) external onlyOwner {
        if (newOwner == address(0)) revert ZeroAddress();
        emit OwnershipTransferred(owner, newOwner);
        owner = newOwner;
    }

    /**
     * @notice Submit validated feedback for an agent and update its reputation.
     * @param agentId  Target agent (must exist in AgentRegistry).
     * @param score    Quality score 0-100 from the validation agent.
     * @param verdict  PASS / PARTIAL / FAIL.
     * @param taskRef  Off-chain task/subtask reference hash.
     */
    function submitFeedback(
        uint256 agentId,
        uint8 score,
        Verdict verdict,
        bytes32 taskRef
    ) external onlyAuthorized returns (uint256 newReputation) {
        if (score > 100) revert InvalidScore();
        // Reverts with AgentNotFound if the agent does not exist.
        agentRegistry.getAgent(agentId);

        Reputation storage r = _reputation[agentId];
        r.scoreSum += score;
        r.feedbackCount += 1;
        if (verdict == Verdict.PASS) {
            r.successCount += 1;
        }
        r.lastUpdated = block.timestamp;

        _history[agentId].push(
            Feedback({
                agentId: agentId,
                client: msg.sender,
                score: score,
                verdict: verdict,
                taskRef: taskRef,
                timestamp: block.timestamp
            })
        );

        newReputation = _reputationScore(r);

        emit FeedbackSubmitted(
            agentId,
            msg.sender,
            score,
            verdict,
            taskRef,
            newReputation
        );
    }

    // ── Views ──

    /// @notice Current reputation score (0-100 mean of all feedback).
    function getReputation(uint256 agentId) external view returns (uint256) {
        return _reputationScore(_reputation[agentId]);
    }

    function getReputationData(uint256 agentId)
        external
        view
        returns (
            uint256 score,
            uint64 feedbackCount,
            uint64 successCount,
            uint256 successRateBps,
            uint256 lastUpdated
        )
    {
        Reputation memory r = _reputation[agentId];
        score = _reputationScore(r);
        feedbackCount = r.feedbackCount;
        successCount = r.successCount;
        successRateBps = r.feedbackCount == 0
            ? 0
            : (uint256(r.successCount) * 10_000) / r.feedbackCount;
        lastUpdated = r.lastUpdated;
    }

    function getFeedbackCount(uint256 agentId)
        external
        view
        returns (uint256)
    {
        return _history[agentId].length;
    }

    function getFeedback(uint256 agentId, uint256 index)
        external
        view
        returns (Feedback memory)
    {
        return _history[agentId][index];
    }

    function _reputationScore(Reputation memory r)
        private
        pure
        returns (uint256)
    {
        if (r.feedbackCount == 0) return 0;
        return r.scoreSum / r.feedbackCount;
    }
}
