"""Cut the mono contact bank from CC0 Freesound high-quality previews.
One input named <sound ID>.mp3 per recording. Requires NumPy and FFmpeg.
Run from the repo root with the input directory as the first argument.
"""
from pathlib import Path
import numpy as np
import subprocess as sp
import sys

source=Path(sys.argv[1])
target=Path(__file__).resolve().parents[1]/'drive'/'contacts.ogg'
rate=32000
slots=[
 (208695,.131,.36), (32415,.357,.72), (329516,.144,1.17), (675466,.117,.73),
 (675475,.132,.84), (675475,1.291,.92), (675475,3.771,1.05), (675475,6.815,.91),
 (587443,.002,1.37), (587443,4.638,1.27), (488901,.076,.91), (104361,.167,1.29),
 (104361,11.138,1.30), (221528,.328,1.18), (592388,.0,1.407),
 (774264,.059,.53), (774265,.005,.41), (675466,.843,1.35)
]
raw={}
parts=[]
for n,(sound,at,duration) in enumerate(slots):
 if sound not in raw:
  cmd=['ffmpeg','-v','error','-i',str(source/(str(sound)+'.mp3')),'-af','highpass=f=40,lowpass=f=12100','-f','f32le','-ac','1','-ar',str(rate),'-']
  raw[sound]=np.frombuffer(sp.check_output(cmd),dtype='<f4')
 a=raw[sound][round(at*rate):round((at+duration)*rate)].copy()
 assert len(a)==round(rate*duration)
 fade=min(len(a)//3,round(rate*.167))
 a[:120]*=np.linspace(0,1,120)**2
 a[-fade:]*=np.cos(np.linspace(0,np.pi/2,fade))**2
 # Keep the first click and tame the widest peaks. No synthesized thud
 # under the glass or tire samples. The lower layer is mixed in the game.
 a=np.tanh(1.4*a/np.max(np.abs(a)))
 peak=np.max(np.abs(a))
 rms=np.sqrt(np.mean(a**2))
 a*=min(.85/peak,.172/rms)
 # The recorded thumps are small panels. Reinforce their first two
 # modes at body scale, with an audible overtone for laptop speakers.
 if n<4:
  t=np.arange(len(a))/rate
  freq=[99,76,71,86][n]
  wave=2*np.pi*freq*(t+.037*(1-np.exp(-t/.02)))
  envelope=(1-np.exp(-t*309))*np.exp(-t*(17 if n else 24))
  body=(np.sin(wave)+.51*np.sin(1.81*wave)+.21*np.sin(2.69*wave))*envelope
  a=.93*np.tanh(.85*a+.53*body)
 clip=np.zeros(round(rate*1.5),dtype='<f4')
 clip[128:128+len(a)]=a
 parts.append(clip)
sp.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(rate),'-ac','1','-i','-','-c:a','libvorbis','-q:a','4',str(target)],input=np.concatenate(parts).tobytes(),check=True)
print(target.name,len(parts),'contact samples',target.stat().st_size,'bytes')
