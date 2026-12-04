// Vetor Stickman Library — tipos centrais.
// Contrato de vídeo: 1080x1920, 30 fps, 692 frames (23,07 s).
// Tudo é determinístico: nenhuma função de render usa Date.now(), Math.random()
// ou qualquer outra fonte fora do frame. O frame é a única entrada de tempo.

export const FPS = 30;
export const VIDEO_WIDTH = 1080;
export const VIDEO_HEIGHT = 1920;
export const TOTAL_FRAMES = 692;
export const TOTAL_SECONDS = TOTAL_FRAMES / FPS; // 23,07 s

export type SceneId =
  | 'office'
  | 'clock'
  | 'exit'
  | 'nightWalk'
  | 'bedroom'
  | 'timeLapse'
  | 'wakeUp'
  | 'endCard';

export type ExpressionId =
  | 'neutralWorried'
  | 'tiredTyping'
  | 'yawn'
  | 'relief'
  | 'sadWalk'
  | 'collapse'
  | 'sleep'
  | 'waking'
  | 'happyCta'
  | 'smile';

export type PoseId =
  | 'typing'
  | 'leanBackYawn'
  | 'sittingRelief'
  | 'standingExit'
  | 'walking'
  | 'standingBedroom'
  | 'lying'
  | 'lyingWaking'
  | 'jumping'
  | 'standingCta';

export type CostumeId = 'office' | 'bare';

export type CameraShotId =
  | 'staticMedium'
  | 'pushInFace'
  | 'clockInsert'
  | 'trackingWalk'
  | 'wideBedroom'
  | 'pushInWake'
  | 'ctaFront';

export type PaletteId = 'day' | 'night' | 'dawn' | 'cta' | 'clock';

export type MouthShape =
  | 'flat'
  | 'downturned'
  | 'openYawn'
  | 'openSigh'
  | 'small'
  | 'smile';

export type EasingId =
  | 'pico'
  | 'picoSuave'
  | 'arranqueTardio'
  | 'freioLongo'
  | 'geoAllDay';

export interface Vec2 {
  x: number;
  y: number;
}

export interface EyeSpec {
  /** 0 = fechado, 1 = totalmente aberto. */
  open: number;
  /** Deslocamento vertical da pupila em px (negativo = para cima). */
  pupilDy: number;
  /** 0 = pálpebra ausente, 1 = olho 2/3 coberto (cansado). */
  eyelidCover: number;
  /** Bolsas cinzentas sob os olhos (cansaço). */
  eyeBags: boolean;
}

export interface ExpressionSpec {
  id: ExpressionId;
  labelPt: string;
  emotionPt: string;
  eyeLeft: EyeSpec;
  eyeRight: EyeSpec;
  /** Ângulo das sobrancelhas em graus (negativo = interior caído, triste). */
  browAngleDeg: number;
  /** Elevação do interior da sobrancelha (0 a 1). */
  browInnerRaise: number;
  mouth: MouthShape;
  /** Abertura da boca em px (0 = fechada). */
  mouthOpenPx: number;
  tongue: boolean;
  /** Nuvem de suspiro ao lado da boca. */
  sighPuff: boolean;
}

export interface PoseSpec {
  id: PoseId;
  labelPt: string;
  /** Para onde o personagem olha: 'left' = de perfil para o monitor. */
  facing: 'left' | 'front' | 'right';
  headTiltDeg: number;
  torsoLeanDeg: number;
  /** Ângulos medidos a partir da vertical para baixo; positivo = para a frente. */
  leftArmDeg: number;
  rightArmDeg: number;
  leftElbowDeg: number;
  rightElbowDeg: number;
  leftLegDeg: number;
  rightLegDeg: number;
  leftKneeDeg: number;
  rightKneeDeg: number;
  /** Verdadeiro quando está sentado (pernas dobradas a 90° no quadril). */
  seated: boolean;
  /** Verdadeiro quando está deitado (o corpo é desenhado na horizontal). */
  lying: boolean;
  descriptionPt: string;
}

export interface CharacterSpec {
  /** Raio da cabeça em px no viewBox 400x800 do personagem. */
  headRadius: number;
  /** Espessura do contorno preto em px (escala 1080 de largura). */
  outlineWidthPx: number;
  headCenter: Vec2;
  headFill: string;
  /** Crescente de sombra cinza no lado direito da cabeça. */
  headShade: string;
  outline: string;
  shirt: string;
  shirtDark: string;
  trousers: string;
  shoe: string;
  glove: string;
}

export interface BriefcaseSpec {
  width: number;
  height: number;
  body: string;
  flap: string;
  clasp: string;
  strap: string;
}

export interface EnvironmentLayer {
  id: string;
  kind: 'background' | 'midground' | 'foreground' | 'light' | 'prop';
  /** Ordem de desenho (menor = mais ao fundo). */
  z: number;
  /** Velocidade de parallax em relação ao personagem (0 = fixo ao fundo, 1 = move junto). */
  parallax: number;
  color: string;
  descriptionPt: string;
}

export interface EnvironmentSpec {
  id: SceneId;
  labelPt: string;
  palette: PaletteId;
  layers: EnvironmentLayer[];
  notesPt: string;
}

export interface CameraTransform {
  scale: number;
  translateX: number;
  translateY: number;
}

export interface CameraShotSpec {
  id: CameraShotId;
  labelPt: string;
  startFrame: number;
  endFrame: number;
  easing: EasingId;
  fromScale: number;
  toScale: number;
  /** Deslocamento em px (escala 1080x1920) no início e no fim do plano. */
  fromX: number;
  toX: number;
  fromY: number;
  toY: number;
  descriptionPt: string;
}

export interface CaptionWord {
  text: string;
  /** Palavra de impacto da frase (a que carrega a emoção). */
  keyword: boolean;
}

export interface CaptionLine {
  id: string;
  /** Texto em pt-BR, como aparece na tela. */
  textPt: string;
  /** Frase original da referência, em inglês — apenas para conferência. */
  originalEn: string;
  words: CaptionWord[];
  startFrame: number;
  endFrame: number;
  scene: SceneId;
}

export interface CaptionState {
  line: CaptionLine;
  /** Índice da palavra ativa no karaokê (a palavra verde no instante). */
  activeWordIndex: number;
}

export interface NarrationLine {
  id: string;
  /** Texto narrado em pt-BR (edge-tts, pt-BR-ThiagoNeural). */
  textPt: string;
  originalEn: string;
  startFrame: number;
  endFrame: number;
}

export interface TimelineBeat {
  id: string;
  startFrame: number;
  endFrame: number;
  scene: SceneId;
  labelPt: string;
  expression: ExpressionId;
  pose: PoseId;
  camera: CameraShotId;
  captionId?: string;
  /** Sugestão de áudio/SFX para o beat, em pt-BR. */
  audioPt: string;
}

export interface TimelineScene {
  id: SceneId;
  labelPt: string;
  startFrame: number;
  endFrame: number;
  environment: SceneId;
  camera: CameraShotId;
}

export interface StickmanVideoConfig {
  fps: number;
  width: number;
  height: number;
  totalFrames: number;
  /** Idioma das legendas e da narração. */
  language: 'pt-BR';
  /** Voz do edge-tts — a mesma já usada pelo Vetor. */
  voice: 'pt-BR-ThiagoNeural';
}
