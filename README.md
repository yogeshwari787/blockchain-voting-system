# Voting Minimal

An **educational blockchain voting prototype** built with Hardhat and Solidity.

- One vote per wallet address
- Admin-controlled election phases (NOT\_STARTED → ACTIVE → ENDED)
- Candidate and voter registration before the election starts
- Tie-aware winner calculation

> ⚠️ **Not for real elections.** This is a learning project only.

## Commands

```bash
# Install dependencies
npm install

# Run all tests
npx hardhat test

# Start a local node (terminal 1), then deploy (terminal 2)
npx hardhat node
npm run deploy
```
