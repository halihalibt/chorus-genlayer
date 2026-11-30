import React from "react";
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  Loader2,
  Scale,
  X,
} from "lucide-react";
import type { ProposalRecord } from "../../config/chorus";
import type { ChorusDict, Locale } from "../../i18n/dictionary";
import type { TxFeedbackState } from "../../hooks/useChorusChain";

interface ProposalCarouselProps {
  proposals: ProposalRecord[];
  selectedProposal: ProposalRecord | null;
  auditing: boolean;
  isConnected: boolean;
  isSandboxMode: boolean;
  txFeedback: TxFeedbackState;
  locale: Locale;
  t: ChorusDict;
  onSelectProposal: (id: string) => void;
  onStepProposal: (delta: number) => void;
  onTriggerAudit: (id: string) => void;
  onConsumePermit?: () => void;
  onToggleWhaleBreach: () => void;
  onOpenWallet: () => void;
  onResetTx: () => void;
}

export const ProposalCarousel: React.FC<ProposalCarouselProps> = ({
  proposals,
  selectedProposal,
  auditing,
  isConnected,
  isSandboxMode,
  txFeedback,
  locale,
  t,
  onSelectProposal,
  onStepProposal,
  onTriggerAudit,
  onConsumePermit,
  onToggleWhaleBreach,
  onOpenWallet,
  onResetTx,
}) => {
  const activeIdx = Math.max(
    0,
    proposals.findIndex((p) => p.proposal_id === selectedProposal?.proposal_id)
  );
  const progressPct =
    proposals.length > 1
      ? (activeIdx / (proposals.length - 1)) * 100
      : 100;

  const isBreachActive = selectedProposal?.status === "VETOED";
  const eligible = selectedProposal?.escrow_release_bps === 10000;

  const showTxBanner =
    txFeedback.phase !== "IDLE" &&
    txFeedback.targetProposalId === selectedProposal?.proposal_id;

  const txLabel =
    txFeedback.phase === "SWITCHING_NETWORK"
      ? t.txSwitching
      : txFeedback.phase === "AWAITING_SIGNATURE"
        ? t.txSign
        : txFeedback.phase === "SUBMITTED"
          ? t.txSubmitted
          : txFeedback.phase === "FETCHING_CODEX"
            ? t.txFetching
            : txFeedback.phase === "SILK_CONSENSUS"
              ? t.txConsensus
              : txFeedback.phase === "FINALIZED"
                ? t.txFinalized
                : txFeedback.error || t.txFailed;

  const getStatusColor = (status: string, selected: boolean) => {
    if (status === "VETOED") {
      return selected ? "text-rose-400" : "text-rose-400/55";
    }
    if (status === "AMENDMENT") {
      return selected ? "text-amber-300" : "text-amber-300/55";
    }
    if (status === "COMPLIANT") {
      return selected ? "text-teal-300" : "text-teal-300/55";
    }
    return selected ? "text-slate-200" : "text-slate-500";
  };

  // Crisp single-line labels so bottom-right never wraps onto two cramped lines
  const whaleLabel =
    locale === "zh"
      ? isBreachActive
        ? "违宪态"
        : "越权演示"
      : isBreachActive
        ? "BREACH"
        : "WHALE DEMO";

  const auditLabel = auditing
    ? locale === "zh"
      ? "共识收敛中..."
      : "AUDITING..."
    : locale === "zh"
      ? "发起合宪审查"
      : isSandboxMode
        ? "RUN SILK AUDIT"
        : selectedProposal && selectedProposal.audit_runs > 0
          ? "RE-RUN AUDIT"
          : "RUN AUDIT";

  return (
    <footer className="relative z-20 mx-auto grid w-full max-w-[1440px] grid-cols-1 items-end gap-3 px-6 pb-5 pt-2 sm:px-12 lg:grid-cols-12">
      {/* LEFT: Minimal Architectural Scale + Status / Veto Gate Readout */}
      <div className="flex items-center gap-3 font-mono text-[10px] tracking-[0.15em] text-slate-400 lg:col-span-3">
        <div className="hidden flex-col gap-1 py-0.5 sm:flex" aria-hidden="true">
          <span className="h-[1px] w-2.5 bg-slate-500/75" />
          <span className="h-[1px] w-1.5 bg-slate-600/60" />
          <span className="h-[1px] w-2.5 bg-slate-500/75" />
          <span className="h-[1px] w-1.5 bg-slate-600/60" />
          <span className="h-[1px] w-2.5 bg-slate-500/75" />
        </div>

        <div className="space-y-0.5 whitespace-nowrap">
          <div className="text-slate-300">
            {auditing ? t.statusConsolidating :
              !selectedProposal || selectedProposal.status === "PENDING" ? t.sourcePending :
              isSandboxMode ? (locale === "zh" ? "状态 // 演练" : "STATUS // SANDBOX") : t.statusFinalized}
          </div>
          <div
            className={
              isBreachActive
                ? "font-semibold text-rose-400"
                : selectedProposal?.status === "COMPLIANT"
                  ? "font-semibold text-teal-300"
                  : "text-slate-400"
            }
          >
            {t.escrowBackedLabel} {selectedProposal?.permit_used ? (locale === "zh" ? "已使用" : "USED") : eligible ? (locale === "zh" ? "可登记" : "ELIGIBLE") : (locale === "zh" ? "待获得" : "UNAVAILABLE")}
          </div>
        </div>
      </div>

      {/* CENTER: PROPOSAL ROTARY CAROUSEL */}
      <div className="flex flex-col items-center lg:col-span-6">
        <div className="mb-1.5 font-mono text-[9.5px] tracking-[0.24em] text-slate-500">
          {t.carouselTitle}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onStepProposal(-1)}
            disabled={proposals.length <= 1}
            aria-label="Previous Proposal"
            className="p-1 text-slate-600 transition hover:text-amber-200 disabled:opacity-25"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <span
            aria-hidden="true"
            className="h-9 w-2.5 rounded-l-md border-b border-l border-t border-white/25"
          />

          <div className="flex items-center gap-5 px-3 sm:gap-8">
            {proposals.map((item) => {
              const selected =
                selectedProposal?.proposal_id === item.proposal_id;
              return (
                <button
                  key={item.proposal_id}
                  type="button"
                  onClick={() => onSelectProposal(item.proposal_id)}
                  className={`flex flex-col items-center whitespace-nowrap text-center transition duration-200 ${
                    selected ? "scale-105 opacity-100" : "opacity-50 hover:opacity-85"
                  }`}
                >
                  <span
                    className={`font-display text-xs font-semibold tracking-[0.12em] sm:text-[15px] ${
                      selected
                        ? item.status === "VETOED"
                          ? "text-rose-300"
                          : "text-white"
                        : "text-slate-300"
                    }`}
                  >
                    {item.proposal_id}
                  </span>
                  <span
                    className={`mt-0.5 font-mono text-[9px] font-semibold tracking-[0.16em] ${getStatusColor(
                      item.status,
                      selected
                    )}`}
                  >
                    {t.statusShort[item.status] ?? item.status}
                  </span>
                </button>
              );
            })}
          </div>

          <span
            aria-hidden="true"
            className="h-9 w-2.5 rounded-r-md border-b border-r border-t border-white/25"
          />

          <button
            type="button"
            onClick={() => onStepProposal(1)}
            disabled={proposals.length <= 1}
            aria-label="Next Proposal"
            className="p-1 text-slate-600 transition hover:text-amber-200 disabled:opacity-25"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="relative mt-2.5 h-[3px] w-72 overflow-hidden rounded-full bg-white/10">
          <div
            style={{
              width: `${Math.max(20, 100 / Math.max(1, proposals.length))}%`,
              left: `${
                proposals.length > 1
                  ? (progressPct / 100) *
                    (100 - Math.max(20, 100 / Math.max(1, proposals.length)))
                  : 0
              }%`,
            }}
            className={`absolute bottom-0 top-0 rounded-full transition-all duration-300 ${
              isBreachActive
                ? "bg-rose-400 shadow-[0_0_12px_#ff4858]"
                : "bg-amber-200 shadow-[0_0_12px_#eed6a0]"
            }`}
          />
        </div>
      </div>

      {/* RIGHT: Single-Line Featherlight Ghost Triggers */}
      <div className="flex flex-col items-end gap-1.5 lg:col-span-3">
        {showTxBanner && (
          <div
            className={`flex max-w-full items-center gap-2 font-mono text-[9.5px] ${
              txFeedback.phase === "FAILED"
                ? "text-rose-300"
                : txFeedback.phase === "FINALIZED"
                  ? "text-teal-300"
                  : "text-amber-200"
            }`}
          >
            <span className="truncate">{txFeedback.error ?? txLabel}</span>
            {txFeedback.txHash && <a href={`https://explorer-studio.genlayer.com/tx/${txFeedback.txHash}`} target="_blank" rel="noreferrer" className="shrink-0 underline">TX</a>}
            {(txFeedback.phase === "FAILED" ||
              txFeedback.phase === "FINALIZED") && (
              <button type="button" onClick={onResetTx}>
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        )}

        <div className="flex items-center gap-3 whitespace-nowrap font-mono text-[10px] tracking-[0.14em]">
          <button
            type="button"
            onClick={onToggleWhaleBreach}
            className={`inline-flex items-center gap-1.5 border-b pb-0.5 transition ${
              isBreachActive
                ? "border-rose-400/80 text-rose-300"
                : "border-transparent text-slate-400 hover:border-rose-400/50 hover:text-rose-200"
            }`}
          >
            <Flame className="h-3 w-3 shrink-0 text-rose-400" />
            <span>{whaleLabel}</span>
          </button>

          <span className="text-slate-700">//</span>

          {onConsumePermit && (
            <button type="button" onClick={onConsumePermit}
              className="border-b border-amber-200/55 pb-0.5 text-amber-100">
              {locale === "zh" ? "使用许可" : "USE PERMIT"}
            </button>
          )}
          {selectedProposal && (isSandboxMode || selectedProposal.status === "PENDING") &&
            (isConnected || isSandboxMode ? (
              <button
                type="button"
                disabled={auditing}
                onClick={() => onTriggerAudit(selectedProposal.proposal_id)}
                className="inline-flex items-center gap-1.5 border-b border-amber-200/55 pb-0.5 font-semibold text-amber-100 transition hover:border-amber-200 hover:text-white disabled:opacity-50"
              >
                {auditing ? (
                  <Loader2 className="h-3 w-3 shrink-0 animate-spin text-amber-200" />
                ) : (
                  <Scale className="h-3 w-3 shrink-0 text-amber-200" />
                )}
                <span>{auditLabel}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenWallet}
                className="border-b border-white/30 pb-0.5 font-semibold text-slate-200 transition hover:border-amber-200 hover:text-amber-100"
              >
                {locale === "zh" ? "连接钱包" : "CONNECT WALLET"}
              </button>
            ))}
        </div>
      </div>
    </footer>
  );
};
