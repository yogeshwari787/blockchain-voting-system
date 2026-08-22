const { expect } = require("chai");
const { anyValue } = require("@nomicfoundation/hardhat-chai-matchers/withArgs");
const { ethers } = require("hardhat");

describe("VotingSystem", function () {
  let voting;
  let admin, voter1, voter2, voter3, nonVoter;

  beforeEach(async function () {
    [admin, voter1, voter2, voter3, nonVoter] = await ethers.getSigners();
    const VotingSystem = await ethers.getContractFactory("VotingSystem");
    voting = await VotingSystem.deploy();
  });

  // ─── Deployment & Admin Setup ────────────────────────────────────────────

  describe("Deployment", function () {
    it("sets the deployer as admin", async function () {
      expect(await voting.admin()).to.equal(admin.address);
    });

    it("starts in NOT_STARTED state (0)", async function () {
      expect(await voting.getElectionStatus()).to.equal(0);
    });

    it("starts with zero candidates", async function () {
      expect(await voting.getCandidateCount()).to.equal(0);
    });
  });

  // ─── Candidate Registration ───────────────────────────────────────────────

  describe("addCandidate", function () {
    it("allows admin to add a candidate", async function () {
      await expect(voting.addCandidate("Alice", "Party A"))
        .to.emit(voting, "CandidateAdded")
        .withArgs(0, "Alice", "Party A");
      expect(await voting.getCandidateCount()).to.equal(1);
    });

    it("rejects non-admin", async function () {
      await expect(
        voting.connect(voter1).addCandidate("Alice", "Party A")
      ).to.be.revertedWith("Not admin");
    });

    it("rejects empty name", async function () {
      await expect(voting.addCandidate("", "Party A")).to.be.revertedWith(
        "Name cannot be empty"
      );
    });

    it("rejects adding candidate after election starts", async function () {
      await voting.addCandidate("Alice", "Party A");
      await voting.addCandidate("Bob", "Party B");
      await voting.registerVoter(voter1.address);
      await voting.startElection();
      await expect(voting.addCandidate("Charlie", "Party C")).to.be.revertedWith(
        "Wrong election state"
      );
    });
  });

  // ─── Voter Registration ───────────────────────────────────────────────────

  describe("registerVoter", function () {
    it("allows admin to register a voter", async function () {
      await expect(voting.registerVoter(voter1.address))
        .to.emit(voting, "VoterRegistered")
        .withArgs(voter1.address);
      expect(await voting.isRegistered(voter1.address)).to.be.true;
    });

    it("rejects non-admin", async function () {
      await expect(
        voting.connect(voter1).registerVoter(voter2.address)
      ).to.be.revertedWith("Not admin");
    });

    it("rejects the zero address", async function () {
      await expect(
        voting.registerVoter(ethers.ZeroAddress)
      ).to.be.revertedWith("Zero address not allowed");
    });

    it("rejects duplicate registration", async function () {
      await voting.registerVoter(voter1.address);
      await expect(voting.registerVoter(voter1.address)).to.be.revertedWith(
        "Already registered"
      );
    });

    it("rejects registration after election starts", async function () {
      await voting.addCandidate("Alice", "Party A");
      await voting.addCandidate("Bob", "Party B");
      await voting.startElection();
      await expect(voting.registerVoter(voter1.address)).to.be.revertedWith(
        "Wrong election state"
      );
    });
  });

  describe("registerMultipleVoters", function () {
    it("registers multiple voters in one call", async function () {
      await voting.registerMultipleVoters([voter1.address, voter2.address]);
      expect(await voting.isRegistered(voter1.address)).to.be.true;
      expect(await voting.isRegistered(voter2.address)).to.be.true;
    });

    it("rejects zero address in batch", async function () {
      await expect(
        voting.registerMultipleVoters([voter1.address, ethers.ZeroAddress])
      ).to.be.revertedWith("Zero address not allowed");
    });

    it("rejects duplicate in batch", async function () {
      await expect(
        voting.registerMultipleVoters([voter1.address, voter1.address])
      ).to.be.revertedWith("Already registered");
    });
  });

  // ─── Election Lifecycle ───────────────────────────────────────────────────

  describe("startElection", function () {
    it("requires at least 2 candidates", async function () {
      await voting.addCandidate("Alice", "Party A");
      await expect(voting.startElection()).to.be.revertedWith(
        "Need at least 2 candidates"
      );
    });

    it("starts with >= 2 candidates and emits ElectionStarted", async function () {
      await voting.addCandidate("Alice", "Party A");
      await voting.addCandidate("Bob", "Party B");
      await expect(voting.startElection()).to.emit(voting, "ElectionStarted");
      expect(await voting.getElectionStatus()).to.equal(1); // ACTIVE
    });

    it("rejects non-admin", async function () {
      await voting.addCandidate("Alice", "Party A");
      await voting.addCandidate("Bob", "Party B");
      await expect(
        voting.connect(voter1).startElection()
      ).to.be.revertedWith("Not admin");
    });
  });

  describe("endElection", function () {
    it("ends the election and emits ElectionEnded", async function () {
      await voting.addCandidate("Alice", "Party A");
      await voting.addCandidate("Bob", "Party B");
      await voting.startElection();
      await expect(voting.endElection()).to.emit(voting, "ElectionEnded");
      expect(await voting.getElectionStatus()).to.equal(2); // ENDED
    });

    it("rejects ending before it starts", async function () {
      await expect(voting.endElection()).to.be.revertedWith(
        "Wrong election state"
      );
    });

    it("rejects non-admin", async function () {
      await voting.addCandidate("Alice", "Party A");
      await voting.addCandidate("Bob", "Party B");
      await voting.startElection();
      await expect(
        voting.connect(voter1).endElection()
      ).to.be.revertedWith("Not admin");
    });
  });

  // ─── Voting ───────────────────────────────────────────────────────────────

  describe("vote", function () {
    beforeEach(async function () {
      await voting.addCandidate("Alice", "Party A");
      await voting.addCandidate("Bob", "Party B");
      await voting.registerVoter(voter1.address);
      await voting.registerVoter(voter2.address);
      await voting.startElection();
    });

    it("allows a registered voter to vote and increments voteCount", async function () {
      await expect(voting.connect(voter1).vote(0))
        .to.emit(voting, "VoteRecorded")
        .withArgs(voter1.address, anyValue); // timestamp varies per block

      const candidate = await voting.getCandidate(0);
      expect(candidate.voteCount).to.equal(1);
      expect(await voting.totalVotes()).to.equal(1);
    });

    it("marks voter as hasVoted after voting", async function () {
      await voting.connect(voter1).vote(0);
      expect(await voting.hasVoted(voter1.address)).to.be.true;
    });

    it("rejects double voting", async function () {
      await voting.connect(voter1).vote(0);
      await expect(voting.connect(voter1).vote(0)).to.be.revertedWith(
        "Already voted"
      );
    });

    it("rejects unregistered voter", async function () {
      await expect(
        voting.connect(nonVoter).vote(0)
      ).to.be.revertedWith("Not a registered voter");
    });

    it("rejects invalid candidate ID", async function () {
      await expect(voting.connect(voter1).vote(99)).to.be.revertedWith(
        "Invalid candidate ID"
      );
    });

    it("rejects voting before election starts", async function () {
      // Deploy fresh contract — state is NOT_STARTED
      const VotingSystem = await ethers.getContractFactory("VotingSystem");
      const fresh = await VotingSystem.deploy();
      await fresh.addCandidate("Alice", "Party A");
      await fresh.addCandidate("Bob", "Party B");
      await fresh.registerVoter(voter1.address);
      await expect(fresh.connect(voter1).vote(0)).to.be.revertedWith(
        "Wrong election state"
      );
    });

    it("rejects voting after election ends", async function () {
      await voting.endElection();
      await expect(voting.connect(voter1).vote(0)).to.be.revertedWith(
        "Wrong election state"
      );
    });
  });

  // ─── Winner Calculation ───────────────────────────────────────────────────

  describe("getWinner", function () {
    it("reverts if election is not ended", async function () {
      await expect(voting.getWinner()).to.be.revertedWith(
        "Wrong election state"
      );
    });

    it("returns the sole winner", async function () {
      await voting.addCandidate("Alice", "Party A");
      await voting.addCandidate("Bob", "Party B");
      await voting.registerVoter(voter1.address);
      await voting.registerVoter(voter2.address);
      await voting.registerVoter(voter3.address);
      await voting.startElection();

      await voting.connect(voter1).vote(0); // Alice +1
      await voting.connect(voter2).vote(0); // Alice +2
      await voting.connect(voter3).vote(1); // Bob   +1
      await voting.endElection();

      const [winnerIds, winningCount] = await voting.getWinner();
      expect(winnerIds.length).to.equal(1);
      expect(winnerIds[0]).to.equal(0n); // Alice
      expect(winningCount).to.equal(2n);
    });

    it("handles a tie between two candidates", async function () {
      await voting.addCandidate("Alice", "Party A");
      await voting.addCandidate("Bob", "Party B");
      await voting.registerVoter(voter1.address);
      await voting.registerVoter(voter2.address);
      await voting.startElection();

      await voting.connect(voter1).vote(0); // Alice +1
      await voting.connect(voter2).vote(1); // Bob   +1
      await voting.endElection();

      const [winnerIds, winningCount] = await voting.getWinner();
      expect(winnerIds.length).to.equal(2);
      expect(winnerIds.map(id => Number(id)).sort()).to.deep.equal([0, 1]);
      expect(winningCount).to.equal(1n);
    });
  });

  // ─── View Helpers ─────────────────────────────────────────────────────────

  describe("view helpers", function () {
    it("getCandidate returns correct data", async function () {
      await voting.addCandidate("Alice", "Party A");
      const c = await voting.getCandidate(0);
      expect(c.name).to.equal("Alice");
      expect(c.party).to.equal("Party A");
      expect(c.voteCount).to.equal(0n);
    });

    it("getAllCandidates returns all candidates", async function () {
      await voting.addCandidate("Alice", "Party A");
      await voting.addCandidate("Bob", "Party B");
      const all = await voting.getAllCandidates();
      expect(all.length).to.equal(2);
    });

    it("getCandidate reverts for invalid ID", async function () {
      await expect(voting.getCandidate(99)).to.be.revertedWith(
        "Invalid candidate ID"
      );
    });
  });
});
