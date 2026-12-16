"""YesHesi vehicle workshop. Run with Blender --background --factory-startup --python tools/coachwork.py"""
import bpy, math, struct
from pathlib import Path
from math import sin,cos,pi,sqrt,exp
from mathutils import Vector
base=Path(__file__).resolve().parent.parent
bpy.ops.wm.read_factory_settings(use_empty=True)
lens=(27,0xc1ddff)
kinds={27:('Polycarbonate lens',0xbcd9ec),10:('Enamel',0x699dce),11:('Privacy glass',0x162535),12:('LED',0xffffff),13:('Composite',0x202227),16:('Rear lens',0xff2010),25:('Brightwork',0xa5b0bc),26:('Brake',0xff3312)}
slots={}
for k,(name,v) in kinds.items():
 m=bpy.data.materials.new(name)
 m.diffuse_color=tuple(((v>>i&255)/255)**2.2 for i in [16,8,0])+(1,)
 m.metallic=.6 if k in [10,25] else .1;m.roughness=.19 if k in [10,11,25] else .58
 slots[k]=m
body=(10,0xffffff);black=(13,0x13171c);glass=(11,0x101b29);carbon=(13,0x2b3037);steel=(25,0x8b959f);lamp=(12,0xe3f7ff);red=(16,0xff271b);darkred=(16,0x98121a)
def grid(rows,mat,closed=False):
 # Sample patches along the two original parameter axes. Preserve shared endpoints.
 if lite and not closed:
  stride=3 if len(rows)>=18 else 2 if len(rows)>9 else 1
  if stride>1:rows=rows[:-1:stride]+rows[-1:]
  if len(rows[0])>6:rows=[r[:-1:2]+[r[-1]] for r in rows]
 start=len(pts);w=len(rows[0])
 for row in rows:pts.extend(row)
 for j in range(len(rows)-1):
  for i in range(w if closed else w-1):
   a=start+w*j+i;b=start+w*j+(i+1)%w
   faces.append((a,b,b+w,a+w));styles.append(mat)
def tube(line,r,mat,N=6):
 if lite:
  if r<.018 and mat[0] not in (12,16):return
  N=4
  if len(line)>9:line=line[:-1:3]+line[-1:]
 rows=[]
 for i,p in enumerate(line):
  t=(Vector(line[min(i+1,len(line)-1)])-Vector(line[max(i-1,0)])).normalized()
  e=t.cross(Vector((0,1,0) if abs(t.y)<.93 else (1,0,0))).normalized()*r;f=t.cross(e)
  rows.append([Vector(p)+e*cos(2*pi*j/N)+f*sin(2*pi*j/N) for j in range(N)])
 grid(rows,mat,True)
def sp(a,q):return math.copysign(abs(a)**q,a)
def solid(x,y,z,w,h,d,mat,q=.27,N=16,tilt=0):
 # Latitude sets height and ring radius. Longitude runs around each ring.
 rows=[]
 if lite:
  if max(w,h,d)<.18 and mat[0] not in (12,16):return
  if min(w,h,d)<.026 and mat[0] not in (12,16):return
  N=6
 rings=4 if lite else 8
 for i in range(rings+1):
  a=-pi/2+pi*i/rings;v=0 if i in (0,rings) else sp(cos(a),q)
  row=[]
  for j in range(N):
   u=pi*2*j/N
   dx=w*.5*sp(cos(u),q)*v
   row.append((x+dx,y+h*.5*sp(sin(a),q)+tilt*dx,z+d*.5*sp(sin(u),q)*v))
  rows.append(row)
 assert max(p[1] for p in rows[-1])-min(p[1] for p in rows[0])>h*.99
 grid(rows,mat,True)
def interp(q,anchors):
 for i in range(len(anchors)-1):
  a,b=anchors[i:i+2]
  if q<=b[0]:
   t=max(0,(q-a[0])/(b[0]-a[0]))
   return a[1]+(b[1]-a[1])*t*t*(3-2*t)
 return anchors[-1][1]
for index,name in enumerate(['Kairo RS','Vesper V8','Strada 4','Atlas 8','Cielo S','Falcon 69','Wackhawk','Dinero','Vivet','Hellcat','Alpen R','Avantor 6','Kaizen 35','Chicane 16','Volt S','Cyphertruck']*2):
 V=index%16;lite=index>=16
 # Chassis family determines trim construction, variant owns the body dimensions.
 M=V if V<10 else [0,2,0,1,2,3][V-10]
 pts=[];faces=[];styles=[]
 L=[2.29,2.255,2.128,2.45,2.018,2.435,2.404,2.416,2.316,2.55][M];H=[1.345,1.16,1.422,1.746,1.24,1.31,1.683,1.334,1.235,1.479][M];W=[.963,1.005,.918,1.01,.933,.992,.972,.957,.967,1.014][M];axle=[1.37,1.365,1.264,1.483,1.198,1.444,1.458,1.407,1.359,1.526][M]
 zs=[[-1.132,-.198,.395,1.748],[-1.438,-.344,.224,1.426],[-1.096,-.29,.589,1.736],[-1.234,-.31,1.608,2.322],[-1.005,-.248,.427,.817],[-.868,-.124,.699,1.755],[-1.278,-.36,1.624,2.252],[-1.04,-.206,.59,1.777],[-1.425,-.208,.26,1.576],[-1.256,-.299,.689,1.946]][M]
 if V==10:L,H,W,axle,zs=2.278,1.291,.952,1.226,[-1.143,-.229,.182,1.878]
 if V==11:L,H,W,axle,zs=2.485,1.472,.984,1.469,[-1.218,-.26,1.519,2.315]
 if V==12:L,H,W,axle,zs=2.354,1.367,.969,1.394,[-.976,-.23,.499,1.795]
 if V==13:L,H,W,axle,zs=2.264,1.212,1.039,1.355,[-1.425,-.378,.227,1.562]
 if V==14:L,H,W,axle,zs=2.502,1.426,.989,1.48,[-1.292,-.263,.58,2.19]
 if V==15:L,H,W,axle,zs=2.842,1.786,1.808/1.78,1.815,[-1.967,-.217,1.15,2.418]
 def shape(z):
  t=z/L
  arch=exp(-((abs(z)-axle)/.55)**2)
  muscle=[.067,.109,.055,.041,.089,.059,.061,.074,.115,.068][M]
  width=W*(1-muscle+muscle*arch+.013*t-(.062 if M in (3,5,6,7,9) else .073)*abs(t)**7)
  width+=.023*exp(-((z-axle)/.66)**2)
  deck=interp(t,[(-1,[.63,.50,.675,.918,.552,.718,.994,.731,.525,.754][M]),(-.68,[.776,.684,.845,1.05,.78,.806,1.072,.866,.696,.88][M]),(-.42,[.853,.73,.918,1.11,.836,.813,1.105,.961,.795,.948][M]),(.13,[.89,.79,.94,1.12,.822,.862,1.102,.981,.822,.961][M]),(.67,[.968,.867,1.01,1.162,.882,.924,1.144,1.012,.911,1.009][M]),(.935,[.978,.887,1,1.13,.874,.935,1.148,.969,.898,.982][M]),(1,[.915,.818,.921,1.09,.798,.89,1.103,.931,.819,.941][M])])
  if M!=6:
   # Individual hood crowns, rising rear fenders and rolled bumper shoulders.
   nose=[.046,.029,.036,.061,.046,.024,0,.033,.04,.025][M]
   deck-=nose*exp(-((t+.948)/.239)**2)
   deck+=[.018,.021,.013,.027,.032,.024,0,.036,.041,.029][M]*exp(-((t-.62)/.256)**2)
   width-=[.03,.039,.028,.04,.048,.014,0,.023,.045,.021][M]*abs(t)**5
  if M==6:
   deck-=.057*exp(-((t+.94)/.42)**2)
   deck+=.023*exp(-((t-.56)/.36)**2)
  if V==10:
   width-=.052*exp(-((z+1.43)/.71)**2)
   width+=.042*exp(-((z-1.43)/.53)**2)
   deck-=.094*exp(-((z+1.456)/.84)**2)
   deck-=.085*exp(-((z-2.1)/.66)**2)
  elif V==11:
   width+=.026*arch
   deck+=.05*exp(-((z-1.6)/1.56)**2)
  elif V==12:
   width+=.017*arch
   deck+=.069*exp(-((z+1.64)/.71)**2)+.049*exp(-((z-1.95)/.6)**2)
  if V==13:
   width+=.041*exp(-((z-1.35)/.51)**2)
   deck+=.052*exp(-((z+1.74)/.73)**2)
  if V==14:
   deck-=.073*exp(-((z+1.795)/.72)**2)+.054*exp(-((z-1.5)/.73)**2)
   width+=.023*exp(-((z-1.55)/.64)**2)
  return width,deck,arch
 # Continuous compound-curvature shoulder. The sill splits around each axle.
 for s in [-1,1]:
  band=[];lip=[]
  for j in range(129):
   z=L*(j/64-1);w,h,a=shape(z)
   g=abs(abs(z)-axle)
   low=.146 if g>.382 else .348+sqrt(max(0,.382**2-g*g))
   belt=max(low+.022,h-.128+.076*a)
   band.append([(s*x,y,z) for x,y in [
   (.911*w,low),(.956*w,low+.012),(.972*w,low+.03),
   (w*(.98+.015*a),low+.26*(belt-low)),(w*(.986+.013*a),low+.67*(belt-low)),
   (w,belt-.019),(w,belt),(w*.996,belt+.026),
   (w*.981,max(h-.061,belt+.039)),(w*.949,max(h-.016+.054*a,belt+.052)),
   (w*.861,h+.063*a),(w*.744,h+.052*a),(w*.628,h+.015*a),
   (w*.534,h+.009),(w*.3,h+.023),(0,h+.026)]])
  grid([row[:11] for row in band],body)
  left=round(64*(1+(zs[0]+.124)/L));right=round(64*(1+(zs[3]-.122)/L))
  grid([row[10:] for row in band[:left+1]],body)
  grid([row[10:] for row in band[right:]],body)
  grid([[(s*shape(row[0][2])[0]*.84,.31,row[0][2]),row[10]] for row in band[left:right+1]],black)
  for z0 in [-axle,axle]:
   arc=[]
   for j in range(37):
    a=-.08+(pi+.16)*j/36
    z=z0+.381*cos(a);w=shape(z)[0]
    arc.append([(s*(w+dx),.348+r*sin(a),z0+r*cos(a)) for dx,r in [(-.145,.365),(-.009,.365),(.002,.377),(.004,.388),(-.002,.398)]])
   grid(arc,black)
   tube([row[-1] for row in arc],.009,body)
  solid(s*W*.947,.147,0,.125,.114,axle*2-.71,carbon)
  solid(s*W*.979,.139,0,.092,.035,axle*2-.715,body)
  # Contoured rocker beneath the doors. The upper line fades into each wheel opening.
  scallop=[]
  for j in range(29):
   z=(axle-.402)*(2*j/28-1);w,h,a=shape(z)
   u=sin(pi*j/28);rise=(1-u)**2
   y=.189+(.096 if M in (1,8,9) else .056)*rise
   scallop.append([(s*(w*dx),y+dy,z) for dx,dy in [(.933,-.052),(1.01,-.017),(1.018,0),(1,.019),(.975,.053),(.958,.112)]])
  grid(scallop,body)
  tube([row[2] for row in scallop],.009,carbon)
  # Door cuts, pull handles, side intakes and mirrors.
  for z0 in [[-.89,.733],[-1.005,.448],[-.859,.128,.832],[-.932,.136,1.045],[-.791,.655],[-.722,.841],[-1.022,.106,1.025],[-.829,.797],[-1.024,.407],[-1.023,.092,1.057]][M]:
   line=[]
   for i in range(12):
    z=z0+(.055 if z0<0 else -.105)*(1-i/11)**3;w,h,a=shape(z)
    y=.22+(h-.26)*i/11
    line.append((s*(w*(1.001+.004*sin(i*.235))),y,z))
   tube(line,.0042,black,5)
  for z in [[.515],[.238],[-.071,.617],[-.065,.825],[.466],[.654],[-.09,.789],[.608],[.012],[-.099,.817]][M]:
   w,h,a=shape(z);y=h-.156+.072*a
   solid(s*(w-.004),y,z,.046,.066,.217,black,.59)
   solid(s*(w+.024),y+.006,z,.032,.033,.182,steel if M!=1 else body,.42)
   solid(s*(w+.039),y+.014,z,.006,.006,.137,(12,0x9db4c8))
   solid(s*(w+.046),y+.006,z+.058,.01,.017,.012,black)
  if s>0 and not lite:
   # Recessed fuel flap. Follow the actual sampled skin on both axes.
   cz=axle+[.231,.33,.204,.196,.304,.265,.244,.243,.329,.251][M]
   def panelX(y,z):
    t=(z/L+1)*64;i=int(t)
    def at(row):
     for u,v in zip(row,row[1:]):
      if u[1]<=y<=v[1]:return u[0]+(v[0]-u[0])*(y-u[1])/max(.00001,v[1]-u[1])
     return row[0][0]
    return at(band[i])*(1-t+i)+at(band[i+1])*(t-i)
   cy=shape(cz)[1]-(.196 if M in (3,6) else .138)
   half=.062 if M in (1,4,8) else .079
   q=.48 if M in (3,6,7,9) else .67
   rings=[]
   for r,dx in [(1.035,.0018),(1,.004),(.938,.004),(.918,.006),(.844,.008),(.39,.01),(.002,.011)]:
    row=[]
    for j in range(33):
     a=j*pi/16;y=cy+half*r*sp(sin(a),q);z=cz+.102*r*sp(cos(a),q)-.124*(y-cy)
     row.append((panelX(y,z)+dx,y,z))
    rings.append(row)
   grid(rings[:3],black);grid(rings[2:],body)
   tube([(panelX(cy+j*.005,cz+.078)+.009,cy+j*.005,cz+.078-j*.0006) for j in range(-3,4)],.0028,carbon,5)
  if M not in (6,9):
   # Split shoulder sweeps have a different rise and fall for each model.
   for cz in [-axle,axle]:
    rim=[]
    for j in range(29):
     a=-.085+j*(pi+.17)/28
     peak=[.014,.031,.012,.022,.022,.016,0,.029,.03,0][M]
     rim.append([(s*(shape(cz+r*cos(a))[0]+off),.348+r*sin(a),cz+r*cos(a)) for r,off in [(.379,-.012),(.384,peak),(.403,peak*.63),(.428,-.017)]])
    grid(rim,body)
   if M in (0,2,3,5,7):
    edge=[]
    for j in range(27):
     z=-1.66+3.32*j/26;w,h,a=shape(z)
     y=h-.184+[.039,0,.02,.055,0,.027,0,.047,0,0][M]*a+.017*z
     edge.append([(s*(w+dx),y+dy,z) for dx,dy in [(-.027,-.08),(.001,-.011),(.003,0),(-.019,.027)]])
    grid(edge,body)
  tube([(s*shape(z)[0],shape(z)[1]-.092,z) for z in [-.82,-.54,0,.39,.71]],.004,steel)
  if V==11:
   for j in [-1,1]:
    solid(s*.904,.337,j*.87,.046,.047,.163,black)
   tube([(s*.951,.325,-1.071),(s*.956,.31,0),(s*.946,.325,1.052)],.022,steel)
  if V==12:
   z=-.869
   for j in range(5):
    w=shape(z+j*.036)[0]
    tube([(s*w,.47+j*.03,z+j*.036),(s*(w+.011),.742,z+j*.036)],.018,black)
   tube([(s*.963,.481,-.932),(s*.943,.748,-.731),(s*.933,.753,-.647)],.012,steel)
  if V==13:
   curve=[]
   for j in range(41):
    a=j*pi/40;z=.321+.774*sin(a)-.34*cos(a);w=shape(z)[0]
    curve.append((s*(w-.10-.09*cos(a)),.672+.462*cos(a),z))
   tube(curve,.031,steel)
   grid([curve,[(s*.923,.609,.87)]*len(curve)],black)
   tube([(s*.981,.169,-.86),(s*.996,.161,.323),(s*.954,.213,.631)],.023,steel)
  if V==14:
   for zc in [-.123,.807]:
    solid(s*(shape(zc)[0]+.008),.799,zc,.021,.023,.171,black,.55)
  if M==1 and V!=13:
   grid([[(s*.988,.305,.64),(s*.999,.669,.86)],[(s*.958,.202,.91),(s*1.003,.732,1.12)]],black)
   tube([(s*.977,.259,.632),(s*1.005,.576,.892),(s*.995,.682,1.09)],.017,body)
  if M==6:
   # Flared body-colour lips with a chamfered edge and black arch liners.
   for cz in [-axle,axle]:
    rolled=[]
    for j in range(37):
     a=-.14+j*(pi+.28)/36
     ring=[]
     for r,off in [(.374,-.014),(.381,.022),(.393,.032),(.419,.02),(.452,-.014)]:
      z=cz+r*cos(a)
      ring.append((s*(shape(z)[0]+off),.348+r*sin(a),z))
     rolled.append(ring)
    grid(rolled,body)
    tube([p[1] for p in rolled],.009,black)
   # Slight chamfer around the lamp rather than a lens sitting on a flat panel.
   grid([[(s*x,y,z) for x,z in [(.73,L+.065),(.82,L+.036),(.86,L-.031),(.885,L-.158),(.905,L-.266)]] for y in [.807,.883,.952]],(13,0x470c17))
   # Pressed upper character line follows the window sill into the rear corner.
   crease=[]
   for j in range(44):
    z=-1.81+3.62*j/43;w,h,a=shape(z)
    y=h-.174+.035*a
    crease.append([(s*(w+off),y+dy,z) for off,dy in [(-.022,-.078),(.004,-.019),(.007,0),(-.004,.014),(-.019,.029)]])
   grid(crease,body)
   tube([(s*.929,.546,-1.018),(s*.943,.542,.277),(s*.956,.53,1.032)],.033,body)
   tube([(s*.954,.579,-1.018),(s*.952,.571,.213),(s*.963,.561,1.02)],.008,steel)
   solid(s*.942,.286,.021,.041,.08,1.946,black)
   solid(s*.754,.476,L+.034,.135,.034,.054,darkred)
   for j in range(6):
    z=-1.68+j*.061;w,h,a=shape(z)
    solid(s*.382,h+.027,z,.275,.024,.047,black)
  if M==7:
   solid(s*.93,.145,0,.118,.079,2.113,black)
   for j in range(3):solid(s*.975,.31+j*.079,-1.046,.025,.037,.18,carbon)
  if M==8:
   grid([[(s*.928,.764,.149),(s*.934,.833,.136)],[(s*.981,.548,.722),(s*.974,.813,.829)],[(s*.958,.355,.579),(s*.976,.582,.987)]],black)
   tube([(s*.923,.818,.092),(s*.946,.764,.442),(s*.977,.649,.816),(s*.981,.566,.962),(s*.965,.388,.677)],.028,carbon)
   tube([(s*.907,.255,-.935),(s*.94,.266,.059),(s*.958,.379,.668)],.023,body)
   for j in range(6):solid(s*.499,.947,1.48+j*.074,.266,.025,.052,carbon)
  if M==9:
   # Projecting body-color arch extensions follow each tire, with inset dark liners.
   for cz in (-axle,axle):
    flare=[]
    for t in range(37):
     a=-.11+t*(pi+.22)/36
     z=cz+.416*cos(a);w=shape(z)[0]
     flare.append([(s*(w+x),.35+r*sin(a),cz+r*cos(a)) for x,r in [(-.021,.38),(.026,.382),(.033,.396),(.018,.432),(-.011,.451)]])
    grid(flare,body)
    tube([v[0] for v in flare],.015,black)
   solid(s*.981,.18,0,.079,.115,2.27,carbon,.55)
   tube([(s*(shape(z)[0]+.002),.659+.051*cos(z*2),z) for z in [-1,-.86,-.69,-.54,-.21,.1,.36,.57,.75,.99]],.012,body)
   solid(s*.961,.606,-1.988,.028,.126,.032,(12,0xf68638))
  mz=zs[0]+.301;mh=shape(mz)[1]+.082
  tube([(s*.792,mh-.089,mz),(s*.938,mh-.019,mz+.04),(s*1.018,mh,mz+.041)],.023,black)
  solid(s*1.029,mh+.035,mz,.235,.114,.178,body,.67)
  solid(s*1.029,mh+.027,mz+.067,.208,.089,.064,black,.6)
  solid(s*1.029,mh+.029,mz+.086,.179,.074,.039,steel,.68)
  tube([(s*1.129,mh+.02,mz+.035),(s*1.143,mh+.03,mz-.03),(s*1.105,mh+.035,mz-.073)],.006,lamp)
 solid(0,.162,0,W*1.68,.073,L*1.95,black)
 # Glazed canopy and separate A, B and C pillars.

 def cabin(z):
  front=(z-zs[0])/(zs[1]-zs[0]);back=(zs[3]-z)/(zs[3]-zs[2])
  t=max(0,min(1,front,back));w,h,a=shape(z)
  center=(zs[1]+zs[2])*.5
  crown=max(0,1-((z-center)/(zs[2]-zs[1]+.29))**2)
  apex=H-.084+(.033 if M in (3,6) else .058)*crown
  roof=h+.002+(apex-h)*(1-(1-t)**(1.42 if M in (3,5,6) else 1.62))
  if M not in (4,6):
   # Shape the glasshouse separately from the hood and trunk surface.
   curve=1-(1-t)**([1.30,1.24,1.38,1.32,1.4,1.20,1.38,1.25,1.19,1.33][M] if front<back else [1.24,1.26,1.31,1.48,1.43,1.16,1.35,1.22,1.18,1.27][M])
   roof=h+.002+(apex-h-.031*((z-center)/(zs[2]-zs[1]+.18))**2)*curve
  if M==6:
   crown=H-.054-.033*((z-.53)/1.14)**2
   curve=1-(1-t)**(1.29 if front<back else 1.38)
   roof=h+.002+(crown-h)*curve
  if V==10:
   roof=h+(apex-h)*(1-(1-t)**(1.44 if front<back else 1.33))-.061*t*(1-t) if front<back else h+(apex-h)*(1-(1-t)**1.17)
  if V==11:roof=h+(1.394-h)*(1-(1-t)**1.32)
  if V==12:roof=h+(apex-h)*(1-(1-t)**1.21)
  taper=.037*min(1,abs((z-center)/(zs[-1]-zs[0]))*2)**2
  return .886*w,.886*w-t*([.134,.167,.119,.077,.11,.109,.117,.141,.171,.137][M]+taper),h,roof
 for s in [-1,1]:
  for k in range(3):
   patch=[];edge=[]
   for j in range(23):
    z=zs[k]+(zs[k+1]-zs[k])*j/22
    w,w2,h,y=cabin(z)
    patch.append([(s*w2*f,y+(.059+.013*sin(pi*j/22))*(1-f*f)-.021*f**8,z+.093*(1-f*f)*(k-1)*sin(pi*j/22)) for f in [0,.2,.39,.56,.71,.83,.91,.97,1]])
    edge.append((s*w2,y-.021,z))
   if M!=4 or k==0:
    grid(patch,body if k==1 else glass)
    tube(edge,.029,body,9)
    if k!=1:
     tube([(x-s*.03,y,z) for x,y,z in edge],.014,black,6)
     tube(patch[-1 if k==0 else 0],.015,black,6)
    if k!=1:tube(patch[0 if k==0 else -1],.022,black)
   if k==2 and M not in [3,4,6]:
    for row in patch[3:19:3]:tube(row,.0024,carbon,4)
   if k==2 and M==5:
    for row in patch[3:19:3]:tube([(x,y+.022,z) for x,y,z in row],.023,black,5)
   if k==1 and M in [3,6]:
    tube([(x,y+.047,z) for x,y,z in edge],.024,steel)
    for p in [edge[2],edge[-3]]:tube([p,(p[0],p[1]+.07,p[2])],.024,black)
   if k==1 and M==4:
    tube(patch[0],.028,black)
    tube([(s*.183,.809,.41),(s*.245,1.091,.41),(s*.34,1.17,.41),(s*.51,1.147,.41),(s*.577,.819,.41)],.038,steel)
  window=[];border=[]
  for j in range(65):
   z=zs[0]+(zs[-1]-zs[0])*j/64
   w,w2,h,y=cabin(z)
   window.append([(s*(w*(1-u)+w2*u+.028*sin(pi*u)),h+(y-h-.021)*u,z) for u in [0,.13,.27,.42,.58,.75,.9,1]])
  # Sweep the upper rear quarter forward, retaining a continuous gasket.
  sweep=[.24,.22,.19,.091,.0,.18,.09,.226,.255,.183][M]
  for i in range(33,64):
   for n,(x,y,z) in enumerate(window[i]):
    u=n/7
    dest=z-sweep*sin(pi*(i-33)/31)*u
    w,w2,h,top=cabin(dest)
    window[i][n]=(s*(w*(1-u)+w2*u+.028*sin(pi*u)),h+(top-h-.021)*u,dest)
  if M!=4:
   start=53 if M in (0,1,5,7,8) else 55
   grid(window[:start+1],glass)
   if start<55:grid(window[start:56],body)
   tube([a[-1] for a in window[:56]],.019,black,6)
   tube(window[start],.029,body,7)
  tube([a[0] for a in window],.022,black);tube([(x+s*.019,y+.009,z) for x,y,z in [a[0] for a in window]],.005,steel)
  if M!=4:tube([a[-1] for a in window],.022,body)
  post=round(64*([.73,.448,.128,.136,.655,.841,.106,.797,.407,.092][M]-zs[0])/(zs[-1]-zs[0]))
  for j in ([] if M==4 else [2,post,start]):
   tube(window[j],.025 if j<50 else .031,black if j==post else body)
  if M!=4:grid(window[55:],body)
  if M==6:
   # Solid sail panel slanted forwards above the wheel rather than a vertical post.
   sail=[]
   for f in [0,.13,.38,.69,1]:
    edge=[]
    for t in [0,.23,.5,.75,1]:
     z=(1-f)*(1.97-.405*t)+f*2.16
     w,v,h,y=cabin(z)
     edge.append((s*(w+(v-w)*t+.044*sin(pi*t)+.009),h+t*(y-h),z))
    sail.append(edge)
   grid(sail,body)
   tube(sail[0],.014,black)
  if M in [2,3,6,9]:tube(window[round(64*([0,0,.832,1.045,0,0,1.025,0,0,1.057][M]-zs[0])/(zs[-1]-zs[0]))],.037,black)
  for z in [-.38,.54]:
   if zs[1]<z<zs[2]:
    a,b,h,y=cabin(z);tube([(s*b*f,y+.047*(1-f*f),z) for f in [0,.25,.5,.75,1]],.005,black)
 # Cabin hardware lives inside a cut opening below the beltline.
 dy=shape(-.55)[1]-.046
 solid(0,.269,0,1.65,.112,1.945,black)
 solid(0,dy-.063,-.704,1.58,.172,.481,carbon,.44)
 solid(0,dy-.012,-.513,1.52,.027,.023,steel)
 solid(0,.514,0,.253,.373,.982,black)
 solid(0,.654,-.056,.183,.052,.244,steel)
 solid(0,.707,-.056,.067,.112,.071,black)
 solid(0,dy+.047,-.539,.292,.181,.043,black)
 solid(0,dy+.047,-.514,.263,.149,.007,(12,0x28445e))
 for j in range(3):solid(-.034,dy+.083-j*.033,-.507,.15-j*.022,.008,.008,(12,0xa6d2e7),.21,6)
 for j in [-1,1]:
  sy=H-.219
  x=j*.388
  solid(x,dy-.268,.124,.553,.184,.564,black,.61)
  solid(x,sy-.164,.344,.493,.616,.179,(13,0xc1c3be if M==6 else 0x482b23 if M==8 else 0x48505b),.51)
  solid(x,sy+.042,.381,.271,.235,.153,(13,0x39414b),.53)
  solid(x,sy+.04,.456,.112,.023,.022,carbon)
  for side in [-1,1]:
   solid(x+side*.205,sy-.176,.273,.103,.437,.191,carbon,.65)
   tube([(x+side*.143,sy-.29,.235),(x+side*.143,sy-.035,.235),(x+side*.103,sy+.01,.235)],.007,carbon)
   solid(x+side*.061,sy-.023,.444,.069,.043,.025,black,.58)
  solid(j*.763,dy-.206,0,.068,.336,1.44,carbon)
  solid(j*.729,dy-.106,-.146,.021,.021,.195,steel)
 if M not in [1,4,8]:
  solid(0,.642,.967,1.479,.425,.251,carbon)
  for side in [-1,1]:solid(side*.417,shape(.913)[1]-.027,1.014,.269,.195,.159,carbon,.56)
 if M==4:solid(0,.712,.596,1.56,.263,.319,body)
 solid(-.393,dy+.013,-.528,.464,.149,.273,black,.62)
 tube([(-.393+.171*cos(i*pi/20),dy+.167*sin(i*pi/20),-.312-.023*sin(i*pi/20)) for i in range(41)],.019,black,8)
 for j in [-1,1]:tube([(-.393,dy,-.341),(-.393+j*.153,dy+.022,-.311)],.023,steel)
 solid(-.393,dy,-.317,.147,.103,.109,black,.63)
 if M!=4:
  tube([(0,H-.025,zs[1]),(0,H-.139,zs[1]+.061)],.014,black)
  solid(0,H-.142,zs[1]+.066,.231,.076,.044,black)
  solid(0,H-.142,zs[1]+.091,.211,.066,.012,steel)
 if M==7:
  solid(0,.911,-1.546,.651,.109,.827,carbon,.54)
  for j in range(6):solid(0,.953,-1.767+j*.063,.429,.033,.048,black)
 if M==8:
  solid(0,.813,.932,1.327,.19,.802,black)
  for i in [-1,1]:
   solid(i*.215,.93,1.017,.273,.131,.646,(13,0x80342e))
   for j in range(5):solid(i*.217,1.003,.79+j*.084,.256,.027,.037,steel)
  solid(0,.723,-.074,.235,.24,.662,carbon)
 if M==5:
  solid(0,.886,-1.563,.63,.156,.945,body,.45)
  solid(0,.917,-2.017,.561,.054,.087,black)
 # Wraparound bumpers, lower trim and diffuser.
 for side in [-1,1]:
  w,top,a=shape(L*side)
  band=[]
  for j in range(65):
   f=j/32-1;z=side*(L+.026*(1-f*f))
   band.append([(f*w*mul,y,z+side*off) for mul,y,off in [(.9,.136,-.057),(.982,.164,-.021),(1,.265,.005),(1.008,.42,.016),(1.004,.52,.015),(1,top-.095,.005),(.97,top-.026,0),(.92,top+.003,-.011),(.81,top+.016,-.095)]])
  grid(band,body)
  solid(0,.134,side*(L-.039),w*2.045,.092,.31,black)
  solid(0,.152,side*(L+.028),w*2.017,.021,.22,steel)
  for s in [-1,1]:
   solid(s*w*.823,.294,side*(L+.028),.247,.181,.099,black,.48)
   for j in range(3):solid(s*w*.816,.237+j*.053,side*(L+.084),.205,.019,.028,carbon)
 # Front lamps, vents and bonnet lines.
 solid(0,.319,-L-.066,1.095,.301,.106,black,.44)
 for j in range(7):solid(0,.206+.034*j,-L-.126,.978-.016*j,.012,.022,carbon)
 for s in [-1,1]:
  y=[.556,.406,.57,.718,.489,.557,.827,.61,.47,.621][M]
  if V not in [8,12]:
   x0,yy,rx,ry,offset,tilt=[
    (.527,y,.261,.086,.099,0),(.527,y,.261,.08,.097,.035),(.527,y,.268,.083,.098,.035),
    (.527,y,.263,.087,.111,.01),(.527,y,.268,.092,.089,0),(.527,y,.268,.094,.103,0),
    (.667,y,.181,.078,.104,0),(.581,y,.242,.06,.097,.05),(.66,y,.1,.1,.1,0),(.643,y,.237,.087,.113,.085),
    (.618,.637,.131,.124,-.088,0),(.616,.679,.219,.062,.098,.04),(.67,y,.2,.1,.1,0),
    (.565,.522,.244,.052,.114,.015),(.626,.566,.196,.049,.088,.12),(.6,.91,.1,.1,.1,0)][V]
   shell=[]
   for f in [.001,.24,.46,.69,.85,.96,1]:
    band=[]
    for j in range(32):
     a=j*pi/16;q=1 if V==10 else .48
     dx=rx*f*sp(cos(a),q);dy=ry*f*sp(sin(a),q)
     depth=(.128 if V==10 else .024)*(1-f*f)
     band.append((s*(x0+dx),yy+dy+dx*tilt,-L-offset-depth+(dy*.91 if V==10 else 0)))
    shell.append(band)
   grid(shell,lens,True)
   tube(shell[-1]+[shell[-1][0]],.005,steel,5)
  if V<10 and M not in [6,7,8,9]:solid(.527*s,y,-L-.012,.534,.177,.109,black,.33,20,s*.035)
  if M==6:
   solid(s*.667,y,-L-.022,.372,.157,.125,black,.36)
   tube([(s*x,y+z,-L-.09) for x,z in [(.502,-.034),(.731,-.034),(.803,.019),(.8,.046),(.562,.044)]],.01,lamp)
   solid(s*.696,y,-L-.081,.077,.052,.024,lamp,.66)
   solid(s*.166,.581,-L-.05,.272,.042,.044,black)
  if M==7:
   solid(s*.581,y,-L-.013,.493,.119,.108,black,.31,20,.055*s)
   tube([(s*x,y+z,-L-.077) for x,z in [(.381,-.017),(.677,-.016),(.768,.035)]],.011,lamp)
   solid(s*.647,y+.014,-L-.071,.077,.049,.023,lamp,.6)
   solid(s*.752,.307,-L-.066,.247,.32,.139,black,.44)
   for j in range(4):solid(s*.753,.218+.052*j,-L-.145,.201,.015,.022,carbon)
  if M==8:
   row=[]
   for j in range(12):
    f=j/11;z=-L+.872*f;w,h,a=shape(z)
    row.append([(s*(w*(.503+.26*f)),h+.053*a+.042,z),(s*(w*(.86+.07*f)),h+.047*a+.027,z)])
   grid([[(x,y+.018,z) for x,y,z in pair] for pair in row],lens)
   grid(row,black);tube([v[0] for v in row],.012,lamp)
   tube([row[1][0],row[3][1],row[9][1]],.013,lamp)
   solid(s*.697,.332,-L-.02,.31,.275,.133,black,.52)
   for j in range(4):solid(s*.678,.233+j*.049,-L-.089,.265,.022,.029,carbon)
  if M==9:
   solid(s*.643,y,-L-.032,.482,.174,.121,black,.41,20,s*.088)
   tube([(s*x,y+dy,-L-.097) for x,dy in [(.436,.035),(.664,.047),(.842,.083),(.839,-.002),(.78,-.033),(.516,-.046)]],.012,lamp,8)
   solid(s*.708,y+.012,-L-.099,.096,.085,.041,steel,.9)
   solid(s*.708,y+.012,-L-.123,.061,.055,.018,lamp,.88)
   solid(s*.746,.317,-L-.053,.289,.299,.16,black,.38)
   for j in range(5):solid(s*.744,.228+.044*j,-L-.137,.218,.012,.025,carbon)
   tube([(s*.49,.499,-L-.089),(s*.591,.437,-L-.143),(s*.566,.217,-L-.17)],.029,body)
   for j in range(6):
    z=-1.824+j*.062
    solid(s*.49,shape(z)[1]+.026,z,.224,.026,.051,black,.35)
  if V==13:
   solid(s*.565,.522,-L-.034,.497,.104,.124,black,.47)
   for j in range(4):
    solid(s*(.384+.117*j),.521+j*.006,-L-.098,.089,.032,.027,lamp,.33)
   solid(s*.616,.31,-L-.058,.465,.211,.126,black,.5)
   for j in range(3):solid(s*.594,.255+j*.051,-L-.127,.366,.016,.018,carbon)
  elif V==14:
   solid(s*.626,.561,-L-.027,.401,.086,.096,black,.35)
   tube([(s*.452,.57,-L-.08),(s*.711,.596,-L-.081),(s*.803,.633,-L-.045)],.008,lamp)
   solid(s*.62,.568,-L-.079,.127,.021,.019,lamp)
   solid(s*.683,.301,-L-.044,.237,.089,.076,black)
  elif V==10:
   # Canted oval projector pods flow up into the fender crowns.
   cx=.618*s
   for r,mat in [(.139,body),(.128,black),(.11,lamp),(.098,steel)]:
    tube([(cx+s*r*cos(j*pi/16),.635+.92*r*sin(j*pi/16),-L+.088+.128*sin(j*pi/16)*r/.139) for j in range(33)],.011,mat)
   solid(cx,.636,-L+.084,.237,.215,.187,black,.82)
   for q in [-1,1]:
    for u in [-1,1]:solid(cx+q*.039,.64+u*.041,-L-.01+u*.026,.039,.032,.038,lamp,.74)
   solid(s*.655,.297,-L-.048,.307,.181,.136,black,.61)
  elif V==11:
   solid(s*.616,.679,-L-.024,.447,.119,.096,black,.42)
   for j in range(6):
    tube([(s*(.52+.048*j),.672,-L-.086),(s*(.55+.048*j),.709,-L-.087)],.009,lamp)
   tube([(s*.416,.674,-L-.083),(s*.453,.644,-L-.084),(s*.788,.657,-L-.079)],.008,lamp)
   solid(s*.722,.336,-L-.064,.283,.253,.125,carbon,.28)
  elif V==12:
   housing=[]
   for j in range(11):
    t=j/10;z=-L+.026+.64*t;w,h,a=shape(z)
    housing.append([(s*(.48+.24*t),h+.052*a+.025,z),(s*(.803+.042*t),h+.067*a+.028,z)])
   grid([[(x,y+.021,z) for x,y,z in pair] for pair in housing],lens)
   grid(housing,black);tube([q[0] for q in housing],.014,lamp);tube(housing[1],.012,lamp)
   for j in range(3):
    z=-L+.19+j*.081
    solid(s*(.647+.029*j),shape(z)[1]+.051,z,.094,.054,.065,steel,.68)
   solid(s*.697,.302,-L-.072,.23,.152,.137,black,.46)
   tube([(s*.619,.304,-L-.146),(s*.788,.304,-L-.14)],.012,lamp)
  elif M in [4,5]:
   for x in [.415,.638]:
    for r,mat in [(.077,steel),(.061,lamp)]:
     tube([(s*x+r*cos(i*pi/10),y+r*sin(i*pi/10),-L-.073) for i in range(21)],.009,mat,7)
    solid(s*x,y,-L-.069,.077,.077,.034,lamp,.86)
  elif M==3:
   tube([(s*x,y+dy,-L-.081) for x,dy in [(.316,.027),(.752,.053),(.757,-.055),(.685,-.055)]],.011,lamp)
   for x in [.452,.553,.654]:solid(s*x,y-.011,-L-.068,.064,.042,.022,lamp,.41)
  elif M==2:
   for x in [.385,.594]:
    tube([(s*(x+dx),y+dy,-L-.078) for dx,dy in [(-.082,.016),(-.035,-.036),(.068,-.036),(.105,.021)]],.009,lamp)
    solid(s*x,y+.012,-L-.07,.063,.036,.027,lamp,.68)
  elif M==1:
   for j in range(5):
    x=.383+.077*j
    tube([(s*x,y-.042,-L-.079),(s*(x+.056),y+.038,-L-.077)],.011,lamp)
  elif M not in [6,7,8,9]:
   for i in [-1,1]:
    tube([(s*(.311+j*.041),y+i*.026+.001*j+.017*(j/10)**4,-L-.074+.006*(j/10)**2) for j in range(11)],.009,lamp)
   for x in [.449,.602]:
    solid(s*x,y,-L-.069,.051,.036,.021,lamp,.86)
  line=[]
  for i in range(18):
   z=-L+.127+i*.062;w,h,a=shape(z)
   line.append((s*w*(.52+i*.013),h+.015+.034*a,z))
  tube(line,.006,black,4)
  if M==1:
   for j in range(6):solid(.726*s,.754+j*.004,-1.459+j*.061,.184,.022,.045,black)
 if M==3:
  solid(0,.581,-L-.037,.915,.476,.094,black,.54)
  for j in range(-4,5):solid(.083*j,.576,-L-.099,.032,.404-.004*j*j,.033,steel,.59)
 if V==11:
  solid(0,.461,-L-.049,1.088,.476,.144,black,.45)
  for j in range(-6,7):
   for q in range(4):
    x=j*.073;y=.319+q*.082
    tube([(x-.036,y,-L-.126),(x,y+.033,-L-.126),(x+.036,y,-L-.126)],.006,carbon)
  for x in [-.603,.603]:tube([(x,.191,-L-.116),(x*.81,.668,-L-.115)],.012,steel)
  for side in [-1,1]:tube([(side*.559,1.454,z) for z in [-.21,.34,.92,1.21,1.494]],.015,steel)
 if V==12:
  solid(0,.436,-L-.047,1.064,.505,.144,black,.29)
  solid(0,.437,-L-.132,1.079,.12,.07,carbon)
  for side in [-1,1]:
   tube([(side*.481,.217,-L-.132),(side*.432,.477,-L-.149),(side*.514,.687,-L-.118)],.016,steel)
   solid(side*.268,.864,-1.639,.163,.047,.273,black,.48)
 if V==13:
  solid(0,.393,-L-.082,.438,.488,.147,black,.52)
  tube([(.218,.181,-L-.16),(.223,.391,-L-.16)]+[(.223*cos(a*pi/28),.391+.238*sin(a*pi/28),-L-.164) for a in range(29)]+[(-.218,.181,-L-.16)],.014,steel)
  for j in [-1,1]:
   solid(.202*j,.968,1.434,.334,.114,.716,black)
   for k in range(6):solid(j*.194,1.031,1.212+.074*k,.296,.025,.031,steel)
 if V==14:
  solid(0,.44,-L-.098,1.07,.296,.114,body,.48)
  solid(0,.279,-L-.131,1.103,.121,.121,black,.44)
 if M==2 and V not in (11,14):
  for sign in (-1,1):
   solid(sign*.147,.543,-L-.049,.263,.19,.091,black,.45)
   for j in range(-2,3):solid(sign*(.147+.044*j),.54,-L-.097,.013,.16,.016,steel,.5)
 if M==6:
  for j in range(-3,4):
   solid(j*.128,.825,-L-.049,.12,.206,.07,steel,.44)
   solid(j*.128,.825,-L-.066,.096,.182,.061,black,.35)
   for p in [-1,0,1]:solid(j*.128+p*.025,.825,-L-.1,.005,.146,.01,carbon)
  solid(0,.376,-L-.037,1.215,.27,.158,black,.44)
  solid(0,.526,-L-.039,1.244,.066,.123,body)
  solid(0,.598,-L-.047,1.29,.074,.086,black)
  for s in (-1,1):
   solid(s*.735,.373,-L-.071,.296,.306,.17,black,.53)
   for j in range(4):solid(s*.733,.279+.061*j,-L-.155,.211,.015,.018,carbon)
   tube([(s*.546,.539,-L-.102),(s*.627,.499,-L-.12),(s*.67,.216,-L-.158)],.029,body)
   tube([(s*.485,.699,-L-.083),(s*.699,.692,-L-.067),(s*.83,.697,-L-.04),(s*.849,.777,-L-.042)],.018,body)
   solid(s*.641,.831,-L-.086,.095,.09,.043,steel,.91)
   solid(s*.641,.831,-L-.111,.056,.056,.014,lamp,.88)
   for j in range(3):
    tube([(s*(.534+j*.035),.798,-L-.094),(s*(.54+j*.035),.837,-L-.098)],.006,steel)
  solid(0,.178,-L-.09,1.691,.072,.123,carbon,.36)
  tube([(-.736,.317,L+.067),(-.65,.388,L+.067),(.65,.388,L+.067),(.736,.317,L+.067)],.022,carbon)
  tube([(-.43,1.257,2.181),(.23,1.231,2.205),(.305,1.217,2.222)],.014,black)
  solid(0,1.145,2.37,.277,.044,.045,steel)
 if M==7:
  solid(0,.343,-L-.061,1.102,.422,.156,black,.31)
  for j in range(8):solid(0,.174+j*.047,-L-.145,.982,.009,.017,carbon)
  solid(0,.617,-L-.039,.813,.106,.081,black,.29)
  solid(0,.133,-L-.092,1.789,.042,.263,carbon)
 if M==8:
  solid(0,.284,-L-.069,.945,.256,.117,black,.39)
  for j in range(-5,6):solid(j*.077,.29,-L-.131,.011,.124,.018,carbon)
 if M==9:
  solid(0,.625,-L-.057,.965,.182,.123,black,.34)
  solid(0,.323,-L-.094,1.149,.313,.094,black,.39)
  for j in range(-9,10):
   solid(j*.046,.622,-L-.121,.01,.144,.012,carbon)
   solid(j*.052,.336,-L-.146,.013,.258,.012,carbon)
  for j in range(6):solid(0,.213+.042*j,-L-.145,1.04,.01,.017,carbon)
  solid(0,.141,-L-.101,1.822,.043,.252,carbon)
  solid(0,.926,-1.641,.778,.123,.739,body,.61)
  solid(0,.918,-1.972,.486,.06,.104,black,.52)
  for i in range(4):solid(0,.522-i*.031,L+.056,1.166,.012,.018,carbon)
 # Model-specific rear signatures.
 h=[.746,.658,.781,.917,.644,.718,.917,.763,.673,.785][M]
 if V>=10:h=[.768,.859,.797,.759,.797,.986][V-10]
 solid(0,h,L+.027,1.552,.215,.111,black,.26,32)
 solid(0,h+.114,L+.026,1.536,.022,.122,body,.36)
 solid(0,h-.119,L+.026,1.553,.027,.113,body,.32)
 solid(0,.45,L+.084,.61,.205,.083,black)
 solid(0,.222,L+.063,1.355,.18,.154,black)
 # Tapered, recessed diffuser strakes leave a clear channel below each exhaust.
 outlet=[.59,.249,.561,.568,.34,.583,.598,.537,.544,.647][M]
 if V>=10:outlet=[.289,.573,.561,.244,.56,.56][V-10]
 reach=min(.436,outlet-.142)
 for j in range(-2,3):
  x=reach*j*.5
  edge=[(-.093,.142),(.055,.106),(.149,.133),(.119,.209),(-.092,.204),(-.093,.142)]
  grid([[(x+off,y,L+z) for z,y in edge] for off in [-.011,.011]],carbon)
  for side in [-.011,.011]:
   grid([[(x+side,y,L+z) for z,y in edge],[(x+side,.166,L+.03)]*len(edge)],black)
 tube([(-reach,.133,L+.125),(0,.119,L+.135),(reach,.133,L+.125)],.009,carbon)
 for s in [-1,1]:
  if V==13:
   tube([(s*x,h+y,L+.095) for x,y in [(0,.014),(.33,.012),(.548,.025),(.748,.019),(.837,.01)]],.016,red)
   for j in range(6):solid(s*(.172+.095*j),h-.051,L+.093,.032,.061,.019,carbon)
  elif V==14:
   tube([(s*x,h+y,L+.097) for x,y in [(0,.025),(.301,.025),(.609,.022),(.767,.054),(.661,-.017),(.448,-.024)]],.012,red)
  elif V==10:
   tube([(s*x,h+dy,L+.097) for x,dy in [(0,0),(.42,0),(.682,.018),(.771,.029)]],.014,red)
   for j in range(7):solid(s*(.473+.035*j),h-.035,L+.093,.026,.037,.017,darkred)
   for j in range(7):solid(s*(.048+.063*j),shape(2.014)[1]+.037,2.014,.031,.021,.212,carbon)
  elif V==11:
   tube([(s*x,h+dy,L+.098) for x,dy in [(0,.028),(.758,.028),(.687,-.03),(.479,-.03)]],.011,red)
   for j in range(5):solid(s*(.481+.041*j),h+.003,L+.094,.027,.03,.019,red)
  elif V==12:
   for x,r in [(.376,.077),(.644,.099)]:
    solid(x*s,h,L+.083,r*2.22,r*2.22,.059,(13,0x470b0d),.92,20)
    for rr in [r*.91,r*.669]:
     tube([(x*s+rr*sin(a*pi/16),h+rr*cos(a*pi/16),L+.119) for a in range(33)],.009,red)
    solid(x*s,h,L+.118,r*.84,r*.84,.019,black,.91)
  elif M==0:
   for x,r in [(.436,.081),(.642,.074)]:
    solid(x*s,h,L+.072,r*2.18,r*2.18,.042,(13,0x41040b),.94,24)
    for w in [r*.93,r*.7]:
     tube([(x*s+w*sin(a*pi/16),h+w*cos(a*pi/16),L+.098) for a in range(33)],.009,red,6)
    solid(s*x,h,L+.093,r*.93,r*.93,.017,black,.85)
  elif M==1:
   for offset in [0,.026]:
    tube([(s*x*.865,y-offset,L+.092) for x,y in [(0,h+.059),(.34,h+.059),(.46,h+.058),(.565,h-.046),(.718,h-.044),(.819,h+.055)]],.012,red)
   for j in range(5):solid(.659*s,h+.24,1.39+j*.104,.297,.026,.063,black)
  elif M==6:
   solid(s*.626,h,L+.036,.441,.171,.111,(13,0x590918),.43)
   tube([(s*x,h+y,L+.099) for x,y in [(.443,-.014),(.479,.059),(.79,.058),(.805,-.014),(.466,-.014)]],.014,red)
   solid(s*.622,h-.048,L+.094,.322,.013,.016,steel)
   for j in range(6):
    solid(s*(.505+j*.042),h+.018,L+.094,.029,.031,.009,darkred,.46,8)
   tube([(s*.79,h+.05,L+.09),(s*.84,h+.046,L+.028),(s*.865,h+.044,L-.097),(s*.881,h+.04,L-.224)],.014,darkred)
   solid(s*.739,.479,L+.071,.144,.032,.024,red)
  elif M==7:
   for x in [.425,.659]:
    solid(s*x,h,L+.066,.216,.137,.074,(13,0x370812),.4)
    tube([(s*(x+.085*sp(cos(j*pi/9),.46)),h+.046*sp(sin(j*pi/9),.46),L+.109) for j in range(19)],.009,red)
  elif M==8:
   for x in [.356,.587]:
    tube([(s*(x+dx),h+dy,L+.093) for dx,dy in [(0,-.044),(.147,-.021),(.195,.06),(.051,.049)]],.013,red)
   solid(s*.682,.444,L+.051,.263,.205,.096,black,.42)
  elif M==9:
   solid(s*.417,h,L+.049,.858,.213,.136,black,.28)
   tube([(s*x,h+dy,L+.124) for x,dy in [(0,.077),(.647,.077),(.777,.062),(.806,.041),(.782,-.041),(.72,-.074),(.417,-.074),(.361,-.051),(0,-.051)]],.014,red,8)
   tube([(s*x,h+dy,L+.124) for x,dy in [(.384,-.029),(.454,.035),(.728,.035),(.701,-.033),(.388,-.029)]],.009,darkred)
   solid(s*.637,h-.005,L+.119,.15,.023,.019,steel)
   solid(s*.757,.427,L+.052,.126,.239,.063,black)
   for j in range(5):solid(s*.752,.358+j*.037,L+.091,.093,.013,.014,carbon)
  elif M==3:
   tube([(s*.681,h+.071,L+.092),(s*.681,h-.079,L+.092),(s*.455,h-.079,L+.092)],.016,red)
   tube([(s*.624,h+.071,L+.092),(s*.624,h-.051,L+.092)],.013,red)
  elif M==4:
   for x in [.349,.529,.65]:
    solid(s*x,h,L+.086,.095,.095,.021,red,.79)
  elif M==5:
   for j in range(3):
    solid(s*(.379+j*.122),h,L+.088,.093,.148,.019,darkred,.27)
    solid(s*(.379+j*.122),h,L+.098,.039,.134,.017,red,.27)
  else:
   tube([(s*x*.86,y,L+.093) for x,y in [(.386,h+.051),(.77,h+.051),(.812,h+.02),(.817,h-.066),(.578,h-.066)]],.016,red)
   for i in range(5):solid(s*(.436+i*.053),h-.004,L+.094,.037,.059,.021,darkred,.28,8)
  for j in range(0 if V>=14 else 1 if M==9 else 2):
   x=(outlet+j*.147)*s
   tip=.195 if M==9 else .144
   solid(x,.239,L+.096,tip,tip,.112,black,.86)
   radius=tip*.46
   if not lite:
    grid([[(x+r*sin(j*pi/12),.237+r*cos(j*pi/12),L+z) for j in range(25)] for z,r in [(.079,radius),(.164,radius),(.161,radius-.011)]],steel)
    grid([[(x+r*sin(j*pi/12),.237+r*cos(j*pi/12),L+z) for j in range(25)] for z,r in [(.163,radius-.011),(.114,radius-.012)]],black)
   for r in ([.091,.083] if M==9 else [.068,.059]):
    tube([(x+r*sin(a*pi/10),.237+r*cos(a*pi/10),L+.158) for a in range(21)],.006,steel)
  solid(.734*s,.409,L+.089,.166,.018,.031,darkred)

 solid(0,.568,L+.097,1.51,.011,.019,carbon)
 # Wrap the front and rear around each car. The same surface map shapes the lamp lenses,
 # ducts and bumper supports before normal generation, keeping panel boundaries attached.
 def smooth(t):
  t=min(max(t,0),1)
  return t*t*(3-2*t)
 def finishPanel(v):
  x,y,z=v;side=1 if z>0 else -1;d=abs(z)
  u=min(1.15,abs(x)/W)
  front=[.265,.345,.229,.215,.277,.174,.267,.261,.359,.255][M]
  rear=[.195,.258,.208,.171,.209,.163,.211,.194,.238,.193][M]
  bend=smooth((d-axle-.367)/(L-axle-.367))
  top=1-smooth((y-1.116)/.36)
  amount=(front if side<0 else rear)*bend*top
  # The central grille is crowned, the outer corners have a faster radius.
  sweep=amount*(.63*u*u+.58*u**6)
  z-=side*(sweep+bend*.057*smooth((.44-y)/.26))
  if d>L-.19:
   z-=side*.037*smooth((d-L+.19)/.24)
  # Shoulder and rocker shaping only between axles, with concave door skins.
  mid=1-smooth((abs(v[2])-.43)/.68)
  weight=mid*smooth((abs(x)-.65)/.21)
  waist=[.044,.061,.036,.029,.05,.037,.031,.061,.068,.049][M]
  scoop=exp(-((y-.397-.048*v[2])/.155)**2)
  ridge=exp(-((y-(.71 if M not in (3,6) else .89))/.091)**2)
  x+=(1 if x>0 else -1)*weight*(.008*ridge-waist*scoop)
  # Roll the outer shoulder down and blend the windscreen header into the roof.
  f=smooth((u-.63)/.34)
  y-=f*bend*.079*smooth((y-.39)/.33)
  y+=.017*sin(min(1,max(0,(abs(v[2])-axle+.48)/.96))*pi)*smooth((u-.57)/.32)*smooth((y-.57)/.29)
  if M!=6:
   cabin=smooth((y-(.86 if M not in (3,9) else 1.04))/.36)
   x*=1-cabin*.036*smooth((abs(x)-.414)/.28)
   y-=.024*cabin*smooth((u-.45)/.34)
   corner=smooth((d-axle-.348)/(L-axle-.348))*smooth((u-.44)/.52)
   z-=side*corner*[.052,.074,.056,.067,.053,.026,0,.048,.065,.042][M]
   x*=1-.052*bend*smooth((.65-y)/.46)
   y+=.015*mid*ridge-.023*corner
  if M==6:
   # Round the D-pillar and draw in the roof above the belt. Keep lamps on the shell.
   upper=smooth((y-1.03)/.61)
   z-=.049*upper*smooth((z-1.46)/.66)
   x*=1-.043*upper*smooth((abs(z-.52)-.62)/.92)
   y-=.046*smooth((u-.46)/.31)*upper
   y-=.025*smooth((-z-1.62)/.74)*smooth((y-.7)/.29)
   x*=1-.035*smooth((d-1.952)/.49)*smooth((.71-y)/.46)
  # Sculpt shoulders over the tyre centres and tuck in the sill and cabin.
  sidewall=smooth((u-.64)/.29)
  arch=exp(-((abs(z)-axle)/.48)**2)
  haunch=arch*sidewall*smooth((y-.51)/.25)
  x*=1+.024*haunch-.023*sidewall*smooth((.4-y)/.28)
  y+=.025*haunch-.022*sidewall*smooth((y-.84)/.32)
  z-=side*.032*smooth((d-L+.45)/.4)*sidewall
  if V==10:
   y+=.074*smooth((abs(x)-.39)/.19)*smooth((y-.48)/.23)*exp(-((z+1.71)/.45)**2)
  if V==11:y+=.023*smooth((y-1.11)/.27)
  if V==13:
   # Lower the nose and widen the sculpted rear shoulders.
   x*=1+.026*exp(-((z-1.38)/.57)**2)*sidewall
   y-=.027*smooth((-z-1.23)/.64)*smooth((y-.45)/.23)
  if V==14:
   y+=.036*smooth((y-.94)/.32)*exp(-((z-.22)/1.03)**2)
   x*=1-.041*smooth((y-.85)/.44)*sidewall
  if V==12:y-=.029*smooth((-z-1.86)/.39)*smooth((y-.46)/.32)
  return x,y,z
 pts=[finishPanel(v) for v in pts]
 if V==15:
  # The pickup uses planar stampings, a peaked greenhouse and an enclosed bed.
  pts=[];faces=[];styles=[]
  L=2.842
  # Closed wheel arch returns and black composite cladding over brushed steel.
  for sign in [-1,1]:
   def panel(path,mat):
    for j in range(1,len(path)-1):
     faces.append((len(pts),len(pts)+1,len(pts)+2))
     pts.extend([(x*sign,y,z) for x,y,z in [path[0],path[j],path[j+1]]]);styles.append(mat)
   stations=[(-L,.328,.94),(-2.385,.325,.99),(-2.282,.629,1.011),(-2.077,.882,1.025),(-1.572,.882,1.042),(-1.365,.627,1.05),(-1.255,.313,1.061),(1.255,.31,1.143),(1.365,.627,1.145),(1.572,.882,1.147),(2.077,.882,1.149),(2.282,.629,1.15),(2.385,.325,1.15),(L,.374,1.15)]
   for a,b in zip(stations,stations[1:]):
    grid([[(sign*x,y,z) for x,y in [(.947,lo),(1.008,lo+.032),(1.036,hi-.044),(.985,hi)]] for z,lo,hi in (a,b)],body)
   for start in [1,7]:
    arch=stations[start:start+6]
    for j in range(5):
     rows=[]
     for z,y,h in arch[j:j+2]:
      side=1 if z>0 else -1
      d=z-side*1.815
      rows.append([(sign*x,y+dy,z+u*d) for x,dy,u in [(.762,-.03,-.076),(1.054,-.03,-.076),(1.092,-.024,-.034),(1.099,.026,.04),(1.062,.086,.136),(1.021,.094,.158)]])
     grid(rows,black)
    for z,y,h in arch[1:-1]:
     solid(sign*1.091,y+.022,z,.012,.024,.026,carbon,.64,8)
   solid(sign*1.021,.276,0,.141,.172,2.554,black,.12)
   solid(sign*1.094,.283,0,.013,.039,2.41,carbon,.18)
   for z in [-.011,1.173]:
    solid(sign*1.037,.966,z,.022,.033,.174,black,.28)
   for z in [-1.118,.207,1.233]:
    tube([(sign*1.021,.37,z),(sign*1.04,.991,z),(sign*.988,1.097+.03*z,z-.027)],.006,black)
   for z in [-2.635,2.626]:
    solid(sign*.998,.326,z,.132,.236,.531,black,.19)
    solid(sign*1.064,.396,z,.008,.042,.139,(16,0xa4281c) if z>0 else (12,0xfdad4f))
   solid(sign*1.034,.876,2.44,.019,.173,.194,carbon,.2)
   solid(sign*1.045,.876,2.44,.019,.157,.176,body,.2)
   panel([(.986,1.13,1.407),(.832,1.465,1.34),(.832,1.159,L),(.981,1.152,L)],body)
   tube([(sign*.822,1.474,1.323),(sign*.841,1.173,L)],.018,black)
   tube([(sign*.982,1.145,L),(sign*.991,1.14,1.374),(sign*.983,1.06,-1.322)],.013,black)
   panel([(.979,1.06,-1.322),(.819,1.777,-.154),(.959,1.146,1.409),(.987,1.114,.225)],glass)
   panel([(.819,1.777,-.154),(.829,1.459,1.358),(.981,1.149,L),(.963,1.146,1.409)],body)
   panel([(.819,1.777,-.154),(.829,1.459,1.358),(.963,1.146,1.409)],glass)
   panel([(.983,1.06,-1.322),(.97,1.049,-1.852),(.819,1.777,-.154)],body)
   tube([(sign*.991,1.06,-1.32),(sign*.807,1.783,-.154),(sign*.844,1.476,1.363),(sign*.982,1.153,L)],.028,black)
   tube([(sign*.982,1.114,.188),(sign*.822,1.687,.138)],.038,black)
   for z in [.024,1.165]:solid(sign*1.045,.975,z,.023,.021,.207,carbon)
   solid(sign*1.045,1.135,-1.14,.203,.103,.192,black)
   solid(sign*1.011,.236,0,.123,.144,2.69,black)
   solid(sign*.407,.681,.28,.516,.779,.224,carbon,.49)
   solid(sign*.407,1.148,.307,.317,.254,.161,black,.63)
   solid(sign*.416,.885,-.799,.536,.16,.416,carbon)
  for segment,mat in [([(-L,.94,.985),(-1.85,1.049,.969)],body),([(-1.85,1.049,.969),(-.154,1.783,.813)],glass),([(-.154,1.783,.813),(1.326,1.464,.846)],glass),([(1.326,1.464,.846),(L,1.149,.975)],carbon)]:
   grid([[(-w,y,z),(w,y,z)] for z,y,w in segment],mat)
  for j in range(14):
   z=1.362+j*.105
   solid(0,1.459-.202*(z-1.362),z,1.694,.013,.046,black)
  solid(0,.288,0,1.677,.102,5.55,black)
  for side in [-1,1]:
   solid(0,.566,L*side,1.971,.694,.118,body,.14)
   solid(0,.28,L*side,2.004,.213,.216,black,.14)
  solid(0,.912,-L-.02,1.996,.113,.128,black,.18)
  solid(0,.931,-L-.082,1.932,.042,.015,lamp,.18)
  grid([[(x,y,-L-.096-.005*sin((y-.894)*pi/.073)) for y in [.894,.912,.931,.954,.967]] for x in [-.971,-.62,0,.62,.971]],lens)
  solid(0,.292,-L-.063,1.924,.211,.149,carbon,.15)
  solid(0,.383,-L-.137,1.05,.112,.048,black,.21)
  for j in range(-3,4):solid(0,.387+j*.013,-L-.165,1.007,.005,.012,carbon,.12)
  solid(0,.559,-L-.064,1.967,.09,.041,black,.16)
  solid(0,.462,L+.062,1.997,.25,.133,black,.14)
  solid(0,.359,L+.145,1.57,.092,.068,carbon,.19)
  solid(0,1.09,L+.057,1.992,.107,.072,black,.25)
  solid(0,.992,L+.078,1.97,.013,.025,carbon,.27)
  for side in [-1,1]:
   solid(side*.926,.849,L+.084,.076,.291,.028,black,.23)
   solid(side*.926,.863,L+.102,.044,.232,.019,red,.18)
   solid(side*.769,.382,L+.14,.222,.034,.039,red,.15)
   solid(side*.998,.546,-L-.04,.11,.122,.165,black,.24)
  solid(0,1.013,L,1.977,.265,.115,body,.11)
  solid(0,1.109,L+.096,1.936,.041,.027,red,.2)
  solid(0,.451,L+.146,.535,.179,.035,black)
  for side in [-1,1]:solid(side*.787,.551,-L-.105,.324,.045,.068,lamp)
 # Write indexed GPU mesh using Blender's evaluated vertex normals.
 me=bpy.data.meshes.new(name);me.from_pydata([(p[0],-p[2],p[1]) for p in pts],[],faces);me.update()
 obj=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(obj);obj.location.x=(M%3-1)*3.7;obj.location.y=(M//3)*6.2
 for m in slots.values():me.materials.append(m)
 for poly,(k,c) in zip(me.polygons,styles):poly.material_index=list(slots).index(k);poly.use_smooth=True
 me.calc_loop_triangles()
 out=bytearray();style=[None]*len(pts)
 for p,mat in zip(me.polygons,styles):
  for i in p.vertices:style[i]=mat
 for v,(k,c) in zip(me.vertices,style):
  p=v.co;n=v.normal
  out.extend(struct.pack('<3h3b4B',*[round(x*9000) for x in (p.x,p.z,-p.y)],*[round(x*127) for x in (n.x,n.z,-n.y)],c>>16,c>>8&255,c&255,k))
 for tri in sorted(me.loop_triangles,key=lambda t:list(slots)[t.material_index] in (11,27)):out.extend(struct.pack('<3H',*tri.vertices))
 if lite:
  assert all(abs(v.co.x)<1.25 and -.1<v.co.z<2 and abs(v.co.y)<L+.26 for v in me.vertices)
 (base/'drive'/(('traffic%d.bin' if lite else 'shell%d.bin')%V)).write_bytes(struct.pack('<I',len(pts))+out)
 print(name,len(pts),len(me.loop_triangles))
 if lite:
  bpy.data.objects.remove(obj,do_unlink=True)
  bpy.data.meshes.remove(me)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(base/'tools'/'Coachwork.blend'),compress=True)
