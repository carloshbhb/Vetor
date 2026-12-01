import React from "react";
import {
  AbsoluteFill,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
} from "remotion";
import {FiguresEngineSvg} from "./FiguresEngineSvg";
import {KaraokeCaption} from "./KaraokeCaption";
import {AudioTracks} from "./AudioTracks";
import {SCENE_TIMELINE} from "./timeline";

const ink = "#1A1A1A";

const OfficeBackdrop: React.FC<{door?: boolean}> = ({door = false}) => (
  <AbsoluteFill style={{background: "linear-gradient(180deg,#DDEAF0 0%,#B8CCD8 58%,#8C9AA4 100%)"}}>
    <svg viewBox="0 0 1080 1920" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
      <rect x="70" y="170" width="440" height="500" rx="10" fill="#A7C4D4" stroke={ink} strokeWidth="10"/>
      <path d="M290 170V670 M70 420H510" stroke="#EAF4F8" strokeWidth="18"/>
      <path d="M90 635L230 400L390 635" fill="#F6F9FA" opacity=".18"/>
      <rect x="0" y="1290" width="1080" height="630" fill="#9C8978"/>
      <g>
        <path d="M435 1245 Q435 1205 475 1205 H545 Q585 1205 585 1245 V1468 H435 Z" fill="#354653" stroke={ink} strokeWidth="12"/>
        <path d="M454 1270 Q510 1245 566 1270 V1435 H454 Z" fill="#526674" opacity=".8"/>
        <rect x="418" y="1450" width="184" height="52" rx="22" fill="#354653" stroke={ink} strokeWidth="12"/>
        <path d="M510 1500V1635 M510 1635L435 1685 M510 1635L585 1685 M510 1635V1700" stroke="#354653" strokeWidth="22" strokeLinecap="round"/>
        <circle cx="430" cy="1690" r="18" fill="#273541" stroke={ink} strokeWidth="7"/>
        <circle cx="590" cy="1690" r="18" fill="#273541" stroke={ink} strokeWidth="7"/>
        <circle cx="510" cy="1705" r="18" fill="#273541" stroke={ink} strokeWidth="7"/>
      </g>
      <path d="M0 1290H1080" stroke="#5B4E43" strokeWidth="14"/>
      <rect x="95" y="1165" width="790" height="45" rx="8" fill="#674E3E"/>
      <rect x="145" y="1210" width="32" height="320" fill="#49372D"/>
      <rect x="810" y="1210" width="32" height="320" fill="#49372D"/>
      <rect x="565" y="935" width="250" height="205" rx="12" fill="#273541" stroke={ink} strokeWidth="12"/>
      <rect x="583" y="953" width="214" height="165" rx="6" fill="#9FE0E8"/>
      <path d="M690 1118V1164 M620 1164H760" stroke={ink} strokeWidth="12" strokeLinecap="round"/>
      <rect x="760" y="330" width="200" height="220" rx="8" fill="#34424B" stroke={ink} strokeWidth="10"/>
      <circle cx="860" cy="440" r="72" fill="#F5F7F8" stroke={ink} strokeWidth="8"/>
      <path d="M860 440V386 M860 440L904 460" stroke={ink} strokeWidth="8" strokeLinecap="round"/>
      <path d="M0 1590H1080" stroke="#77665A" strokeWidth="8" opacity=".35"/>
      {door ? (
        <g>
          <rect x="830" y="600" width="205" height="770" fill="#5E493E" stroke={ink} strokeWidth="14"/>
          <circle cx="990" cy="1000" r="14" fill="#D8E0E5" stroke={ink} strokeWidth="5"/>
          <path d="M830 600L760 650V1370L830 1370" fill="#79614E" opacity=".45"/>
        </g>
      ) : null}
    </svg>
  </AbsoluteFill>
);

const ClockInsert: React.FC = () => {
  const frame = useCurrentFrame();
  const pulse = spring({frame, fps: 30, config: {damping: 9, stiffness: 180}});
  const minute = interpolate(frame, [0, 5], [-90, 0], {extrapolateLeft:"clamp",extrapolateRight:"clamp"});
  return (
    <AbsoluteFill style={{background:"linear-gradient(180deg,#DCE6EB,#AEBCC5)",alignItems:"center",justifyContent:"center"}}>
      <svg viewBox="0 0 1080 1920" width="100%" height="100%">
        <circle cx="540" cy="810" r={340 + pulse * 8} fill="#F5F7F8" stroke={ink} strokeWidth="24"/>
        {Array.from({length:12},(_,i)=>(
          <g key={i} transform={"rotate(" + (i * 30) + " 540 810)"}>
            <path d="M540 500V555" stroke={ink} strokeWidth="15" strokeLinecap="round"/>
          </g>
        ))}
        <path d="M540 810V560" stroke={ink} strokeWidth="24" strokeLinecap="round"/>
        <path d={"M540 810L" + (540 + Math.cos(minute*Math.PI/180)*220) + " " + (810 + Math.sin(minute*Math.PI/180)*220)} stroke="#D83232" strokeWidth="16" strokeLinecap="round"/>
        <circle cx="540" cy="810" r="22" fill="#F6C844" stroke={ink} strokeWidth="8"/>
        <text x="540" y="1320" textAnchor="middle" fontSize="100" fontWeight="900" fill={ink}>17:00</text>
      </svg>
    </AbsoluteFill>
  );
};

const NightStreet: React.FC = () => {
  const frame = useCurrentFrame();
  const far = (frame * 0.18) % 540;
  const near = (frame * 0.52) % 760;
  return (
    <AbsoluteFill style={{background:"linear-gradient(180deg,#111B31 0%,#1A2234 56%,#282C39 100%)"}}>
      <svg viewBox="0 0 1080 1920" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
        {Array.from({length:44},(_,i)=>(
          <circle key={i} cx={(i*193)%1080} cy={100+(i*71)%620} r={i%5===0?5:3} fill="#E8EBDD" opacity=".82"/>
        ))}
        <path d="M0 1460H1080V1920H0Z" fill="#202531"/>
        {[-1,0,1,2,3].map((n)=>(
          <g key={n} transform={"translate(" + (n*520-far) + " 0)"}>
            <rect x="80" y="560" width="280" height="900" fill="#202C43" stroke="#0E1525" strokeWidth="8"/>
            {Array.from({length:18},(_,j)=>(
              <rect key={j} x={105+(j%3)*78} y={630+Math.floor(j/3)*125} width="34" height="55" fill={j%2?"#D7B96E":"#6783A0"} opacity=".72"/>
            ))}
          </g>
        ))}
        <g transform={"translate(" + (-near) + " 0)"}>
          <path d="M760 470V1390" stroke={ink} strokeWidth="24"/>
          <path d="M700 490H820" stroke={ink} strokeWidth="28" strokeLinecap="round"/>
          <path d="M760 515L620 1200H900Z" fill="#F6D66D" opacity=".16"/>
        </g>
        <path d="M0 1515H1080" stroke="#85858A" strokeWidth="12" opacity=".4"/>
      </svg>
    </AbsoluteFill>
  );
};

const BedroomBackdrop: React.FC<{day?:boolean}> = ({day = false}) => (
  <AbsoluteFill style={{background:day?"linear-gradient(180deg,#A9D9F4,#F5E8C9 66%,#D2BFA9)":"linear-gradient(180deg,#1B263B,#2E3342 68%,#514A4B)"}}>
    <svg viewBox="0 0 1080 1920" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
      <rect x="120" y="265" width="840" height="610" fill={day?"#BDEBFF":"#17243A"} stroke={ink} strokeWidth="16"/>
      {day ? (
        <>
          <circle cx="735" cy="440" r="112" fill="#FFE18B"/>
          <path d="M155 740Q315 630 445 740T690 730T930 730V850H155Z" fill="#6FA66E"/>
          <path d="M235 720V850 M420 690V850 M820 700V850" stroke="#4D8653" strokeWidth="24"/>
        </>
      ) : (
        <>
          <circle cx="735" cy="445" r="95" fill="#D8E0E5"/>
          <circle cx="775" cy="412" r="91" fill="#17243A"/>
          {Array.from({length:20},(_,i)=>(
            <circle key={i} cx={185+(i*53)%710} cy={320+(i*83)%450} r="4" fill="#EAF0F4"/>
          ))}
        </>
      )}
      <rect x="115" y="1240" width="850" height="300" rx="16" fill="#594A47" stroke={ink} strokeWidth="16"/>
      <rect x="150" y="1150" width="780" height="220" rx="60" fill="#E3E8E8" stroke={ink} strokeWidth="14"/>
      <rect x="165" y="1300" width="750" height="190" rx="12" fill="#567A9A"/>
      <rect x="170" y="1490" width="58" height="235" fill="#493B37"/>
      <rect x="858" y="1490" width="58" height="235" fill="#493B37"/>
      <rect x="825" y="930" width="145" height="250" rx="16" fill="#6A584A" stroke={ink} strokeWidth="10"/>
      <circle cx="897" cy="1050" r="53" fill="#F5F7F8" stroke={ink} strokeWidth="8"/>
      <path d="M897 1050V1017 M897 1050L925 1065" stroke={ink} strokeWidth="7" strokeLinecap="round"/>
    </svg>
  </AbsoluteFill>
);

const TimeLapse: React.FC = () => {
  const frame = useCurrentFrame();
  const day = interpolate(frame,[0,59],[0,1],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});
  return (
    <AbsoluteFill>
      <div style={{position:"absolute",inset:0,opacity:1-day}}><BedroomBackdrop day={false}/></div>
      <div style={{position:"absolute",inset:0,opacity:day}}><BedroomBackdrop day/></div>
      <div style={{position:"absolute",top:920,left:0,right:0,height:460,background:"linear-gradient(180deg,transparent,rgba(255,214,128,.22),transparent)"}}/>
    </AbsoluteFill>
  );
};

const EndCard: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = {fps:30};
  const rotation = frame * 0.48;
  const entrance = spring({frame, fps, config:{damping:14,stiffness:100,mass:0.85}});
  const click = spring({frame:Math.max(0,frame-45),fps,config:{damping:7,stiffness:240,mass:0.55}});
  const cursorX = interpolate(frame,[0,36,45,54],[930,690,650,650],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});
  const cursorY = interpolate(frame,[0,36,45,54],[1360,1350,1315,1315],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});
  const buttonScale = frame>=45 && frame<52 ? 1-click*0.12 : 1;
  const landOpacity = interpolate(frame,[0,5,24,34],[0,0.9,0,0],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});
  const landScale = interpolate(frame,[0,16,32],[0.65,1.15,1.55],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});
  return (
    <AbsoluteFill style={{background:"radial-gradient(circle at 50% 48%,#FBE07D 0%,#F6C844 62%,#E8AE2F 100%)",overflow:"hidden"}}>
      <svg viewBox="0 0 1080 1920" width="100%" height="100%" style={{position:"absolute",inset:0}}>
        <g transform={"rotate(" + rotation + " 540 960)"} opacity=".64">
          {Array.from({length:28},(_,i)=>(
            <path key={i} d="M540 960L500 0H580Z" fill={i%2?"#FBE07D":"#F6C844"} transform={"rotate("+(i*360/28)+" 540 960)"}/>
          ))}
        </g>
        {Array.from({length:34},(_,i)=>{
          const a=i*2.399 + frame*0.012;
          const r=250+(i%7)*74;
          const x=540+Math.cos(a)*r;
          const y=970+Math.sin(a)*r;
          const opacity=0.35+0.35*Math.sin(frame*0.15+i);
          return <circle key={i} cx={x} cy={y} r={3+(i%4)} fill={i%2?"#FFFFFF":"#E84A5A"} opacity={opacity}/>;
        })}

        <g opacity={landOpacity} transform={"translate(445 1126) scale("+landScale+")"}>
          <ellipse cx="0" cy="0" rx="43" ry="17" fill="#FFFFFF" opacity=".72"/>
          <circle cx="-25" cy="-10" r="16" fill="#FFFFFF" opacity=".78"/>
          <circle cx="3" cy="-17" r="21" fill="#FFFFFF" opacity=".82"/>
          <circle cx="28" cy="-7" r="15" fill="#FFFFFF" opacity=".76"/>
        </g>
        <g opacity={landOpacity} transform={"translate(635 1126) scale("+landScale+")"}>
          <ellipse cx="0" cy="0" rx="43" ry="17" fill="#FFFFFF" opacity=".72"/>
          <circle cx="-25" cy="-10" r="16" fill="#FFFFFF" opacity=".78"/>
          <circle cx="3" cy="-17" r="21" fill="#FFFFFF" opacity=".82"/>
          <circle cx="28" cy="-7" r="15" fill="#FFFFFF" opacity=".76"/>
        </g>
      </svg>
      <div style={{position:"absolute",left:250,right:250,top:1300,height:150,borderRadius:28,background:"#9D1C25",transform:"translateY(18px) scale("+buttonScale+")",boxShadow:"0 22px 0 #74131A, 0 32px 42px rgba(0,0,0,.28)"}}/>
      <div style={{position:"absolute",left:250,right:250,top:1280,height:150,borderRadius:28,background:"linear-gradient(180deg,#FF5555 0%,#E82D35 52%,#C91F2B 100%)",border:"8px solid #1A1A1A",display:"flex",alignItems:"center",justifyContent:"center",gap:24,transform:"scale("+buttonScale+")",boxShadow:"inset 0 7px 0 rgba(255,255,255,.24)"}}>
        <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
          <path d="M14 45H50L45 39V27C45 18 40 12 32 12C24 12 19 18 19 27V39L14 45Z" fill="none" stroke="#FFFFFF" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round"/>
          <path d="M27 51C28 57 36 57 37 51" fill="none" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round"/>
          <path d="M32 5V9" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round"/>
        </svg>
        <span style={{fontSize:78,fontWeight:950,letterSpacing:2,color:"#FFFFFF",textShadow:"0 5px 0 #8C1721"}}>SUBSCRIBE</span>
      </div>
      <div style={{position:"absolute",left:cursorX,top:cursorY,width:0,height:0,transform:"rotate(-25deg)",zIndex:10}}>
        <svg width="100" height="125" viewBox="0 0 100 125">
          <path d="M10 4L10 96L34 74L53 116L71 108L51 67L86 65Z" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth="8" strokeLinejoin="round"/>
        </svg>
      </div>
      {Array.from({length:12},(_,i)=>{const p=interpolate(frame,[10+i*1.5,34+i*1.5],[0,1],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});return <span key={"dust-"+i} style={{position:"absolute",left:430+(i%4)*55,top:1100-Math.sin(p*Math.PI)*75-(Math.floor(i/4)*16),width:10+(i%3)*5,height:10+(i%3)*5,borderRadius:99,background:"rgba(255,255,255,"+(0.65*(1-p)) + ")",transform:"scale("+(1+p*1.4)+")",opacity:1-p}}/>;})}
    </AbsoluteFill>
  );
};

const BedWakeSigh: React.FC = () => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame,[8,14,26,42],[0,0.82,0.72,0],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});
  const drift = interpolate(frame,[8,42],[0,-30],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});
  const scale = interpolate(frame,[8,18,42],[0.45,1,1.18],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});
  return (
    <svg viewBox="0 0 1080 1920" width="100%" height="100%" style={{position:"absolute",inset:0,zIndex:30,pointerEvents:"none"}}>
      <g transform={"translate(278 "+(1080+drift)+") scale("+scale+")"} opacity={opacity}>
        <ellipse cx="0" cy="0" rx="38" ry="17" fill="#FFFFFF" opacity=".82"/>
        <circle cx="-23" cy="-9" r="17" fill="#FFFFFF" opacity=".86"/>
        <circle cx="2" cy="-19" r="22" fill="#FFFFFF" opacity=".9"/>
        <circle cx="28" cy="-8" r="16" fill="#FFFFFF" opacity=".84"/>
      </g>
    </svg>
  );
};

const CtaFrontFx: React.FC = () => {
  const frame = useCurrentFrame();
  const progress = interpolate(frame,[45,69],[0,1],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});
  const opacity = interpolate(frame,[45,49,74,91],[0,1,0.92,0],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});
  const scale = interpolate(frame,[45,53,70],[0.12,1,0.78],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});
  const colors = ["#FFFFFF","#E84A5A","#2A9D8F","#3A86C8","#F59E0B","#F4F1DE"];
  return (
    <svg viewBox="0 0 1080 1920" width="100%" height="100%" style={{position:"absolute",inset:0,zIndex:40,pointerEvents:"none"}}>
      {Array.from({length:6},(_,i)=>{
        const angle = (-90+i*60)*Math.PI/180;
        const radius = 28+progress*(148+(i%2)*32);
        const x = 540+Math.cos(angle)*radius;
        const y = 760+Math.sin(angle)*(radius*0.82);
        const size = 14+(i%3)*3;
        return (
          <path key={"cta-star-"+i} d={"M 0 "+(-size)+" L "+(size*.28)+" "+(-size*.28)+" L "+size+" 0 L "+(size*.28)+" "+(size*.28)+" L 0 "+size+" L "+(-size*.28)+" "+(size*.28)+" L "+(-size)+" 0 L "+(-size*.28)+" "+(-size*.28)+" Z"} fill={colors[i]} stroke="#1A1A1A" strokeWidth="2" transform={"translate("+x+" "+y+") rotate("+(i*18+frame*2)+") scale("+scale+")"} opacity={opacity}/>
        );
      })}
    </svg>
  );
};

const SceneBackdrops: React.FC = () => (
  <>
    <Sequence from={0} durationInFrames={75}><OfficeBackdrop/></Sequence>
    <Sequence from={75} durationInFrames={15}><ClockInsert/></Sequence>
    <Sequence from={90} durationInFrames={105}><OfficeBackdrop door/></Sequence>
    <Sequence from={195} durationInFrames={105}><NightStreet/></Sequence>
    <Sequence from={300} durationInFrames={90}><BedroomBackdrop day={false}/></Sequence>
    <Sequence from={390} durationInFrames={60}><TimeLapse/></Sequence>
    <Sequence from={450} durationInFrames={150}><BedroomBackdrop day/></Sequence>
    <Sequence from={600} durationInFrames={92}><EndCard/></Sequence>
  </>
);

export const StickmanWorkSleepRepeat: React.FC = () => {
  const frame = useCurrentFrame();
  const zoom = interpolate(frame,[450,599],[1,1.22],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});
  return (
    <AbsoluteFill style={{background:"#F6C844",overflow:"hidden"}}>
      <div style={{position:"absolute",inset:0,transform:frame>=450&&frame<=599?"scale("+zoom+")":"none",transformOrigin:"23% 61%"}}>
        <SceneBackdrops/>
        <FiguresEngineSvg hasWorkClothes={frame < 600}/>
        <Sequence from={450} durationInFrames={150}>
          <BedWakeSigh/>
        </Sequence>
        <Sequence from={600} durationInFrames={92}>
          <CtaFrontFx/>
        </Sequence>
      </div>
      <Sequence from={90} durationInFrames={105}>
        <KaraokeCaption words={[
          {text:"FINALLY",startFrame:4,endFrame:26},
          {text:"I'M",startFrame:27,endFrame:43},
          {text:"OFF",startFrame:44,endFrame:76}
        ]}/>
      </Sequence>
      <Sequence from={195} durationInFrames={105}>
        <KaraokeCaption words={[
          {text:"I'M",startFrame:4,endFrame:20},
          {text:"SO",startFrame:21,endFrame:38},
          {text:"TIRED!",startFrame:39,endFrame:83}
        ]}/>
      </Sequence>
      <Sequence from={450} durationInFrames={150}>
        <div style={{opacity:frame>585?0:1}}>
          <KaraokeCaption words={[
            {text:"HERE",startFrame:8,endFrame:30},
            {text:"WE",startFrame:31,endFrame:48},
            {text:"GO",startFrame:49,endFrame:69},
            {text:"AGAIN!",startFrame:70,endFrame:135}
          ]}/>
        </div>
      </Sequence>
      {/* Optional sound cues can be supplied after licensed audio files are added under public/audio. */}
      <AudioTracks cues={[]} />
    </AbsoluteFill>
  );
};

export default StickmanWorkSleepRepeat;
