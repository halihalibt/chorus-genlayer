import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, RefreshCw, Volume2, VolumeX } from "lucide-react";
import {
  formatShortAddress,
  type ClauseLinkPair,
} from "./config/chorus";
import { DICTIONARY, type Locale } from "./i18n/dictionary";
import { chorusAudio } from "./utils/chorusAudio";
import { ParticleSilkCanvas } from "./components/stage/ParticleSilkCanvas";
import { CodexTheater } from "./components/codex/CodexTheater";
import { ProposalCarousel } from "./components/theater/ProposalCarousel";
import {
  ProposeDrawer,
  WalletDrawer,
} from "./components/theater/TheaterDrawers";
import { useMultiWallet } from "./hooks/useMultiWallet";
import {
  useChorusChain,
  type CreateProposalPayload,
} from "./hooks/useChorusChain";

export function App() {
  const [locale, setLocale] = useState<Locale>("en");
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeSeverity, setActiveSeverity] = useState<
    ClauseLinkPair["severity"] | null
  >(null);
  const [proposeDrawerOpen, setProposeDrawerOpen] = useState(false);
  const [walletDrawerOpen, setWalletDrawerOpen] = useState(false);

  const t = DICTIONARY[locale];
  const wallet = useMultiWallet();
  const chain = useChorusChain({
    account: wallet.account,
    provider: wallet.provider,
    ensureStudioNet: wallet.ensureStudioNet,
  });

  useEffect(() => {
    if (chain.proposals.length === 0) {
      setSelectedId(null);
      return;
    }
    const exists = chain.proposals.some((p) => p.proposal_id === selectedId);
    if (!exists) {
      const vetoed = chain.proposals.find((p) => p.status === "VETOED");
      setSelectedId(vetoed?.proposal_id ?? chain.proposals[0].proposal_id);
    }
  }, [chain.proposals, selectedId]);

  useEffect(() => {
    if (chain.txFeedback.phase === "FINALIZED" && chain.txFeedback.targetProposalId) {
      setSelectedId(chain.txFeedback.targetProposalId);
      setProposeDrawerOpen(false);
    }
  }, [chain.txFeedback.phase, chain.txFeedback.targetProposalId]);

  const selectedProposal = useMemo(
    () =>
      chain.proposals.find((p) => p.proposal_id === selectedId) ??
      chain.proposals[0] ??
      null,
    [chain.proposals, selectedId]
  );

  const stepProposal = useCallback(
    (delta: number) => {
      if (chain.proposals.length <= 1) return;
      const idx = chain.proposals.findIndex(
        (p) => p.proposal_id === selectedProposal?.proposal_id
      );
      const base = idx === -1 ? 0 : idx;
      const next =
        (base + delta + chain.proposals.length) % chain.proposals.length;
      setSelectedId(chain.proposals[next].proposal_id);
      chorusAudio.playCarouselStep();
      chain.emitPulse(
        chain.proposals[next].status === "VETOED"
          ? "veto"
          : chain.proposals[next].status === "AMENDMENT"
            ? "amend"
            : "harmonic"
      );
    },
    [chain, selectedProposal]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (proposeDrawerOpen || walletDrawerOpen) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "ArrowRight") stepProposal(1);
      if (e.key === "ArrowLeft") stepProposal(-1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [stepProposal, proposeDrawerOpen, walletDrawerOpen]);

  const handleToggleAudio = () => {
    const next = !audioEnabled;
    setAudioEnabled(next);
    chorusAudio.setEnabled(next);
  };

  const handleToggleWhaleBreach = () => {
    const vetoTarget = chain.proposals.find((p) => p.status === "VETOED");
    const cleanTarget = chain.proposals.find((p) => p.status === "COMPLIANT");
    if (selectedProposal?.status === "VETOED" && cleanTarget) {
      setSelectedId(cleanTarget.proposal_id);
      chain.emitPulse("compliant");
      chorusAudio.playVerdictRuling("COMPLIANT");
    } else if (vetoTarget) {
      setSelectedId(vetoTarget.proposal_id);
      chain.emitPulse("veto");
      chorusAudio.playVerdictRuling("VETOED");
    }
  };

  const handleCreateProposal = async (payload: CreateProposalPayload) => {
    const createdId = await chain.createProposal(payload);
    if (createdId) {
      setProposeDrawerOpen(false);
      setSelectedId(createdId);
    }
  };

  const statusLineColor =
    selectedProposal?.status === "VETOED"
      ? "text-rose-400"
      : selectedProposal?.status === "AMENDMENT"
        ? "text-amber-300"
        : selectedProposal?.status === "COMPLIANT"
          ? "text-teal-300"
          : "text-slate-400";

  const networkTag =
    chain.rpcStatus === "live"
      ? t.chainLive
      : chain.rpcStatus === "sandbox"
        ? t.chainSandbox
        : chain.rpcStatus === "syncing"
          ? t.chainSyncing
          : t.chainOffline;

  return (
    <div className="chorus-theater-bg relative flex h-screen w-screen flex-col overflow-hidden">
      {/* ==================== UPPER STAGE (44%): VOLUMETRIC 3D PARTICLE SILK SOUNDWAVE ==================== */}
      <section className="relative h-[44vh] min-h-[250px] w-full shrink-0 overflow-hidden">
        <ParticleSilkCanvas
          status={selectedProposal?.status ?? "PENDING"}
          activeSeverity={activeSeverity}
          auditing={Boolean(chain.auditingId)}
          pulseSignal={chain.pulseSignal}
        />

        {/* Minimal Bare Top-Left Wordmark & Live Verdict Line */}
        <div className="pointer-events-none absolute left-6 top-4 z-20 sm:left-12 sm:top-5">
          <div className="flex flex-wrap items-baseline gap-2.5">
            <h1 className="font-display text-3xl font-bold tracking-[0.12em] text-white sm:text-[40px]">
              CHORUS
            </h1>
            <span className="font-display text-xl font-light text-slate-500 sm:text-3xl">
              //
            </span>
            <span className="font-display text-sm font-normal tracking-[0.14em] text-slate-300 sm:text-[20px]">
              {t.brandSub}
            </span>
          </div>

          {selectedProposal && (
            <div
              className={`mt-1 font-mono text-[11px] font-medium tracking-[0.14em] ${statusLineColor}`}
            >
              {selectedProposal.proposal_id} //{" "}
              {t.statusSubtitles[selectedProposal.status] ??
                selectedProposal.status}
            </div>
          )}
        </div>

        {/* Minimal Top-Right Bracket Telemetry */}
        <div className="absolute right-6 top-4 z-20 flex flex-col items-end gap-2 font-mono text-[10px] tracking-[0.14em] sm:right-12 sm:top-5">
          <div className="flex items-center gap-2 text-slate-300">
            <span
              className={`inline-block h-1.5 w-1.5 ${
                chain.rpcStatus === "live"
                  ? "bg-teal-300 shadow-[0_0_8px_#6ad4b6]"
                  : "bg-amber-300"
              }`}
            />
            <span>[{networkTag}]</span>
            {chain.rpcStatus !== "sandbox" && (
              <button
                type="button"
                onClick={() => void chain.refreshProposals()}
                title="Refresh StudioNet"
                className="text-slate-500 transition hover:text-amber-200"
              >
                <RefreshCw
                  className={`h-3 w-3 ${
                    chain.rpcStatus === "syncing" ? "animate-spin" : ""
                  }`}
                />
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 text-[10px] text-slate-400">
            <button
              type="button"
              onClick={() => {
                chain.resetTxFeedback();
                setProposeDrawerOpen(true);
              }}
              className="inline-flex items-center gap-1 transition hover:text-amber-200"
            >
              <Plus className="h-3 w-3" />
              <span>{t.newProposalBtn}</span>
            </button>

            <span className="text-slate-700">|</span>

            <button
              type="button"
              onClick={() => setLocale((l) => (l === "en" ? "zh" : "en"))}
              className="transition hover:text-white"
            >
              {locale === "en" ? "EN/中文" : "中文/EN"}
            </button>

            <button
              type="button"
              onClick={handleToggleAudio}
              title={audioEnabled ? t.audioOn : t.audioOff}
              className={`transition ${
                audioEnabled ? "text-amber-200" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {audioEnabled ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
            </button>

            <span className="text-slate-700">|</span>

            <button
              type="button"
              onClick={() => setWalletDrawerOpen(true)}
              className={`font-semibold transition hover:text-amber-200 ${
                wallet.isConnected && !wallet.isCorrectNetwork
                  ? "text-amber-300"
                  : "text-slate-200"
              }`}
            >
              [
              {wallet.account
                ? formatShortAddress(wallet.account)
                : t.connectWallet}
              ]
            </button>
          </div>
        </div>
      </section>

      {/* ==================== LOWER STAGE (56%): SOFT-FADING GRID + TRUE 3D MONOLITHS + CAROUSEL ==================== */}
      <section className="chorus-codex-grid relative flex min-h-0 flex-1 flex-col">
        <div className="min-h-0 flex-1">
          <CodexTheater
            proposal={selectedProposal}
            auditing={Boolean(chain.auditingId)}
            locale={locale}
            t={t}
            onActiveSeverityChange={setActiveSeverity}
          />
        </div>

        <ProposalCarousel
          proposals={chain.proposals}
          selectedProposal={selectedProposal}
          auditing={Boolean(chain.auditingId)}
          isConnected={wallet.isConnected}
          isSandboxMode={chain.isSandboxMode}
          txFeedback={chain.txFeedback}
          locale={locale}
          t={t}
          onSelectProposal={(id) => {
            setSelectedId(id);
            chorusAudio.playCarouselStep();
            const target = chain.proposals.find((p) => p.proposal_id === id);
            if (target) {
              chain.emitPulse(
                target.status === "VETOED"
                  ? "veto"
                  : target.status === "AMENDMENT"
                    ? "amend"
                    : "harmonic"
              );
            }
          }}
          onStepProposal={stepProposal}
          onTriggerAudit={(id) => void chain.evaluateProposal(id)}
          onConsumePermit={selectedProposal?.status === "COMPLIANT" && !selectedProposal.permit_used &&
            selectedProposal.charter_epoch === chain.charter?.epoch &&
            wallet.account?.toLowerCase() === chain.charter?.governor.toLowerCase()
            ? () => void chain.consumePermit(selectedProposal) : undefined}
          onToggleWhaleBreach={handleToggleWhaleBreach}
          onOpenWallet={() => setWalletDrawerOpen(true)}
          onResetTx={chain.resetTxFeedback}
        />
      </section>

      {/* Right Slide-Over Governance Proposal Drawer */}
      <ProposeDrawer
        open={proposeDrawerOpen}
        t={t}
        isConnected={wallet.isConnected}
        isSandboxMode={chain.isSandboxMode}
        txFeedback={chain.txFeedback}
        onClose={() => setProposeDrawerOpen(false)}
        onOpenWallet={() => setWalletDrawerOpen(true)}
        charter={chain.charter}
        onSubmit={handleCreateProposal}
      />

      {/* Right Slide-Over Governance Signer Wallet Drawer */}
      <WalletDrawer
        open={walletDrawerOpen}
        t={t}
        wallets={wallet.wallets}
        activeWallet={wallet.activeWallet}
        account={wallet.account}
        isCorrectNetwork={wallet.isCorrectNetwork}
        connecting={wallet.connecting}
        walletError={wallet.walletError}
        onClose={() => {
          wallet.clearWalletError();
          setWalletDrawerOpen(false);
        }}
        onConnect={wallet.connectWallet}
        onDisconnect={wallet.disconnectWallet}
        onSwitchNetwork={() => wallet.ensureStudioNet()}
      />
    </div>
  );
}

export default App;
