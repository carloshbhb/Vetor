import { Composition, registerRoot } from 'remotion';
import { calculateEditorialMetadata, EditorialReview } from './compositions/EditorialReview';
import { EditorialReviewLandscape } from './compositions/EditorialReviewLandscape';
import { StickmanReviewLandscape } from './compositions/StickmanReviewLandscape';
import { ComparisonVideo, calculateComparisonMetadata } from './compositions/ComparisonVideo';
import { TemplateShowcase } from './compositions/TemplateShowcase';
import { MixedCreativePilot } from './compositions/MixedCreativePilot';
import { StickmanWorkSleepRepeat } from './stickman-short/StickmanWorkSleepRepeat';
import { StickmanCityEscape } from './stickman-short/StickmanCityEscape';
import { StickmanRescue } from './stickman-short/StickmanRescue';
import { CharacterEnginePilot, calculateCharacterPilotMetadata } from './compositions/CharacterEnginePilot';
import { InvestigativeStickmanPilot } from './compositions/InvestigativeStickmanPilot';
import { investigativePilotCalculateMetadata } from './compositions/investigative-pilot-content';
import { OceanSurvivalExplainer } from './compositions/OceanSurvivalExplainer';

// Brand fonts come from public/fonts (no network at render time).
import './styles/loadFonts';
import './styles/global.css';

const ReviewVideoAny = EditorialReview as any;
const LongReviewVideoAny = EditorialReviewLandscape as any;
const StickmanReviewLandscapeAny = StickmanReviewLandscape as any;
const ComparisonVideoAny = ComparisonVideo as any;

export const RemotionRoot = () => {
  return (
    <>
      <Composition
        id="StickmanWorkSleepRepeat"
        component={StickmanWorkSleepRepeat}
        durationInFrames={692}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="StickmanCityEscape"
        component={StickmanCityEscape}
        durationInFrames={660}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="StickmanRescueWide"
        component={StickmanRescue}
        durationInFrames={2160}
        fps={24}
        width={1920}
        height={1080}
        defaultProps={{ format: 'wide' }}
      />
      <Composition
        id="StickmanRescueVertical"
        component={StickmanRescue}
        durationInFrames={2160}
        fps={24}
        width={1080}
        height={1920}
        defaultProps={{ format: 'vertical' }}
      />
      <Composition
        id="ReviewVideo"
        component={ReviewVideoAny}
        durationInFrames={1800}
        fps={30}
        width={1080}
        height={1920}
        calculateMetadata={calculateEditorialMetadata}
        defaultProps={{
          title: 'Redmi Pad 2 Pro',
          imageUrl: '/assets/redmi-pad-2-pro-hero.png',
          score: 8.7,
          category: 'Tablets',
          hook: 'Tela grande. Sem estourar o orçamento.',
          hookDuration: 4.5,
          scenes: [
            { id: 1, text: 'Conheça o Redmi Pad 2 Pro. Tela de 12,1” e resolução 2,5K.', duration: 8, visualCue: 'Espaço para tudo', brollKeywords: [], startFrame: 135, endFrame: 375 },
            { id: 2, text: 'Mais espaço para assistir, estudar e ler com conforto.', duration: 6.5, visualCue: 'Tela ampla', brollKeywords: [], startFrame: 375, endFrame: 570 },
            { id: 3, text: 'Bateria de 12.000 mAh para acompanhar uma rotina longa.', duration: 8, visualCue: 'Menos tomada. Mais rotina.', brollKeywords: [], startFrame: 570, endFrame: 810 },
            { id: 4, text: 'Snapdragon 7s Gen 4 para o uso cotidiano e multitarefa.', duration: 5.8, visualCue: 'Desempenho para o dia a dia', brollKeywords: [], startFrame: 810, endFrame: 984 },
            { id: 5, text: 'Quatro alto-falantes com Dolby Atmos.', duration: 5, visualCue: 'Áudio imersivo', brollKeywords: [], startFrame: 984, endFrame: 1134 },
            { id: 6, text: 'Expansão por cartão microSD de até 2 TB.', duration: 6.7, visualCue: 'Espaço para seus arquivos', brollKeywords: [], startFrame: 1134, endFrame: 1335 },
            { id: 7, text: 'A tela é LCD, não AMOLED. Acessórios variam conforme a versão.', duration: 6.3, visualCue: 'O que vale saber', brollKeywords: [], startFrame: 1335, endFrame: 1524 },
            { id: 8, text: 'Tela ampla, boa autonomia e recursos úteis: o Redmi Pad 2 Pro merece entrar na lista.', duration: 6.4, visualCue: 'Uma escolha equilibrada', brollKeywords: [], startFrame: 1524, endFrame: 1716 },
          ],
          callToAction: 'Confira preço e disponibilidade antes de escolher.',
          audioUrl: '/assets/redmi-pad-2-pro-voiceover.mp3',
          subtitleEntries: [
            { start: 0, end: 4.5, text: 'Quer um tablet de tela grande sem pagar preço de topo de linha?' },
            { start: 4.5, end: 12.5, text: 'Conheça o Redmi Pad 2 Pro. Tela de 12,1” e resolução 2,5K.' },
            { start: 12.5, end: 19, text: 'Mais espaço para assistir, estudar e ler com conforto.' },
            { start: 19, end: 27, text: 'Bateria de 12.000 mAh para acompanhar uma rotina longa.' },
            { start: 27, end: 32.8, text: 'Snapdragon 7s Gen 4 para o uso cotidiano e multitarefa.' },
            { start: 32.8, end: 37.8, text: 'Quatro alto-falantes com Dolby Atmos.' },
            { start: 37.8, end: 44.5, text: 'Expansão por cartão microSD de até 2 TB.*' },
            { start: 44.5, end: 50.8, text: 'A tela é LCD, não AMOLED. Acessórios variam conforme a versão.' },
            { start: 50.8, end: 57.2, text: 'Tela ampla, boa autonomia e recursos úteis: o Redmi Pad 2 Pro merece entrar na lista.' },
            { start: 57.2, end: 60, text: 'Confira preço e disponibilidade antes de escolher.' },
          ],
          productImages: ['/assets/redmi-pad-2-pro-hero.png'],
          brollVideos: [],
          totalDuration: 60,
          fps: 30,
        }}
      />
      <Composition
        id="LongReviewVideo"
        component={LongReviewVideoAny}
        durationInFrames={7500}
        fps={30}
        width={1920}
        height={1080}
        calculateMetadata={calculateEditorialMetadata}
        defaultProps={{
          title: 'Redmi Pad 2 Pro',
          imageUrl: '/assets/redmi-pad-2-pro-hero.png',
          score: 8.7,
          category: 'Tablets',
          hook: 'Tela grande: quando esse tablet realmente compensa?',
          hookDuration: 3,
          scenes: Array.from({ length: 8 }, (_, index) => ({
            id: index + 1,
            text: 'Avalie este critério com base nas especificações confirmadas e no seu perfil de uso antes de decidir.',
            duration: 30,
            visualCue: ['Tela e experiência visual', 'Desempenho para sua rotina', 'Autonomia e carregamento', 'Áudio e conectividade', 'Limitações importantes', 'Compatibilidade e acessórios', 'Preço e alternativas', 'Para quem vale a pena'][index],
            brollKeywords: [],
            startFrame: 90 + index * 900,
            endFrame: 90 + (index + 1) * 900,
          })),
          callToAction: 'Confira o preço atual e leia o review completo antes de comprar.',
          audioUrl: '/audio/sample.mp3',
          subtitleEntries: [],
          productImages: ['/assets/redmi-pad-2-pro-hero.png'],
          brollVideos: [],
          totalDuration: 250,
          fps: 30,
        }}
      />
      <Composition
        id="CharacterEnginePilot"
        component={CharacterEnginePilot as any}
        durationInFrames={2250}
        fps={30}
        width={1920}
        height={1080}
        calculateMetadata={calculateCharacterPilotMetadata}
        defaultProps={{ audioUrl: '', audioDurationSeconds: 75 }}
      />
      <Composition
        id="OceanSurvivalExplainer"
        component={OceanSurvivalExplainer}
        durationInFrames={1410}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="InvestigativeStickmanPilot"
        component={InvestigativeStickmanPilot}
        durationInFrames={1800}
        fps={30}
        width={1080}
        height={1920}
        calculateMetadata={investigativePilotCalculateMetadata}
      />
      <Composition
        id="StickmanReviewLandscape"
        component={StickmanReviewLandscapeAny}
        durationInFrames={1800}
        fps={30}
        width={1920}
        height={1080}
        calculateMetadata={calculateEditorialMetadata}
        defaultProps={{
          title: 'Samsung Galaxy Fit3 Rosa Nude',
          imageUrl: '/assets/galaxy-fit3-stickman-pilot.webp',
          score: 9.2,
          category: 'Wearables / Smartbands',
          hook: 'A Galaxy Fit3 vale a pena ou falta algo importante?',
          hookDuration: 3,
          scenes: [
            { id: 1, text: 'A Samsung Galaxy Fit3 combina corpo de alumínio com tela AMOLED de 1,6 polegada.', duration: 7, visualCue: 'Corpo de alumínio e tela AMOLED', brollKeywords: [], startFrame: 90, endFrame: 300 },
            { id: 2, text: 'A resolução de 256 por 402 pixels dá espaço para notificações e informações de treino.', duration: 7, visualCue: 'Tela AMOLED de 1,6 polegada', brollKeywords: [], startFrame: 300, endFrame: 510 },
            { id: 3, text: 'A Samsung informa até 13 dias de bateria em condições de uso típicas.', duration: 7, visualCue: 'Até 13 dias de bateria', brollKeywords: [], startFrame: 510, endFrame: 720 },
            { id: 4, text: 'A proteção 5 ATM e IP68 ajuda a usar a pulseira em atividades com água.', duration: 7, visualCue: 'Proteção 5 ATM e IP68', brollKeywords: [], startFrame: 720, endFrame: 930 },
            { id: 5, text: 'Ela acompanha frequência cardíaca, oxigênio no sangue e movimento, com recursos de sono.', duration: 7, visualCue: 'Sensores e monitoramento', brollKeywords: [], startFrame: 930, endFrame: 1140 },
            { id: 6, text: 'Mas não tem GPS integrado: para mapear rotas ao ar livre, depende do celular.', duration: 7, visualCue: 'Sem GPS integrado', brollKeywords: [], startFrame: 1140, endFrame: 1350 },
            { id: 7, text: 'Também não oferece NFC para pagamentos por aproximação e a experiência completa é voltada ao Android.', duration: 7, visualCue: 'Sem NFC e compatibilidade Android', brollKeywords: [], startFrame: 1350, endFrame: 1560 },
          ],
          callToAction: 'Leia a análise completa e confira preço e condições atuais no Vetor.blog.',
          audioUrl: '/assets/galaxy-fit3-stickman-pilot.mp3',
          subtitleEntries: [],
          productImages: ['/assets/galaxy-fit3-stickman-pilot.webp'],
          brollVideos: [],
          totalDuration: 60,
          fps: 30,
        }}
      />
      <Composition
        id="TemplateShowcase"
        component={TemplateShowcase as any}
        durationInFrames={1800}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ audioUrl: 'audio/vetor-10-style-pilot.mp3' }}
      />
      <Composition
        id="MixedCreativePilot"
        component={MixedCreativePilot as any}
        durationInFrames={1800}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ audioUrl: 'audio/vetor-mixed-creative-pilot.mp3' }}
      />
      <Composition
        id="ComparisonVideo"
        component={ComparisonVideoAny}
        durationInFrames={1110}
        fps={30}
        width={1080}
        height={1920}
        calculateMetadata={calculateComparisonMetadata}
        defaultProps={{
          title: 'Galaxy S24 vs iPhone 15: Qual Comprar?',
          product1: { name: 'Galaxy S24', imageUrl: 'https://http2.mlstatic.com/D_NQ_NP_galaxy-s24.webp', score: 8.8 },
          product2: { name: 'iPhone 15', imageUrl: 'https://http2.mlstatic.com/D_NQ_NP_iphone-15.webp', score: 8.5 },
          categories: [
            { label: 'Design', score1: 8.5, score2: 9.0 },
            { label: 'Câmera', score1: 9.0, score2: 8.5 },
            { label: 'Desempenho', score1: 9.0, score2: 9.0 },
            { label: 'Bateria', score1: 8.5, score2: 7.5 },
            { label: 'Custo-Benefício', score1: 8.0, score2: 7.0 },
          ],
          winner: 1,
          hook: 'Galaxy S24 vs iPhone 15 - qual comprar em 2026?',
          scenes: [
            { id: 1, text: 'Galaxy S24 vs iPhone 15 - qual comprar em 2026?', duration: 4, visualCue: 'Dois produtos lado a lado', brollKeywords: ['smartphone comparison'], startFrame: 90, endFrame: 210, type: 'intro' },
            { id: 2, text: 'Galaxy S24: tela incrível, câmera versátil, S Pen opcional.', duration: 8, visualCue: 'Galaxy S24 em close', brollKeywords: ['samsung galaxy'], startFrame: 210, endFrame: 450, type: 'product1' },
            { id: 3, text: 'iPhone 15: ecossistema Apple, vídeo imbatível, Face ID.', duration: 8, visualCue: 'iPhone 15 em uso', brollKeywords: ['iphone'], startFrame: 450, endFrame: 690, type: 'product2' },
            { id: 4, text: '', duration: 10, visualCue: 'Barras comparativas', brollKeywords: ['comparison chart'], startFrame: 690, endFrame: 990, type: 'comparison' },
            { id: 5, text: '', duration: 5, visualCue: 'Coroa no vencedor', brollKeywords: ['winner'], startFrame: 990, endFrame: 1140, type: 'verdict' },
          ],
          callToAction: 'Confira a análise completa!',
          audioUrl: '/audio/sample-comparison.mp3',
          subtitleEntries: [
            { start: 0, end: 3, text: 'Galaxy S24 vs iPhone 15 - qual comprar em 2026?' },
            { start: 3, end: 11, text: 'Galaxy S24: tela incrível, câmera versátil, S Pen opcional.' },
            { start: 11, end: 19, text: 'iPhone 15: ecossistema Apple, vídeo imbatível, Face ID.' },
            { start: 19, end: 29, text: 'Comparando design, câmera, desempenho, bateria e custo-benefício.' },
            { start: 29, end: 34, text: 'Vencedor: Galaxy S24 com nota 8.8!' },
            { start: 34, end: 37, text: 'Link na descrição para comprar com desconto!' },
          ],
          productImages: ['https://http2.mlstatic.com/D_NQ_NP_galaxy-s24.webp', 'https://http2.mlstatic.com/D_NQ_NP_iphone-15.webp'],
          brollVideos: [],
          totalDuration: 37,
          fps: 30,
        }}
      />
    </>
  );
};

registerRoot(RemotionRoot);
