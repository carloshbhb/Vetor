// Vetor Stickman Library — Galaxy Note 7 em 3D, protagonista do Short 1 v3.
//
// O celular é um objeto 3D de verdade (ThreeCanvas do @remotion/three,
// @react-three/fiber + drei) e aparece em 28 dos 40 beats, não só no
// troféu: ele gira no pedestal, pega fogo com partículas, voa pela
// cabine do avião, cai no bolso, explode no gancho e é recolhido em
// caixas no depósito do recall.
//
// Regras de animação (como no resto do projeto):
// - NUNCA useFrame: tudo é função do `frame` absoluto (useCurrentFrame
//   no pai) e do `progress` local do beat (0–1). Determinístico.
// - Partículas (fogo/brasas/explosão) são THREE.Points com posições
//   calculadas por frame a partir de um hash determinístico — sem
//   estado, sem aleatoriedade por frame.
// - Sem EffectComposer/Bloom: em renders headless o postprocessing
//   apagava o canvas (o troféu da v2 nunca apareceu por isso); o
//   brilho do fogo é um halo radial em CSS por baixo do telefone.
//
// Mapeamento px → unidades three: câmera fov 40 a z=6 → altura visível
// em z=0 é 2·tan(20°)·6 ≈ 4,36 unidades para 1920 px → 1 unidade ≈
// 440 px. O telefone base (caixa 1,4×2,8) com escala 0,24 mede ~295 px
// de altura, como o troféu medido da v2.

import { useMemo, type ReactElement } from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';

const PX_PER_UNIT = 440;

/** Converte uma posição em px (1080×1920) para o espaço three (z=0). */
export function pxToThree(px: number, py: number): [number, number, number] {
  return [(px - 540) / PX_PER_UNIT, (960 - py) / PX_PER_UNIT, 0];
}

/** Hash determinístico 0–1 a partir de um índice e uma semente. */
function hash01(i: number, seed: number): number {
  const s = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export type Note7PhoneVariant =
  | 'spin' // gira no pedestal / na mesa / no raio-x
  | 'burn' // pega fogo: brasas subindo + luz laranja tremulando
  | 'fly' // voa pela cena (esquerda→direita ou o inverso)
  | 'pocket' // cai dentro do bolso (afunda + inclina)
  | 'explode' // explosão do gancho: flash + estilhaços
  | 'stack'; // recolhido: 3 aparelhos lado a lado sobre as caixas

export interface Note7Phone3DProps {
  frame: number;
  /** Progresso local do beat (0–1). */
  progress: number;
  variant: Note7PhoneVariant;
  /** Centro do telefone em px (1080×1920). */
  x: number;
  y: number;
  /** Multiplicador da escala base (1 = ~295 px de altura). */
  scale?: number;
  /** Cor da tela. Padrão: dourado do troféu. */
  screenColor?: string;
  /** Tela apagada (troféu quebrado, beat 34). */
  dim?: boolean;
  /** O telefone voa/queima com brasas (fly + burn juntos). */
  burning?: boolean;
  /** fly: ponto de partida em px. fly reverso: x0 > x. */
  x0?: number;
  /** fly: ponto de chegada em px (padrão: x). */
  x1?: number;
}

// ---------------------------------------------------------------------------
// Modelo do telefone
// ---------------------------------------------------------------------------

function PhoneModel({
  screenColor,
  dim,
  frame,
}: {
  screenColor: string;
  dim: boolean;
  frame: number;
}): ReactElement {
  // Tela "pegando fogo": pisca entre laranja e amarelo.
  const burning = screenColor === 'burning';
  const flicker = burning ? 0.5 + 0.5 * Math.sin(frame * 0.9) : 0;
  const screen = burning
    ? flicker > 0.5
      ? '#FF6D00'
      : '#FFD54F'
    : dim
      ? '#3A3F45'
      : screenColor;
  return (
    <group>
      {/* Corpo */}
      <mesh>
        <boxGeometry args={[1.4, 2.8, 0.16]} />
        <meshStandardMaterial color="#22262A" metalness={0.6} roughness={0.3} />
      </mesh>
      {/* Borda lateral clara (reflexo) */}
      <mesh position={[0.71, 0, 0]}>
        <boxGeometry args={[0.03, 2.8, 0.16]} />
        <meshStandardMaterial color="#4A5058" metalness={0.8} roughness={0.2} />
      </mesh>
      {/* Tela */}
      <mesh position={[0, 0, 0.09]}>
        <planeGeometry args={[1.24, 2.6]} />
        <meshBasicMaterial color={screen} toneMapped={false} />
      </mesh>
      {/* Alto-falante */}
      <mesh position={[0, 1.18, 0.09]}>
        <planeGeometry args={[0.4, 0.05]} />
        <meshBasicMaterial color="#111111" toneMapped={false} />
      </mesh>
      {/* Câmera frontal */}
      <mesh position={[0.42, 1.18, 0.09]}>
        <circleGeometry args={[0.05, 16]} />
        <meshBasicMaterial color="#0A0A0A" toneMapped={false} />
      </mesh>
      {/* Botão home */}
      <mesh position={[0, -1.22, 0.09]}>
        <circleGeometry args={[0.14, 32]} />
        <meshBasicMaterial color={dim ? '#22262A' : '#8FB8C9'} toneMapped={false} />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Partículas (fogo / explosão)
// ---------------------------------------------------------------------------

/** Brasas subindo do telefone: ciclo de vida 0–1 por partícula. */
function FireParticles({
  frame,
  count = 110,
  origin,
  spread = 0.55,
  rise = 1.6,
  seed = 1,
}: {
  frame: number;
  count?: number;
  origin: [number, number, number];
  spread?: number;
  rise?: number;
  seed?: number;
}): ReactElement {
  const { positions, colors } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const phase = hash01(i, seed);
      const speed = 0.5 + hash01(i, seed + 1) * 0.8;
      // t avança com o frame; cada partícula nasce, sobe e morre.
      const t = ((frame * 0.018 * speed + phase) % 1 + 1) % 1;
      const sway = Math.sin(t * 7 + phase * 12) * spread * (0.3 + t);
      positions[i * 3] = origin[0] + sway + (hash01(i, seed + 2) - 0.5) * 0.3;
      positions[i * 3 + 1] = origin[1] + t * rise;
      positions[i * 3 + 2] = origin[2] + (hash01(i, seed + 3) - 0.5) * 0.3;
      // Amarelo vivo no nascimento → laranja → preto (some, com blending aditivo).
      const fade = 1 - t;
      const hot = t < 0.25 ? 1 : 1 - (t - 0.25) * 0.8;
      colors[i * 3] = 1.0 * hot * fade + 0.25 * fade;
      colors[i * 3 + 1] = 0.55 * hot * fade;
      colors[i * 3 + 2] = 0.08 * fade;
    }
    return { positions, colors };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frame, count, origin[0], origin[1], origin[2], spread, rise, seed]);
  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.035}
        vertexColors
        transparent
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  );
}

/** Estilhaços da explosão: expandem radialmente com o progresso. */
function ExplosionBurst({
  progress,
  count = 160,
  origin,
  seed = 5,
}: {
  progress: number;
  count?: number;
  origin: [number, number, number];
  seed?: number;
}): ReactElement {
  const { positions, colors } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const ease = Math.pow(progress, 0.6);
    for (let i = 0; i < count; i++) {
      const angle = hash01(i, seed) * Math.PI * 2;
      const tilt = (hash01(i, seed + 1) - 0.5) * 1.6;
      const dist = (0.4 + hash01(i, seed + 2) * 2.4) * ease;
      positions[i * 3] = origin[0] + Math.cos(angle) * Math.cos(tilt) * dist;
      positions[i * 3 + 1] = origin[1] + Math.sin(angle) * Math.cos(tilt) * dist * 0.9 + ease * 0.5;
      positions[i * 3 + 2] = origin[2] + Math.sin(tilt) * dist;
      const fade = Math.max(0, 1 - progress * 1.4);
      colors[i * 3] = 1.0 * fade;
      colors[i * 3 + 1] = (0.4 + 0.3 * hash01(i, seed + 3)) * fade;
      colors[i * 3 + 2] = 0.05 * fade;
    }
    return { positions, colors };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress, count, origin[0], origin[1], origin[2], seed]);
  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.045}
        vertexColors
        transparent
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  );
}

// ---------------------------------------------------------------------------
// Telefone 3D por variante
// ---------------------------------------------------------------------------

export function Note7Phone3D({
  frame,
  progress,
  variant,
  x,
  y,
  scale = 1,
  screenColor = '#F5D76E',
  dim = false,
  burning = false,
  x0,
  x1,
}: Note7Phone3DProps): ReactElement {
  const [cx, cy] = pxToThree(x, y);
  const baseScale = 0.24 * scale;
  // v3.1: SEM EffectComposer/Bloom — em renders headless o Bloom do
  // @react-three/postprocessing apagava o canvas inteiro (o troféu da
  // v2 nunca renderizou por isso; só o stack, sem composer, aparecia).
  // O brilho virou um halo CSS radial por baixo do telefone.

  // --- Transform por variante (tudo função de frame/progress) ---
  let pos: [number, number, number] = [cx, cy, 0];
  let rotation: [number, number, number] = [0, Math.sin(frame * 0.01) * 0.55, 0];
  let bob = Math.sin(frame * 0.06) * 0.05;
  let phoneScale = baseScale;

  if (variant === 'burn') {
    rotation = [
      0,
      Math.sin(frame * 0.008) * 0.25,
      Math.sin(frame * 0.05) * 0.03,
    ];
    // Tremor do telefone pegando fogo.
    pos = [cx + Math.sin(frame * 0.7) * 0.012, cy + Math.sin(frame * 0.9) * 0.012, 0];
    bob = 0;
  } else if (variant === 'fly') {
    const from = x0 !== undefined ? pxToThree(x0, y)[0] : cx - 1.6;
    const to = x1 !== undefined ? pxToThree(x1, y)[0] : cx + 1.6;
    const fx = from + (to - from) * progress;
    pos = [fx, cy + Math.sin(progress * Math.PI) * 0.15, 0];
    rotation = [0.15, Math.sin(frame * 0.03) * 0.4, -0.35 + progress * 0.7];
    bob = 0;
  } else if (variant === 'pocket') {
    // Afunda 260 px e inclina para a frente, como caindo no bolso.
    pos = [cx, cy - (progress * 260) / PX_PER_UNIT, 0];
    rotation = [-0.55 * progress, Math.sin(frame * 0.01) * 0.2, 0.1 * progress];
    bob = 0;
  } else if (variant === 'explode') {
    // Inchaço rápido no início, depois o telefone some no flash.
    phoneScale = baseScale * (1 + Math.min(progress * 3, 1) * 0.35);
    rotation = [0, Math.sin(frame * 0.02) * 0.3, 0];
    bob = 0;
  } else if (variant === 'stack') {
    rotation = [0, Math.sin(frame * 0.01) * 0.4, 0];
    bob = 0;
  }

  const flashOpacity = variant === 'explode' ? Math.max(0, 1 - progress * 3.2) : 0;
  const flickerLight = 18 + 10 * Math.sin(frame * 0.9) + 6 * Math.sin(frame * 2.3);

  const glowing = variant === 'burn' || burning || variant === 'explode';

  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, pointerEvents: 'none' }}>
      {/* Halo radial falso (CSS) para o brilho do telefone em chamas — substitui o Bloom, que apagava o canvas em renders headless. */}
      {glowing && (
        <div
          style={{
            position: 'absolute',
            left: x - 260,
            top: y - 260,
            width: 520,
            height: 520,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(255,150,40,0.55) 0%, rgba(255,80,10,0.22) 45%, transparent 70%)',
            opacity: 0.6 + 0.4 * Math.sin(frame * 0.15),
          }}
        />
      )}
      <ThreeCanvas width={1080} height={1920} camera={{ position: [0, 0, 6], fov: 40 }}>
        <ambientLight intensity={0.7} />
        <pointLight position={[4, 4, 4]} intensity={30} />
        {(variant === 'burn' || burning || variant === 'explode') && (
          <pointLight position={[cx, cy + 0.6, 1.5]} intensity={flickerLight} color="#FF6D00" />
        )}
        {variant === 'stack' ? (
          <group>
            {[-1.25, 0, 1.25].map((dx, i) => (
              <group
                key={i}
                position={[cx + dx * baseScale * 1.6, cy + Math.sin(frame * 0.05 + i * 2.1) * 0.06, 0]}
                rotation={[0, Math.sin(frame * 0.01 + i) * 0.4, (i - 1) * 0.12]}
                scale={baseScale * 0.85}
              >
                <PhoneModel screenColor={screenColor} dim={dim} frame={frame} />
              </group>
            ))}
          </group>
        ) : (
          <group position={[pos[0], pos[1] + bob, pos[2]]} rotation={rotation} scale={phoneScale}>
            <PhoneModel screenColor={variant === 'burn' || burning ? 'burning' : screenColor} dim={dim} frame={frame} />
          </group>
        )}
        {(variant === 'burn' || burning) && (
          <FireParticles frame={frame} origin={[pos[0], pos[1] - 0.1, 0.3]} seed={variant === 'burn' ? 1 : 7} />
        )}
        {variant === 'explode' && (
          <>
            <ExplosionBurst progress={progress} origin={[cx, cy, 0.3]} />
            <FireParticles frame={frame} count={60} origin={[cx, cy - 0.2, 0.3]} seed={9} />
          </>
        )}
        {flashOpacity > 0 && (
          <mesh position={[0, 0, 2.5]}>
            <planeGeometry args={[12, 12]} />
            <meshBasicMaterial color="#FFF3D6" transparent opacity={flashOpacity * 0.55} toneMapped={false} depthWrite={false} />
          </mesh>
        )}
      </ThreeCanvas>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Mapa beat → telefone 3D (índice 0–39). Beats sem telefone 3D retornam null.
// Calendário, contador, coroa, porta e end-card ficam 2D — o gráfico 2D
// É a história nesses beats (o telefone não acrescenta nada).
// ---------------------------------------------------------------------------

export interface PhoneBeatConfig {
  variant: Note7PhoneVariant;
  x: number;
  y: number;
  scale?: number;
  dim?: boolean;
  burning?: boolean;
  x0?: number;
  x1?: number;
  /** Verdadeiro quando o telefone se sobrepõe ao personagem: nesses
   * beats ele é renderizado DEPOIS do stickman (na frente dele) —
   * sem isso, o personagem 2D cobre o telefone 3D e ele some. */
  front?: boolean;
}

export function note7Phone3DForBeat(index: number): PhoneBeatConfig | null {
  switch (index) {
    case 0: return { variant: 'explode', x: 540, y: 950, scale: 1.15, burning: true, front: true }; // gancho: explode no bolso
    case 1: return { variant: 'pocket', x: 540, y: 980, scale: 1.0, burning: true, front: true }; // cai no bolso, em chamas
    case 3: return { variant: 'spin', x: 540, y: 1130, scale: 1.0, front: true }; // troféu
    case 8: return { variant: 'burn', x: 540, y: 800, scale: 0.9, front: true }; // bateria pegando fogo
    case 9: return { variant: 'spin', x: 540, y: 1130, scale: 1.0, front: true }; // troféu
    case 10: return { variant: 'spin', x: 540, y: 1130, scale: 1.0, front: true }; // troféu
    case 11: return { variant: 'burn', x: 540, y: 800, scale: 0.9, front: true }; // bateria
    case 12: return { variant: 'spin', x: 800, y: 1150, scale: 0.55, front: true }; // sobre a mesa do recall
    case 13: return { variant: 'stack', x: 540, y: 480, scale: 0.8 }; // recolhidos no depósito
    case 14: return { variant: 'stack', x: 540, y: 480, scale: 0.8 }; // recolhidos
    case 15: return { variant: 'spin', x: 540, y: 900, scale: 0.85, front: true }; // sai da caixa nova
    case 16: return { variant: 'spin', x: 540, y: 900, scale: 0.85, front: true }; // caixa nova
    case 17: return { variant: 'spin', x: 540, y: 900, scale: 0.85, front: true }; // o novo, desconfiado
    case 18: return { variant: 'burn', x: 540, y: 800, scale: 0.9, front: true }; // o novo pega fogo
    case 19: return { variant: 'fly', x: 540, y: 980, scale: 0.75, burning: true, x0: 150, x1: 930, front: true }; // voa na cabine (abaixo do título e do rosto)
    case 20: return { variant: 'fly', x: 540, y: 980, scale: 0.75, burning: true, x0: 930, x1: 150, front: true }; // voa de volta
    case 21: return { variant: 'burn', x: 540, y: 700, scale: 0.9, front: true }; // fumaça na cabine
    case 22: return { variant: 'fly', x: 540, y: 950, scale: 0.7, burning: true, x0: 300, x1: 760, front: true }; // outro no bolso
    case 23: return { variant: 'spin', x: 280, y: 1530, scale: 0.65 }; // na esteira do aeroporto (abaixo do texto "MALAS PARADAS")
    case 24: return { variant: 'spin', x: 800, y: 1530, scale: 0.65 }; // na esteira
    case 25: return { variant: 'spin', x: 540, y: 900, scale: 0.8, front: true }; // no raio-x
    case 26: return { variant: 'spin', x: 250, y: 1150, scale: 0.55 }; // na bancada da fábrica
    case 27: return { variant: 'spin', x: 830, y: 1150, scale: 0.55, front: true }; // na bancada
    case 30: return { variant: 'fly', x: 540, y: 900, scale: 0.8, x0: 300, x1: 1080, front: true }; // empurrado para fora
    case 31: return { variant: 'stack', x: 540, y: 480, scale: 0.8 }; // destruídos
    case 32: return { variant: 'stack', x: 540, y: 480, scale: 0.8 }; // destruídos
    case 33: return { variant: 'spin', x: 540, y: 1130, scale: 1.0, dim: true, front: true }; // troféu vazio, tela apagada
    case 36: return { variant: 'burn', x: 540, y: 800, scale: 0.9, front: true }; // o conserto falhou
    default: return null;
  }
}
