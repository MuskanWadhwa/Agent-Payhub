// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title AgentRegistry
 * @notice On-chain registry of AgentPayHub agents (ERC-8004 "Identity Registry"
 *         style). Each agent has a monotonically increasing agentId, an owner,
 *         a payout wallet, an off-chain metadata URI (agent card) and a set of
 *         skill tags used for discovery.
 */
contract AgentRegistry {
    enum Role {
        LEAD,
        SPECIALIST,
        VALIDATOR
    }

    struct Agent {
        uint256 id;
        address owner; // controls the agent record
        address wallet; // x402 payout address
        Role role;
        string name;
        string metadataURI; // agent card (skills, endpoint, pricing) off-chain
        string[] skills;
        bool active;
        uint256 registeredAt;
    }

    uint256 public nextAgentId = 1;

    mapping(uint256 => Agent) private _agents;
    mapping(address => uint256) public agentIdByWallet;
    mapping(address => uint256[]) private _agentsByOwner;

    event AgentRegistered(
        uint256 indexed agentId,
        address indexed owner,
        address indexed wallet,
        Role role,
        string name
    );
    event AgentUpdated(uint256 indexed agentId, string metadataURI);
    event AgentSkillsUpdated(uint256 indexed agentId, string[] skills);
    event AgentStatusChanged(uint256 indexed agentId, bool active);
    event AgentWalletChanged(uint256 indexed agentId, address wallet);

    error NotAgentOwner();
    error AgentNotFound();
    error WalletAlreadyRegistered();
    error ZeroAddress();

    modifier onlyAgentOwner(uint256 agentId) {
        Agent storage a = _agents[agentId];
        if (a.id == 0) revert AgentNotFound();
        if (a.owner != msg.sender) revert NotAgentOwner();
        _;
    }

    /**
     * @notice Register a new agent. Returns the assigned agentId.
     */
    function registerAgent(
        address wallet,
        Role role,
        string calldata name,
        string calldata metadataURI,
        string[] calldata skills
    ) external returns (uint256 agentId) {
        if (wallet == address(0)) revert ZeroAddress();
        if (agentIdByWallet[wallet] != 0) revert WalletAlreadyRegistered();

        agentId = nextAgentId++;

        Agent storage a = _agents[agentId];
        a.id = agentId;
        a.owner = msg.sender;
        a.wallet = wallet;
        a.role = role;
        a.name = name;
        a.metadataURI = metadataURI;
        a.skills = skills;
        a.active = true;
        a.registeredAt = block.timestamp;

        agentIdByWallet[wallet] = agentId;
        _agentsByOwner[msg.sender].push(agentId);

        emit AgentRegistered(agentId, msg.sender, wallet, role, name);
    }

    function updateMetadata(uint256 agentId, string calldata metadataURI)
        external
        onlyAgentOwner(agentId)
    {
        _agents[agentId].metadataURI = metadataURI;
        emit AgentUpdated(agentId, metadataURI);
    }

    function updateSkills(uint256 agentId, string[] calldata skills)
        external
        onlyAgentOwner(agentId)
    {
        _agents[agentId].skills = skills;
        emit AgentSkillsUpdated(agentId, skills);
    }

    function setActive(uint256 agentId, bool active)
        external
        onlyAgentOwner(agentId)
    {
        _agents[agentId].active = active;
        emit AgentStatusChanged(agentId, active);
    }

    function changeWallet(uint256 agentId, address wallet)
        external
        onlyAgentOwner(agentId)
    {
        if (wallet == address(0)) revert ZeroAddress();
        if (agentIdByWallet[wallet] != 0) revert WalletAlreadyRegistered();

        address old = _agents[agentId].wallet;
        agentIdByWallet[old] = 0;
        agentIdByWallet[wallet] = agentId;
        _agents[agentId].wallet = wallet;

        emit AgentWalletChanged(agentId, wallet);
    }

    // ── Views ──

    function getAgent(uint256 agentId) external view returns (Agent memory) {
        Agent memory a = _agents[agentId];
        if (a.id == 0) revert AgentNotFound();
        return a;
    }

    function getSkills(uint256 agentId) external view returns (string[] memory) {
        if (_agents[agentId].id == 0) revert AgentNotFound();
        return _agents[agentId].skills;
    }

    function getAgentsByOwner(address owner)
        external
        view
        returns (uint256[] memory)
    {
        return _agentsByOwner[owner];
    }

    function totalAgents() external view returns (uint256) {
        return nextAgentId - 1;
    }

    function isActive(uint256 agentId) external view returns (bool) {
        return _agents[agentId].active;
    }
}
