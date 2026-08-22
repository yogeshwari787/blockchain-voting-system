# 🗳️ Blockchain Voting System

> An educational blockchain voting prototype built with **Hardhat** and **Solidity**.  
> Demonstrates smart contract fundamentals: admin access control, election state management, one-vote-per-wallet enforcement, and on-chain auditability.

> ⚠️ **This is a student learning project — not intended for real governmental or public elections.**

---

## 📌 What This Project Does

- Admin registers **candidates** and **eligible voter wallets** before the election starts
- Election moves through three enforced states: `NOT_STARTED → ACTIVE → ENDED`
- Each registered wallet can cast **exactly one vote** — double voting is rejected on-chain
- Vote counts update automatically on the blockchain — no central authority controls results
- After the election ends, `getWinner()` returns all winning candidate IDs (handles **ties**)
- Every action emits a **blockchain event** for a permanent, auditable trail

---

## 🛠️ Tech Stack

| Tool | Purpose |
|---|---|
| [Solidity ^0.8.20](https://docs.soliditylang.org/) | Smart contract language |
| [Hardhat](https://hardhat.org/) | Local blockchain, testing, deployment |
| [Chai](https://www.chaijs.com/) | Assertion library for tests |
| [ethers.js](https://docs.ethers.org/) | Blockchain interaction library |
| Node.js | Runtime environment |

---

## 📁 Project Structure

```
voting-minimal/
├── contracts/
│   └── VotingSystem.sol      # Main smart contract (Solidity ^0.8.20)
├── test/
│   └── VotingSystem.test.js  # 34 automated tests (all passing ✅)
├── scripts/
│   └── deploy.js             # Deployment script with sample election setup
├── hardhat.config.js         # Solidity 0.8.20, default Hardhat network
├── package.json              # Dependencies and npm scripts
├── .gitignore                # Excludes node_modules, artifacts, cache, .env
└── README.md                 # This file
```

---

## ⚙️ Smart Contract Overview (`VotingSystem.sol`)

### Election States
```solidity
enum ElectionState { NOT_STARTED, ACTIVE, ENDED }
```

### Key Data Structures
```solidity
struct Candidate {
    uint256 id;
    string  name;
    string  party;
    uint256 voteCount;
}

mapping(address => bool) public isRegistered;  // eligible voters
mapping(address => bool) public hasVoted;       // prevents double voting
```

### Functions

| Function | Who Can Call | State Required |
|---|---|---|
| `addCandidate(name, party)` | Admin only | NOT_STARTED |
| `registerVoter(address)` | Admin only | NOT_STARTED |
| `registerMultipleVoters(address[])` | Admin only | NOT_STARTED |
| `startElection()` | Admin only | NOT_STARTED (needs ≥ 2 candidates) |
| `vote(candidateId)` | Registered voter | ACTIVE |
| `endElection()` | Admin only | ACTIVE |
| `getWinner()` | Anyone | ENDED |
| `getAllCandidates()` | Anyone | Any |

### Events Emitted
```solidity
event CandidateAdded(uint256 indexed id, string name, string party);
event VoterRegistered(address indexed voter);
event ElectionStarted();
event VoteRecorded(address indexed voter, uint256 timestamp); // ← never emits the chosen candidate
event ElectionEnded();
```

> `VoteRecorded` intentionally **omits which candidate was voted for** to protect voter privacy.

---

## ✅ Test Coverage — 34/34 Passing

```
VotingSystem
  Deployment
    ✔ sets the deployer as admin
    ✔ starts in NOT_STARTED state (0)
    ✔ starts with zero candidates
  addCandidate
    ✔ allows admin to add a candidate
    ✔ rejects non-admin
    ✔ rejects empty name
    ✔ rejects adding candidate after election starts
  registerVoter
    ✔ allows admin to register a voter
    ✔ rejects non-admin
    ✔ rejects the zero address
    ✔ rejects duplicate registration
    ✔ rejects registration after election starts
  registerMultipleVoters
    ✔ registers multiple voters in one call
    ✔ rejects zero address in batch
    ✔ rejects duplicate in batch
  startElection
    ✔ requires at least 2 candidates
    ✔ starts with >= 2 candidates and emits ElectionStarted
    ✔ rejects non-admin
  endElection
    ✔ ends the election and emits ElectionEnded
    ✔ rejects ending before it starts
    ✔ rejects non-admin
  vote
    ✔ allows a registered voter to vote and increments voteCount
    ✔ marks voter as hasVoted after voting
    ✔ rejects double voting
    ✔ rejects unregistered voter
    ✔ rejects invalid candidate ID
    ✔ rejects voting before election starts
    ✔ rejects voting after election ends
  getWinner
    ✔ reverts if election is not ended
    ✔ returns the sole winner
    ✔ handles a tie between two candidates
  view helpers
    ✔ getCandidate returns correct data
    ✔ getAllCandidates returns all candidates
    ✔ getCandidate reverts for invalid ID

34 passing (1s)
```

---

## 🚀 Getting Started

### 1. Clone and install
```bash
git clone https://github.com/yogeshwari787/blockchain-voting-system.git
cd blockchain-voting-system
npm install
```

### 2. Run all tests
```bash
npx hardhat test
```

### 3. Start a local blockchain + deploy
```bash
# Terminal 1 — start local Hardhat node
npx hardhat node

# Terminal 2 — deploy the contract
npm run deploy
```

### 4. Interact via Hardhat console
```bash
npx hardhat console --network localhost
```
```js
// Connect to deployed contract
const V = await ethers.getContractAt("VotingSystem", "PASTE_DEPLOYED_ADDRESS")
const [admin, voter1, voter2] = await ethers.getSigners()

// Setup
await V.registerVoter(voter1.address)
await V.registerVoter(voter2.address)
await V.startElection()

// Vote
await V.connect(voter1).vote(0)  // vote for candidate 0
await V.connect(voter2).vote(1)  // vote for candidate 1

// Results
await V.endElection()
const [winnerIds, count] = await V.getWinner()
console.log("Winner IDs:", winnerIds.map(x => x.toString()))
```

---

## 🔒 Security & Privacy Limitations

This is a learning prototype. Known limitations include:

- **Wallet ≠ real identity** — no proof a wallet belongs to a unique real person
- **Public participation** — on a real chain, wallet addresses interacting are visible
- **Admin trust** — admin controls voter registration (centralised)
- **No ballot secrecy** — vote totals are public; advanced systems use ZK proofs or commit-reveal
- **No real ETH required** — runs on a local Hardhat test network with dummy accounts

---

## 🔮 Possible Future Improvements

- **Commit-reveal scheme** — hide votes until all wallets have committed
- **Zero-knowledge proofs** — e.g. [Semaphore](https://semaphore.pse.dev/) for anonymous voting
- **Decentralised identity** — replace admin allowlist with DID / Soulbound Tokens
- **Time-based windows** — use `block.timestamp` instead of manual start/end calls
- **React + MetaMask frontend** — browser UI for voters to connect and vote
- **Testnet deployment** — deploy to Sepolia/Polygon Amoy and verify on Etherscan

---

## 👨‍💻 Author

**Lohith Nandyal**  
B.Tech — Computer Science  
Educational blockchain project | Hardhat + Solidity | 2026

---

## 📄 License

MIT — free to use for learning and educational purposes.
