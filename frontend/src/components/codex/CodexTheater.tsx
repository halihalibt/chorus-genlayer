import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ExternalLink, Scale, ShieldAlert, ShieldCheck } from "lucide-react";
import {
  buildClausePairs,
  type ClauseLinkPair,
  type ProposalRecord,
} from "../../config/chorus";
import type { ChorusDict, Locale } from "../../i18n/dictionary";
import { chorusAudio } from "../../utils/chorusAudio";

interface CodexTheaterProps {
  proposal: ProposalRecord | null;
  auditing: boolean;
  locale: Locale;
  t: ChorusDict;
  onActiveSeverityChange: (severity: ClauseLinkPair["severity"] | null) => void;
}

interface FilamentGeometry {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  severity: ClauseLinkPair["severity"];
}

export const CodexTheater: React.FC<CodexTheaterProps> = ({
  proposal,
  auditing,
  t,
  onActiveSeverityChange,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const leftSlabRef = useRef<HTMLElement | null>(null);
  const leftAnchorRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  const rightClauseRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const pairs = useMemo(
    () => (proposal ? buildClausePairs(proposal) : []),
    [proposal]
  );

  // Default & auto-return to c-primary (the breach / key clause) so top silk and bottom arc always match
  const [lockedClauseId, setLockedClauseId] = useState<string>("c-primary");
  const [hoveredClauseId, setHoveredClauseId] = useState<string | null>(null);
  const [filament, setFilament] = useState<FilamentGeometry | null>(null);

  useEffect(() => {
    setLockedClauseId("c-primary");
    setHoveredClauseId(null);
  }, [proposal?.proposal_id]);

  const activeClauseId = hoveredClauseId ?? lockedClauseId;

  const activePair = useMemo(
    () => pairs.find((p) => p.id === activeClauseId) ?? pairs[1] ?? pairs[0] ?? null,
    [pairs, activeClauseId]
  );

  useEffect(() => {
    onActiveSeverityChange(activePair?.severity ?? null);
  }, [activePair, onActiveSeverityChange]);

  const recalcFilament = useCallback(() => {
    const stage = stageRef.current;
    const leftSlab = leftSlabRef.current;
    if (!stage || !leftSlab || !activePair) {
      setFilament(null);
      return;
    }

    const anchorEl = leftAnchorRefs.current[activePair.id];
    const rightEl = rightClauseRefs.current[activePair.id];
    if (!anchorEl || !rightEl) {
      setFilament(null);
      return;
    }

    const stageRect = stage.getBoundingClientRect();
    const slabRect = leftSlab.getBoundingClientRect();
    const aRect = anchorEl.getBoundingClientRect();
    const rRect = rightEl.getBoundingClientRect();

    // Only draw cross-gap filaments in 2-column desktop/tablet view
    if (rRect.left <= slabRect.right - 24) {
      setFilament(null);
      return;
    }

    // Launch cleanly from the optical anchor RIGHT AFTER the end of the text — zero text overlap!
    const rawOriginX = aRect.left + aRect.width * 0.5 - stageRect.left;
    const maxOriginX = slabRect.right - stageRect.left - 12;
    const originX = Math.min(rawOriginX, maxOriginX);
    const originY = aRect.top + aRect.height * 0.5 - stageRect.top;

    const targetX = rRect.left - stageRect.left + 3;
    const targetY = rRect.top + rRect.height * 0.45 - stageRect.top;

    setFilament({
      x1: originX,
      y1: originY,
      x2: targetX,
      y2: targetY,
      severity: activePair.severity,
    });
  }, [activePair]);

  useLayoutEffect(() => {
    recalcFilament();
    const raf = window.requestAnimationFrame(recalcFilament);
    return () => window.cancelAnimationFrame(raf);
  }, [recalcFilament, proposal?.proposal_id, pairs]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const ro = new ResizeObserver(() => recalcFilament());
    ro.observe(stage);
    window.addEventListener("resize", recalcFilament);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", recalcFilament);
    };
  }, [recalcFilament]);

  // 4 parallel sweeping filaments curving elegantly across the 3D gap
  const strands = useMemo(() => {
    if (!filament) return [];
    const { x1, y1, x2, y2 } = filament;
    const dx = Math.max(80, x2 - x1);
    const liftScale = Math.min(1.1, Math.max(0.55, dx / 360));

    const offsets = [
      { lift1: 108 * liftScale, lift2: 88 * liftScale, width: 0.95, opacity: 0.4, dur: "3.1s" },
      { lift1: 78 * liftScale, lift2: 64 * liftScale, width: 1.35, opacity: 0.66, dur: "2.4s" },
      { lift1: 48 * liftScale, lift2: 40 * liftScale, width: 2.3, opacity: 0.96, dur: "1.85s" },
      { lift1: 18 * liftScale, lift2: 16 * liftScale, width: 1.1, opacity: 0.54, dur: "2.75s" },
    ];

    return offsets.map((o, idx) => {
      const c1x = x1 + dx * (0.35 + idx * 0.03);
      const c1y = y1 - o.lift1;
      const c2x = x2 - dx * (0.24 + (3 - idx) * 0.025);
      const c2y = y2 - o.lift2;
      return {
        ...o,
        path: `M ${x1} ${y1} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${x2} ${y2}`,
        isHero: idx === 2,
      };
    });
  }, [filament]);

  if (!proposal) {
    return (
      <div className="flex h-full items-center justify-center font-mono text-xs text-slate-500">
        NO GOVERNANCE PROPOSAL LOADED
      </div>
    );
  }

  const isVetoProposal = proposal.status === "VETOED";
  const monolithAccentClass = isVetoProposal ? "chorus-monolith-veto" : "";

  const getClauseClass = (
    severity: ClauseLinkPair["severity"],
    isActive: boolean
  ): string => {
    if (!isActive) {
      return "border-l-2 border-transparent bg-transparent text-slate-400/80 hover:text-slate-100";
    }
    if (severity === "breach") return "clause-breach text-rose-50";
    if (severity === "amendment") return "clause-amend text-amber-50";
    return "clause-compliant text-amber-50";
  };

  const strokePrimary =
    filament?.severity === "breach"
      ? "url(#chorusBreachArc)"
      : filament?.severity === "amendment"
        ? "url(#chorusAmendArc)"
        : "url(#chorusGoldArc)";

  const glowColor =
    filament?.severity === "breach"
      ? "#ff4858"
      : filament?.severity === "amendment"
        ? "#f5b942"
        : "#eed6a0";

  // Corner precision machined bracket ticks (metallic hardware detail on glass monoliths)
  const CornerTicks = () => (
    <>
      <span className="pointer-events-none absolute left-0 top-0 z-20 h-3 w-3 border-l-2 border-t-2 border-amber-100/60" />
      <span className="pointer-events-none absolute right-0 top-0 z-20 h-3 w-3 border-r-2 border-t-2 border-amber-100/60" />
      <span className="pointer-events-none absolute bottom-0 left-0 z-20 h-3 w-3 border-b-2 border-l-2 border-amber-100/45" />
      <span className="pointer-events-none absolute bottom-0 right-0 z-20 h-3 w-3 border-b-2 border-r-2 border-amber-100/45" />
    </>
  );

  return (
    <div
      ref={stageRef}
      onMouseLeave={() => setHoveredClauseId(null)}
      className="relative mx-auto flex h-full w-full max-w-[1440px] flex-col justify-center px-6 pb-4 pt-6 sm:px-12"
    >
      {/* Unified 3D Perspective Stage for Left & Right Extruded Glass Monoliths */}
      <div className="chorus-3d-stage grid min-h-0 flex-1 grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-10">
        {/* ==================== LEFT 3D GLASS MONOLITH: PROPOSAL ==================== */}
        <div
          onTransitionEnd={recalcFilament}
          className="chorus-slab-wrapper chorus-slab-left relative flex min-h-0 flex-col"
        >
          {/* Extruded -Z Glass Backplate */}
          <div className="chorus-monolith-backplate pointer-events-none absolute inset-0" />
          {/* Machined Left Crystal Thickness Flank */}
          <div className="chorus-flank-left pointer-events-none absolute bottom-0 left-0 top-0 hidden w-[14px] lg:block" />
          {/* Ambient Cast Floor Shadow */}
          <div className="chorus-floor-shadow pointer-events-none absolute -bottom-5 left-3 right-3 h-8" />

          <article
            ref={leftSlabRef}
            className={`chorus-monolith ${monolithAccentClass} relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden`}
          >
            <CornerTicks />

            <div className="flex items-center justify-between border-b border-white/12 px-6 py-3.5">
              <div className="min-w-0">
                <div className="truncate font-display text-[13.5px] font-medium tracking-[0.07em] text-slate-100">
                  {t.proposalSlabPrefix}: {proposal.proposal_id} · {proposal.title}
                </div>
                <div className="mt-0.5 flex items-center gap-2 font-mono text-[10px] text-slate-500">
                  <span>{proposal.proposal_url ? "# Pinned Proposal" : "# StudioNet Proposal"}</span>
                  <span>·</span>
                  <span className="text-amber-200/85">{proposal.budget_amount}</span>
                </div>
              </div>

              {proposal.proposal_url && (
              <a
                href={proposal.proposal_url}
                target="_blank"
                rel="noreferrer"
                title={proposal.proposal_url}
                className="ml-3 shrink-0 text-slate-500 transition hover:text-amber-200"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              )}
            </div>

            <div
              onScroll={recalcFilament}
              className="chorus-scroll flex-1 space-y-3 overflow-y-auto px-6 py-4 font-mono text-[11.5px] leading-[1.72]"
            >
              {proposal.proposal_text && (
                <div className="whitespace-pre-wrap break-words text-slate-300">{proposal.proposal_text}</div>
              )}
              {proposal.proposal_sha256 && <div className="break-all text-slate-500">SHA-256 {proposal.proposal_sha256}</div>}
              <div className="text-[10.5px] text-slate-500">
                <div># Proposal Context</div>
                <div className="text-slate-400">
                  export const upgrade_codex = &#123; proposer: &quot;{proposal.proposer}&quot; &#125;;
                </div>
              </div>

              <div className="space-y-2 pt-0.5">
                {pairs.map((pair) => {
                  const isActive = activePair?.id === pair.id;
                  return (
                    <button
                      key={pair.id}
                      type="button"
                      onMouseEnter={() => {
                        setHoveredClauseId(pair.id);
                        chorusAudio.playClauseHover(pair.severity);
                      }}
                      onClick={() => {
                        setLockedClauseId(pair.id);
                        chorusAudio.playClauseHover(pair.severity);
                      }}
                      className={`block w-full px-3.5 py-2 text-left transition-all duration-200 ${getClauseClass(
                        pair.severity,
                        isActive
                      )}`}
                    >
                      <span className="break-words">{pair.proposalLine}</span>
                      {/* Optical filament origin port positioned cleanly AFTER the text — zero overlap */}
                      <span
                        ref={(el) => {
                          leftAnchorRefs.current[pair.id] = el;
                        }}
                        aria-hidden="true"
                        className="ml-2.5 inline-block h-1.5 w-1.5 align-middle"
                      />
                    </button>
                  );
                })}
              </div>

              {proposal.proposal_excerpt && (
                <pre className="whitespace-pre-wrap pt-1.5 font-mono text-[10.5px] leading-relaxed text-slate-500">
                  {proposal.proposal_excerpt}
                </pre>
              )}
            </div>
          </article>
        </div>

        {/* ==================== RIGHT 3D GLASS MONOLITH: CONSTITUTIONAL CHARTER ==================== */}
        <div
          onTransitionEnd={recalcFilament}
          className="chorus-slab-wrapper chorus-slab-right relative flex min-h-0 flex-col"
        >
          {/* Extruded -Z Glass Backplate */}
          <div className="chorus-monolith-backplate pointer-events-none absolute inset-0" />
          {/* Machined Right Crystal Thickness Flank */}
          <div className="chorus-flank-right pointer-events-none absolute bottom-0 right-0 top-0 hidden w-[14px] lg:block" />
          {/* Ambient Cast Floor Shadow */}
          <div className="chorus-floor-shadow pointer-events-none absolute -bottom-5 left-3 right-3 h-8" />

          <article
            className={`chorus-monolith ${monolithAccentClass} relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden`}
          >
            <CornerTicks />

            <div className="flex items-center justify-between border-b border-white/12 px-6 py-3.5">
              <div className="min-w-0">
                <div className="truncate font-display text-[13.5px] font-medium tracking-[0.07em] text-slate-100">
                  {t.charterSlabPrefix}: {proposal.target_article}
                </div>
                <div className="mt-0.5 flex items-center gap-2 font-mono text-[10px] text-slate-500">
                  <span># Raw Constitutional Codex</span>
                  <span>·</span>
                  <span
                    className={
                      proposal.source_status === "REACHABLE"
                        ? "text-teal-300/85"
                        : "text-slate-500"
                    }
                  >
                    {proposal.source_status === "REACHABLE"
                      ? t.sourceVerified
                      : t.sourcePending}
                  </span>
                </div>
              </div>

              {proposal.charter_url && (
              <a
                href={proposal.charter_url}
                target="_blank"
                rel="noreferrer"
                title={proposal.charter_url}
                className="ml-3 shrink-0 text-slate-500 transition hover:text-amber-200"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              )}
            </div>

            <div
              onScroll={recalcFilament}
              className="chorus-scroll flex-1 space-y-3 overflow-y-auto px-6 py-4 font-mono text-[11.5px] leading-[1.72]"
            >
              {proposal.charter_text && (
                <div className="whitespace-pre-wrap break-words text-slate-300">{proposal.charter_text}</div>
              )}
              {proposal.charter_sha256 && <div className="break-all text-slate-500">SHA-256 {proposal.charter_sha256}</div>}
              <div className="space-y-2">
                {pairs.map((pair) => {
                  const isActive = activePair?.id === pair.id;
                  return (
                    <div
                      key={pair.id}
                      ref={(el) => {
                        rightClauseRefs.current[pair.id] = el;
                      }}
                      onMouseEnter={() => {
                        setHoveredClauseId(pair.id);
                        chorusAudio.playClauseHover(pair.severity);
                      }}
                      onClick={() => {
                        setLockedClauseId(pair.id);
                        chorusAudio.playClauseHover(pair.severity);
                      }}
                      className={`cursor-pointer px-3.5 py-2 transition-all duration-200 ${getClauseClass(
                        pair.severity,
                        isActive
                      )}`}
                    >
                      {pair.charterLine}
                    </div>
                  );
                })}
              </div>

              <div className="border-t border-white/10 pt-3">
                <div className="flex items-center justify-between text-[10px] tracking-[0.14em] text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    {proposal.status === "VETOED" ? (
                      <ShieldAlert className="h-3.5 w-3.5 text-rose-400" />
                    ) : proposal.status === "COMPLIANT" ? (
                      <ShieldCheck className="h-3.5 w-3.5 text-teal-300" />
                    ) : (
                      <Scale className="h-3.5 w-3.5 text-amber-300" />
                    )}
                    <span>{t.justificationLabel}</span>
                  </span>
                  <span className="text-slate-300">
                    {t.complianceScoreLabel}:{" "}
                    {proposal.audit_runs > 0
                      ? `${proposal.compliance_score}/100`
                      : "--"}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
                  {proposal.justification}
                </p>
              </div>
            </div>
          </article>
        </div>
      </div>

      {/* ==================== 4-STRAND SWEEPING LUMINOUS CROSS-DOCUMENT FILAMENTS ==================== */}
      {filament && (
        <svg
          className="pointer-events-none absolute inset-0 z-30 h-full w-full overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="chorusBreachArc" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ff6b78" />
              <stop offset="50%" stopColor="#ff3b52" />
              <stop offset="100%" stopColor="#ff8a95" />
            </linearGradient>
            <linearGradient id="chorusAmendArc" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#fde08d" />
              <stop offset="55%" stopColor="#f5b942" />
              <stop offset="100%" stopColor="#ffe5a3" />
            </linearGradient>
            <linearGradient id="chorusGoldArc" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#f6e0aa" />
              <stop offset="52%" stopColor="#94ebd0" />
              <stop offset="100%" stopColor="#6ad4b6" />
            </linearGradient>
            <filter id="chorusArcBloom" x="-25%" y="-45%" width="150%" height="190%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <circle
            cx={filament.x1}
            cy={filament.y1}
            r="11"
            fill={glowColor}
            fillOpacity="0.22"
            filter="url(#chorusArcBloom)"
          />
          <circle
            cx={filament.x2}
            cy={filament.y2}
            r="14"
            fill={glowColor}
            fillOpacity="0.26"
            filter="url(#chorusArcBloom)"
          />

          {strands.map((strand, idx) => (
            <g key={idx}>
              {strand.isHero && (
                <path
                  d={strand.path}
                  fill="none"
                  stroke={glowColor}
                  strokeWidth={auditing ? 8 : 6}
                  strokeOpacity={0.28}
                  filter="url(#chorusArcBloom)"
                />
              )}
              <path
                d={strand.path}
                fill="none"
                stroke={strokePrimary}
                strokeWidth={auditing && strand.isHero ? 2.7 : strand.width}
                strokeOpacity={strand.opacity}
                filter={strand.isHero ? "url(#chorusArcBloom)" : undefined}
              />
              {(strand.isHero || idx === 1) && (
                <circle
                  r={strand.isHero ? 3 : 2}
                  fill="#ffffff"
                  filter="url(#chorusArcBloom)"
                >
                  <animateMotion
                    dur={auditing ? "0.95s" : strand.dur}
                    repeatCount="indefinite"
                    path={strand.path}
                  />
                </circle>
              )}
            </g>
          ))}

          <circle
            cx={filament.x1}
            cy={filament.y1}
            r="3"
            fill="#ffffff"
            stroke={glowColor}
            strokeWidth="2"
          />
          <circle
            cx={filament.x2}
            cy={filament.y2}
            r="3.2"
            fill="#ffffff"
            stroke={glowColor}
            strokeWidth="2"
          />
        </svg>
      )}
    </div>
  );
};
