// Vetor Stickman Library — cenários 3D do Short 1 v3 (Note 7).
//
// Os 5 cenários principais deixam de ser parallax 2D e passam a ser
// cenas 3D de verdade (ThreeCanvas, @react-three/fiber): câmera com
// movimento (dolly, pan, subida), profundidade (fog + fileiras em
// perspectiva), bloom nos emissivos e luz volumétrica falsa (cones
// translúcidos). O stickman continua 2D por cima — o princípio do
// projeto não muda.
//
// Regras: NUNCA useFrame — a câmera é calculada a partir de
// useCurrentFrame e passada no prop `camera` do ThreeCanvas (que olha
// para a origem). Sem sombras, sem EffectComposer nestes cenários
// (custo): o brilho vem de materiais emissivos/meshBasic com
// toneMapped={false} e do fog.
//
// Cobertura: avião (beats 20–21), cabine com fumaça (22–23),
// aeroporto (24–25), fábrica (27–28), Seul (6) e palco (7).
// Os demais sets continuam 2D (o gráfico 2D É a história neles).

import { useMemo, type ReactElement } from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';

/** Hash determinístico 0–1. */
function hash01(i: number, seed: number): number {
  const s = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function EnvCanvas({
  frame,
  progress,
  camera,
  children,
}: {
  frame: number;
  progress: number;
  camera: { position: [number, number, number]; fov: number };
  children: React.ReactNode;
}): ReactElement {
  void frame;
  void progress;
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, pointerEvents: 'none' }}>
      <ThreeCanvas width={1080} height={1920} camera={camera}>
        {children}
      </ThreeCanvas>
    </div>
  );
}

/** Fileira de poltronas de avião (2 colunas × N fileiras em perspectiva). */
function AirplaneSeats({ rows = 4 }: { rows?: number }): ReactElement {
  const seats: ReactElement[] = [];
  for (let r = 0; r < rows; r++) {
    const z = -1.2 - r * 1.6;
    const s = 1 - r * 0.1; // perspectiva: fileiras distantes menores
    for (const x of [-1.35, 1.35]) {
      seats.push(
        <group key={`${r}-${x}`} position={[x, -1.35, z]} scale={s}>
          <mesh>
            <boxGeometry args={[1.15, 1.25, 0.85]} />
            <meshStandardMaterial color="#6E7F86" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.75, 0]}>
            <boxGeometry args={[1.05, 0.45, 0.8]} />
            <meshStandardMaterial color="#7E8F96" roughness={0.8} />
          </mesh>
        </group>,
      );
    }
  }
  return <group>{seats}</group>;
}

/** Janelas ovais com céu claro + feixes de luz entrando. */
function AirplaneWindows(): ReactElement {
  return (
    <group>
      {[-1.2, -3.1, -5.0].map((z, i) => (
        <group key={i}>
          {[-2.55, 2.55].map((x) => (
            <group key={x} position={[x, 0.7, z]} rotation={[0, x < 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
              <mesh>
                <planeGeometry args={[1.0, 1.4]} />
                <meshBasicMaterial color="#C7DDE8" toneMapped={false} />
              </mesh>
              <mesh position={[0, 0.12, 0.01]}>
                <circleGeometry args={[0.32, 24]} />
                <meshBasicMaterial color="#FFFFFF" toneMapped={false} />
              </mesh>
            </group>
          ))}
          {/* Feixe de luz da janela (volumétrico falso). */}
          <mesh position={[-2.2, -0.2, z]} rotation={[0, 0, 0.5]}>
            <planeGeometry args={[0.7, 3.2]} />
            <meshBasicMaterial color="#DCEFF7" transparent opacity={0.07} depthWrite={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Fumaça: esferas cinza translúcidas derivando com o frame. */
function SmokePuffs({ frame, count = 9 }: { frame: number; count?: number }): ReactElement {
  const puffs = useMemo(() => {
    return Array.from({ length: count }, (_, i) => ({
      x: (hash01(i, 3) - 0.5) * 5,
      y: 0.6 + hash01(i, 4) * 1.6,
      z: -1 - hash01(i, 5) * 4,
      r: 0.7 + hash01(i, 6) * 0.8,
      speed: 0.2 + hash01(i, 7) * 0.3,
      phase: hash01(i, 8) * 10,
    }));
  }, [count]);
  return (
    <group>
      {puffs.map((p, i) => (
        <mesh
          key={i}
          position={[
            p.x + Math.sin(frame * 0.01 * p.speed + p.phase) * 0.6,
            p.y + Math.sin(frame * 0.008 + p.phase) * 0.25,
            p.z,
          ]}
        >
          <sphereGeometry args={[p.r, 16, 16]} />
          <meshBasicMaterial color="#8A9A94" transparent opacity={0.16} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

export function AirplaneCabin3D({
  frame,
  progress,
  smoke = false,
}: {
  frame: number;
  progress: number;
  smoke?: boolean;
}): ReactElement {
  // Dolly-in lento + balanço suave; o alarme pisca a cada 15 frames.
  // Câmera recuada (z 9,5, fov 55): com z 7,2/fov 42 as paredes e
  // janelas laterais ficavam fora do quadro e a cabine parecia vazia.
  const camera: { position: [number, number, number]; fov: number } = {
    position: [Math.sin(frame * 0.005) * 0.35, 0.25, 9.5 - progress * 0.9],
    fov: 55,
  };
  const alarmOn = frame % 30 < 15;
  return (
    <EnvCanvas frame={frame} progress={progress} camera={camera}>
      <color attach="background" args={['#1E2A40']} />
      <fog attach="fog" args={['#1E2A40', 6, 15]} />
      <ambientLight intensity={smoke ? 0.5 : 0.75} />
      <pointLight position={[0, 2, 2]} intensity={18} color="#C7DDE8" />
      {/* Piso e teto */}
      <mesh position={[0, -2.3, -2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[16, 12]} />
        <meshStandardMaterial color="#16233A" roughness={0.9} />
      </mesh>
      <mesh position={[0, 2.7, -2]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[16, 12]} />
        <meshStandardMaterial color="#141C2E" roughness={0.9} />
      </mesh>
      {/* Paredes laterais (a 2,6: com fov 42 a 3,6 elas ficavam fora do quadro). */}
      <mesh position={[-2.6, 0.2, -2]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[12, 5]} />
        <meshStandardMaterial color="#2B3A55" roughness={0.9} />
      </mesh>
      <mesh position={[2.6, 0.2, -2]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[12, 5]} />
        <meshStandardMaterial color="#2B3A55" roughness={0.9} />
      </mesh>
      <AirplaneWindows />
      <AirplaneSeats rows={4} />
      {/* Bagageiros superiores (compartimentos) */}
      {[-2.3, 2.3].map((x) => (
        <mesh key={x} position={[x, 2.0, -2.5]} rotation={[0, x < 0 ? 0.35 : -0.35, 0]}>
          <boxGeometry args={[0.9, 0.55, 5.5]} />
          <meshStandardMaterial color="#3A4A63" roughness={0.8} />
        </mesh>
      ))}
      {/* O alarme é o círculo SVG do plate (por cima do canvas) — aqui
          só fica o brilho vermelho; a esfera 3D virava um "sol" no meio
          do quadro. */}
      {alarmOn && (
        <pointLight position={[0, 1.4, -0.8]} intensity={10} color="#E53935" />
      )}
      {smoke && <SmokePuffs frame={frame} />}
    </EnvCanvas>
  );
}

export function AirportTerminal3D({
  frame,
  progress,
}: {
  frame: number;
  progress: number;
}): ReactElement {
  // Pan lateral do terminal, da esquerda para a direita.
  // Câmera recuada (z 9,5, fov 55): com z 7,5/fov 44 as colunas
  // ficavam fora do quadro.
  const camera: { position: [number, number, number]; fov: number } = {
    position: [-1.3 + progress * 2.6, 0.4, 9.5],
    fov: 55,
  };
  return (
    <EnvCanvas frame={frame} progress={progress} camera={camera}>
      <color attach="background" args={['#DCE8E6']} />
      <fog attach="fog" args={['#DCE8E6', 8, 20]} />
      <ambientLight intensity={0.85} />
      <pointLight position={[0, 3, 1]} intensity={22} color="#FFFFFF" />
      {/* Piso claro + faixa reflexiva */}
      <mesh position={[0, -2.3, -2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[24, 14]} />
        <meshStandardMaterial color="#B9C9C5" roughness={0.55} metalness={0.15} />
      </mesh>
      {/* Parede de janelas com céu */}
      <mesh position={[0, 1.2, -7]}>
        <planeGeometry args={[22, 6]} />
        <meshBasicMaterial color="#BFE3F0" toneMapped={false} />
      </mesh>
      {/* Nuvens no vidro */}
      {[-5, -1, 3.5].map((x, i) => (
        <mesh key={i} position={[x, 1.8 + (i % 2) * 0.7, -6.95]}>
          <circleGeometry args={[0.9, 24]} />
          <meshBasicMaterial color="#FFFFFF" toneMapped={false} transparent opacity={0.85} />
        </mesh>
      ))}
      {/* Montantes das janelas */}
      {[-6, -3, 0, 3, 6].map((x) => (
        <mesh key={x} position={[x, 1.2, -6.9]}>
          <boxGeometry args={[0.18, 6, 0.1]} />
          <meshStandardMaterial color="#6B7D84" roughness={0.7} />
        </mesh>
      ))}
      {/* Colunas */}
      {[-3.4, 3.4].map((x) =>
        [-2.5, -4.8].map((z) => (
          <mesh key={`${x}-${z}`} position={[x, 0.4, z]}>
            <boxGeometry args={[0.55, 5.4, 0.55]} />
            <meshStandardMaterial color="#8FA3A0" roughness={0.6} />
          </mesh>
        )),
      )}
      {/* Vigas do teto */}
      {[-1, -3, -5].map((z) => (
        <mesh key={z} position={[0, 3.4, z]} rotation={[0, 0, 0]}>
          <boxGeometry args={[14, 0.35, 0.5]} />
          <meshStandardMaterial color="#5A6B70" roughness={0.7} />
        </mesh>
      ))}
      {/* Silhuetas distantes de passageiros */}
      {[-2.2, -0.4, 1.8].map((x, i) => (
        <group key={i} position={[x, -1.5, -5.5]}>
          <mesh position={[0, 0.55, 0]}>
            <sphereGeometry args={[0.22, 12, 12]} />
            <meshStandardMaterial color="#3A454B" roughness={0.9} />
          </mesh>
          <mesh position={[0, -0.15, 0]}>
            <boxGeometry args={[0.55, 1.1, 0.3]} />
            <meshStandardMaterial color="#3A454B" roughness={0.9} />
          </mesh>
        </group>
      ))}
      {/* Feixes de sol entrando pelas janelas */}
      <mesh position={[-1.5, 0.4, -4]} rotation={[0, 0, 0.45]}>
        <planeGeometry args={[1.4, 5.5]} />
        <meshBasicMaterial color="#FFF8D6" transparent opacity={0.08} depthWrite={false} />
      </mesh>
      <mesh position={[2, 0.4, -4]} rotation={[0, 0, 0.45]}>
        <planeGeometry args={[1.4, 5.5]} />
        <meshBasicMaterial color="#FFF8D6" transparent opacity={0.06} depthWrite={false} />
      </mesh>
      {void frame}
    </EnvCanvas>
  );
}

export function FactoryFloor3D({
  frame,
  progress,
}: {
  frame: number;
  progress: number;
}): ReactElement {
  // Dolly-in pela linha de produção; as caixas de bateria andam na esteira.
  // Câmera recuada (z 10, fov 55): com z 7,8/fov 42 as máquinas e as
  // lâmpadas laterais ficavam fora do quadro.
  const camera: { position: [number, number, number]; fov: number } = {
    position: [Math.sin(frame * 0.004) * 0.3, 0.5, 10 - progress * 1.3],
    fov: 55,
  };
  const beltBoxes = [0, 1, 2, 3].map((i) => {
    const x = (((frame * 0.02 + i * 1.9) % 7.6) + 7.6) % 7.6 - 3.8;
    return x;
  });
  return (
    <EnvCanvas frame={frame} progress={progress} camera={camera}>
      <color attach="background" args={['#232B30']} />
      <fog attach="fog" args={['#232B30', 6, 16]} />
      <ambientLight intensity={0.5} />
      <pointLight position={[0, 3, 1]} intensity={20} color="#FFD54F" />
      {/* Piso */}
      <mesh position={[0, -2.3, -2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[20, 14]} />
        <meshStandardMaterial color="#1B2126" roughness={0.85} />
      </mesh>
      {/* Esteira */}
      <mesh position={[0, -1.35, -1]}>
        <boxGeometry args={[8.5, 0.35, 1.4]} />
        <meshStandardMaterial color="#5A6B70" roughness={0.7} />
      </mesh>
      <mesh position={[0, -1.15, -1]}>
        <boxGeometry args={[8.5, 0.06, 1.1]} />
        <meshStandardMaterial color="#22262A" roughness={0.6} />
      </mesh>
      {/* Caixas de bateria andando na esteira */}
      {beltBoxes.map((x, i) => (
        <group key={i} position={[x, -0.75, -1]}>
          <mesh>
            <boxGeometry args={[0.7, 0.55, 0.7]} />
            <meshStandardMaterial color="#2E7D32" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.14, 0.36]}>
            <planeGeometry args={[0.5, 0.24]} />
            <meshBasicMaterial color="#FFD54F" toneMapped={false} />
          </mesh>
        </group>
      ))}
      {/* Máquinas laterais (a 3,0: com fov 42 a 3,8 elas ficavam fora do quadro). */}
      {[-3.0, 3.0].map((x) => (
        <group key={x} position={[x, -0.6, -3.5]}>
          <mesh>
            <boxGeometry args={[1.8, 3.4, 1.6]} />
            <meshStandardMaterial color="#3A454B" roughness={0.75} />
          </mesh>
          <mesh position={[x < 0 ? 0.92 : -0.92, 0.6, 0.82]}>
            <planeGeometry args={[0.7, 0.5]} />
            <meshBasicMaterial color="#8FB8C9" toneMapped={false} />
          </mesh>
        </group>
      ))}
      {/* Lâmpadas penduradas + cones de luz volumétrica */}
      {[-2.0, 0, 2.0].map((x) => (
        <group key={x}>
          <mesh position={[x, 2.4, -1]}>
            <sphereGeometry args={[0.12, 12, 12]} />
            <meshBasicMaterial color="#FFD54F" toneMapped={false} />
          </mesh>
          <mesh position={[x, 0.6, -1]}>
            <coneGeometry args={[1.15, 3.6, 24, 1, true]} />
            <meshBasicMaterial
              color="#FFD54F"
              transparent
              opacity={0.06}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      ))}
      {/* Faíscas perto da máquina da esquerda */}
      <points>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[
              new Float32Array(
                Array.from({ length: 24 }, (_, i) => {
                  const t = ((frame * 0.05 + hash01(i, 11)) % 1 + 1) % 1;
                  return [
                    -3 + (hash01(i, 12) - 0.5) * 0.6 + t * 0.8,
                    -0.4 + t * 1.2,
                    -2.6 + (hash01(i, 13) - 0.5) * 0.4,
                  ];
                }).flat(),
              ),
              3,
            ]}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.07}
          color="#FFB300"
          transparent
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          sizeAttenuation
        />
      </points>
    </EnvCanvas>
  );
}

export function SeoulSkyline3D({
  frame,
  progress,
}: {
  frame: number;
  progress: number;
}): ReactElement {
  // Subida lenta da câmera sobre a skyline noturna.
  const camera: { position: [number, number, number]; fov: number } = {
    position: [0, -0.6 + progress * 1.0, 7.2],
    fov: 44,
  };
  // Janelas acesas como pontos (barato e legível em 1,5 s).
  const windows = useMemo(() => {
    const positions: number[] = [];
    const colors: number[] = [];
    const buildings = [
      { x: -3.6, z: -5, w: 1.4, h: 3.4 },
      { x: -1.9, z: -6, w: 1.8, h: 4.6 },
      { x: 0, z: -5.5, w: 1.3, h: 2.8 },
      { x: 1.8, z: -6.5, w: 2.0, h: 5.2 },
      { x: 3.7, z: -5, w: 1.2, h: 3.0 },
    ];
    buildings.forEach((b, bi) => {
      for (let wy = 0; wy < 6; wy++) {
        for (let wx = 0; wx < 3; wx++) {
          if (hash01(bi * 20 + wy * 3 + wx, 21) < 0.45) continue; // janela apagada
          positions.push(
            b.x - b.w / 2 + 0.3 + wx * ((b.w - 0.6) / 2),
            -2.3 + 0.5 + wy * ((b.h - 0.8) / 5),
            b.z + 0.75,
          );
          const warm = hash01(bi * 20 + wy * 3 + wx, 22) > 0.5;
          colors.push(warm ? 1 : 0.85, warm ? 0.84 : 0.9, warm ? 0.3 : 0.95);
        }
      }
    });
    return { positions: new Float32Array(positions), colors: new Float32Array(colors) };
  }, []);
  const stars = useMemo(() => {
    const positions = new Float32Array(
      Array.from({ length: 70 }, (_, i) => [
        (hash01(i, 31) - 0.5) * 14,
        1 + hash01(i, 32) * 4,
        -6 - hash01(i, 33) * 4,
      ]).flat(),
    );
    return positions;
  }, []);
  const buildings = [
    { x: -3.6, z: -5, w: 1.4, h: 3.4 },
    { x: -1.9, z: -6, w: 1.8, h: 4.6 },
    { x: 0, z: -5.5, w: 1.3, h: 2.8 },
    { x: 1.8, z: -6.5, w: 2.0, h: 5.2 },
    { x: 3.7, z: -5, w: 1.2, h: 3.0 },
  ];
  return (
    <EnvCanvas frame={frame} progress={progress} camera={camera}>
      <color attach="background" args={['#0E1830']} />
      <fog attach="fog" args={['#0E1830', 10, 26]} />
      <ambientLight intensity={0.5} />
      <pointLight position={[2, 3, 2]} intensity={14} color="#F5E98A" />
      {/* Lua + halo (a -1,6: a -2,6 caía fora do quadro à esquerda). */}
      <mesh position={[-1.6, 2.2, -6]}>
        <circleGeometry args={[0.7, 32]} />
        <meshBasicMaterial color="#F5E98A" toneMapped={false} />
      </mesh>
      <mesh position={[-1.6, 2.2, -6.1]}>
        <circleGeometry args={[1.05, 32]} />
        <meshBasicMaterial color="#F5E98A" transparent opacity={0.18} toneMapped={false} />
      </mesh>
      {/* Estrelas */}
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[stars, 3]} />
        </bufferGeometry>
        <pointsMaterial size={0.05} color="#FFFFFF" transparent opacity={0.9} sizeAttenuation />
      </points>
      {/* Prédios */}
      {buildings.map((b, i) => (
        <mesh key={i} position={[b.x, -2.3 + b.h / 2, b.z]}>
          <boxGeometry args={[b.w, b.h, 1.4]} />
          <meshStandardMaterial color="#0A1226" roughness={0.9} />
        </mesh>
      ))}
      {/* Janelas acesas */}
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[windows.positions, 3]} />
          <bufferAttribute attach="attributes-color" args={[windows.colors, 3]} />
        </bufferGeometry>
        <pointsMaterial size={0.09} vertexColors transparent sizeAttenuation />
      </points>
      {/* Chão */}
      <mesh position={[0, -2.4, -2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[20, 12]} />
        <meshStandardMaterial color="#0A1226" roughness={0.95} />
      </mesh>
      {void frame}
    </EnvCanvas>
  );
}

export function Stage3D({
  frame,
  progress,
}: {
  frame: number;
  progress: number;
}): ReactElement {
  // Push-in no palco da coletiva.
  // Câmera recuada (z 10, fov 55): com z 8,6/fov 42 as cortinas
  // ficavam fora do quadro.
  const camera: { position: [number, number, number]; fov: number } = {
    position: [Math.sin(frame * 0.004) * 0.25, 0.3, 10 - progress * 1.6],
    fov: 55,
  };
  return (
    <EnvCanvas frame={frame} progress={progress} camera={camera}>
      <color attach="background" args={['#2A0A0A']} />
      <fog attach="fog" args={['#2A0A0A', 6, 16]} />
      <ambientLight intensity={0.45} />
      <pointLight position={[0, 2, 2]} intensity={22} color="#FFD54F" />
      {/* Piso do palco */}
      <mesh position={[0, -2.3, -2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[18, 12]} />
        <meshStandardMaterial color="#1A0505" roughness={0.7} />
      </mesh>
      {/* Fundo */}
      <mesh position={[0, 0.6, -5.5]}>
        <planeGeometry args={[16, 6]} />
        <meshStandardMaterial color="#3D0C0C" roughness={0.9} />
      </mesh>
      {/* Cortinas laterais (a 3,0: com fov 42 a 4,6 elas ficavam fora do quadro). */}
      <mesh position={[-3.0, 0.6, -2.5]} rotation={[0, 0.5, 0]}>
        <planeGeometry args={[2.6, 6]} />
        <meshStandardMaterial color="#8B1A1A" roughness={0.85} />
      </mesh>
      <mesh position={[3.0, 0.6, -2.5]} rotation={[0, -0.5, 0]}>
        <planeGeometry args={[2.6, 6]} />
        <meshStandardMaterial color="#8B1A1A" roughness={0.85} />
      </mesh>
      {/* Púlpito */}
      <group position={[0, -1.5, -1]}>
        <mesh>
          <boxGeometry args={[1.9, 1.6, 1.1]} />
          <meshStandardMaterial color="#5A3A1A" roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.85, 0]}>
          <boxGeometry args={[2.1, 0.12, 1.25]} />
          <meshStandardMaterial color="#6E4A22" roughness={0.6} />
        </mesh>
      </group>
      {/* Holofotes: cones de luz volumétrica + fontes */}
      {[-2.2, 0, 2.2].map((x) => (
        <group key={x}>
          <mesh position={[x, 2.7, 0.5]}>
            <sphereGeometry args={[0.12, 12, 12]} />
            <meshBasicMaterial color="#FFF3D6" toneMapped={false} />
          </mesh>
          <mesh position={[x * 0.55, 0.7, -0.4]} rotation={[0, 0, x * 0.14]}>
            <coneGeometry args={[1.15, 4.4, 24, 1, true]} />
            <meshBasicMaterial
              color="#FFD54F"
              transparent
              opacity={0.05}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      ))}
      {/* Brilho do palco no piso */}
      <mesh position={[0, -2.28, -1]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[5, 3.4]} />
        <meshBasicMaterial color="#FFD54F" transparent opacity={0.08} depthWrite={false} />
      </mesh>
      {void frame}
    </EnvCanvas>
  );
}

/** Qual cenário 3D um beat usa (pelo set). null = set 2D. */
export function note7Environment3DForBeat(
  set: string,
  frame: number,
  progress: number,
): ReactElement | null {
  switch (set) {
    case 'airplane':
      return <AirplaneCabin3D frame={frame} progress={progress} />;
    case 'cabin':
      return <AirplaneCabin3D frame={frame} progress={progress} smoke />;
    case 'airport':
      return <AirportTerminal3D frame={frame} progress={progress} />;
    case 'factory':
      return <FactoryFloor3D frame={frame} progress={progress} />;
    case 'seoul':
      return <SeoulSkyline3D frame={frame} progress={progress} />;
    case 'stage':
      return <Stage3D frame={frame} progress={progress} />;
    default:
      return null;
  }
}
