// Each block gets a shaped podium, an envelope built floor by floor, and a distinct roof.
export function block(b,r,s,z,downtown,number){
 const w=13+r()*18,depth=16+r()*7,near=downtown?11+r()*14:17+r()*20
 const x=s*(near+w/2),n=downtown?2+Math.floor(r()*3):1+Math.floor(r()*2)
 const kind=Math.floor(r()*4),tone=[0xf7d6c3,0xc7e0fd,0xf2f7ff,0xc5cbd4][Math.floor(r()*4)]
 const trim=[0x556476,0x91a4b6,0x4a5060,0xb5a99b][kind],metal=0x293642
 const glow=[0xffdbb0,0xff644e,0x8ecbff,0xffebe2,0x95b4eb][number%5]
 const podium=1.8+r()*1.9
 b.box(x,podium*.5-5,z,w+1,podium+10,depth+.6,0x536073,2)
 b.box(x,podium,z,w+1.5,.5,depth+.92,trim)
 const front=z+depth/2
 for(let k=0;k<5;k++){
  let u=x-w*.5+(k+.5)*w/5
  b.box(u,podium*.49,z+depth*.5+.42,w/5-.34,podium*.61,.34,metal)
  b.box(u,podium*.78,front+.645,w/5-.48,.054,.07,glow,12)
 }
 let bottom=podium,W=w,D=depth,X=x
 for(let q=0;q<n;q++){
  const height=13+r()*11,top=bottom+height
  const id=(kind+q)%4
  const tx=q%2?0xe6eefc:tone
  // A facade never tiles across the tower. Reverse and vary glass on adjacent elevations.
  b.face(X,bottom+height/2,z+D/2,W,height,tx,30+id)
  b.face(X,bottom+height/2,z-D/2,-W,height,tone,30+((id+1)%4))
  for(const side of [-1,1]){
   const u=X+side*W/2
   b.quad([u,bottom,z-D/2],[u,bottom,z+D/2],[u,top,z+D/2],[u,top,z-D/2],tone,30+((id+2)%4))
   b.box(u,bottom+height/2,z+D/2,.6,height+.12,.63,trim)
   if(downtown&&kind%2===0)b.box(u-s*.28,bottom+height/2,z+D/2+.32,.077,height,.09,glow,12)
  }
  if(kind===1||kind===3){
   for(let i=1;i<5;i++){
    const y=bottom+i*height/5
    b.box(X,y,z,W+.69,.205,D+.7,trim)
    if(kind===1)b.box(X,y+.61,z+D/2+.33,W,.081,.1,metal)
   }
  }else{
   for(let j=1;j<(kind===0?6:3);j++){
    const t=j/(kind===0?6:3)-.5
    b.box(X+W*t,bottom+height/2,z+D/2,.19,height,.48,trim)
    b.box(X-s*W/2,bottom+height/2,z+D*t,.48,height,.19,trim)
   }
  }
  b.box(X,top,z,W+.72,.85,D+.72,metal)
  if(q===n-1||r()<.26)b.box(X,top+.33,z,W+.75,.103,D+.76,glow,12)
  bottom=top+.319
  if(r()<.61){W*=.83;D*=.90;X+=s*w*.053}
 }
 b.box(X,bottom+1.75,z,W*.75,3.5,D*.69,trim,2)
 b.box(X,bottom+3.64,z,W*.79,.27,D*.76,metal)
 for(let j=0;j<3;j++)b.box(X+(j-1)*W*.19,bottom+4.13,z,1.76,.97,1.81,trim)
 if(n>=3||number%4===0){
  b.bar([X,bottom+2,z],[X,bottom+10,z],.132,trim)
  b.face(X,bottom+10,z,.42,.33,0xff3a22,12)
  b.face(X,bottom+10,z,3,2.7,0xff200c,7)
 }
 if(downtown&&r()>.4){
  const tall=number%2===1
  let u=x-s*(w/2+.65),c=tall?12:6.2
  b.box(u,8,z,1.48,c,3.1,0x181e25)
  b.face(u,8,z+1.56,1.45,c,0xffffff,34+number%4)
  b.quad([u-s*.75,8-c/2,z+1.53],[u-s*.75,8-c/2,z-1.53],[u-s*.75,8+c/2,z-1.53],[u-s*.75,8+c/2,z+1.53],0xffffff,34+number%4)
 }
}
export function towerAds(g){
 const names=['KAI','東港','N°9','空港']
 for(let i=0;i<4;i++){
  const x=i*256
  g.fillStyle=['#112334','#6e150b','#103859','#2e3946'][i];g.fillRect(x,0,256,1024)
  g.strokeStyle=['#a6ddff','#ff532c','#45baff','#f6f1d8'][i]
  g.lineWidth=9;g.strokeRect(x+11,11,234,1002)
  g.textAlign='center';g.fillStyle='white';g.shadowColor=g.strokeStyle;g.shadowBlur=24;g.font='bold 166px Arial'
  const chars=names[i].split('')
  chars.forEach((a,j)=>g.fillText(a,x+128,562+(j-(chars.length-1)*.5)*204))
  g.font='bold 36px Arial';g.fillText(['HOTEL','PORT','STUDIO','AIR'][i],x+128,935)
  g.fillRect(x+50,104,156,13);g.shadowBlur=0
 }
}
