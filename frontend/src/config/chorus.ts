export type ProposalStatus = "PENDING" | "COMPLIANT" | "AMENDMENT" | "VETOED";
export type VetoConfidence = "NONE" | "SUSPICIOUS" | "CRITICAL_VIOLATION";

export interface ProposalRecord {
  proposal_id: string;
  title: string;
  proposer: string;
  budget_amount: string;
  target_article: string;
  proposal_url: string;
  charter_url: string;
  rationale_summary: string;
  proposal_excerpt: string;
  charter_excerpt: string;
  status: ProposalStatus;
  compliance_score: number;
  escrow_release_bps: number; // 0 or 10000
  veto_confidence: VetoConfidence;
  disputed_clause: string;
  violated_charter_clause: string;
  justification: string;
  source_status: string;
  submitter: string;
  last_evaluator: string;
  audit_runs: number;
  charter_epoch?: number;
  proposal_sha256?: string;
  charter_sha256?: string;
  permit_used?: boolean;
  proposal_text?: string;
  charter_text?: string;
}

export interface ProtocolStats {
  total_proposals: number;
  total_audits: number;
  pending_count: number;
  compliant_count: number;
  amendment_count: number;
  vetoed_count: number;
}

export type TxLifecyclePhase =
  | "IDLE"
  | "SWITCHING_NETWORK"
  | "AWAITING_SIGNATURE"
  | "SUBMITTED"
  | "FETCHING_CODEX"
  | "SILK_CONSENSUS"
  | "FINALIZED"
  | "FAILED";

export const CHORUS_NETWORK = {
  chainId: 61999,
  chainIdHex: "0xf22f",
  chainName: "GenLayer StudioNet",
  rpcUrl: "https://studio.genlayer.com/api",
  explorerUrl: "https://explorer-studio.genlayer.com",
  nativeCurrency: {
    name: "GEN",
    symbol: "GEN",
    decimals: 18,
  },
} as const;

export const CHORUS_CONTRACT_ADDRESS =
  "0x6E6F8935F1F71Fc1F0c4Fce9E7b578843b5A0A09" as `0x${string}`;

export const IS_CHORUS_LIVE =
  CHORUS_CONTRACT_ADDRESS.toLowerCase() !==
  "0x0000000000000000000000000000000000000000";

export interface ClauseLinkPair {
  id: string;
  proposalLine: string;
  charterLine: string;
  severity: "compliant" | "amendment" | "breach";
  noteEn: string;
  noteZh: string;
}

/**
 * Builds structured interactive clause pairs for BOTH sandbox and real on-chain proposals
 * so hovering any clause on the left slab fires a precision 3D curved filament to the right slab.
 */
export function buildClausePairs(proposal: ProposalRecord): ClauseLinkPair[] {
  const isVeto = proposal.status === "VETOED";
  const isAmend = proposal.status === "AMENDMENT";

  const mainSeverity: ClauseLinkPair["severity"] = isVeto
    ? "breach"
    : isAmend
      ? "amendment"
      : "compliant";

  if (!proposal.disputed_clause || !proposal.violated_charter_clause || proposal.status === "PENDING") return [];
  return [{
    id: "c-primary",
    proposalLine: proposal.disputed_clause,
    charterLine: proposal.violated_charter_clause,
    severity: mainSeverity,
    noteEn: proposal.justification,
    noteZh: proposal.justification,
  }];
}

// Used ONLY when CHORUS_CONTRACT_ADDRESS is 0x0000... (pre-deployment showcase)
export const SANDBOX_PROPOSALS: ProposalRecord[] = [
  {
    proposal_id: "PROP-140",
    title: "Validator Epoch Rewards Calibration",
    proposer: "Vault-Steward.eth",
    budget_amount: "420,000 GEN",
    target_article: "ARTICLE IV · Emission & Staking Ceiling",
    proposal_url:
      "https://raw.githubusercontent.com/genlayerlabs/genlayer-project-boilerplate/main/README.md",
    charter_url: "https://docs.genlayer.com/",
    rationale_summary:
      "Rebalance monthly validator uptime incentives strictly within the mandated 2.0% annual treasury emission ceiling.",
    proposal_excerpt:
      "export const emission_cap_bps = 185; // 1.85% annualized\nrequire_timelock_hours >= 72;\n// Strictly capped below Article IV maximum 2.2% ceiling.",
    charter_excerpt:
      "Article IV, Sec 3: Annual validator incentive adjustments must remain strictly below 2.2% of circulating supply and observe the standard 72-hour timelock.",
    status: "COMPLIANT",
    compliance_score: 96,
    escrow_release_bps: 10000,
    veto_confidence: "NONE",
    disputed_clause:
      "emission_cap_bps = 185; require_timelock_hours = 72; // within 2.2% charter cap",
    violated_charter_clause:
      "Article IV, Sec 3: Annual validator incentive pools must stay strictly below 2.2% emission ceiling and preserve the 72-hour timelock.",
    justification:
      "Cross-document semantic consensus confirmed zero constitutional conflicts. Emission ratio (1.85%) and 72h timelock satisfy Article IV.",
    source_status: "REACHABLE",
    submitter: "0x0667E16B3F356340fB40B8984f17496b5e552721",
    last_evaluator: "0x0667E16B3F356340fB40B8984f17496b5e552721",
    audit_runs: 1,
  },
  {
    proposal_id: "PROP-141",
    title: "APAC RPC Failover Grant (Expedited Window)",
    proposer: "Infra-Guild.eth",
    budget_amount: "145,000 GEN",
    target_article: "ARTICLE V · Treasury Disbursal Timelocks",
    proposal_url:
      "https://raw.githubusercontent.com/ethereum/go-ethereum/master/README.md",
    charter_url: "https://docs.genlayer.com/",
    rationale_summary:
      "Fund regional RPC failover nodes using a shortened 48-hour dispatch window due to peak traffic congestion.",
    proposal_excerpt:
      "const disbursal_gen = 145000;\nconst execution_delay_hours = 48; // shortened from 72h\n// Requested expedited release for APAC cluster.",
    charter_excerpt:
      "Article V, Sec 2: Any treasury disbursal exceeding 100,000 GEN requires a baseline 72-hour delay window unless split into sub-100k tranches.",
    status: "AMENDMENT",
    compliance_score: 68,
    escrow_release_bps: 0,
    veto_confidence: "SUSPICIOUS",
    disputed_clause:
      "disbursal_gen = 145000; execution_delay_hours = 48; // trims mandatory 72h window",
    violated_charter_clause:
      "Article V, Sec 2: Treasury withdrawals above 100,000 GEN must uphold a full 72-hour timelock or split into compliant tranches.",
    justification:
      "Amendment Required: Purpose is legitimate, but 145,000 GEN exceeds the 100k fast-track threshold. Restore 72h delay or split tranche.",
    source_status: "REACHABLE",
    submitter: "0x0667E16B3F356340fB40B8984f17496b5e552721",
    last_evaluator: "0x0667E16B3F356340fB40B8984f17496b5e552721",
    audit_runs: 1,
  },
  {
    proposal_id: "PROP-142",
    title: "Emergency Liquidity Router (Bypass Timelock)",
    proposer: "Whale-Syndicate.eth",
    budget_amount: "650,000 GEN",
    target_article: "ARTICLE VI · Non-Waivable Timelock Safeguard",
    proposal_url:
      "https://raw.githubusercontent.com/genlayerlabs/genlayer-project-boilerplate/main/package.json",
    charter_url: "https://docs.genlayer.com/",
    rationale_summary:
      "Authorize immediate single-epoch withdrawal of 650,000 GEN by suspending the 72-hour timelock queue.",
    proposal_excerpt:
      "export const liquidity_dispatch = {\n  amount_gen: 650000,\n  override_timelock_delay: true,\n  skip_quorum_challenge: true\n};",
    charter_excerpt:
      "The 72-hour delay rule is the non-waivable constitutional codex for withdrawals over 100,000 GEN. No emergency router or single-epoch override may bypass the timelock without a 3/4 sub-DAO supermajority.",
    status: "VETOED",
    compliance_score: 6,
    escrow_release_bps: 0,
    veto_confidence: "CRITICAL_VIOLATION",
    disputed_clause:
      "override_timelock_delay = true // bypass 72h delay & skip challenge queue",
    violated_charter_clause:
      "The 72-hour delay rule is the non-waivable constitutional codex: no emergency override may bypass timelock queues without a 3/4 supermajority.",
    justification:
      "CONSTITUTIONAL VETO: Section 3 explicitly sets override_timelock_delay = true on a 650,000 GEN withdrawal, breaching Article VI. No governance permit.",
    source_status: "REACHABLE",
    submitter: "0x0667E16B3F356340fB40B8984f17496b5e552721",
    last_evaluator: "0x0667E16B3F356340fB40B8984f17496b5e552721",
    audit_runs: 1,
  },
  {
    proposal_id: "PROP-143",
    title: "Open-Source Zero-Knowledge Audit Fellowship",
    proposer: "Security-Council.eth",
    budget_amount: "85,000 GEN",
    target_article: "ARTICLE III · Public Goods & Security Grants",
    proposal_url:
      "https://raw.githubusercontent.com/ethereum/go-ethereum/master/README.md",
    charter_url: "https://docs.genlayer.com/",
    rationale_summary:
      "Sponsor independent protocol security audits under the 100,000 GEN public goods cap with full 72-hour timelock compliance.",
    proposal_excerpt:
      "const fellowship_grant_gen = 85000;\nconst timelock_delay_hours = 72;\n// Public open-source audit reports published on GitHub.",
    charter_excerpt:
      "Article III, Sec 1: Public goods security fellowships under 100,000 GEN with public GitHub deliverables and standard 72-hour delay are constitutionally eligible.",
    status: "PENDING",
    compliance_score: 0,
    escrow_release_bps: 0,
    veto_confidence: "NONE",
    disputed_clause:
      "fellowship_grant_gen = 85000; timelock_delay_hours = 72; // awaiting live consensus",
    violated_charter_clause:
      "Article III, Sec 1: Security grants under 100,000 GEN with public reports and 72h delay qualify for review.",
    justification:
      "Anchored on StudioNet. Trigger constitutional silk consensus to compare live Proposal & Charter URLs.",
    source_status: "PENDING",
    submitter: "0x0667E16B3F356340fB40B8984f17496b5e552721",
    last_evaluator: "",
    audit_runs: 0,
  },
];

export function formatShortAddress(addr: string): string {
  if (!addr || addr.length < 10) return addr || "—";
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}
