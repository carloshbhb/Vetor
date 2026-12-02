import React from "react";
import { AbsoluteFill } from "remotion";
import type { LemoTreatment } from "./lemo-theme";

// Fallback quando o estilo não expõe accent — evita camadas transparentes.
const FALLBACK_ACCENT = "#8AD8FF";

/** Converte '#RRGGBB' em 'r,g,b' p/ rgba(); cai no fallback em formato inesperado. */
function rgbTriplet(accent: string | null): string {
  const hex = (accent ?? FALLBACK_ACCENT).replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(hex)) return "138,216,255"; // #8AD8FF
  const n = parseInt(hex, 16);
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
}

const rgba = (rgb: string, a: number): string => `rgba(${rgb},${a})`;

/**
 * Overlay de tratamento da família Lemo: camada única, baixa opacidade,
 * pointer-events none, z-index acima do conteúdo. Devolve null em 'none'
 * para que composições sem tema fiquem pixel-idênticas (zero regressão).
 */
export const LemoTreatmentOverlay: React.FC<{
  treatment: LemoTreatment;
  accent: string | null;
}> = ({ treatment, accent }) => {
  if (treatment === "none") return null;
  const rgb = rgbTriplet(accent);

  const layer: React.CSSProperties = {
    pointerEvents: "none",
    zIndex: 100,
  };

  switch (treatment) {
    // Moldura interna: borda 4px sólida na cor de destaque a 35%.
    case "frame":
      return (
        <AbsoluteFill
          style={{
            ...layer,
            boxSizing: "border-box",
            border: `4px solid ${rgba(rgb, 0.35)}`,
          }}
        />
      );

    // Grão: pontos minúsculos em radial-gradient repetido a ~4%.
    case "grain":
      return (
        <AbsoluteFill
          style={{
            ...layer,
            backgroundImage: `radial-gradient(circle, ${rgba(rgb, 1)} 1px, transparent 1px)`,
            backgroundSize: "6px 6px",
            opacity: 0.04,
          }}
        />
      );

    // Meio-tom: pontos maiores em grade de 14px a ~6%.
    case "halftone":
      return (
        <AbsoluteFill
          style={{
            ...layer,
            backgroundImage: `radial-gradient(circle, ${rgba(rgb, 1)} 2px, transparent 2px)`,
            backgroundSize: "14px 14px",
            opacity: 0.06,
          }}
        />
      );

    // Brilho: vinheta interna tingida na cor de destaque.
    case "glow":
      return (
        <AbsoluteFill
          style={{
            ...layer,
            boxShadow: `inset 0 0 220px 60px ${rgba(rgb, 0.3)}`,
          }}
        />
      );

    // Grade: duas linhas-guia (horizontal + vertical) no idioma do
    // SceneBackdrop de StickmanReviewLandscape.tsx, efetivamente ~6%.
    case "grid":
      return (
        <AbsoluteFill
          style={{
            ...layer,
            backgroundImage: `linear-gradient(${rgba(rgb, 0.5)} 1px, transparent 1px), linear-gradient(90deg, ${rgba(rgb, 0.5)} 1px, transparent 1px)`,
            backgroundSize: "80px 80px",
            opacity: 0.12,
          }}
        />
      );

    // Carimbo: retângulo contornado rotacionado no canto superior direito,
    // com rótulo de dossiê em caixa alta, a ~70%.
    case "stamp":
      return (
        <AbsoluteFill style={layer}>
          <div
            style={{
              position: "absolute",
              top: 56,
              right: 64,
              transform: "rotate(-9deg)",
              border: `3px solid ${rgba(rgb, 0.7)}`,
              padding: "8px 18px",
              color: rgba(rgb, 0.7),
              fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
              fontSize: 26,
              fontWeight: 700,
              letterSpacing: "0.35em",
              textTransform: "uppercase",
              whiteSpace: "nowrap",
            }}
          >
            LEMO · DOSSIER
          </div>
        </AbsoluteFill>
      );

    // Blocos: dois retângulos sólidos (superior-esquerdo / inferior-direito)
    // a ~10%.
    case "blocks":
      return (
        <AbsoluteFill style={{ ...layer, opacity: 0.1 }}>
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "34%",
              height: 64,
              background: rgba(rgb, 1),
            }}
          />
          <div
            style={{
              position: "absolute",
              bottom: 0,
              right: 0,
              width: "34%",
              height: 64,
              background: rgba(rgb, 1),
            }}
          />
        </AbsoluteFill>
      );

    default:
      return null;
  }
};
