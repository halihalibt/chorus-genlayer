import React, { useEffect, useRef } from "react";
import type { ClauseLinkPair, ProposalStatus } from "../../config/chorus";
import { chorusAudio } from "../../utils/chorusAudio";

export interface SilkPulseSignal {
  mode: "harmonic" | "veto" | "amend" | "compliant";
  seq: number;
}

export interface ParticleSilkCanvasProps {
  status: ProposalStatus;
  activeSeverity: ClauseLinkPair["severity"] | null;
  auditing: boolean;
  pulseSignal: SilkPulseSignal | null;
}

interface SilkMote {
  u: number;
  v: number;
  sheetIdx: number;
  speed: number;
  size: number;
  alpha: number;
  phase: number;
}

interface HarmonicBurst {
  uCenter: number;
  radius: number;
  alpha: number;
  color: [number, number, number];
}

interface SilkSheetConfig {
  strands: number;
  yBase: number;
  ampPrimary: number;
  ampSecondary: number;
  freqPrimary: number;
  freqSecondary: number;
  twistFreq: number;
  halfWidthRatio: number;
  speedMult: number;
  phaseOffset: number;
  fillOpacity: number;
  fiberOpacity: number;
  breachBoost: number;
}

const SAMPLE_COLS = 112;
const MOTE_COUNT = 680;

// Tightly harmonized 3-layer volumetric silk band centered cleanly BELOW the header text zone
const SILK_SHEETS: SilkSheetConfig[] = [
  {
    strands: 26,
    yBase: 0.65,
    ampPrimary: 0.115,
    ampSecondary: 0.052,
    freqPrimary: 2.35,
    freqSecondary: 4.1,
    twistFreq: 2.65,
    halfWidthRatio: 0.165,
    speedMult: 0.34,
    phaseOffset: 0.72,
    fillOpacity: 0.13,
    fiberOpacity: 0.25,
    breachBoost: 0.8,
  },
  {
    strands: 48,
    yBase: 0.62,
    ampPrimary: 0.128,
    ampSecondary: 0.058,
    freqPrimary: 2.55,
    freqSecondary: 4.5,
    twistFreq: 3.0,
    halfWidthRatio: 0.185,
    speedMult: 0.44,
    phaseOffset: 0.2,
    fillOpacity: 0.18,
    fiberOpacity: 0.44,
    breachBoost: 1.15,
  },
  {
    strands: 26,
    yBase: 0.61,
    ampPrimary: 0.105,
    ampSecondary: 0.064,
    freqPrimary: 2.75,
    freqSecondary: 4.9,
    twistFreq: 3.35,
    halfWidthRatio: 0.135,
    speedMult: 0.52,
    phaseOffset: 1.25,
    fillOpacity: 0.1,
    fiberOpacity: 0.38,
    breachBoost: 1.3,
  },
];

function createSilkMotes(): SilkMote[] {
  const list: SilkMote[] = [];
  for (let i = 0; i < MOTE_COUNT; i++) {
    list.push({
      u: Math.random(),
      v: (Math.random() - 0.5) * 2.05,
      sheetIdx: i % SILK_SHEETS.length,
      speed: 0.00038 + Math.random() * 0.00084,
      size: 0.65 + Math.random() * 1.4,
      alpha: 0.26 + Math.random() * 0.66,
      phase: Math.random() * Math.PI * 2,
    });
  }
  return list;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function mixRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  const k = Math.max(0, Math.min(1, t));
  return [
    Math.round(lerp(a[0], b[0], k)),
    Math.round(lerp(a[1], b[1], k)),
    Math.round(lerp(a[2], b[2], k)),
  ];
}

export const ParticleSilkCanvas: React.FC<ParticleSilkCanvasProps> = (props) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef<ParticleSilkCanvasProps>(props);
  propsRef.current = props;

  const stateRef = useRef({
    w: 1280,
    h: 360,
    mouseX: -9999,
    mouseY: -9999,
    mouseInfluence: 0,
    breachMix: 0,
    amendMix: 0,
    auditMix: 0,
    motes: createSilkMotes(),
    bursts: [] as HarmonicBurst[],
    lastPulseSeq: 0,
  });

  useEffect(() => {
    const sig = props.pulseSignal;
    if (!sig || sig.seq === stateRef.current.lastPulseSeq) return;
    stateRef.current.lastPulseSeq = sig.seq;

    const col: [number, number, number] =
      sig.mode === "veto"
        ? [255, 72, 88]
        : sig.mode === "amend"
          ? [245, 185, 66]
          : sig.mode === "compliant"
            ? [110, 224, 192]
            : [242, 218, 166];

    stateRef.current.bursts.push({
      uCenter: sig.mode === "veto" ? 0.74 : 0.5,
      radius: 0.02,
      alpha: 0.9,
      color: col,
    });
  }, [props.pulseSignal]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(320, rect.width);
      const h = Math.max(220, rect.height);
      stateRef.current.w = w;
      stateRef.current.h = h;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const evalSheetPoint = (
      sheet: SilkSheetConfig,
      u: number,
      v: number,
      time: number,
      w: number,
      h: number,
      breachMix: number,
      amendMix: number,
      auditMix: number,
      mouseX: number,
      mouseY: number,
      mouseInfluence: number
    ): { x: number; y: number; z: number; foldEdge: number; breachLocal: number } => {
      const x = -0.04 * w + u * 1.08 * w;
      const tFlow = time * (sheet.speedMult + auditMix * 0.7);

      const spine =
        h * sheet.yBase +
        Math.sin(u * Math.PI * sheet.freqPrimary - tFlow + sheet.phaseOffset) *
          (h * sheet.ampPrimary) +
        Math.cos(u * Math.PI * sheet.freqSecondary + tFlow * 0.72 + sheet.phaseOffset) *
          (h * sheet.ampSecondary);

      const twist =
        u * Math.PI * sheet.twistFreq - tFlow * 0.85 + sheet.phaseOffset * 0.55;
      const billow =
        0.84 + 0.24 * Math.sin(u * Math.PI * 2.1 + 0.4 + sheet.phaseOffset);

      const rightZone = Math.max(0, Math.min(1, (u - 0.46) / 0.44));
      const breachLocal = breachMix * rightZone * rightZone * sheet.breachBoost;

      const halfBand =
        h * sheet.halfWidthRatio * billow * (1 + breachLocal * 0.16);

      const shapedV = Math.sin(v * Math.PI * 0.5);
      const foldY =
        Math.cos(twist) * shapedV * halfBand +
        Math.sin(twist * 1.5 + v * 1.35) * halfBand * 0.2;
      const foldZ = Math.sin(twist) * shapedV;

      const foldEdge =
        Math.pow(Math.abs(Math.cos(v * Math.PI * 0.5)), 0.5) *
        (0.55 + 0.45 * Math.abs(Math.sin(twist)));

      const turbulence =
        (breachLocal * 15 + amendMix * 6 + auditMix * 8) *
        Math.sin(u * 20.0 - time * 4.5 + v * 2.6 + sheet.phaseOffset);

      let y = spine + foldY + turbulence;

      // Soft upper ceiling cushion so silk NEVER collides with CHORUS header or top-right telemetry
      const safeTop = h * 0.285;
      if (y < safeTop) {
        y = safeTop - (safeTop - y) * 0.22;
      }

      if (mouseInfluence > 0.01) {
        const dx = x - mouseX;
        const dy = y - mouseY;
        const dist = Math.hypot(dx, dy);
        if (dist < 195) {
          const falloff = (1 - dist / 195) ** 2 * mouseInfluence;
          y += (dy >= 0 ? 1 : -1) * falloff * 26;
        }
      }

      return { x, y, z: foldZ, foldEdge, breachLocal };
    };

    const tick = (nowMs: number) => {
      const time = nowMs * 0.001;
      const st = stateRef.current;
      const p = propsRef.current;
      const { w, h } = st;

      const isBreach = p.status === "VETOED" || p.activeSeverity === "breach";
      const isAmend =
        !isBreach &&
        (p.status === "AMENDMENT" || p.activeSeverity === "amendment");

      st.breachMix += ((isBreach ? 1 : 0) - st.breachMix) * 0.06;
      st.amendMix += ((isAmend ? 1 : 0) - st.amendMix) * 0.06;
      st.auditMix += ((p.auditing ? 1 : 0) - st.auditMix) * 0.07;
      st.mouseInfluence *= 0.965;

      ctx.clearRect(0, 0, w, h);

      // Warm champagne -> emerald -> coral atmospheric glow nestled inside the silk band
      const leftAura = ctx.createRadialGradient(
        w * 0.22,
        h * 0.64,
        12,
        w * 0.22,
        h * 0.64,
        w * 0.36
      );
      leftAura.addColorStop(0, "rgba(244, 218, 162, 0.20)");
      leftAura.addColorStop(0.55, "rgba(182, 152, 98, 0.06)");
      leftAura.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = leftAura;
      ctx.fillRect(0, 0, w, h);

      const midAura = ctx.createRadialGradient(
        w * 0.54,
        h * 0.60,
        10,
        w * 0.54,
        h * 0.60,
        w * 0.28
      );
      midAura.addColorStop(0, "rgba(110, 218, 186, 0.15)");
      midAura.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = midAura;
      ctx.fillRect(0, 0, w, h);

      const rightAura = ctx.createRadialGradient(
        w * 0.80,
        h * 0.60,
        12,
        w * 0.80,
        h * 0.60,
        w * 0.34
      );
      rightAura.addColorStop(
        0,
        st.breachMix > 0.15
          ? `rgba(255, 72, 88, ${0.26 * st.breachMix})`
          : st.amendMix > 0.15
            ? `rgba(245, 185, 66, ${0.20 * st.amendMix})`
            : "rgba(110, 224, 192, 0.15)"
      );
      rightAura.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = rightAura;
      ctx.fillRect(0, 0, w, h);

      const champagneRgb: [number, number, number] = [245, 222, 170];
      const ivoryRgb: [number, number, number] = [255, 248, 228];
      const emeraldRgb: [number, number, number] = [118, 222, 190];
      const coralRgb: [number, number, number] = [255, 78, 92];
      const deepCrimsonRgb: [number, number, number] = [235, 42, 68];
      const amberRgb: [number, number, number] = [245, 185, 66];

      const midCol = mixRgb(emeraldRgb, amberRgb, st.amendMix * 0.65);
      const rightCol = mixRgb(
        mixRgb(emeraldRgb, champagneRgb, 0.25),
        coralRgb,
        st.breachMix
      );
      const farRightCol = mixRgb(emeraldRgb, deepCrimsonRgb, st.breachMix);

      ctx.save();
      ctx.globalCompositeOperation = "screen";

      SILK_SHEETS.forEach((sheet, sheetIdx) => {
        const topEdge: Array<{ x: number; y: number }> = [];
        const botEdge: Array<{ x: number; y: number }> = [];

        for (let c = 0; c <= SAMPLE_COLS; c++) {
          const u = c / SAMPLE_COLS;
          const ptTop = evalSheetPoint(
            sheet,
            u,
            -1,
            time,
            w,
            h,
            st.breachMix,
            st.amendMix,
            st.auditMix,
            st.mouseX,
            st.mouseY,
            st.mouseInfluence
          );
          const ptBot = evalSheetPoint(
            sheet,
            u,
            1,
            time,
            w,
            h,
            st.breachMix,
            st.amendMix,
            st.auditMix,
            st.mouseX,
            st.mouseY,
            st.mouseInfluence
          );
          topEdge.push({ x: ptTop.x, y: ptTop.y });
          botEdge.push({ x: ptBot.x, y: ptBot.y });
        }

        ctx.beginPath();
        topEdge.forEach((pt, i) => {
          if (i === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        for (let i = botEdge.length - 1; i >= 0; i--) {
          ctx.lineTo(botEdge[i].x, botEdge[i].y);
        }
        ctx.closePath();

        const bodyGrad = ctx.createLinearGradient(0, 0, w, 0);
        const fo = sheet.fillOpacity;
        bodyGrad.addColorStop(0.0, `rgba(${champagneRgb[0]}, ${champagneRgb[1]}, ${champagneRgb[2]}, ${fo * 0.28})`);
        bodyGrad.addColorStop(0.26, `rgba(${champagneRgb[0]}, ${champagneRgb[1]}, ${champagneRgb[2]}, ${fo * 1.15})`);
        bodyGrad.addColorStop(0.54, `rgba(${midCol[0]}, ${midCol[1]}, ${midCol[2]}, ${fo * 1.05})`);
        bodyGrad.addColorStop(0.76, `rgba(${rightCol[0]}, ${rightCol[1]}, ${rightCol[2]}, ${fo * (1.1 + st.breachMix * 0.65)})`);
        bodyGrad.addColorStop(1.0, `rgba(${farRightCol[0]}, ${farRightCol[1]}, ${farRightCol[2]}, ${fo * 0.34})`);
        ctx.fillStyle = bodyGrad;
        ctx.fill();

        for (let s = 0; s < sheet.strands; s++) {
          const vNorm = (s / (sheet.strands - 1)) * 2 - 1;
          const isCrestFiber = Math.abs(vNorm) > 0.72 || Math.abs(vNorm) < 0.14;
          const weight = isCrestFiber ? 1.4 : 0.74;

          ctx.beginPath();
          for (let c = 0; c <= SAMPLE_COLS; c++) {
            const u = c / SAMPLE_COLS;
            const pt = evalSheetPoint(
              sheet,
              u,
              vNorm,
              time,
              w,
              h,
              st.breachMix,
              st.amendMix,
              st.auditMix,
              st.mouseX,
              st.mouseY,
              st.mouseInfluence
            );
            if (c === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          }

          const a = sheet.fiberOpacity * weight * (sheetIdx === 1 ? 1.1 : 0.85);
          const fiberGrad = ctx.createLinearGradient(0, 0, w, 0);

          const cLeft = isCrestFiber
            ? mixRgb(champagneRgb, ivoryRgb, 0.55)
            : champagneRgb;
          const cMid = isCrestFiber ? mixRgb(midCol, ivoryRgb, 0.42) : midCol;
          const cRight = isCrestFiber
            ? mixRgb(rightCol, ivoryRgb, st.breachMix > 0.4 ? 0.28 : 0.4)
            : rightCol;

          fiberGrad.addColorStop(0.0, `rgba(${cLeft[0]}, ${cLeft[1]}, ${cLeft[2]}, ${a * 0.2})`);
          fiberGrad.addColorStop(0.24, `rgba(${cLeft[0]}, ${cLeft[1]}, ${cLeft[2]}, ${a})`);
          fiberGrad.addColorStop(0.52, `rgba(${cMid[0]}, ${cMid[1]}, ${cMid[2]}, ${a * 0.92})`);
          fiberGrad.addColorStop(0.76, `rgba(${cRight[0]}, ${cRight[1]}, ${cRight[2]}, ${a * (1 + st.breachMix * 0.45)})`);
          fiberGrad.addColorStop(1.0, `rgba(${farRightCol[0]}, ${farRightCol[1]}, ${farRightCol[2]}, ${a * 0.25})`);

          ctx.strokeStyle = fiberGrad;
          ctx.lineWidth = isCrestFiber ? 1.55 : 0.95;
          ctx.stroke();
        }
      });

      st.motes.forEach((m) => {
        m.u = (m.u + m.speed * (1 + st.auditMix * 2.2)) % 1;
        const sheet = SILK_SHEETS[m.sheetIdx];
        const pt = evalSheetPoint(
          sheet,
          m.u,
          m.v,
          time,
          w,
          h,
          st.breachMix,
          st.amendMix,
          st.auditMix,
          st.mouseX,
          st.mouseY,
          st.mouseInfluence
        );

        let col = mixRgb(
          champagneRgb,
          emeraldRgb,
          Math.max(0, Math.min(1, (m.u - 0.2) / 0.5))
        );
        if (st.amendMix > 0.05) {
          col = mixRgb(col, amberRgb, st.amendMix * 0.6);
        }
        if (pt.breachLocal > 0.04) {
          col = mixRgb(col, coralRgb, Math.min(1, pt.breachLocal * 1.35));
        }

        const twinkle = 0.6 + 0.4 * Math.sin(time * 3.4 + m.phase);
        const edgeFade = Math.sin(m.u * Math.PI);
        const finalAlpha = m.alpha * twinkle * edgeFade * (0.55 + pt.foldEdge * 0.55);

        if (finalAlpha < 0.05) return;
        ctx.fillStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${finalAlpha})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, m.size, 0, Math.PI * 2);
        ctx.fill();
      });

      st.bursts = st.bursts.filter((b) => {
        b.radius += 0.019;
        b.alpha *= 0.94;
        if (b.alpha < 0.02 || b.radius > 1.1) return false;

        const bx = b.uCenter * w;
        const by = h * 0.62;
        const rx = b.radius * w * 0.68;
        const ry = b.radius * h * 0.65;

        ctx.save();
        ctx.strokeStyle = `rgba(${b.color[0]}, ${b.color[1]}, ${b.color[2]}, ${b.alpha})`;
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.ellipse(bx, by, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        return true;
      });

      ctx.restore();

      // Top dark veil guaranteeing razor-sharp legibility for CHORUS header & top-right controls
      const fadeTop = ctx.createLinearGradient(0, 0, 0, h * 0.30);
      fadeTop.addColorStop(0, "rgba(4, 6, 8, 0.94)");
      fadeTop.addColorStop(0.55, "rgba(4, 6, 8, 0.45)");
      fadeTop.addColorStop(1, "rgba(4, 6, 8, 0)");
      ctx.fillStyle = fadeTop;
      ctx.fillRect(0, 0, w, h * 0.30);

      // Seamless bottom fade into the nocturnal codex theater
      const fadeBottom = ctx.createLinearGradient(0, h * 0.80, 0, h);
      fadeBottom.addColorStop(0, "rgba(5, 7, 9, 0)");
      fadeBottom.addColorStop(1, "rgba(5, 7, 9, 0.94)");
      ctx.fillStyle = fadeBottom;
      ctx.fillRect(0, h * 0.80, w, h * 0.20);

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    stateRef.current.mouseX = e.clientX - rect.left;
    stateRef.current.mouseY = e.clientY - rect.top;
    stateRef.current.mouseInfluence = 1;
  };

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const uCenter = (e.clientX - rect.left) / Math.max(1, rect.width);
    const isVeto =
      propsRef.current.status === "VETOED" ||
      propsRef.current.activeSeverity === "breach";
    stateRef.current.bursts.push({
      uCenter,
      radius: 0.02,
      alpha: 0.88,
      color: isVeto ? [255, 72, 88] : [245, 222, 170],
    });
    chorusAudio.playSilkResonance(Math.floor(uCenter * 5));
  };

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onClick={handleClick}
      className="relative h-full w-full cursor-pointer overflow-hidden select-none"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
};
