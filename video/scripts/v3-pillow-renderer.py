#!/usr/bin/env python3
"""Vetor V3 renderer: Pillow frames, NumPy postfx, imageio H.264."""
from __future__ import annotations
import argparse,json,math,os,subprocess,sys
from pathlib import Path
from typing import Any
import imageio.v2 as imageio
import numpy as np
from PIL import Image,ImageDraw,ImageFilter,ImageFont
FONT="/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
T={"hero_callout","split_comparison","process_flow","macro_zoom_callout","kinetic_typography","depth_parallax","contextual_broll"}
E={"remotion_2d_kinetic","remotion_3d_postfx","pixelfx_weather"}
def ease_out_cubic(v:float)->float:
 t=max(0.,min(1.,float(v)));return 1-(1-t)**3
def font(n):
 try:return ImageFont.truetype(FONT,max(10,int(n)))
 except (OSError,ValueError):return ImageFont.load_default()
def validate_storyboard(d:dict[str,Any])->list[str]:
 e=[];m=d.get("meta",{});b=d.get("beats",[]);mode=m.get("format_mode")
 if mode not in {"shorts","long_form"}:return["invalid format_mode"]
 wh=(1080,1920)if mode=="shorts"else(1920,1080);r=m.get("resolution",{})
 if m.get("fps")!=30:e.append("fps must be 30")
 if(r.get("width"),r.get("height"))!=wh:e.append("invalid resolution")
 if not isinstance(b,list)or not b:return e+["empty beats"]
 maxw=5 if mode=="shorts"else 10;prev=None
 for i,x in enumerate(b):
  if x.get("render_engine")not in E:e.append("invalid engine")
  if x.get("shot_treatment")not in T:e.append("invalid treatment")
  if prev==x.get("shot_treatment"):e.append("repeated treatment")
  prev=x.get("shot_treatment")
  if len(str(x.get("on_screen_text","")).split())>maxw:e.append("word limit")
  if not x.get("highlight_token")or x["highlight_token"]not in str(x.get("on_screen_text","")):e.append("missing highlight")
  if not isinstance(x.get("duration_sec"),(int,float))or x["duration_sec"]<=0:e.append("invalid duration")
  if x.get("render_engine")=="pixelfx_weather"and x.get("weather_fx")not in{"rain_light","storm_heavy"}:e.append("invalid weather effect")
 return e
def rgb(s):
 try:return tuple(int(str(s).lstrip("#")[i:i+2],16)for i in(0,2,4))
 except Exception:return(0,229,255)
def rgb(value):
 try:return tuple(int(str(value).lstrip("#")[i:i+2],16) for i in (0,2,4))
 except (TypeError,ValueError):return (0,229,255)

def drawtext(im,b,m,progress,scale):
 d=ImageDraw.Draw(im);w,h=im.size;z=m["safe_zones"];l=int(w*z["left"]);r=int(w*(1-z["right"]));top=int(h*z["top"]);bottom=int(h*(1-z["bottom"]));size=int((72 if h>w else 58)*scale);normal=font(size);big=font(size*1.25);gap=max(5,int(13*scale));ws=str(b.get("on_screen_text","")).split()
 if b.get("shot_treatment")=="kinetic_typography":ws=ws[:max(1,min(len(ws),math.ceil(progress*len(ws))))]
 rows=[];row=[];used=0
 for word in ws:
  clean=word.strip(".,!?;:()[]{}\"'“”‘’");f=big if clean.lower()==str(b.get("highlight_token","")).lower()else normal;tw=int(d.textlength(word,font=f));add=tw+(gap if row else 0)
  if row and used+add>r-l:rows.append(row);row=[];used=0;add=tw
  row.append((word,f));used+=add
 if row:rows.append(row)
 heights=[max((d.textbbox((0,0),x,font=f)[3]for x,f in line),default=size)for line in rows];y=int((top+bottom)/2-(sum(heights)+len(rows)*16*scale)/2)
 for line,rh in zip(rows,heights):
  widths=[int(d.textlength(x,font=f))for x,f in line];x=int((l+r-sum(widths)-gap*(len(line)-1))/2)
  for word,f in line:
   clean=word.strip(".,!?;:()[]{}\"'“”‘’");color=m["skin_preset"]["accent"]if clean.lower()==str(b.get("highlight_token","")).lower()else m["skin_preset"]["text"];d.text((x,y),word,font=f,fill=color,stroke_width=max(0,int(scale)),stroke_fill=m["skin_preset"]["background"]);x+=int(d.textlength(word,font=f))+gap
  y+=rh+int(16*scale)
def treatment(im,b,m,t,now,pulse):
 d=ImageDraw.Draw(im);w,h=im.size;p=m["skin_preset"];a=p["accent"];c=p["card"];z=m["safe_zones"];l=int(w*z["left"]);r=int(w*(1-z["right"]));top=int(h*z["top"]);bot=int(h*(1-z["bottom"]));cx=(l+r)//2;cy=(top+bot)//2;drift=int(math.sin(now*1.2)*w*.008);s=.94+.06*ease_out_cubic(min(1,t/.34))+.008*math.sin(now*2);k=b["shot_treatment"]
 if k=="hero_callout":
  cw=int((r-l)*.82);ch=int(h*(.18 if h>w else .25));d.rounded_rectangle((cx-cw//2,cy-ch//2,cx+cw//2,cy+ch//2),radius=max(16,int(w*.02)),fill=c,outline=a,width=4);token=str(b.get("highlight_token")or"V3");f=font((140 if h>w else 115)*s);bb=d.textbbox((0,0),token,font=f);d.text((cx-(bb[2]-bb[0])//2,cy-(bb[3]-bb[1])//2),token,font=f,fill=a)
 elif k=="split_comparison":
  mid=cx+drift;y1=top+int((bot-top)*.2);y2=bot-int((bot-top)*.2);d.rounded_rectangle((l+4,y1,mid-8,y2),radius=18,fill=c,outline=a,width=4);d.rounded_rectangle((mid+8,y1,r-4,y2),radius=18,fill=c,outline=a,width=4);f=font(30*s);d.text((l+24,y1+20),"ANTES",font=f,fill=p["text"]);d.text((mid+24,y1+20),"DEPOIS",font=f,fill=a)
 elif k=="process_flow":
  y=cy-int(h*.08);sp=(r-l)//4;rad=max(22,int(min(w,h)*.04))
  for i in range(3):
   x=l+sp*(i+1);d.ellipse((x-rad,y-rad,x+rad,y+rad),fill=c,outline=a,width=5);d.text((x-10,y-24),str(i+1),font=font(34*s),fill=a)
   if i<2:d.line((x+rad+8,y,x+sp-rad-8,y),fill=a,width=5)
  d.rectangle((l+sp,y+rad+22,l+3*sp,y+rad+34),fill=c);d.rectangle((l+sp,y+rad+22,l+sp+int(2*sp*ease_out_cubic(min(1,t/.34))),y+rad+34),fill=a)
 elif k=="macro_zoom_callout":
  rad=int(min(w,h)*(.22 if h>w else .28)*s);d.ellipse((cx-rad,cy-rad,cx+rad,cy+rad),fill=c,outline=a,width=8)
  for f in(.72,.86):
   q=int(rad*f);d.ellipse((cx-q,cy-q,cx+q,cy+q),outline=a,width=3)
 elif k=="depth_parallax":
  for i in range(3):
   off=int((i+1)*18*math.sin(now*(.7+i*.2))*s);q=int(min(w,h)*(.1+i*.035));x=cx+off*(i+1);y=cy-off*(i+1);d.rounded_rectangle((x-q,y-q,x+q,y+q),radius=int(q*.2),outline=a if i==2 else c,width=5-i)
 elif k=="contextual_broll":
  horizon=int(h*(.58 if h>w else .62));gap=max(28,int(w*.055))
  for x in range(l,r,gap):d.line((cx+(x-cx)*.18+drift,horizon,x+drift,bot),fill=c,width=2)
  for i in range(1,8):
   y=horizon+int((bot-horizon)*(i/8)**1.8);d.line((l,y,r,y),fill=c,width=2)
 if b.get("weather_fx")in{"rain_light","storm_heavy"}:
  heavy=b["weather_fx"]=="storm_heavy";n=90 if heavy else 42;length=50 if heavy else 28;seed=int(now*30)
  for i in range(n):
   x=(i*97+seed*23)%w;y=(i*173+seed*31)%h;d.rectangle((x,y,x-(6 if heavy else 3),y+length),fill=a)
 if pulse>0:
  q=max(8,int(min(w,h)*.018));d.rounded_rectangle((q,q,w-q,h-q),radius=20,outline=a,width=max(2,int(2+5*pulse)))
def render_storyboard(data,output,scale=1.,audio=None,max_frames=None):
 err=validate_storyboard(data)
 if err:raise ValueError("Invalid V3 storyboard: "+"; ".join(err))
 m=data["meta"];base=m["resolution"];w=max(160,int(base["width"]*scale)//2*2);h=max(160,int(base["height"]*scale)//2*2);beats=data["beats"];fps=30;total=max(float(m.get("total_duration_sec")or 0),max(float(b.get("start_sec",0))+float(b["duration_sec"])for b in beats));frames=max(1,math.ceil(total*fps))
 if max_frames:frames=min(frames,max_frames);total=frames/fps
 onsets=[]
 if audio and Path(audio).exists():
  try:
   import librosa
   y,sr=librosa.load(audio,sr=None,mono=True);onsets=[float(x*512/sr)for x in librosa.onset.onset_detect(y=y,sr=sr,units="frames")]
  except Exception as exc:print("[V3] Librosa indisponível; usando reação neutra: "+str(exc),file=sys.stderr)
 starts=[float(b.get("start_sec",0))for b in beats];writer=imageio.get_writer(output,fps=30,codec="libx264",pixelformat="yuv420p",quality=8,macro_block_size=None,ffmpeg_params=["-movflags","+faststart"])
 try:
  for i in range(frames):
   now=i/fps;idx=max((j for j,s in enumerate(starts)if s<=now),default=0);b=beats[idx];dur=max(.01,float(b["duration_sec"]));t=max(0,min(1,(now-starts[idx])/dur));pal=m["skin_preset"];im=Image.new("RGB",(w,h),rgb(pal["background"]));d=ImageDraw.Draw(im);mask=Image.new("L",(w,h),0);md=ImageDraw.Draw(mask);drift=int(math.sin(now*1.35)*w*.007);rad=int(min(w,h)*(.16+.008*math.sin(now*2.4)));cx=w//2+drift;cy=h//2
   # Frame 0 is already animated and high-contrast; no black/fade.
   d.ellipse((cx-rad,cy-rad,cx+rad,cy+rad),outline=pal["accent"],width=max(3,int(min(w,h)*.006)));d.rounded_rectangle((int(w*.08),int(h*.055),int(w*.31),int(h*.067)),radius=max(3,int(w*.006)),fill=pal["accent"]);md.ellipse((cx-rad,cy-rad,cx+rad,cy+rad),fill=170)
   pulse=max((max(0,1-abs(now-x)/.12)for x in onsets),default=0);macro=float(m.get("macro_rhythm_break_sec")or 0)
   if macro and now>0 and abs(now%macro)<.16:pulse=max(pulse,.85)
   treatment(im,b,m,t,now,pulse);drawtext(im,b,m,max(.02,t/.34),scale);ImageDraw.Draw(mask).rounded_rectangle((int(w*.08),int(h*.055),int(w*.31),int(h*.067)),radius=max(3,int(w*.006)),fill=170)
   if b.get("postfx_preset")=="subtle_bloom_vignette":
    glow=mask.filter(ImageFilter.GaussianBlur(max(5,int(min(w,h)*.018))));layer=Image.new("RGB",(w,h),rgb(pal["accent"]));im=Image.composite(layer,im,glow.point(lambda q:int(q*.22)))
   arr=np.asarray(im).astype(np.float32);yy,xx=np.ogrid[-1:1:complex(h),-1:1:complex(w)];radial=np.sqrt(xx*xx*.72+yy*yy*.88);v=np.clip(1-np.maximum(0,radial-.34)*.42,.66,1);writer.append_data(np.asarray(np.clip(arr*v[...,None],0,255),dtype=np.uint8))
 finally:writer.close()
 if audio and Path(audio).exists():
  mux=str(Path(output).with_name(Path(output).stem+"-muxed.mp4"));subprocess.run(["ffmpeg","-y","-v","error","-i",output,"-i",audio,"-map","0:v:0","-map","1:a:0","-c:v","copy","-c:a","aac","-shortest","-movflags","+faststart",mux],check=True);os.replace(mux,output)
 return{"output":str(Path(output).resolve()),"width":w,"height":h,"fps":fps,"frames":frames,"duration_sec":frames/fps,"beats":len(beats),"audio_muxed":bool(audio and Path(audio).exists())}
def main():
 p=argparse.ArgumentParser(description=__doc__);p.add_argument("--storyboard",required=True);p.add_argument("--output",required=True);p.add_argument("--audio");p.add_argument("--scale",type=float,default=1.);p.add_argument("--max-frames",type=int);a=p.parse_args()
 if not 0<a.scale<=1:p.error("scale must be in (0, 1]")
 data=json.loads(Path(a.storyboard).read_text(encoding="utf-8"));print(json.dumps(render_storyboard(data,a.output,a.scale,a.audio,a.max_frames),ensure_ascii=False));return 0
if __name__=="__main__":raise SystemExit(main())
