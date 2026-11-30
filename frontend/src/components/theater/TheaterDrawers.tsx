import React, { useState } from "react";
import {
  AlertTriangle,
  Check,
  Loader2,
  Scale,
  Send,
  Shield,
  Wallet,
  X,
} from "lucide-react";
import { CHORUS_NETWORK, formatShortAddress } from "../../config/chorus";
import type { ChorusDict } from "../../i18n/dictionary";
import type { DiscoveredWallet } from "../../hooks/useMultiWallet";
import type {
  CreateProposalPayload,
  TxFeedbackState,
} from "../../hooks/useChorusChain";

interface ProposeDrawerProps {
  open: boolean;
  t: ChorusDict;
  isConnected: boolean;
  isSandboxMode: boolean;
  txFeedback: TxFeedbackState;
  charter: import("../../hooks/useChorusChain").CharterRecord | null;
  onClose: () => void;
  onOpenWallet: () => void;
  onSubmit: (payload: CreateProposalPayload) => Promise<void>;
}

export const ProposeDrawer: React.FC<ProposeDrawerProps> = ({
  open,
  t,
  isConnected,
  isSandboxMode,
  txFeedback,
  charter,
  onClose,
  onOpenWallet,
  onSubmit,
}) => {
  const [title, setTitle] = useState("");
  const [proposer, setProposer] = useState("Treasury-Council.eth");
  const [budgetAmount, setBudgetAmount] = useState("180,000 GEN");
  const [targetArticle, setTargetArticle] = useState(
    "ARTICLE VI · Treasury Timelock Safeguards"
  );
  const [proposalUrl, setProposalUrl] = useState(
    ""
  );
  const [charterUrl, setCharterUrl] = useState("https://docs.genlayer.com/");
  const [proposalText, setProposalText] = useState("");
  const [rationaleSummary, setRationaleSummary] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  if (!open) return null;

  const isBusy =
    txFeedback.targetProposalId === null &&
    txFeedback.phase !== "IDLE" &&
    txFeedback.phase !== "FINALIZED" &&
    txFeedback.phase !== "FAILED";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (!title.trim() || !proposer.trim() || !budgetAmount.trim() || !rationaleSummary.trim()) {
      setLocalError("Please fill in title, proposer, and executive summary.");
      return;
    }
    if (!isSandboxMode && (!charter || Boolean(proposalUrl.trim()) === Boolean(proposalText.trim()))) {
      setLocalError("Supply one proposal source: a commit-pinned raw URL or proposal text.");
      return;
    }
    await onSubmit({
      title,
      proposer,
      budgetAmount,
      targetArticle,
      proposalUrl,
      charterUrl,
      rationaleSummary,
      proposalText,
    });
    if (isSandboxMode) { setTitle(""); setRationaleSummary(""); }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[4px]">
      <div className="flex h-full w-[430px] max-w-[94vw] flex-col border-l border-amber-200/20 bg-[#080b10]/96 p-6 shadow-[-24px_0_64px_rgba(0,0,0,0.85)] backdrop-blur-2xl">
        <div className="flex items-start justify-between border-b border-white/10 pb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-bold tracking-[0.18em] text-amber-200">
              <Scale className="h-3.5 w-3.5" />
              <span>{t.drawerTitle}</span>
            </div>
            <p className="mt-1 text-xs text-slate-400">{t.drawerSub}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="border border-white/10 p-1.5 text-slate-400 transition hover:border-amber-200/50 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="chorus-scroll mt-4 flex flex-1 flex-col justify-between gap-4 overflow-y-auto pr-1"
        >
          <div className="space-y-3">
            {isSandboxMode && (
              <div className="border border-amber-300/30 bg-amber-300/10 px-3 py-2 font-mono text-[10.5px] leading-relaxed text-amber-100">
                {t.sandboxHint}
              </div>
            )}

            <div>
              <label className="mb-1 block font-mono text-[10px] tracking-wider text-slate-400">
                {t.fieldTitle}
              </label>
              <input
                type="text"
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Emergency Timelock Override Test Proposal"
                className="w-full border border-white/15 bg-black/50 px-3 py-2 text-xs text-white outline-none placeholder:text-slate-600 focus:border-amber-200/70"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block font-mono text-[10px] text-slate-400">
                  {t.fieldProposer}
                </label>
                <input
                  type="text"
                  value={proposer}
                  onChange={(e) => setProposer(e.target.value)}
                  className="w-full border border-white/15 bg-black/50 px-3 py-2 font-mono text-[11px] text-white outline-none focus:border-amber-200/70"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] text-slate-400">
                  {t.fieldBudget}
                </label>
                <input
                  type="text"
                  value={budgetAmount}
                  onChange={(e) => setBudgetAmount(e.target.value)}
                  className="w-full border border-white/15 bg-black/50 px-3 py-2 font-mono text-[11px] text-amber-200 outline-none focus:border-amber-200/70"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block font-mono text-[10px] text-slate-400">
                {t.fieldArticle}
              </label>
              <input
                type="text"
                value={isSandboxMode ? targetArticle : charter?.article ?? ""}
                readOnly={!isSandboxMode}
                onChange={(e) => setTargetArticle(e.target.value)}
                className="w-full border border-white/15 bg-black/50 px-3 py-2 font-mono text-[11px] text-white outline-none focus:border-amber-200/70"
              />
            </div>

            <div>
              <label className="mb-1 block font-mono text-[10px] text-slate-400">
                {t.fieldProposalUrl}
              </label>
              <input
                type="url"
                value={proposalUrl}
                onChange={(e) => setProposalUrl(e.target.value)}
                className="w-full border border-white/15 bg-black/50 px-3 py-2 font-mono text-[11px] text-white outline-none focus:border-amber-200/70"
              />
            </div>

            {!isSandboxMode && <div>
              <label className="mb-1 block font-mono text-[10px] text-slate-400">
                {t.fieldProposalUrl.toLowerCase().includes("proposal") ? "Proposal text (or use URL above)" : "提案原文（也可改用上方链接）"}
              </label>
              <textarea rows={3} value={proposalText} maxLength={12000}
                onChange={(e) => setProposalText(e.target.value)}
                className="w-full border border-white/15 bg-black/50 px-3 py-2 font-mono text-[11px] text-white" />
            </div>}

            <div>
              <label className="mb-1 block font-mono text-[10px] text-slate-400">
                {t.fieldCharterUrl}
              </label>
              <input
                type={isSandboxMode ? "url" : "text"}
                value={isSandboxMode ? charterUrl : charter?.url || (charter ? "Stored on StudioNet" : "")}
                readOnly={!isSandboxMode}
                onChange={(e) => setCharterUrl(e.target.value)}
                className="w-full border border-white/15 bg-black/50 px-3 py-2 font-mono text-[11px] text-white outline-none focus:border-amber-200/70"
              />
            </div>

            <div>
              <label className="mb-1 block font-mono text-[10px] text-slate-400">
                {t.fieldRationale}
              </label>
              <textarea
                rows={3}
                value={rationaleSummary}
                onChange={(e) => setRationaleSummary(e.target.value)}
                placeholder="Describe key clauses (e.g. include 'bypass 72h timelock' to test VETO detection in sandbox)..."
                className="w-full resize-none border border-white/15 bg-black/50 px-3 py-2 text-xs text-white outline-none placeholder:text-slate-600 focus:border-amber-200/70"
              />
            </div>

            {(localError || (txFeedback.phase === "FAILED" && txFeedback.error)) && (
              <div className="flex items-start gap-2 border border-rose-500/50 bg-rose-950/45 px-3 py-2 font-mono text-[11px] text-rose-200">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{localError || txFeedback.error}</span>
              </div>
            )}
          </div>

          <div className="space-y-3 border-t border-white/10 pt-4">
            <div className="font-mono text-[10px] text-slate-500">
              {t.gaslessHint}
            </div>
            {isConnected || isSandboxMode ? (
              <button
                type="submit"
                disabled={isBusy || (!isSandboxMode && !charter)}
                className="flex w-full items-center justify-center gap-2 border border-amber-200/55 bg-amber-200/15 py-2.5 font-mono text-[11px] font-bold tracking-wider text-amber-100 transition hover:bg-amber-200/25 hover:text-white disabled:opacity-50"
              >
                {isBusy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                <span>{isBusy ? t.submittingBtn : t.submitProposalBtn}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenWallet}
                className="w-full border border-white/25 py-2.5 font-mono text-[11px] font-bold text-slate-200 hover:border-amber-200/60"
              >
                {t.connectWallet}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

interface WalletDrawerProps {
  open: boolean;
  t: ChorusDict;
  wallets: DiscoveredWallet[];
  activeWallet: DiscoveredWallet | null;
  account: string | null;
  isCorrectNetwork: boolean;
  connecting: boolean;
  walletError: string | null;
  onClose: () => void;
  onConnect: (wallet: DiscoveredWallet) => Promise<boolean>;
  onDisconnect: () => void;
  onSwitchNetwork: () => Promise<boolean>;
}

export const WalletDrawer: React.FC<WalletDrawerProps> = ({
  open,
  t,
  wallets,
  activeWallet,
  account,
  isCorrectNetwork,
  connecting,
  walletError,
  onClose,
  onConnect,
  onDisconnect,
  onSwitchNetwork,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[4px]">
      <div className="flex h-full w-[360px] max-w-[92vw] flex-col border-l border-amber-200/20 bg-[#080b10]/96 p-5 shadow-[-24px_0_64px_rgba(0,0,0,0.85)] backdrop-blur-2xl">
        <div className="flex items-start justify-between border-b border-white/10 pb-4">
          <div>
            <div className="font-mono text-[10.5px] font-bold tracking-[0.18em] text-amber-200">
              {t.walletTitle}
            </div>
            <p className="mt-1 font-mono text-[11px] text-slate-400">
              {t.walletSub}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="border border-white/10 p-1.5 text-slate-400 transition hover:border-amber-200/50 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {account && activeWallet && (
          <div className="mt-4 border border-amber-200/25 bg-amber-200/[0.06] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                {activeWallet.info.icon ? (
                  <img
                    src={activeWallet.info.icon}
                    alt={activeWallet.info.name}
                    className="h-6 w-6 rounded-sm"
                  />
                ) : (
                  <Wallet className="h-5 w-5 text-amber-200" />
                )}
                <div>
                  <div className="text-xs font-semibold text-white">
                    {activeWallet.info.name}
                  </div>
                  <div className="font-mono text-[11px] text-amber-100/80">
                    {formatShortAddress(account)}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onDisconnect}
                className="border border-white/15 px-2.5 py-1 font-mono text-[10px] font-semibold text-slate-300 transition hover:border-rose-400/60 hover:text-rose-300"
              >
                {t.disconnect}
              </button>
            </div>

            {!isCorrectNetwork && (
              <button
                type="button"
                onClick={() => void onSwitchNetwork()}
                className="mt-3 flex w-full items-center justify-center gap-1.5 border border-amber-400/50 bg-amber-500/20 py-2 font-mono text-[11px] font-semibold text-amber-200 transition hover:bg-amber-500/30"
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                {t.switchStudioNet}
              </button>
            )}
          </div>
        )}

        <div className="chorus-scroll mt-5 flex-1 space-y-2 overflow-y-auto">
          <div className="font-mono text-[10px] font-semibold tracking-[0.16em] text-slate-500">
            {t.detectedWallets} [{wallets.length}]
          </div>

          {wallets.length === 0 ? (
            <div className="border border-white/10 bg-white/[0.02] p-3.5 text-xs leading-relaxed text-slate-400">
              {t.noWalletMsg}
            </div>
          ) : (
            wallets.map((w) => {
              const isActive =
                activeWallet?.info.rdns === w.info.rdns && Boolean(account);
              return (
                <button
                  key={w.info.uuid}
                  type="button"
                  disabled={connecting}
                  onClick={async () => {
                    const ok = await onConnect(w);
                    if (ok) onClose();
                  }}
                  className="flex w-full items-center justify-between border border-white/10 bg-white/[0.03] px-3.5 py-3 text-left transition hover:border-amber-200/45 hover:bg-amber-200/[0.06] disabled:opacity-50"
                >
                  <div className="flex items-center gap-3">
                    {w.info.icon ? (
                      <img
                        src={w.info.icon}
                        alt={w.info.name}
                        className="h-7 w-7 rounded-sm"
                      />
                    ) : (
                      <div className="flex h-7 w-7 items-center justify-center border border-amber-200/30 bg-amber-200/10 text-amber-200">
                        <Wallet className="h-4 w-4" />
                      </div>
                    )}
                    <div>
                      <div className="text-xs font-semibold text-slate-100">
                        {w.info.name}
                      </div>
                      <div className="font-mono text-[10px] text-slate-500">
                        CHAIN {CHORUS_NETWORK.chainId} // EIP-6963
                      </div>
                    </div>
                  </div>
                  {isActive ? (
                    <Check className="h-4 w-4 text-teal-300" />
                  ) : connecting ? (
                    <Loader2 className="h-4 w-4 animate-spin text-amber-200" />
                  ) : null}
                </button>
              );
            })
          )}
        </div>

        {walletError && (
          <div className="mt-3 border border-rose-500/40 bg-rose-950/40 px-3 py-2 font-mono text-[11px] text-rose-200">
            {walletError}
          </div>
        )}

        <div className="mt-4 flex items-center gap-2 border-t border-white/10 pt-3 font-mono text-[10px] text-slate-500">
          <Shield className="h-3.5 w-3.5 text-amber-200/80" />
          <span>{t.gaslessHint}</span>
        </div>
      </div>
    </div>
  );
};
