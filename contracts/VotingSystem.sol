// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract VotingSystem {
    // ─── Enums & Structs ─────────────────────────────────────────────────────

    enum ElectionState { NOT_STARTED, ACTIVE, ENDED }

    struct Candidate {
        uint256 id;
        string  name;
        string  party;
        uint256 voteCount;
    }

    // ─── State Variables ─────────────────────────────────────────────────────

    address public admin;
    ElectionState public state;

    Candidate[] private candidates;
    uint256 public totalVotes;

    mapping(address => bool) public isRegistered;
    mapping(address => bool) public hasVoted;

    // ─── Events ───────────────────────────────────────────────────────────────

    event CandidateAdded(uint256 indexed id, string name, string party);
    event VoterRegistered(address indexed voter);
    event ElectionStarted();
    event VoteRecorded(address indexed voter, uint256 timestamp);
    event ElectionEnded();

    // ─── Modifiers ────────────────────────────────────────────────────────────

    modifier onlyAdmin() {
        require(msg.sender == admin, "Not admin");
        _;
    }

    modifier inState(ElectionState _state) {
        require(state == _state, "Wrong election state");
        _;
    }

    // ─── Constructor ─────────────────────────────────────────────────────────

    constructor() {
        admin = msg.sender;
        state = ElectionState.NOT_STARTED;
    }

    // ─── Admin Functions ─────────────────────────────────────────────────────

    /// @notice Add a candidate before the election starts.
    function addCandidate(string calldata name, string calldata party)
        external
        onlyAdmin
        inState(ElectionState.NOT_STARTED)
    {
        require(bytes(name).length > 0, "Name cannot be empty");
        uint256 id = candidates.length;
        candidates.push(Candidate({ id: id, name: name, party: party, voteCount: 0 }));
        emit CandidateAdded(id, name, party);
    }

    /// @notice Register a single voter before the election starts.
    function registerVoter(address voter)
        external
        onlyAdmin
        inState(ElectionState.NOT_STARTED)
    {
        require(voter != address(0), "Zero address not allowed");
        require(!isRegistered[voter], "Already registered");
        isRegistered[voter] = true;
        emit VoterRegistered(voter);
    }

    /// @notice Register multiple voters at once before the election starts.
    function registerMultipleVoters(address[] calldata voters)
        external
        onlyAdmin
        inState(ElectionState.NOT_STARTED)
    {
        for (uint256 i = 0; i < voters.length; i++) {
            address voter = voters[i];
            require(voter != address(0), "Zero address not allowed");
            require(!isRegistered[voter], "Already registered");
            isRegistered[voter] = true;
            emit VoterRegistered(voter);
        }
    }

    /// @notice Start the election. Requires at least 2 candidates.
    function startElection()
        external
        onlyAdmin
        inState(ElectionState.NOT_STARTED)
    {
        require(candidates.length >= 2, "Need at least 2 candidates");
        state = ElectionState.ACTIVE;
        emit ElectionStarted();
    }

    /// @notice End the election.
    function endElection()
        external
        onlyAdmin
        inState(ElectionState.ACTIVE)
    {
        state = ElectionState.ENDED;
        emit ElectionEnded();
    }

    // ─── Voter Function ───────────────────────────────────────────────────────

    /// @notice Cast a vote for the given candidate ID.
    function vote(uint256 candidateId)
        external
        inState(ElectionState.ACTIVE)
    {
        require(isRegistered[msg.sender], "Not a registered voter");
        require(!hasVoted[msg.sender],    "Already voted");
        require(candidateId < candidates.length, "Invalid candidate ID");

        candidates[candidateId].voteCount++;
        totalVotes++;
        hasVoted[msg.sender] = true;

        emit VoteRecorded(msg.sender, block.timestamp);
    }

    // ─── View Functions ───────────────────────────────────────────────────────

    /// @notice Get a candidate by ID.
    function getCandidate(uint256 id)
        external
        view
        returns (Candidate memory)
    {
        require(id < candidates.length, "Invalid candidate ID");
        return candidates[id];
    }

    /// @notice Get all candidates.
    function getAllCandidates() external view returns (Candidate[] memory) {
        return candidates;
    }

    /// @notice Get the number of candidates.
    function getCandidateCount() external view returns (uint256) {
        return candidates.length;
    }

    /// @notice Get the current election state as a uint (0/1/2).
    function getElectionStatus() external view returns (ElectionState) {
        return state;
    }

    /// @notice Get the winning candidate IDs and their vote count.
    ///         Handles ties by returning all tied winners.
    function getWinner()
        external
        view
        inState(ElectionState.ENDED)
        returns (uint256[] memory winnerIds, uint256 winningVoteCount)
    {
        require(candidates.length > 0, "No candidates");

        // Find the highest vote count
        for (uint256 i = 0; i < candidates.length; i++) {
            if (candidates[i].voteCount > winningVoteCount) {
                winningVoteCount = candidates[i].voteCount;
            }
        }

        // Count winners with that vote count
        uint256 count = 0;
        for (uint256 i = 0; i < candidates.length; i++) {
            if (candidates[i].voteCount == winningVoteCount) {
                count++;
            }
        }

        // Collect their IDs
        winnerIds = new uint256[](count);
        uint256 idx = 0;
        for (uint256 i = 0; i < candidates.length; i++) {
            if (candidates[i].voteCount == winningVoteCount) {
                winnerIds[idx++] = candidates[i].id;
            }
        }
    }
}
