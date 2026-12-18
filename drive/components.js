import {Assembly,bearing,loom,alloy,steel,iron,ink,rubber,white,red,copper,brass} from './machining.js'
const tau=Math.PI*2
const sides=[-1,1],finish=[iron,0x426490,0x225689,0xb0252c]
export function cradle(key,ext,paint){
 const m=new Assembly(),[w,,l]=ext
 if(key==='brake'||key==='tire'||key==='susp'){
  // Open wheel tub, steering knuckle and twin lower control arms.
  m.turn(-.056,0,0,[[.008,-.207],[.37,-.207],[.382,-.181],[.397,.063],[.407,.146]],ink,.16,'x',42)
  m.bar([-.49,.01,0],[.031,0,0],.046,steel)
  for(const s of sides){
   for(const y of [-.088,.139]){
    m.bar([-.39,y,s*.204],[-.086,y,.013],.022,alloy)
    m.disk(-.089,y,.013,.037,.047,rubber)
   }
  }
  m.bar([-.078,-.112,.024],[-.091,.21,.018],.039,steel)
  if(key==='susp')brake(m,0,paint)
  if(key!=='susp')spring(m,0)
  return m
 }
 if(key==='aero')return m
 const floor=key==='light'?-.025:-.185
 // Dark flanged edge around the service opening and braided harness.
 m.casing(0,floor,0,w*2.12,.066,l*2.12,ink,.24,.025)
 for(const s of sides){
  m.box(s*w,-.065,0,.042,.41,l*2.1,rubber,.29)
  m.box(0,-.065,s*l,w*2,.41,.035,ink,.38)
  m.casing(s*(w-.045),floor+.061,0,.079,.101,2*l,iron)
  m.box(s*(w-.042),floor+.114,0,.046,.009,1.94*l,steel)
  for(let j=-2;j<=2;j++)m.bolt(s*(w-.045),floor+.123,l*.41*j)
  loom(m,s*(w-.12),floor+.16,l*.16,4,.019)
  m.hose([[s*w*.83,floor+.143,-l*.97],[s*w*.8,floor+.113,0],[s*(w-.117),floor+.17,l*.71],[s*.114,floor+.17,l*.84]],.018,rubber)
 }
 return m
}
function power(m,id,level){
 const flat=id===10||id===4
 const cams=[6,8,4,8,6,8,8,8,8,8,6,8,6,16,0,0,8,8,8][id]
 const tint=finish[level],banks=flat?.273:.221,barrel=cams/2
 const depth=.6
 m.casing(0,-.045,0,.528,.229,.647,steel,.83,.042)
 m.casing(0,.066,0,.391,.17,.602,iron,.8,.023)
 for(const s of sides){
  const x=s*banks,ang=s*(flat?-1.02:-.346)
  m.casing(x,.054,0,.192,.158,depth,alloy,.74,.028,[0,0,ang])
  m.casing(x,.135,0,.174,.071,depth-.016,tint,level===3?2:.53,.022,[0,0,ang])
  for(let j=0;j<barrel;j++){
   const z=.494*(j/(barrel-1)-.5)
   m.hose([[s*.054,.181,z],[s*.116,.186,z],[s*.189,.105,z],[s*.196,.068,z]],barrel>5?.023:.038,level===3?brass:steel,.93,15)
   m.hose([[s*.294,.031,z],[s*.373,-.008,z],[s*.379,-.064,z+.047],[s*.313,-.093,.294]],.02,level>=2?copper:steel,.88,14)
   m.bolt(x,.181,z,'y',.01)
   m.box(s*.264,.167,z,.026,.013,.033,rubber,.38)
  }
  for(const x1 of [.147,.251])for(const z of [-.257,.257])m.bolt(x1*s,.163,z,'y',.009)
  m.bar([s*.144,.186,-.264],[s*.144,.186,.264],.009,brass)
  m.casing(s*.41,.055,.023,.096,.161,.42,ink,.36,.012)
  for(let i=0;i<9;i++)m.box(s*.41,.139,-.16+.044*i,.094,.006,.013,iron)
  m.hose([[s*.417,.066,-.189],[s*.39,.138,-.313],[s*.189,.172,-.338],[0,.158,-.296]],.037,level>1?alloy:rubber,.76)
  for(let j=0;j<3;j++)m.ring(s*(.211+j*.029),.174,-.339,.039,.005,rubber,.45,'x')
 }
 m.casing(0,.168,0,.198,.092,.56,tint,level===3?2:.76,.029)
 for(let i=-2;i<=2;i++)m.casing(i*.033,.215,-.01,.011,.012,.382,i===0&&level>0?red:alloy,.93,.003)
 for(const x of [-.178,0,.178]){
  const r=x?.062:.093,y=x?.066:-.044
  m.disk(x,y,-.337,r,.044,rubber,.26,'z')
  m.disk(x,y,-.366,r*.841,.019,alloy,.82,'z')
  m.disk(x,y,-.377,r*.629,.01,iron,.81,'z')
  m.bolt(x,y,-.39,'z',.017)
 }
 m.hose([[-.177,.127,-.358],[.178,.127,-.358],[.225,.017,-.358],[.033,-.144,-.358],[-.038,-.141,-.358],[-.229,.01,-.358],[-.177,.127,-.358]],.012,ink,.15,42)
}
function turbo(m,n){
 const r=.089+n*.013
 for(const s of sides){
  const x=.186*s
  m.disk(x,.04,0,r*1.26,.162,steel,.9,'z',42)
  m.ring(x,.04,.076,r,.037,alloy,.91,'z')
  m.disk(x,.04,.093,r*.746,.025,ink,.26,'z')
  for(let j=0;j<12;j++){
   const a=tau*j/12
   m.box(x+Math.cos(a)*r*.455,.04+Math.sin(a)*r*.455,.116,r*.572,.008,.027,j%2?steel:alloy,.89,[0,-.14,a+.43])
  }
  m.bolt(x,.04,.132,'z',.021)
  m.hose([[x-s*r,.033,.06],[x-r*s*.613,.15,.039],[s*.311,.19,.016],[s*.369,.019,-.027],[s*.244,-.068,-.15]],.04,steel,.94,36)
  m.hose([[x,-.031,.017],[x,-.094,.136],[s*.311,-.042,.242],[s*.359,.034,.308]],.041,n>1?copper:alloy,.91,24)
  for(let j=0;j<3;j++)m.ring(s*.359,.032,.285+j*.01,.038,.006,finish[n],.5,'z')
 }
}
function bottle(m,n,dir){
 if(!n)return
 const radius=.077+.011*n
 for(const pos of n===3?[-.137,.137]:[0]){
  const y=-.039,z=pos,r=radius
  m.turn(0,y,z,[[0,-.313],[r*.66,-.304],[r*.921,-.276],[r,-.227],[r,.173],[r*.925,.212],[r*.694,.238],[r*.318,.257],[0,.257]],n===3?0x154a97:0x1666b6,.712,'x',40)
  for(const x of [-.204,.161]){
   m.disk(x,y,z,r+.004,.034,ink,.22,'x')
   m.disk(x,y,z,r+.006,.026,alloy,.91,'x')
   m.bolt(x,y+r+.006,z,'y',.012)
   m.box(x,y-.08,z,.039,.063,.163,steel)
  }
  for(let j=0;j<2;j++)m.disk(-.149+j*.254,y,z,r+.001,.008,white,.66,'x')
  m.label(-.023,y,z,r,dir)
  m.disk(.259,y,z,.031,.044,steel,.92,'x',12)
  m.disk(.301,y,z,.021,.069,brass,.91,'x',8)
  m.disk(.304,y+.027,z,.012,.08,alloy)
  m.ring(.304,y+.072,z,.036,.008,red,.44,'y',20)
  m.bar([.268,y+.07,z],[.34,y+.07,z],.006,red)
  m.bar([.295,y+.004,z],[.29,y+.057,z+.06],.012,brass)
  m.disk(.29,y+.052,z+.063,.035,.017,steel,.88,'y')
  m.disk(.29,y+.061,z+.063,.029,.003,white,.32,'y')
  for(let j=0;j<9;j++){
   const a=-2.42+j*.606
   m.box(.29+Math.sin(a)*.023,y+.064,z+.063-Math.cos(a)*.023,.002,.003,.005,ink,.3,[0,-a,0])
  }
  m.bar([.29,y+.066,z+.063],[.306,y+.066,z+.048],.002,red)
  m.hose([[.325,y,z],[.39,y,z],[.408,y+.021,z-.062],[.374,y-.015,-.256],[.18,-.092,-.273]],.012,rubber,.3)
 }
}
function brake(m,n,paint){
 const r=.137+n*.014
 m.disk(.019,0,0,r,.035,steel,.98,'x',56)
 m.disk(.039,0,0,r*.96,.006,n===3?0x777a80:alloy,.95,'x',60)
 for(let j=0;j<4;j++)m.ring(.043,0,0,r*(.57+.108*j),.00082,steel,.97,'x',56)
 for(let k=0;k<3;k++)for(let j=0;j<22;j++){
  const a=tau*j/22+k*.072
  m.disk(.044,r*(.611+.147*k)*Math.cos(a),r*(.611+.147*k)*Math.sin(a),.0032,.002,ink,.05,'x',6)
 }
 m.disk(.051,0,0,.078,.036,rubber,.34,'x',32)
 m.disk(.066,0,0,.051,.022,steel,.85,'x',24)
 for(let j=0;j<5;j++)m.bolt(.083,.039*Math.cos(tau*j/5),.039*Math.sin(tau*j/5),'x')
 m.disk(.086,0,0,.025,.014,ink,.34,'x')
 const col=n?paint:iron
 for(let i=-1;i<=1;i++){
  const y=r*Math.sin(i*.321),z=r*Math.cos(i*.321)
  m.casing(.029,y,z,.117,.082,.074,col,.54,.018,[-i*.31,0,0])
  m.disk(.081,y,z,.031,.018,col,.46,'x',16)
  m.bolt(.09,y,z-.019,'x',.006)
 }
 m.box(.093,0,r+.008,.003,.091,.008,white)
}

function tire(m,n,paint,r,w){
 const a=w*.5
 brake(m,0,paint)
 m.turn(0,0,0,[[r*.73,-a],[r-.042,-a],[r-.014,-a+.008],[r,-a+.026],[r,a-.026],[r-.014,a-.008],[r-.042,a],[r*.742,a]],0x181c20,.117,'x',64)
 for(const x of [-a*.496,0,a*.496])m.ring(x,0,0,r-.002,.005,0x080909,.1,'x',64)
 for(let i=0;i<44;i++){
  const t=tau*i/44
  for(const s of sides){
   const start=t+n*.03
   const pts=[]
   for(let j=0;j<=6;j++){
    let x=(a-.022)*s*j/6,v=start+s*.09*(j/6)**(n===1?1:1.8)
    pts.push([x,r*Math.cos(v),r*Math.sin(v)])
   }
   if(n!==3||i%3===0)m.hose(pts,.0025,ink,.13,6,3)
  }
 }
 m.ring(a,0,0,r-.038,.0036,n?finish[n]:steel,.34,'x',64)
 m.ring(a,0,0,r*.738,.009,alloy,.94,'x')
 m.turn(0,0,0,[[r*.73,-a],[r*.73,a-.013],[r*.745,a]],iron,.84,'x',54)
 for(let i=0;i<5+n;i++){
  const u=tau*i/(5+n)
  for(const s of sides){
   m.bar([a-.005,0,0],[a-.013,Math.sin(u+.085*s)*r*.73,Math.cos(u+.085*s)*r*.73],.023,steel,.941,7,.012)
  }
  m.bolt(a,.052*Math.sin(u),.052*Math.cos(u),'x')
 }
 m.disk(a-.026,0,0,.071,.04,iron,.77,'x')
 m.disk(a,0,0,.026,.017,alloy,.86,'x')
}
function spring(m,n){
 const loops=5+n,r=.072-.004*n
 m.disk(-.063,.197,.005,.038,.338,steel,.86)
 m.disk(-.063,.291,.005,.021,.334,alloy,.95)
 for(let j=0;j<19;j++)m.ring(-.063,.113+j*.008,.005,.038,.0028,alloy)
 for(let j=0;j<2;j++){
  const y=.143+j*.286
  m.disk(-.063,y,.005,r+.022,.019,steel,.91)
  m.disk(-.063,y+.018,.005,r+.018,.021,iron,.78)
  for(let k=0;k<3;k++)m.bolt(-.063+Math.sin(tau*k/3)*(r+.005),y+.03,.005+Math.cos(tau*k/3)*(r+.005))
 }
 const points=[]
 for(let j=0;j<=loops*18;j++){
  const a=tau*j/18
  points.push([-.063+r*Math.sin(a),.163+.253*j/(loops*18),.005+r*Math.cos(a)])
 }
 m.hose(points,.011+n*.001,n?[0,0xb51a22,0x276bb3,0xe1bd5f][n]:iron,.46,loops*24)
 if(n>=2){
  m.disk(-.054,.169,-.136,.04,.151,alloy)
  m.hose([[-.054,.232,-.136],[-.054,.265,-.119],[-.026,.293,-.072],[-.039,.317,-.032]],.012,rubber)
 }
}
function exchanger(m,n){
 m.casing(0,.001,.036,.804,.286,.121,steel,.85)
 for(let i=-18;i<=18;i++){
  m.box(i*.02,.003,-.037,.01,.238,.013,iron,.8)
  m.box(i*.02,.145,.039,.01,.008,.101,alloy)
 }
 for(let i=-10;i<=10;i++)m.box(0,i*.0118,-.049,.734,.005,.014,alloy)
 for(let i=0;i<2;i++){
  const s=i*2-1,x=.211*s
  m.disk(x,0,-.064,.121,.017,ink,.32,'z')
  m.ring(x,0,-.087,.121,.008,iron,.7,'z')
  for(let k=0;k<6+n;k++){
   const a=tau*k/(6+n)
   m.casing(x+.062*Math.sin(a),.062*Math.cos(a),-.08,.028,.107,.017,steel,.41,.007,[-.171,0,.361-a])
  }
  m.disk(x,0,-.09,.035,.026,finish[n],.6,'z');m.bolt(x,0,-.107,'z')
  m.casing(.397*s,0,0,.064,.282,.132,rubber)
  m.hose([[.392*s,.103,0],[.431*s,.189,0],[.378*s,.232,.057],[.275*s,.166,.189]],.025,iron)
 }
}
function electric(m,n,key){
 const tint=finish[n]
 const rows=key==='power'?4:key==='boost'?5+n:key==='turbo'?3:2
 m.casing(0,-.072,0,.713,.152,.48,iron,.84,.022)
 m.casing(0,.006,0,.716,.022,.485,steel,.85,.008)
 for(const z of [-.224,.224])for(const x of [-.32,-.16,0,.16,.32])m.bolt(x,.022,z)
 if(key==='turbo'){
  for(const s of sides){
   const x=s*.17
   for(let j=0;j<18+n;j++){
    const a=tau*j/(18+n),p=x+.108*Math.cos(a),q=.108*Math.sin(a)
    m.disk(p,.066,q,.017,.106,copper,.84,'y',10)
    m.disk(p,.119,q,.009,.016,alloy)
   }
   m.ring(x,.093,0,.141,.012,steel)
   m.disk(x,.083,0,.068,.132,iron);m.bolt(x,.159,0,'y',.019)
  }
 }else for(let j=0;j<rows;j++){
  const x=(j+.5)*.63/rows-.315
  m.casing(x,.061,0,.6/rows,.073,.339,tint,key==='boost'?.29:.67,.012)
  for(let k=-6;k<=6;k++)m.box(x,.1,k*.022,.504/rows,.013,.008,alloy,.89)
 }
 for(const s of sides){
  m.bar([s*.311,.021,-.122],[s*.31,.115,-.127],.013,brass)
  m.hose([[s*.31,.1,-.127],[s*.376,.121,-.124],[s*.413,.009,.1],[s*.282,.057,.223]],.014,0xd46726,.41)
  m.disk(s*.275,.048,.21,.02,.096,rubber)
 }
}
function driveUnit(m,key,n){
 const paint=finish[n]
 if(key==='clutch'){
  m.disk(0,0,0,.226,.082,iron,.8,'x',54)
  m.disk(.044,0,0,.19,.022,steel,.93,'x',54)
  for(let k=0;k<10+n*3;k++){
   const a=tau*k/(10+n*3),y=Math.sin(a),z=Math.cos(a)
   m.casing(.06,.126*y,.126*z,.028,.039,.098,paint,.83,.008,[-a,0,0])
   m.bolt(.051,.209*y,.209*z,'x')
  }
  bearing(m,.081,0,0,.068,'x')
  return
 }
 m.disk(0,-.038,0,.156,.626,ink,.6,'x')
 if(key==='gear'){
  m.bar([-.39,.096,.022],[.39,.096,.022],.039,alloy)
  for(let k=-3;k<=3;k++){
   const x=k*.092
   const r=.126-k*.012
   bearing(m,x,.095,.027,r,'x',18+n*2)
   m.disk(x+.036,.095,.027,.074,.021,brass,.85,'x')
   m.disk(x,-.061,-.153,.107,.066,steel,.9,'x')
  }
  m.bar([-.291,.226,.141],[.307,.226,.141],.018,paint)
 }else{
  for(const s of sides){
   m.disk(s*.235,.036,0,.074,.31,steel,.85,'x')
   bearing(m,.223*s,.036,0,.105,'x',12)
   m.disk(.333*s,.036,0,.085,.061,rubber,.27,'x')
  }
  bearing(m,.029,.036,0,.21,'x',30+n*2)
  for(let j=0;j<6;j++)m.bolt(.061,.123*Math.cos(tau*j/6)+.036,.123*Math.sin(tau*j/6),'x')
 }
}
export function component(id,key,n,ev,caliper,r,w){
 const m=new Assembly()
 if(ev&&['power','gear','turbo','clutch','boost','diff'].includes(key)){
  if(n||key!=='boost')electric(m,n,key)
 }else if(key==='power')power(m,id,n)
 else if(key==='turbo')turbo(m,n)
 else if(key==='boost')bottle(m,n,[1,4,8,10,13,16,17,18].includes(id)?-1:1)
 else if(key==='brake')brake(m,n,caliper)
 else if(key==='tire')tire(m,n,caliper,r,w)
 else if(key==='susp')spring(m,n)
 else if(key==='cool')exchanger(m,n)
 else if(key==='light'){
  for(const s of sides){
   m.bar([s*.416,.13,-.277],[-s*.416,.159,.277],.028,n?rubber:steel,n?2:.83)
   for(const v of sides){
    m.disk(s*.414,.135,v*.277,.066,.042,n?finish[n]:alloy)
    m.bolt(s*.414,.17,v*.277,'y',.018)
   }
  }
  m.casing(0,.146,0,.17,.055,.16,finish[n],n===3?2:.9,.013)
 }else if(key==='aero'&&n){
  for(let j=0;j<n;j++){
   const z=.004+.096*j,h=.112+.038*j
   m.casing(0,h,z,1.41,.031,.124,ink,2,.014,[-.22,0,0])
   for(const s of sides){
    m.casing(s*.692,h+.019,z,.019,.104,.15,rubber,2,.009)
    m.bolt(s*.706,h,z,'x')
    m.bar([s*.46,-.14,-.018],[s*.46,h,z],.016,steel)
   }
  }
 }else if(key!=='aero')driveUnit(m,key,n)
 return m
}
