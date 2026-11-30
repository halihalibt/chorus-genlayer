# CHORUS verification

Network: Stable Studionet (61999). Contract: `0x6E6F8935F1F71Fc1F0c4Fce9E7b578843b5A0A09`.

- [Contract linter output](genvm-lint.json) records the runner-backed contract check.
- [StudioNet receipts and readbacks](studionet.json) contain the deployment, proposal workflow, permit consumption, vote records and `LATEST_FINAL` state.
- [Charter](../fixtures/charter.md) and [proposal texts](../fixtures/proposals.json) are synthetic governance inputs submitted to the real StudioNet contract. The deployed charter and these proposals were stored directly on-chain.

The deployment receipt contains the original source bytes. The recorded SHA-256 was checked against the repository contract. All writes count only after successful `FINALIZED` execution. A proposal can remain `PENDING` after its creation transaction has finalized.

## Finalized workflow

| Proposal | Final-state ruling | Reviews | Explorer |
| --- | --- | --- | --- |
| `PROP-001` | `COMPLIANT` | 1 | [evaluate-0](https://explorer-studio.genlayer.com/tx/0xf322a964d60813bc01f7ee2c16aea31233a2408492d127401d01f126652c9445) |
| `PROP-002` | `VETOED` | 1 | [evaluate-1](https://explorer-studio.genlayer.com/tx/0xdf3cc957b32005f5ce3b558a78cc151af0cbecdaed27b4278e3d4e31f8d6ff49) |
| `PROP-003` | `PENDING` | 0 | [create-2](https://explorer-studio.genlayer.com/tx/0x238985a90ef61d39eef3aae078dca28070206e41f6afa2a0986b87f72d3f65a1) |

The governor consumed the compliant proposal’s digest-bound permit in the [permit transaction](https://explorer-studio.genlayer.com/tx/0x8be603e7ca33f2515f067b508662a3536b6cb0f9bca24f74d10f7adc916caae2). The finalized readback records `permit_used=true`. All seven transactions in the SDK workflow, including deployment, returned successfully with majority agreement. [Permit rejection simulations](permit-simulations.json) use StudioNet `gen_call` against finalized state, separate from the broadcast receipts. The RPC returned generic execution failures for the replay, veto, and non-governor cases.

## Browser wallet workflow

`PROP-004` was [submitted from the browser](https://explorer-studio.genlayer.com/tx/0xe917dc19909bcbb7774d5f1c9fa704ef2942efeaf52c936a39fbf93679dc7edf) and later [audited from the browser](https://explorer-studio.genlayer.com/tx/0x5fd8c51e5c5d8c76a5bde2d3da69f1c540cd34e44ca2f60b6e052dffc71d4b2e) in two sessions with temporary EIP-6963 software test wallets. The application displayed successful finality and readback for both writes. The second session selected the existing proposal. The charter requires a minimum queue time. The proposal omits a duration and received `AMENDMENT` with no permit. Both transactions returned successfully with majority agreement. [Browser receipts](browser.json) contain the recorded wallet requests and final ledger state.

The browser test used the production build served locally and the official StudioNet RPC. Consumer wallet extensions and externally hosted documents were outside this run's verification scope.
