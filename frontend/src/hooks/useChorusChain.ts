import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "genlayer-js";
import { studionet } from "genlayer-js/chains";
import { TransactionHashVariant, type TransactionHash } from "genlayer-js/types";
import {
  CHORUS_CONTRACT_ADDRESS,
  CHORUS_NETWORK,
  IS_CHORUS_LIVE,
  SANDBOX_PROPOSALS,
  type ProposalRecord,
  type ProposalStatus,
  type ProtocolStats,
  type TxLifecyclePhase,
  type VetoConfidence,
} from "../config/chorus";
import type { SilkPulseSignal } from "../components/stage/ParticleSilkCanvas";
import { chorusAudio } from "../utils/chorusAudio";
import type { EIP1193Provider } from "./useMultiWallet";

export interface CreateProposalPayload {
  title: string;
  proposer: string;
  budgetAmount: string;
  targetArticle: string;
  proposalUrl: string;
  charterUrl: string;
  rationaleSummary: string;
  proposalText?: string;
}

export interface TxFeedbackState {
  phase: TxLifecyclePhase;
  txHash: string | null;
  error: string | null;
  targetProposalId: string | null;
}

interface UseChorusChainParams {
  account: `0x${string}` | null;
  provider: EIP1193Provider | null;
  ensureStudioNet: () => Promise<boolean>;
}

function unwrapGenLayerValue(value: unknown): unknown {
  if (typeof value === "bigint") return Number(value);
  if (value instanceof Map) {
    const obj: Record<string, unknown> = {};
    value.forEach((v, k) => {
      obj[String(k)] = unwrapGenLayerValue(v);
    });
    return obj;
  }
  if (Array.isArray(value)) return value.map(unwrapGenLayerValue);
  if (value && typeof value === "object") {
    const obj: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      obj[k] = unwrapGenLayerValue(v);
    }
    return obj;
  }
  return value;
}

function toSafeStatus(raw: unknown): ProposalStatus {
  const s = String(raw ?? "PENDING").toUpperCase();
  if (s === "COMPLIANT" || s === "AMENDMENT" || s === "VETOED") return s;
  return "PENDING";
}

function toSafeConfidence(raw: unknown): VetoConfidence {
  const s = String(raw ?? "NONE").toUpperCase();
  if (s === "SUSPICIOUS" || s === "CRITICAL_VIOLATION") return s;
  return "NONE";
}

function normalizeProposal(raw: unknown): ProposalRecord {
  const rec = (unwrapGenLayerValue(raw) ?? {}) as Record<string, unknown>;
  return {
    proposal_id: String(rec.proposal_id ?? ""),
    title: String(rec.title ?? ""),
    proposer: String(rec.proposer ?? ""),
    budget_amount: String(rec.budget_amount ?? "0 GEN"),
    target_article: String(rec.target_article ?? ""),
    proposal_url: String(rec.proposal_url ?? ""),
    charter_url: String(rec.charter_url ?? ""),
    rationale_summary: String(rec.rationale_summary ?? ""),
    proposal_excerpt: String(rec.proposal_excerpt ?? ""),
    charter_excerpt: String(rec.charter_excerpt ?? ""),
    status: toSafeStatus(rec.status),
    compliance_score: Number(rec.compliance_score ?? 0),
    escrow_release_bps: Number(rec.escrow_release_bps ?? 0),
    veto_confidence: toSafeConfidence(rec.veto_confidence),
    disputed_clause: String(rec.disputed_clause ?? ""),
    violated_charter_clause: String(rec.violated_charter_clause ?? ""),
    justification: String(rec.justification ?? ""),
    source_status: String(rec.source_status ?? "PENDING"),
    submitter: String(rec.submitter ?? ""),
    last_evaluator: String(rec.last_evaluator ?? ""),
    audit_runs: Number(rec.audit_runs ?? 0),
    charter_epoch: Number(rec.charter_epoch ?? 0),
    proposal_sha256: String(rec.proposal_sha256 ?? ""),
    charter_sha256: String(rec.charter_sha256 ?? ""),
    permit_used: Boolean(rec.permit_used),
    proposal_text: String(rec.proposal_text ?? ""),
    charter_text: String(rec.charter_text ?? ""),
  };
}

function computeStatsFromList(list: ProposalRecord[]): ProtocolStats {
  return {
    total_proposals: list.length,
    total_audits: list.reduce((sum, p) => sum + p.audit_runs, 0),
    pending_count: list.filter((p) => p.status === "PENDING").length,
    compliant_count: list.filter((p) => p.status === "COMPLIANT").length,
    amendment_count: list.filter((p) => p.status === "AMENDMENT").length,
    vetoed_count: list.filter((p) => p.status === "VETOED").length,
  };
}

function normalizeStats(raw: unknown, list: ProposalRecord[]): ProtocolStats {
  const rec = (unwrapGenLayerValue(raw) ?? {}) as Record<string, unknown>;
  if (typeof rec.total_proposals === "number") {
    return {
      total_proposals: Number(rec.total_proposals ?? 0),
      total_audits: Number(rec.total_audits ?? 0),
      pending_count: Number(rec.pending_count ?? 0),
      compliant_count: Number(rec.compliant_count ?? 0),
      amendment_count: Number(rec.amendment_count ?? 0),
      vetoed_count: Number(rec.vetoed_count ?? 0),
    };
  }
  return computeStatsFromList(list);
}

interface PendingWrite {
  hash: TransactionHash;
  kind: "create" | "evaluate" | "permit";
  id: string;
  owner: string;
}
export interface CharterRecord {
  article: string;
  url: string;
  inline: string;
  epoch: number;
  governor: string;
}
const pendingKey = `chorus:${CHORUS_NETWORK.chainId}:${CHORUS_CONTRACT_ADDRESS}:pending`;
function restoredWrite(): PendingWrite | null {
  try {
    const saved = JSON.parse(localStorage.getItem(pendingKey) ?? "null") as PendingWrite | null;
    return saved && /^0x[\da-f]{64}$/i.test(saved.hash) ? saved : null;
  } catch {
    return null;
  }
}

function formatReadableError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? "Unknown error");
  const match = raw.match(/(EXPECTED|EXTERNAL|TRANSIENT|LLM_ERROR):\s*([^\n}]+)/);
  if (match) return `${match[1]}: ${match[2].trim()}`;
  return raw.length > 220 ? `${raw.slice(0, 220)}...` : raw;
}

export function useChorusChain({
  account,
  provider,
  ensureStudioNet,
}: UseChorusChainParams) {
  const [proposals, setProposals] = useState<ProposalRecord[]>(
    IS_CHORUS_LIVE ? [] : SANDBOX_PROPOSALS
  );
  const [stats, setStats] = useState<ProtocolStats>(
    IS_CHORUS_LIVE
      ? {
          total_proposals: 0,
          total_audits: 0,
          pending_count: 0,
          compliant_count: 0,
          amendment_count: 0,
          vetoed_count: 0,
        }
      : computeStatsFromList(SANDBOX_PROPOSALS)
  );
  const [rpcStatus, setRpcStatus] = useState<
    "syncing" | "live" | "sandbox" | "offline"
  >(IS_CHORUS_LIVE ? "syncing" : "sandbox");

  const [auditingId, setAuditingId] = useState<string | null>(null);
  const [pulseSignal, setPulseSignal] = useState<SilkPulseSignal | null>(null);
  const [txFeedback, setTxFeedback] = useState<TxFeedbackState>({
    phase: "IDLE",
    txHash: null,
    error: null,
    targetProposalId: null,
  });

  const pulseSeqRef = useRef<number>(1);
  const stageTimerRef = useRef<number | null>(null);

  const emitPulse = useCallback((mode: SilkPulseSignal["mode"]) => {
    pulseSeqRef.current += 1;
    setPulseSignal({ mode, seq: pulseSeqRef.current });
  }, []);

  const clearStageTimer = useCallback(() => {
    if (stageTimerRef.current !== null) {
      window.clearInterval(stageTimerRef.current);
      stageTimerRef.current = null;
    }
  }, []);

  const createReadOnlyClient = useCallback(() => {
    return createClient({
      chain: studionet,
      endpoint: CHORUS_NETWORK.rpcUrl,
    });
  }, []);

  const [charter, setCharter] = useState<CharterRecord | null>(null);
  const [pending, setPending] = useState<PendingWrite | null>(restoredWrite);
  const signing = useRef(false);

  const readFinal = useCallback((functionName: string, args: string[] = []) =>
    createReadOnlyClient().readContract({
      address: CHORUS_CONTRACT_ADDRESS, functionName, args,
      transactionHashVariant: TransactionHashVariant.LATEST_FINAL,
    }), [createReadOnlyClient]);

  const remember = useCallback((write: PendingWrite | null) => {
    setPending(write);
    try {
      if (write) localStorage.setItem(pendingKey, JSON.stringify(write));
      else localStorage.removeItem(pendingKey);
    } catch {
      // Keep the active session tracking if browser storage is unavailable.
    }
  }, []);

  const refreshProposals = useCallback(async () => {
    if (!IS_CHORUS_LIVE) return;
    try {
      const [rawList, rawStats, rawCharter] = await Promise.all([
        readFinal("list_proposals"), readFinal("get_protocol_stats"), readFinal("get_charter"),
      ]);
      if (!Array.isArray(rawList)) throw new Error("Missing proposal list");
      const rows = rawList.map(normalizeProposal);
      setProposals(rows);
      setStats(normalizeStats(rawStats, rows));
      setCharter(unwrapGenLayerValue(rawCharter) as CharterRecord);
      setRpcStatus("live");
    } catch {
      setRpcStatus("offline");
    }
  }, [readFinal]);

  useEffect(() => {
    if (!IS_CHORUS_LIVE) return;
    void refreshProposals();
    const timer = window.setInterval(() => void refreshProposals(), 30000);
    return () => { window.clearInterval(timer); clearStageTimer(); };
  }, [refreshProposals, clearStageTimer]);

  useEffect(() => {
    if (!IS_CHORUS_LIVE || !pending) return;
    const targetProposalId = pending.kind === "create" ? null : pending.id;
    const client = createReadOnlyClient();
    let stopped = false;
    let timer = 0;
    const report = (phase: TxLifecyclePhase, error: string | null = null) =>
      setTxFeedback({ phase, txHash: pending.hash, error, targetProposalId });
    const finish = () => {
      signing.current = false;
      remember(null);
      setAuditingId(null);
    };
    if (pending.kind === "evaluate") {
      setAuditingId(pending.id);
      emitPulse("harmonic");
    }
    report("SUBMITTED");
    const poll = async () => {
      try {
        const raw = await client.getTransaction({ hash: pending.hash });
        if (stopped) return;
        const tx = unwrapGenLayerValue(raw) as Record<string, unknown>;
        const phase = String(tx.statusName ?? tx.status_name ?? tx.status ?? "");
        const result = String(tx.resultName ?? tx.result_name ?? "");
        const execution = String(tx.txExecutionResultName ?? "");
        if (["CANCELED", "UNDETERMINED", "VALIDATORS_TIMEOUT", "LEADER_TIMEOUT"].includes(phase) ||
            (phase === "FINALIZED" && (!["FINISHED_WITH_RETURN", "SUCCESS"].includes(execution) ||
             !["AGREE", "MAJORITY_AGREE", "UNANIMOUS_AGREE"].includes(result)))) {
          finish();
          report("FAILED", `${phase} · ${execution} · ${result}`);
          return;
        }
        if (phase === "FINALIZED") {
          const snapshot = await (pending.kind === "create"
            ? readFinal("get_dispatch", [pending.owner, pending.id])
            : readFinal("get_proposal", [pending.id]));
          if (stopped) return;
          const record = normalizeProposal(snapshot);
          if (!record.proposal_id || (pending.kind === "evaluate" &&
              (record.status === "PENDING" || !record.audit_runs || !record.charter_sha256 || !record.proposal_sha256)) ||
              (pending.kind === "permit" && !record.permit_used)) throw new Error("Waiting for finalized readback");
          setProposals((previous) => [...previous.filter((p) => p.proposal_id !== record.proposal_id), record]
            .sort((a, b) => Number(a.proposal_id.slice(5)) - Number(b.proposal_id.slice(5))).slice(-20));
          setTxFeedback({ phase: "FINALIZED", txHash: pending.hash, error: null, targetProposalId: record.proposal_id });
          finish();
          void refreshProposals();
          if (pending.kind === "evaluate") {
            emitPulse(record.status === "VETOED" ? "veto" : record.status === "AMENDMENT" ? "amend" : "compliant");
            chorusAudio.playVerdictRuling(record.status);
          }
          return;
        }
        report(["ACCEPTED", "REVEALING", "COMMITTING", "READY_TO_FINALIZE"].includes(phase) ? "SILK_CONSENSUS" : "SUBMITTED");
      } catch {
        if (!stopped) report("SUBMITTED", "Retrying StudioNet receipt or finalized state.");
      }
      if (!stopped) timer = window.setTimeout(() => void poll(), 4000);
    };
    void poll();
    return () => { stopped = true; window.clearTimeout(timer); };
  }, [pending, createReadOnlyClient, readFinal, refreshProposals, emitPulse, remember]);

  const broadcast = useCallback(async (kind: PendingWrite["kind"], id: string, method: string, args: string[]) => {
    if (!account || !provider || signing.current || pending) return;
    signing.current = true;
    const targetProposalId = kind === "create" ? null : id;
    const report = (phase: TxLifecyclePhase, error: string | null = null, txHash: string | null = null) =>
      setTxFeedback({ phase, txHash, error, targetProposalId });
    try {
      report("SWITCHING_NETWORK");
      if (!await ensureStudioNet()) throw new Error("Switch to StudioNet (61999).");
      const client = createClient({ chain: studionet, endpoint: CHORUS_NETWORK.rpcUrl, account, provider });
      const { distribution, feeValue } = await client.estimateTransactionFees();
      if (await client.getBalance({ address: account }) < feeValue) throw new Error("Insufficient StudioNet test GEN.");
      report("AWAITING_SIGNATURE");
      const hash = await client.writeContract({
        address: CHORUS_CONTRACT_ADDRESS, functionName: method, args, value: 0n,
        fees: { distribution, feeValue },
      }) as TransactionHash;
      remember({ hash, kind, id, owner: account });
    } catch (error) {
      signing.current = false;
      const message = formatReadableError(error);
      report("FAILED", message, message.match(/0x[\da-f]{64}/i)?.[0] ?? null);
    }
  }, [account, provider, pending, ensureStudioNet, remember]);

  const createProposal = useCallback(
    async (payload: CreateProposalPayload): Promise<string | null> => {
      if (!IS_CHORUS_LIVE) {
        const nextNum = 140 + proposals.length;
        const newId = `PROP-${nextNum}`;
        const item: ProposalRecord = {
          proposal_id: newId,
          title: payload.title.trim(),
          proposer: payload.proposer.trim(),
          budget_amount: payload.budgetAmount.trim(),
          target_article: payload.targetArticle.trim(),
          proposal_url: payload.proposalUrl.trim(),
          charter_url: payload.charterUrl.trim(),
          rationale_summary: payload.rationaleSummary.trim(),
          proposal_excerpt: `// Pending live GenVM fetch from ${payload.proposalUrl.trim()}\n// Summary: ${payload.rationaleSummary.trim()}`,
          charter_excerpt: `// Anchored against ${payload.targetArticle.trim()} (${payload.charterUrl.trim()})`,
          status: "PENDING",
          compliance_score: 0,
          escrow_release_bps: 0,
          veto_confidence: "NONE",
          disputed_clause: payload.rationaleSummary.trim(),
          violated_charter_clause: `${payload.targetArticle.trim()}: Awaiting cross-document semantic verification.`,
          justification:
            "Proposal anchored in local theater sandbox. Trigger Constitutional Silk Audit to evaluate.",
          source_status: "PENDING",
          submitter: account ?? "0x0667E16B3F356340fB40B8984f17496b5e552721",
          last_evaluator: "",
          audit_runs: 0,
        };
        const nextList = [...proposals, item];
        setProposals(nextList);
        setStats(computeStatsFromList(nextList));
        emitPulse("harmonic");
        chorusAudio.playSilkResonance(2);
        return newId;
      }

      if (!charter) return null;
      const id = [...crypto.getRandomValues(new Uint8Array(16))]
        .map(value => value.toString(16).padStart(2, "0")).join("");
      await broadcast("create", id, "create_proposal", [
        payload.title.trim(), payload.proposer.trim(), payload.budgetAmount.trim(), charter.article,
        payload.proposalUrl.trim(), charter.url, payload.rationaleSummary.trim(), id, payload.proposalText?.trim() ?? "",
      ]);
      return null;
    },
    [proposals, account, emitPulse, charter, broadcast]
  );

  const evaluateProposal = useCallback(
    async (proposalId: string): Promise<ProposalRecord | null> => {
      clearStageTimer();

      // Interactive Theater Sandbox Audit
      if (!IS_CHORUS_LIVE) {
        const existing = proposals.find((p) => p.proposal_id === proposalId);
        if (!existing) return null;

        setAuditingId(proposalId);
        emitPulse("harmonic");
        chorusAudio.playSilkResonance(0);
        setTxFeedback({
          phase: "FETCHING_CODEX",
          txHash: null,
          error: null,
          targetProposalId: proposalId,
        });

        let tickCount = 0;
        await new Promise<void>((resolve) => {
          stageTimerRef.current = window.setInterval(() => {
            tickCount += 1;
            chorusAudio.playSilkResonance(tickCount % 5);
            if (tickCount === 2) {
              setTxFeedback({
                phase: "SILK_CONSENSUS",
                txHash: null,
                error: null,
                targetProposalId: proposalId,
              });
            }
            if (tickCount >= 4) {
              clearStageTimer();
              resolve();
            }
          }, 560);
        });

        const rawText = `${existing.title} ${existing.rationale_summary} ${existing.disputed_clause}`.toLowerCase();
        const isBreach =
          existing.status === "VETOED" ||
          rawText.includes("bypass") ||
          rawText.includes("override") ||
          rawText.includes("skip_quorum");
        const isAmend =
          !isBreach &&
          (existing.status === "AMENDMENT" ||
            rawText.includes("48-hour") ||
            rawText.includes("expedited") ||
            rawText.includes("shorten"));

        const updatedRec: ProposalRecord = isBreach
          ? {
              ...existing,
              status: "VETOED",
              compliance_score: 6,
              escrow_release_bps: 0,
              veto_confidence: "CRITICAL_VIOLATION",
              disputed_clause:
                existing.disputed_clause ||
                "override_timelock_delay = true // bypass 72h delay",
              violated_charter_clause:
                existing.violated_charter_clause ||
                "Article VI: The 72-hour timelock delay is non-waivable without a 3/4 supermajority.",
              justification:
                "CONSTITUTIONAL VETO: Cross-document consensus confirmed an unauthorized timelock override. No governance permit.",
              source_status: "REACHABLE",
              last_evaluator:
                account ?? "0x0667E16B3F356340fB40B8984f17496b5e552721",
              audit_runs: existing.audit_runs + 1,
            }
          : isAmend
            ? {
                ...existing,
                status: "AMENDMENT",
                compliance_score: 69,
                escrow_release_bps: 0,
                veto_confidence: "SUSPICIOUS",
                justification:
                  "AMENDMENT REQUIRED: Proposal touches Article V fast-track thresholds. Restore 72h timelock or split tranches.",
                source_status: "REACHABLE",
                last_evaluator:
                  account ?? "0x0667E16B3F356340fB40B8984f17496b5e552721",
                audit_runs: existing.audit_runs + 1,
              }
            : {
                ...existing,
                status: "COMPLIANT",
                compliance_score: 96,
                escrow_release_bps: 10000,
                veto_confidence: "NONE",
                justification:
                  "CONSTITUTIONALLY COMPLIANT: Independent AI validators verified full alignment with DAO Charter. Eligible for a governance permit.",
                source_status: "REACHABLE",
                last_evaluator:
                  account ?? "0x0667E16B3F356340fB40B8984f17496b5e552721",
                audit_runs: existing.audit_runs + 1,
              };

        const nextList = proposals.map((p) =>
          p.proposal_id === proposalId ? updatedRec : p
        );
        setProposals(nextList);
        setStats(computeStatsFromList(nextList));

        emitPulse(
          updatedRec.status === "VETOED"
            ? "veto"
            : updatedRec.status === "AMENDMENT"
              ? "amend"
              : "compliant"
        );
        chorusAudio.playVerdictRuling(updatedRec.status);

        setTxFeedback({
          phase: "FINALIZED",
          txHash: null,
          error: null,
          targetProposalId: proposalId,
        });

        window.setTimeout(() => {
          setAuditingId(null);
        }, 900);

        return updatedRec;
      }

      await broadcast("evaluate", proposalId, "evaluate_proposal", [proposalId]);
      return null;
    },
    [proposals, account, clearStageTimer, emitPulse, broadcast]
  );

  const consumePermit = useCallback((record: ProposalRecord) =>
    broadcast("permit", record.proposal_id, "consume_permit", [record.proposal_id, record.proposal_sha256 ?? ""]),
  [broadcast]);

  const resetTxFeedback = useCallback(() => {
    setTxFeedback({
      phase: "IDLE",
      txHash: null,
      error: null,
      targetProposalId: null,
    });
  }, []);

  return {
    proposals,
    stats,
    rpcStatus,
    isSandboxMode: !IS_CHORUS_LIVE,
    auditingId,
    pulseSignal,
    txFeedback,
    charter,
    consumePermit,
    refreshProposals,
    createProposal,
    evaluateProposal,
    resetTxFeedback,
    emitPulse,
  };
}
