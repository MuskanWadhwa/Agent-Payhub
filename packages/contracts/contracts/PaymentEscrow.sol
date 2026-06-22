// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title IERC20
 * @dev Minimal interface for the USDC token on Avalanche Fuji.
 */
interface IERC20 {
    function transfer(address to, uint256 amount) external returns (bool);

    function transferFrom(address from, address to, uint256 amount)
        external
        returns (bool);

    function balanceOf(address account) external view returns (uint256);
}

/**
 * @title PaymentEscrow
 * @notice Holds USDC for AgentPayHub subtasks and releases it to specialist
 *         agents only after the validation agent approves the work. This is the
 *         on-chain settlement layer behind x402: the orchestrator funds an
 *         escrow per subtask, and an authorized settler (validation agent /
 *         facilitator) releases or refunds it.
 *
 *         Flow:
 *           1. orchestrator approves USDC to this contract, calls deposit()
 *           2. specialist executes, validator scores
 *           3. settler calls release()  -> funds go to agent wallet
 *              or refund()              -> funds go back to payer
 */
contract PaymentEscrow {
    enum State {
        NONE,
        FUNDED,
        RELEASED,
        REFUNDED
    }

    struct Escrow {
        bytes32 id;
        address payer;
        address payee; // specialist agent wallet
        uint256 amount; // USDC base units (6 decimals)
        State state;
        uint256 createdAt;
    }

    IERC20 public immutable token; // USDC
    address public owner;

    mapping(address => bool) public settlers; // validators/facilitators
    mapping(bytes32 => Escrow) private _escrows;

    event Deposited(
        bytes32 indexed id,
        address indexed payer,
        address indexed payee,
        uint256 amount
    );
    event Released(bytes32 indexed id, address indexed payee, uint256 amount);
    event Refunded(bytes32 indexed id, address indexed payer, uint256 amount);
    event SettlerUpdated(address indexed settler, bool allowed);
    event OwnershipTransferred(address indexed from, address indexed to);

    error NotOwner();
    error NotSettler();
    error ZeroAddress();
    error ZeroAmount();
    error EscrowExists();
    error EscrowNotFunded();
    error TransferFailed();

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    modifier onlySettler() {
        if (!settlers[msg.sender]) revert NotSettler();
        _;
    }

    constructor(address tokenAddress) {
        if (tokenAddress == address(0)) revert ZeroAddress();
        token = IERC20(tokenAddress);
        owner = msg.sender;
        settlers[msg.sender] = true;
        emit SettlerUpdated(msg.sender, true);
    }

    function setSettler(address settler, bool allowed) external onlyOwner {
        if (settler == address(0)) revert ZeroAddress();
        settlers[settler] = allowed;
        emit SettlerUpdated(settler, allowed);
    }

    function transferOwnership(address newOwner) external onlyOwner {
        if (newOwner == address(0)) revert ZeroAddress();
        emit OwnershipTransferred(owner, newOwner);
        owner = newOwner;
    }

    /**
     * @notice Fund an escrow for a subtask. Caller must have approved `amount`
     *         of USDC to this contract beforehand.
     * @param id     Unique escrow id (e.g. keccak256 of subtask id).
     * @param payee  Specialist agent payout wallet.
     * @param amount USDC base units to hold.
     */
    function deposit(bytes32 id, address payee, uint256 amount) external {
        if (payee == address(0)) revert ZeroAddress();
        if (amount == 0) revert ZeroAmount();
        if (_escrows[id].state != State.NONE) revert EscrowExists();

        _escrows[id] = Escrow({
            id: id,
            payer: msg.sender,
            payee: payee,
            amount: amount,
            state: State.FUNDED,
            createdAt: block.timestamp
        });

        bool ok = token.transferFrom(msg.sender, address(this), amount);
        if (!ok) revert TransferFailed();

        emit Deposited(id, msg.sender, payee, amount);
    }

    /**
     * @notice Release a funded escrow to the specialist after validation passes.
     */
    function release(bytes32 id) external onlySettler {
        Escrow storage e = _escrows[id];
        if (e.state != State.FUNDED) revert EscrowNotFunded();

        e.state = State.RELEASED;
        bool ok = token.transfer(e.payee, e.amount);
        if (!ok) revert TransferFailed();

        emit Released(id, e.payee, e.amount);
    }

    /**
     * @notice Refund a funded escrow back to the payer (validation failed).
     */
    function refund(bytes32 id) external onlySettler {
        Escrow storage e = _escrows[id];
        if (e.state != State.FUNDED) revert EscrowNotFunded();

        e.state = State.REFUNDED;
        bool ok = token.transfer(e.payer, e.amount);
        if (!ok) revert TransferFailed();

        emit Refunded(id, e.payer, e.amount);
    }

    // ── Views ──

    function getEscrow(bytes32 id) external view returns (Escrow memory) {
        return _escrows[id];
    }

    function stateOf(bytes32 id) external view returns (State) {
        return _escrows[id].state;
    }
}
