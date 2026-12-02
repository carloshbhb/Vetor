import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  INVESTIGATIVE_BRAND_LABEL,
  INVESTIGATIVE_KICKER,
  type Costume,
  type InvestigativeStickmanPilotProps,
  type InvestigativeStickmanScene,
  type Mood,
} from './investigative-stickman-scenes';
import { buildPilotScenes, type PilotPropsInput } from './investigative-pilot-content';
import { resolveLemoTheme } from '../theme/lemo-theme';
import { LemoThemeContext, useLemoTheme } from '../theme/lemo-theme-context';
import { LemoTreatmentOverlay } from '../theme/LemoTreatmentOverlay';
import { resolveMediaSource } from '../utils/media-source';

const C = {
  ink: '#101820',
  navy: '#071522',
  blue: '#2677B8',
  pale: '#E8F1F2',
  paper: '#E6D8B9',
  red: '#D84B43',
  cyan: '#82D8EA',
  gold: '#E8B95D',
};

const Stickman: React.FC<{ costume: Costume; mood: Mood; action: string }> = ({ costume, mood, action }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const bob = Math.sin(frame / 13) * 5;
  const gesture = Math.sin(frame / 17) * 8;
  const headTilt = mood === 'worried' ? 7 : mood === 'focused' ? -5 : 0;
  const coat = costume === 'detective';
  const reporter = costume === 'reporter';
  const jacket = coat || reporter;
  const shirt = costume === 'shirt';
  const eyeY = mood === 'worried' ? 2 : -3;
  const mouth = mood === 'worried' ? 'M-15 31 Q0 18 15 31' : mood === 'angry' ? 'M-15 30 Q0 20 15 30' : 'M-14 24 Q0 37 14 24';
  return (
    <div style={{ width: 470, height: 760, transform: 'translateY(' + bob + 'px)' }}>
      <svg viewBox="0 0 470 760" width="100%" height="100%" overflow="visible">
        <ellipse cx="238" cy="735" rx="116" ry="17" fill="#000" opacity=".25" />
        {/* legs and shoes */}
        <g stroke={C.ink} strokeWidth="24" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M205 495 Q192 590 190 670" />
          <path d="M278 495 Q292 584 312 668" />
        </g>
        <path d="M151 682 Q183 663 210 681 L220 708 Q193 724 142 713 Q130 701 151 682Z" fill="#080D13" stroke={C.ink} strokeWidth="7"/>
        <path d="M294 678 Q329 660 350 681 L369 706 Q355 723 301 714 Q286 702 294 678Z" fill="#080D13" stroke={C.ink} strokeWidth="7"/>
        {/* torso clothing */}
        <path d="M174 302 Q232 276 294 302 L316 505 Q239 541 162 505Z" fill={shirt ? '#287BB7' : coat ? '#9B8064' : '#243B53'} stroke={C.ink} strokeWidth="9" strokeLinejoin="round"/>
        {jacket && <path d="M214 297 L239 343 L263 297 L282 509 L239 527 L194 509Z" fill={reporter ? '#30485F' : '#B49A79'} stroke={C.ink} strokeWidth="6" />}
        {jacket && <path d="M216 304 L238 345 L260 304 L247 382 L230 382Z" fill="#E7E4D9" stroke={C.ink} strokeWidth="4" />}
        {reporter && <path d="M235 380 L248 380 L252 493 L239 508 L226 493Z" fill="#1A2634" />}
        {shirt && <path d="M213 303 L238 340 L263 303" fill="none" stroke="#D6EAF5" strokeWidth="8" strokeLinecap="round"/>}
        <path d="M238 348 L238 491" stroke={jacket ? '#4B3C32' : '#14527D'} strokeWidth="4" opacity=".7"/>
        {/* arms */}
        <g stroke={C.ink} strokeWidth="22" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d={action === 'point' || action === 'present' ? 'M178 330 Q125 345 88 300' : action === 'inspect' ? 'M178 330 Q115 365 110 435' : 'M178 330 Q126 388 120 466'} />
          <path d={action === 'point' || action === 'present' ? 'M294 330 Q345 287 376 220' : action === 'inspect' ? 'M294 330 Q355 340 366 400' : 'M294 330 Q347 386 354 463'} />
        </g>
        <g fill="#F8FAF7" stroke={C.ink} strokeWidth="6">
          <circle cx={action === 'point' || action === 'present' ? 88 : 120} cy={action === 'point' || action === 'present' ? 300 : action === 'inspect' ? 435 : 466} r="17"/>
          <circle cx={action === 'point' || action === 'present' ? 376 : 354} cy={action === 'point' || action === 'present' ? 220 : action === 'inspect' ? 400 : 463} r="17"/>
        </g>
        {/* magnifying glass for investigator */}
        {coat && action === 'inspect' && <g transform="translate(350 374) rotate(-18)"><circle r="44" fill="#9EDCE9" fillOpacity=".28" stroke={C.ink} strokeWidth="10"/><circle r="35" fill="none" stroke="#D9F5FA" strokeWidth="5"/><path d="M25 30 L63 75" stroke={C.ink} strokeWidth="13" strokeLinecap="round"/></g>}
        {/* head */}
        <g transform={'translate(238 205) rotate(' + headTilt + ')'}>
          <circle r="116" fill="#FBFCF8" stroke={C.ink} strokeWidth="11"/>
          <path d="M-76 -29 Q-50 -63 -22 -42" stroke={C.ink} strokeWidth="9" fill="none" strokeLinecap="round"/>
          <path d="M15 -42 Q48 -67 77 -28" stroke={C.ink} strokeWidth="9" fill="none" strokeLinecap="round"/>
          <ellipse cx="-42" cy={eyeY} rx="28" ry="39" fill="white" stroke={C.ink} strokeWidth="5"/>
          <ellipse cx="42" cy={eyeY} rx="28" ry="39" fill="white" stroke={C.ink} strokeWidth="5"/>
          <circle cx={mood === 'worried' ? -36 : -34} cy="4" r="12" fill={C.ink}/>
          <circle cx={mood === 'worried' ? 48 : 50} cy="4" r="12" fill={C.ink}/>
          <path d={mouth} fill="none" stroke={C.ink} strokeWidth="6" strokeLinecap="round"/>
          {mood === 'worried' && <path d="M-87 61 Q-99 81 -87 91" fill="none" stroke="#6CB8D5" strokeWidth="7" strokeLinecap="round"/>}
        </g>
        {/* detective hat / press mic */}
        {coat && <path d="M145 125 Q238 73 332 125 L321 143 L157 143Z" fill="#725D48" stroke={C.ink} strokeWidth="7"/>}
        {reporter && <g transform="translate(392 214)"><rect x="-15" y="-5" width="30" height="88" rx="8" fill="#1C2936" stroke={C.ink} strokeWidth="5"/><rect x="-25" y="-25" width="50" height="35" rx="10" fill="#202C38" stroke={C.ink} strokeWidth="5"/><text x="0" y="-2" textAnchor="middle" fontSize="11" fontWeight="900" fill="white">V</text></g>}
      </svg>
    </div>
  );
};

const Aircraft: React.FC = () => (
  <svg viewBox="0 0 700 330" width="100%" height="100%">
    <path d="M50 166 L580 146 Q615 148 650 166 Q618 183 580 184 L50 166Z" fill="#D8E1E8" stroke="#172635" strokeWidth="8"/>
    <path d="M265 160 L355 38 L405 38 L370 161Z" fill="#AEBCC8" stroke="#172635" strokeWidth="8"/>
    <path d="M292 174 L360 282 L405 282 L365 173Z" fill="#AEBCC8" stroke="#172635" strokeWidth="8"/>
    <path d="M72 159 L130 105 L167 105 L146 164Z" fill="#AEBCC8" stroke="#172635" strokeWidth="8"/>
    <path d="M72 174 L132 224 L168 224 L147 174Z" fill="#AEBCC8" stroke="#172635" strokeWidth="8"/>
    <path d="M505 151 Q525 126 557 131 L575 160 L540 177Z" fill="#263D50"/>
    <g fill="#273B4C"><circle cx="208" cy="187" r="7"/><circle cx="238" cy="187" r="7"/><circle cx="268" cy="187" r="7"/></g>
  </svg>
);

const EvidenceBoard: React.FC = () => (
  <div style={{ width: 600, height: 650, background: '#A9825D', border: '18px solid #543F31', borderRadius: 10, padding: 28, boxShadow: '0 30px 80px #0008', position: 'relative' }}>
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 20 }}>
      {['REGISTROS','METEOROLOGIA','DESTROÇOS','GRAVADOR','CRONOLOGIA','RELATÓRIOS'].map((t,i)=><div key={t} style={{height:130,background:i%2?'#E8E0CE':'#C9D4D7',border:'5px solid #F2EBDD',display:'flex',alignItems:'center',justifyContent:'center',color:'#273442',fontSize:17,fontWeight:900,textAlign:'center',padding:8}}>{t}</div>)}
    </div>
    <svg style={{position:'absolute',inset:0}} viewBox="0 0 600 650"><g stroke="#A92E32" strokeWidth="5" fill="none"><path d="M95 80 L300 240 L490 90 M300 240 L100 440 L490 440 M95 80 L490 440"/></g><g fill="#D94E48"><circle cx="95" cy="80" r="8"/><circle cx="300" cy="240" r="8"/><circle cx="490" cy="90" r="8"/><circle cx="100" cy="440" r="8"/></g></svg>
  </div>
);

const Radar: React.FC = () => (
  <svg viewBox="0 0 600 500" width="100%" height="100%">
    <circle cx="300" cy="250" r="205" fill="#0B2637" stroke="#6CCBDD" strokeWidth="5"/>
    {[150,100,50].map(r=><circle key={r} cx="300" cy="250" r={r} fill="none" stroke="#4C9DAF" strokeWidth="3" opacity=".7"/>)}
    <path d="M300 45 V455 M95 250 H505 M155 105 L445 395 M445 105 L155 395" stroke="#4C9DAF" strokeWidth="2" opacity=".6"/>
    <path d="M300 250 L470 110 A220 220 0 0 1 480 300Z" fill="#4CC3C8" opacity=".22"/>
    <path d="M300 250 L470 110" stroke="#8BE9D9" strokeWidth="5"/>
    <g fill="#E9C26B"><circle cx="395" cy="165" r="9"/><circle cx="225" cy="312" r="8"/><circle cx="342" cy="90" r="7"/></g>
  </svg>
);

const SceneVisual: React.FC<{ visual: string; frame: number }> = ({ visual, frame }) => {
  const pulse = 0.82 + 0.18 * Math.sin(frame / 12);
  if (visual === 'plane') return <div style={{width:690,height:360,transform:'translateY(' + Math.sin(frame/18)*7 + 'px)'}}><Aircraft/></div>;
  if (visual === 'board') return <div style={{transform:'rotate(' + Math.sin(frame/28)*1.2 + 'deg)'}}><EvidenceBoard/></div>;
  if (visual === 'weather') return <div style={{width:560,height:480}}><Radar/></div>;
  if (visual === 'recorder') return <div style={{width:420,height:330,background:'#202B35',border:'12px solid #64737B',borderRadius:26,boxShadow:'0 25px 60px #0008',display:'flex',alignItems:'center',justifyContent:'center',transform:'scale(' + pulse + ')'}}><div style={{width:260,height:210,background:'#D8A743',borderRadius:18,border:'8px solid #3D3424',display:'flex',alignItems:'center',justifyContent:'center',color:'#171C20',fontSize:32,fontWeight:1000,textAlign:'center'}}>COCKPIT<br/>VOICE<br/>RECORDER</div></div>;
  if (visual === 'crash') return <div style={{width:700,height:420,position:'relative'}}><div style={{position:'absolute',left:40,right:20,bottom:80,height:9,background:'#DBE6E8',transform:'rotate(-8deg)',opacity:.55}}/><div style={{position:'absolute',left:190,top:90,width:300,height:210,background:'radial-gradient(ellipse,#D97745 0%,#8B3D31 25%,transparent 70%)',filter:'blur(12px)'}}/><div style={{position:'absolute',left:260,top:160,width:180,height:140,background:'#17222A',clipPath:'polygon(0 70%,30% 10%,48% 60%,80% 0,100% 100%)'}}/><div style={{position:'absolute',left:110,top:260,width:500,height:8,background:'#C7D6DB',transform:'rotate(-7deg)'}}/></div>;
  return <div style={{fontSize:48,fontWeight:1000,color:'white'}}>INVESTIGAÇÃO EM ANDAMENTO</div>;
};

const InvestigativeScene: React.FC<{ scene: InvestigativeStickmanScene; index: number; total: number; kicker: string; brandLabel: string }> = ({ scene, index, total, kicker, brandLabel }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({frame, fps, config:{damping:18,stiffness:85}});
  const camera = interpolate(frame,[0,300],[1,1.045],{extrapolateRight:'clamp'});
  const isDark = scene.background === 'night' || scene.background === 'storm' || scene.background === 'lab' || scene.background === 'studio';
  const bg = scene.background === 'night' ? 'radial-gradient(ellipse at 50% 65%,#334D5D 0%,#0A1420 72%)'
    : scene.background === 'hangar' ? 'linear-gradient(155deg,#B7C7C7 0%,#516C7A 52%,#152736 100%)'
    : scene.background === 'storm' ? 'linear-gradient(145deg,#152D42 0%,#344F64 48%,#101A28 100%)'
    : scene.background === 'office' ? 'linear-gradient(145deg,#C7D6D5 0%,#728A91 55%,#263D4A 100%)'
    : scene.background === 'lab' ? 'radial-gradient(ellipse at 45% 35%,#24465A 0%,#07111D 78%)'
    : 'linear-gradient(145deg,#1A3851 0%,#0B1725 72%,#050A11 100%)';
  return (
    <AbsoluteFill style={{background:bg,color:'#F7FAFC',fontFamily:'Arial,sans-serif',overflow:'hidden'}}>
      <div style={{position:'absolute',inset:0,opacity:.12,backgroundImage:'linear-gradient(rgba(255,255,255,.2) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.2) 1px,transparent 1px)',backgroundSize:'70px 70px'}}/>
      <div style={{position:'absolute',left:54,right:54,top:66,display:'flex',justifyContent:'space-between',alignItems:'center'}}>
        <div style={{fontSize:22,fontWeight:1000,letterSpacing:5,color:'#9EDDF1'}}>{brandLabel}</div>
        <div style={{fontSize:18,fontWeight:900,letterSpacing:3,color:'#D8E4EA'}}>{scene.chapter}</div>
      </div>
      <div style={{position:'absolute',left:56,right:56,top:185,opacity:enter,transform:'translateY('+(1-enter)*35+'px)'}}>
        <div style={{fontSize:21,fontWeight:1000,letterSpacing:5,color:C.gold,marginBottom:20}}>{kicker}</div>
        <div style={{fontSize:62,lineHeight:1.02,fontWeight:1000,letterSpacing:-2,textShadow:'0 8px 30px #0008'}}>{scene.title}</div>
        <div style={{fontSize:29,lineHeight:1.25,fontWeight:650,color:'#D8E4EA',marginTop:24,maxWidth:900}}>{scene.subtitle}</div>
      </div>
      <div style={{position:'absolute',left:20,right:20,bottom:110,height:880,display:'flex',alignItems:'center',justifyContent:'space-around',transform:'scale('+camera+')',transformOrigin:'center bottom'}}>
        <div style={{width:470,display:'flex',justifyContent:'center',alignItems:'end',alignSelf:'end'}}>
          <Stickman costume={scene.costume} mood={scene.mood} action={scene.action}/>
        </div>
        <div style={{width:540,height:620,display:'flex',alignItems:'center',justifyContent:'center',opacity:interpolate(frame,[0,20],[0,1],{extrapolateRight:'clamp'}),transform:'translateY('+(1-enter)*40+'px)'}}>
          <SceneVisual visual={scene.visual} frame={frame}/>
        </div>
      </div>
      <div style={{position:'absolute',left:58,right:58,bottom:52,display:'flex',alignItems:'center',gap:14}}>
        <div style={{height:6,flex:1,background:'#FFFFFF35',borderRadius:6,overflow:'hidden'}}><div style={{height:6,width:(frame/300)*100+'%',background:C.red}}/></div>
        <div style={{fontSize:17,fontWeight:900,color:'#FFFFFFB8'}}>{String(index+1).padStart(2,'0')} / {String(total).padStart(2,'0')}</div>
      </div>
      {isDark && <div style={{position:'absolute',inset:0,pointerEvents:'none',boxShadow:'inset 0 0 180px #0009'}}/>}
    </AbsoluteFill>
  );
};

/** Bottom-center caption bar — mirrors StickmanReviewLandscape Caption timing */
const Caption: React.FC<{ text: string; progress: number }> = ({ text, progress }) => {
  const theme = useLemoTheme();
  const lift = interpolate(progress, [0, 0.12], [16, 0], { extrapolateRight: 'clamp' });
  return (
    <div
      style={{
        position: 'absolute',
        left: 250,
        right: 250,
        bottom: 38,
        minHeight: 62,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '12px 24px',
        borderRadius: 12,
        background: 'rgba(3,8,16,.84)',
        border: '1px solid ' + (theme.accent ?? 'rgba(138,216,255,.25)'),
        opacity: interpolate(progress, [0, 0.06, 0.9, 1], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
        transform: 'translateY(' + lift + 'px)',
      }}
    >
      <div style={{ color: '#F7FAFC', textAlign: 'center', fontSize: 27, lineHeight: 1.2, fontWeight: 750, textShadow: '0 2px 8px rgba(0,0,0,.6)' }}>{text}</div>
    </div>
  );
};

export const InvestigativeStickmanPilot: React.FC<InvestigativeStickmanPilotProps> = (props) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Build content from queue props (includes narration, subtitles, dynamic scenes, theme)
  const content = buildPilotScenes(props as PilotPropsInput);

  // Theme resolution (Task 3 pattern)
  const theme = resolveLemoTheme(props.lemoStyleId);
  const resolvedKicker = props.kicker ?? INVESTIGATIVE_KICKER;
  const resolvedBrandLabel = props.brandLabel ?? INVESTIGATIVE_BRAND_LABEL;

  return (
    <AbsoluteFill style={{ background: theme.background ?? C.navy, color: '#F7FAFC', fontFamily: 'Arial,sans-serif' }}>
      <LemoThemeContext.Provider value={theme}>
        {/* Audio narration from queue */}
        {props.audioUrl && props.audioUrl.trim() !== '' && (
          <Audio src={resolveMediaSource(props.audioUrl)} volume={0.97} />
        )}

        {/* Scene sequences — queue timing wins, else fixed Learjet cadence */}
        {content.map((scene, index) => {
            const startFrame = scene.startFrame ?? index * 300;
            const endFrame = scene.endFrame ?? startFrame + 300;
            return (
              <Sequence
                key={scene.id}
                from={startFrame}
                durationInFrames={endFrame - startFrame}
                premountFor={30}
              >
                <InvestigativeScene scene={scene} index={index} total={content.length} kicker={resolvedKicker} brandLabel={resolvedBrandLabel} />
              </Sequence>
            );
          })}

        {/* Captions / subtitles from queue — mirrors StickmanReviewLandscape Caption timing */}
        {props.subtitleEntries?.length && props.subtitleEntries.map((entry: { start: number; end: number; text: string }, index: number) => {
          const time = frame / fps;
          if (time < entry.start || time >= entry.end) return null;
          const progress = (time - entry.start) / Math.max(0.01, entry.end - entry.start);
          return <Caption key={index} text={entry.text} progress={progress} />;
        })}
      </LemoThemeContext.Provider>
      <LemoTreatmentOverlay treatment={theme.treatment} accent={theme.accent ?? '#8AD8FF'} />
    </AbsoluteFill>
  );
};

export default InvestigativeStickmanPilot;
