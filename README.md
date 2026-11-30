# CHORUS

[Live governance theater](https://halihalibt.github.io/chorus-genlayer/)

CHORUS is a GenLayer policy gate for treasury proposals. A governor pins the charter that controls the review. Anyone can submit a proposal and request independent semantic adjudication. The theater connects the exact proposal and charter clauses behind a ruling and shows the final transaction and document hashes.

## Proposal workflow

1. Connect an EIP-6963 wallet to Stable Studionet, chain ID 61999. Obtain test GEN through the Studio faucet for network execution fees.
2. Open **Propose**. Add a title, display name, reference budget and summary. Supply proposal text or a GitHub Raw URL pinned to a full commit SHA. The contract snapshots the active charter in the proposal record.
3. Select a pending proposal and choose **Trigger Constitutional Audit**. The UI tracks the transaction through finality, then reads back the confirmed verdict and evidence.
4. Compare the exact excerpts in the two document panes. The governor can use a qualifying permit once for the same proposal digest under the current charter. A permit receipt records governance authorization. External execution requires an integration that honors it.

## Decision and execution boundary

Each validator independently reads the proposal and charter and forms a `COMPLIANT`, `AMENDMENT` or `VETOED` decision. GenLayer verifies the document hashes, that both submitted quotes occur verbatim in the matching documents, and that independent semantic verdicts agree. Exact excerpt wording may differ between validators.

| Ruling | Meaning | Outcome |
| --- | --- | --- |
| `COMPLIANT` | Explicit compliance with applicable obligations | Eligible for a governance permit under the active charter |
| `AMENDMENT` | Required information is absent or ambiguous | Submit a revised proposal |
| `VETOED` | Explicit conflict with a binding charter rule | Permit unavailable |

Rulings are terminal. Charter rotation starts a new charter epoch and prevents consumption of permits from older epochs. Permit use requires the governor, the approved document digest, and a digest that has not already been consumed for that epoch. The governor role is fixed at deployment. Reference budgets are display metadata. CHORUS does not custody funds, execute transfers, or start a treasury timelock.

## StudioNet deployment

- Chain ID `61999` and RPC `https://studio.genlayer.com/api`.
- Contract `0x6E6F8935F1F71Fc1F0c4Fce9E7b578843b5A0A09`.
- [Deployment transaction](https://explorer-studio.genlayer.com/tx/0x96397dcd0d6051a9f52c033e7b888812b337144f961394a387a7f32550a4cd3d).
- The [treasury dispatch charter](fixtures/charter.md) is stored on-chain in this deployment.
- [Verification records](evidence/README.md) include the finalized receipts and state readbacks.

## Run locally

```sh
cd frontend
npm ci
npm run dev
npm run build
```

The frontend pins `genlayer-js` 2.2.0 for StudioNet fee estimation and authenticated writes. The contract runner is pinned in the source header. From the repository root, run `GENVM_VERSION=v0.2.12 genvm-lint check contracts/chorus_constitutional_guard.py --json` to reproduce the contract lint check.

CHORUS evaluates evidence in UTF-8 documents up to 12 KB. It does not independently verify claims about off-chain activity. Model verdicts can disagree and require a review retry if a proposal remains pending. The UI lists the 20 most recent proposals, with older records accessible by ID through `get_proposal`.
