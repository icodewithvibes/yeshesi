"""Production surfaces and shared trim tools, in metres. The six launch cars
are kept in coachwork.py. This workshop handles the later road cars only.
"""
from math import sin,cos,pi,sqrt,exp,atan2,hypot
from patterns import cars

paint=(10,0xffffff)
seal=(13,0x090d14)
dark=(13,0x171b22)
black=(13,0x252a30)
carbon=(63,0x272a30)
metal=(25,0x999fa8)
chrome=(25,0xc2c7d1)
graphite=(25,0x48505c)
glass=(11,0x0d1929)
clear=(27,0xccdeff)
led=(12,0xf3fcff)
red=(16,0xff190b)
amber=(12,0xff8124)
reflector=(13,0x8d0d16)
ruby=(16,0x871017)
intake=(85,0x1d2229)
perforated=(86,0x47505d)

def mix(x,y,t):return x+(y-x)*t
def sat(x):return max(0.,min(1.,x))
def ease(x):
    x=sat(x)
    return x*x*(3-2*x)
def gauss(q,m,r):return exp(-((q-m)/r)**2)
def steps(n):return [i/n for i in range(n+1)]
def tween(x,y,t):return tuple(mix(a,b,t) for a,b in zip(x,y))
def samples(a,b,n):return [mix(a,b,t) for t in steps(n)]
def bump(q):return sin(pi*sat(q))
def avg(pts):return tuple(sum(a)/len(a) for a in zip(*pts))
def round_power(x,p):return abs(x)**p*(1 if x>=0 else -1)
def curve(points):
    # Monotone cubic interpolation with continuous derivatives at the stations.
    p=sorted(points)
    slope=[(b[1]-a[1])/(b[0]-a[0]) for a,b in zip(p,p[1:])]
    tangents=[slope[0]]+[2*x*y/(x+y) if x*y>0 else 0 for x,y in zip(slope,slope[1:])]+[slope[-1]]
    def evaluate(q):
        if q<=p[0][0]:return p[0][1]
        for i,((a,x),(b,y)) in enumerate(zip(p,p[1:])):
            if q>b:continue
            t=(q-a)/(b-a)
            return mix(x,y,t*t*(3-2*t))+(b-a)*t*(1-t)*(tangents[i]*(1-t)-tangents[i+1]*t)
        return p[-1][1]
    return evaluate

def outline(pts,rounding=.14,subdiv=3,edge=.094):
    # Radius is relative to each neighbouring edge, keeping the corners crisp.
    verts=[]
    for i,v in enumerate(pts):
        a=tween(v,pts[i-1],rounding)
        c=tween(v,pts[(i+1)%len(pts)],rounding)
        if rounding:
            for t in steps(subdiv)[:-1]:
                verts.append(tween(tween(a,v,t),tween(v,c,t),t))
            verts.append(c)
        else:verts.append(v)
        next=tween(pts[(i+1)%len(pts)],v,rounding)
        n=max(1,round(hypot(next[0]-c[0],next[1]-c[1])/edge))
        for j in range(1,n):verts.append(tween(c,next,j/n))
    return verts

def rect(x,y,w,h):
    return [(x-w/2,y-h/2),(x+w/2,y-h/2),(x+w/2,y+h/2),(x-w/2,y+h/2)]

def oval(x,y,w,h,q=.88,n=28):
    return [(x+w*.5*round_power(cos(j*2*pi/n),q),y+h*.5*round_power(sin(j*2*pi/n),q)) for j in range(n)]

class Skin:
    def __init__(self,i,lite,points,faces,styles,solid,tube):
        self.d=cars[i];self.i=i;self.lite=lite
        self.pts=points;self.faces=faces;self.mats=styles
        self.solid=solid;self.tube=tube
        p=self.d
        self.L,self.W,self.H=p.L,p.W,p.H
        self.axles=((p.f,p.rf,p.tf,p.twf),(p.r,p.rr,p.tr,p.twr))
        self.belt=curve(p.belt)
        self.width=curve(p.section)
        self.cap=[curve(p.front),curve(p.rear)]
        self.big=i in (6,11)
        self.mid=i in (8,13,16,17,18)
        self.four=i in (6,9,11,14)
        self.vents=()
    def count(self,hi,lo):return lo if self.lite else hi
    def panel(self,points,mat=paint):
        n=len(self.pts)
        self.pts.extend(points)
        self.faces.append(tuple(range(n,len(self.pts))))
        self.mats.append(mat)
    def grid(self,rows,mat=paint,loop=False):
        if len(rows)<2:return
        n=len(self.pts);w=len(rows[0])
        for row in rows:
            assert len(row)==w
            self.pts.extend(row)
        for j in range(len(rows)-1):
            start=n+j*w
            for k in range(w if loop else w-1):
                a=start+k;b=start+(k+1)%w
                self.faces.append((a,b,b+w,a+w));self.mats.append(mat)
    def strip(self,vertices,mat,closed=False):
        self.grid(list(zip(*vertices)),mat,closed)
    def trace(self,points,r,mat,n=6):
        # Stable parallel transported ring frame on curved trim and light guides.
        if self.lite and r<.006 and mat[0] not in (12,16):return
        if self.lite:n=4
        from mathutils import Vector
        pts=[Vector(x) for x in points]
        if len(pts)<2:return
        rows=[];axis=None
        for i,v in enumerate(pts):
            a=pts[max(0,i-1)]
            b=pts[min(len(pts)-1,i+1)]
            direction=(b-a).normalized()
            if axis is None or abs(direction.dot(axis))>.96:
                axis=Vector((0,1,0) if abs(direction.y)<.9 else (1,0,0))
            normal=direction.cross(axis).normalized()
            axis=normal.cross(direction).normalized()
            rows.append([v+r*(axis*cos(j*2*pi/n)+normal*sin(j*2*pi/n)) for j in range(n)])
        self.grid(rows,mat,True)
    def stamp(self,project,loop,mat,border=None,lip=.004,rounding=.16,depth=.014):
        # Project both the centre and the rolled return into one curved surface.
        if len(loop)<3:return
        center=avg(loop)
        contour=outline(loop,rounding,self.count(3,1),self.count(.085,.18))
        def inset(point,margin):
            r=hypot(point[0]-center[0],point[1]-center[1])
            return tween(point,center,min(.51,margin/max(.002,r)))
        def ring(margin,push):return [project(*inset(v,margin),push) for v in contour]
        if border:
            self.grid([ring(0,-.003),ring(0,depth*.78),ring(lip,depth)],border,True)
        else:lip=0
        inside=ring(lip,depth+.0007)
        radial=max(1,min(self.count(7,3),round(max(hypot(x-center[0],y-center[1]) for x,y in loop)/self.count(.092,.249))))
        rows=[inside]
        for t in steps(radial)[1:-1]:
            rows.append([project(*tween(inset(v,lip),center,t),depth+.0007) for v in contour])
        self.grid(rows,mat,True)
        start=len(self.pts)
        self.pts.extend(rows[-1])
        end=len(self.pts);self.pts.append(project(*center,depth+.0007))
        for a in range(start,end):
            self.faces.append((a,start if a+1==end else a+1,end));self.mats.append(mat)
    def roll(self,z):
        return self.W*self.width(z)
    def arch(self,q,axle,r):
        return abs(q-axle)/(r+( .057 if self.i==6 else .034 if self.i==9 else .031))
    def opening(self,z):
        for axle,r,_,_ in self.axles:
            a=self.arch(z,axle,r)
            if a<.999999:return r+(r+(.071 if self.i==6 else .035 if self.i==9 else .028))*(1-a**self.d.arch)**(1/self.d.arch)
        return self.d.ground
    def corner(self,t):
        return self.d.fcorner if t<0 else self.d.rcorner
    def endShift(self,t,x,y):
        a=abs(x/self.W)
        return self.cap[int(t>0)](y)+self.corner(t)*(.32*a*a+.25*a**4+.65*a**9)
    def bend(self,z,x,y):
        # The same station map shapes fenders, window corners, seals and lenses.
        a=abs(z)/self.L
        k=ease((a-.79)/.21)
        return z+(-1 if z>0 else 1)*k*self.endShift(z,x,y)
    def shoulder(self,z,y):
        h=self.belt(z)
        u=sat((y-self.d.ground)/(h-self.d.ground))
        wheel=max(gauss(z,a,.516) for a,_,_,_ in self.axles)
        crown=self.d.bow*(.97-.223*wheel)*u**10
        taper=.045*(1-u)**4
        crease=.011*gauss(u,.787,.055)-.013*gauss(u,.59,.19)
        flange=self.d.flare*(1.-wheel)
        sculpt=.023*gauss(u,.26,.172)*gauss(z,0.,1.071)
        if self.i>=16:
            # Undercut the long tail and front canards. Leave a shoulder
            # over the tire but give the diffuser room to wrap around it.
            taper+=.096*ease((z-self.d.r-.303)/.52)*(1.-ease((u-.151)/.731))
            taper+=.037*ease((self.d.f-z-.332)/.623)*(1.-ease((u-.06)/.59))
            sculpt+=.084*gauss(z,.256,.598)*gauss(u,.492,.23)
            if self.i==17:sculpt+=.045*gauss(z,.686,.328)*gauss(u,.58,.18)
        return self.roll(z)-crown-taper+crease-flange-sculpt
    def side(self,s,z,y,offset=0):
        x=self.shoulder(z,y)
        return (s*(x+offset),y,self.bend(z,x,y))
    def topWidth(self,z):return self.shoulder(z,self.belt(z))
    def crownY(self,z,u):
        # Fender peaks and central bonnet volume are independent of the roof.
        a=abs(u)
        f,r=self.d.f,self.d.r
        if self.i==10:
            # The rounded front wings rise continuously into the A-pillars.
            # A dropped centre section leaves each lamp in its own nacelle.
            wing=.088*gauss(z,-1.514,.64)+.042*gauss(z,1.344,.53)
            return self.belt(z)+(1-ease((abs(z)/self.L-.862)/.138))*(
                .023*(1.-a**4)+wing*gauss(a,.763,.203)*(1-a**13))
        feature=[.024,.036,.088,.038,.124,.029,.063,.109,.051,0,.07,.075,.079][self.i-6]
        dome=[.071,.107,.03,.09,.027,.049,.086,.025,.038,0,-.019,-.014,-.014][self.i-6]
        hood=gauss(z,f+.021,.761)
        flares=(gauss(z,f,.535)+.68*gauss(z,r,.548))*feature
        omega=1.-ease((abs(z)/self.L-.87)/.13)
        return self.belt(z)+omega*(dome*hood*(1-ease((a-.28)/.35))+.026*(1-a*a)+flares*bump((a-.47)/.53))
    def top(self,z,u,rise=0):
        x=self.topWidth(z)*u;y=self.crownY(z,u)
        return (x,y+rise,self.bend(z,x,y))
    def face(self,t,x,y,depth=0):
        return (x,y,t*(self.L-self.endShift(t,x,y)+depth))
    def front(self,x,y,d=0):return self.face(-1,x,y,d)
    def rear(self,x,y,d=0):return self.face(1,x,y,d)
    def projectSide(self,s):
        return lambda z,y,d=0:self.side(s,z,y,d)
    def projectTop(self,s):
        return lambda x,z,d=0:self.top(z,x*s/self.topWidth(z),d)
    def body(self):
        d=self.d
        z0,a,peak,c,z1=d.roof
        # Sample the round openings explicitly. A pair of stations on each end
        # provides a vertical return at the sill even on the reduced mesh.
        knots=[-self.L,z0,z1,self.L]
        for axle,r,_,_ in self.axles:
            reach=r+(.057 if self.i==6 else .034 if self.i==9 else .031)
            for v in samples(-pi/2,pi/2,self.count(38,14)):
                knots.append(axle+reach*sin(v))
            for sign in (-1,1):
                knots.extend([axle+sign*(reach+.036),axle+sign*(reach-.00017)])
        for z in samples(-self.L,self.L,self.count(69,22)):
            if all(abs(k-z)>.021 for k in knots):knots.append(z)
        for z in (-self.L+.045,self.L-.045,-self.L+.112,self.L-.112):
            if all(abs(k-z)>.012 for k in knots):knots.append(z)
        knots=sorted(set(knots))
        # Door panels and arch returns form a continuous body instead of a box
        # intersecting a set of wheel cylinders.
        values=[0,.036,.147,.241,.313,.458,.611,.682,.744,.785,.824,.872,.916,.957,.98,.994,1] if not self.lite else [0,.23,.63,.789,.91,.986,1]
        for s in (-1,1):
            lower=[];rows=[]
            for z in knots:
                h=self.belt(z);bottom=self.opening(z)
                row=[self.side(s,z,mix(bottom,h,t)) for t in values]
                rows.append(row)
                x,y,q=row[0]
                lower.append([row[0],(s*(abs(x)-.012),y-.01,q),(s*(abs(x)-.061),y-.009,q),(s*.535,y-.011,q)])
            self.grid(rows);self.grid(lower,seal)
            for axle,r,track,tire in self.axles:
                reach=r+(.057 if self.i==6 else .034 if self.i==9 else .031)
                arc=[z for z in knots if abs(z-axle)<=reach+.0001]
                lip=[]
                for z in arc:
                    y=self.opening(z)
                    ang=atan2(max(0,y-r),z-axle)
                    row=[]
                    thick=.062 if self.i in (6,9) else .026 if self.i in (11,12) else .016
                    for margin,offset in [(0,.0003),(.11,.007),(.74,.008),(1.,.0003)]:
                        q=z+thick*margin*cos(ang)
                        yy=y+thick*margin*sin(ang)
                        row.append(self.side(s,q,yy,offset))
                    lip.append(row)
                self.grid(lip)
                # A black return and deep internal tub isolate the cockpit from the tire.
                self.panel([(s*.55,self.opening(z),z) for z in arc]+[(s*.55,d.ground,axle+reach),(s*.55,d.ground,axle-reach)],dark)
                if not self.lite:
                    self.trace([row[-1] for row in lip],.0032,black if self.i==9 else paint,4)
            # Layered rocker with swept endcaps runs between the two wheel lips.
            lo,hi=d.f+d.rf+.041,d.r-d.rr-.04
            st=[]
            for t in steps(self.count(18,6)):
                z=mix(lo,hi,t)
                rise=.032+.045*t**6+.036*(1-t)**7
                y=d.ground
                st.append([self.side(s,z,y+rise,.001),self.side(s,z,y+.025,.031),
                    self.side(s,z,y,.052),self.side(s,z,y-.019,.041),self.side(s,z,y-.018,-.16)])
            self.grid([r[:3] for r in st],dark if self.i in (7,8,11,12,13) else paint)
            self.grid([r[2:] for r in st],carbon if self.i in (7,8) else seal)
            self.panel(st[0],dark);self.panel(st[-1],dark)
        half=self.count(18,8)
        for lo,hi in [(-self.L,z0),(z1,self.L)]:
            Z=[z for z in knots if lo-.000001<=z<=hi+.000001]
            self.grid([[self.top(z,u) for u in samples(-1,1,2*half)] for z in Z])
        # Body caps match the curved edge of the fender without projecting housings in space.
        for t in (-1,1):
            z=self.L*t;end=[]
            # Carry creases through to the cheap mesh. Without the authored
            # height stations its bumper would close over the number plate and
            # leave lights hovering above a shallow, straight boot lid.
            heights=[mix(d.ground,self.belt(z),v) for v in values]
            stations=[h for h,_ in (d.front if t<0 else d.rear)
                      if heights[0]<h<heights[-1] and min(abs(h-a) for a in heights)>.006]
            for y in sorted(heights+stations):
                halfwidth=self.shoulder(z,y)
                line=[self.face(t,x,y) for x in samples(-halfwidth,halfwidth,2*half)]
                if y in stations:
                    # Extra cap rows must meet the straight side triangles.
                    k=next(k for k,h in enumerate(heights) if h>y)
                    a,b=heights[k-1:k+1]
                    for edge,s in [(0,-1),(-1,1)]:
                        line[edge]=tween(self.side(s,z,a),self.side(s,z,b),(y-a)/(b-a))
                end.append(line)
            self.grid(end)
            self.grid([end[0],[(x*.91,d.ground-.015,z-t*.174) for x,y,z in end[0]],
                       [(x*.57,d.ground-.013,z-t*.421) for x,y,z in end[0]]],dark)
        self.panel([(s*.613,d.ground+.002,j*(self.L-.257)) for s,j in [(-1,-1),(1,-1),(1,1),(-1,1)]],dark)
        self.glazing()
        if not self.lite:self.coachlines()
        self.mirrors()
        self.cabin()
    def roof_profile(self):
        d=self.d;model=self.i
        z0,a,peak,c,z1=d.roof
        first,post,post2,last,inset,drift=d.glass
        # A single continuously curved canopy. Roof and windows meet on exactly
        # the same edge row, including the large rear turn into a liftback.
        hf=self.crownY(z0,0);hr=self.crownY(z1,0)
        low=self.big
        falling=model in (8,10,13,14,16,17,18)
        dropA=.037 if low else .064
        dropC=.035 if low else .111 if falling else .068
        mid=mix(z0,a,.532)
        roof=curve([(z0,hf),(mid,mix(hf,self.H-dropA,.596)),(a,self.H-dropA),
          (peak,self.H),(c,self.H-dropC),(mix(c,z1,.64),mix(self.H-dropC,hr,.642 if low else .706)),(z1,hr)])
        def phase(z):return min(1.,(z-z0)/(a-z0),(z1-z)/(z1-c))
        def arch(z,u):
            shrink=inset*(.076+.92*phase(z))*(.917+.083*gauss(z,peak,.52))
            k=sat(phase(z)*5.7)
            w=self.topWidth(z)-shrink*k
            h=roof(z)-(.031*u*u+.026*u**8)*(.2+.8*phase(z))
            h=max(self.belt(z),h)
            edge=sat(min((z-z0)*5.8,(z1-z)*6.9))
            h=mix(self.crownY(z,u),h,edge)
            x=u*w
            return x,h,self.bend(z,x,h)
        return arch
    def glazing(self):
        d=self.d;model=self.i
        z0,a,peak,c,z1=d.roof
        first,post,post2,last,inset,drift=d.glass
        low=self.big
        arch=self.roof_point=self.roof_profile()
        def section(z,v,s,push=0):
            p=self.side(s,z,self.belt(z))
            q=arch(z,s)
            x,y,depth=tween(p,q,v)
            camber=bump(v)*sat((q[1]-p[1])/.341)
            return x+s*(.016*camber+push),y,depth
        self.side_window=section
        # Outer steel gutters, black frit and inset glass have separate normals.
        zs=sorted(set(samples(z0,a,self.count(18,7))+samples(a,c,self.count(27,9))+samples(c,z1,self.count(19,8))+[first,last,post,post2,peak]))
        for lo,hi,surface in ((z0,a,glass),(a,c,glass if model in (6,11,14) else paint),(c,z1,glass)):
            rim=.925 if lo==z0 else .849 if lo==a else .785 if low else .768
            if self.mid and lo==c:rim=.597
            if model==13 and lo==c:rim=.621
            if model==14:rim=.924
            zf=[z for z in zs if lo<=z<=hi]
            cols=samples(-rim,rim,self.count(24,10))
            for s in (-1,1):
                self.grid([[arch(z,s*t) for t in samples(rim+.023,1,4)] for z in zf],paint)
                self.grid([[arch(z,s*t) for t in [rim,rim+.023]] for z in zf],seal if surface==glass else paint)
                if not self.lite:self.trace([arch(z,s*(rim+.017)) for z in zf],.005,seal if surface==glass else paint,5)
            if surface==glass:
                pad=min(.041,(hi-lo)*.037)
                data=[lo+pad]+[z for z in zf if lo+pad<z<hi-pad]+[hi-pad]
                self.grid([[arch(z,u) for u in cols] for z in data],surface)
                for za,zb in [(lo,lo+pad),(hi-pad,hi)]:
                    self.grid([[arch(z,u) for u in cols] for z in [za,zb]],seal)
            else:self.grid([[arch(z,u) for u in cols] for z in zf],surface)
        # The rising sill and exit angle of the quarter light are vehicle features.
        for s in (-1,1):
            def frame(z):
                y=arch(z,1)[1];height=max(.001,y-self.belt(z))
                q=sat((z-first)/(last-first))
                front=1.-ease((z-first)/(.109 if low else .186))
                drop=ease((z-last+(.151 if low else .336))/(.151 if low else .336))
                rise=(.014+.58*drift*q**3+.009*q)/height
                hi=1-(.047 if low else .04)/height
                # Narrow steel A-pillar; the D-pillar angle depends on tail slope.
                edge=sat(1-.95*front-.94*drop)
                lo=sat(rise)
                span=max(0.,hi-lo)
                return lo+span*(1-edge)*.184,lo+span*(.184+.816*edge)
            sideZ=sorted(set([z for z in zs if z0-.0001<=z<=z1+.0001]+
                 samples(first,first+.174,5)+samples(last-.326,last,7)+
                 [post-.049,post+.05,post2-.021,post2+.019]))
            for bounds in [(z0,first),(last,z1)]:
                part=[z for z in sideZ if bounds[0]<=z<=bounds[1]]
                self.grid([[section(z,t,s) for t in steps(self.count(7,4))] for z in part])
            Z=[z for z in sideZ if first<=z<=last]
            bands=[[] for _ in range(5)]
            for z in Z:
                lo,hi=frame(z);rub=min((hi-lo)*.33,.012/max(.03,arch(z,1)[1]-self.belt(z)))
                for j,(u,v) in enumerate([(0,lo),(lo,lo+rub),(lo+rub,hi-rub),(hi-rub,hi),(hi,1)]):
                    n=self.count(7,3) if j==2 else 2
                    bands[j].append([section(z,t,s,-.0025 if j==2 else 0) for t in samples(u,v,n)])
            for band,mat in zip(bands,[paint,seal,glass,seal,paint]):self.grid(band,mat)
            # Closing vertical reveals, B-pillar gloss insert, trailing quarter pillar.
            for ends in [(first,first+.016),(post-.052,post+.039),(last-.034,last)] + ([(post2-.026,post2+.023)] if self.four else []):
                rows=[]
                for z in samples(*ends,3):
                    lo,hi=frame(z)
                    rows.append([section(z,t,s,.0021) for t in samples(lo,hi,6)])
                self.grid(rows,seal)
            if not self.lite:
                trim=graphite if model in (6,10,11,14) else black
                self.trace([section(z,frame(z)[0],s,.001) for z in Z],.006,trim,5)
                self.trace([section(z,frame(z)[1],s,.001) for z in Z],.005,trim,5)
                for z in [first+.022,last-.02]:
                    self.trace([section(z,t,s,.001) for t in samples(*frame(z),6)],.007,seal,5)
                if self.four:
                    self.trace([section(post,t,s,.005) for t in steps(9)],.003,carbon,5)
            if low:
                rail=[arch(z,s*.878) for z in samples(a-.041,c+.012,15)]
                self.trace([(x,y+.023,z) for x,y,z in rail],.018,graphite if model==6 else dark,7)
        if low:
            # The wiper silhouette is still visible against the sky in chase.
            blade=[arch(z1-.078-.044*t,.058-.657*t) for t in steps(self.count(10,5))]
            blade=[(x,y+.013,z+.013) for x,y,z in blade]
            self.trace(blade,.012,seal,self.count(6,4))
            arm=[arch(z1-.044-.054*t,.121-.477*t) for t in steps(self.count(9,4))]
            self.trace([(x,y+.019,z+.022) for x,y,z in arm],.016,dark,self.count(6,4))
            x,y,z=arm[0]
            self.trace([(x,y,z),(x,y+.018,z+.023)],.024,black,self.count(9,5))
        if not self.lite:
            # Rear demister and front wiper pair.
            if not self.mid:
                for t in samples(.23,.896,9):
                    pts=[arch(mix(c,z1,t),u) for u in samples(-.718,.718,12)]
                    self.trace([(x,y+.001,z) for x,y,z in pts],.0009,black,3)
            for s in (-1,1):
                self.trace([(x,y+.013,z) for x,y,z in (arch(z0+.066+.061*t,s*(.027+.775*t)) for t in steps(13))],.008,black)
            if low or self.four or model in (7,12):
                _,y,z=arch(c-.128,0)
                self.solid(0,y+.013,z,.053,.071,.153,black,.53,10)
    def coachlines(self):
        d=self.d
        first,post,post2,last,*_=d.glass
        for s in (-1,1):
            # Door cuts are projected along the shaped side and stop at the wheel tub.
            front=max(d.f+d.rf+.065,first-.035)
            back=post2-.048 if self.four else post+.069
            for j,q in enumerate([front,post,back] if self.four else [front,back]):
                line=[]
                for t in steps(19):
                    z=q-.039*bump(t)
                    if q==back:z-=max(0.,back-(d.r-d.rr-.086))*(1-ease((t-.3)/.543))
                    if q==front:z+=.043*(1-t)**2
                    y=mix(d.ground+.041,self.belt(z),t)
                    line.append(self.side(s,z,y,.002))
                self.trace(line,.0042,seal,5)
                if q<=last:self.trace([self.side_window(q,t,s,.002) for t in samples(0,.119,6)],.0038,seal,5)
            self.trace([self.side(s,z,d.ground+.067+.024*sat(z)**5,.002) for z in samples(front,min(back,d.r-d.rr-.048),24)],.0035,seal,5)
            # Recessed pull cups and bridges. Electric and supercar doors use a
            # flush release. Mid-engine side blades contain the outer button.
            for q in ([post-.176,post2-.176] if self.four else [post-.111]):
                if self.i==8:continue
                y=self.belt(q)-(.104 if self.i in (6,9,11) else .079)
                project=self.projectSide(s)
                if self.i in (10,12,13,14):
                    w=.152 if self.i==14 else .129
                    self.stamp(project,rect(q,y,w,.039),graphite if self.i==14 else paint,seal,.005,.244,.007)
                    self.trace([project(z,y+.008,.009) for z in samples(q-w*.395,q+w*.422,8)],.0028,metal,4)
                else:
                    self.stamp(project,oval(q,y,.154,.042,.91,18),black,None,0,0,.004)
                    points=[project(q-.087+.174*t,y+.01*t,.006+.027*bump(t)**.54) for t in steps(12)]
                    self.trace(points,.0128,paint,9)
                    self.trace([(x+s*.011,y+.003,z) for x,y,z in points],.0031,graphite if self.i==9 else chrome,5)
                    self.solid(*points[1],.029,.031,.041,paint,.67,8)
            # Small embossed charging and fuel doors, cut into the quarter.
            if s==(-1 if self.i in (6,7,9,14) else 1) and self.i!=14:
                q=d.r+.246 if self.i!=10 else d.f+.227
                y=max(self.opening(q)+.103,self.belt(q)-.133)
                if self.mid:q=d.r+.377;y=self.belt(q)-.143
                if self.i==10:y=self.belt(q)-.076
                size=.129 if self.i==10 else .149
                shape=oval(q,y,size*.98,size,.98 if self.i in (7,8,9,10,12,13) else .434,30)
                self.stamp(self.projectSide(s),shape,paint,seal,.004,0,.0036)
                self.trace([self.side(s,q+.069,y-.016,.006),self.side(s,q+.071,y+.004,.006)],.0023,dark,4)
            # Longitudinal panel gap and flanking power crease on the hood.
            nose=-d.L+.078;end=d.roof[0]-.029
            if self.i>=16:
                for t,z in enumerate(samples(nose,end,27)):
                    if not t:edge=[]
                    edge.append(self.top(z,s*(.449+.146*t/27),.0021))
                self.trace(edge,.0028,seal,5)
                self.trace([self.top(nose+.041*(1-t*t),s*t*.449,.002) for t in steps(14)],.0026,black,5)
                continue
            if self.i==10:
                for inset,r,mat in [(0,.0035,seal),(.078,.0038,paint)]:
                    self.trace([self.top(z,s*(.572+.046*t-inset),.002) for t,z in zip(steps(29),samples(nose,end,29))],r,mat,6)
                self.trace([self.top(nose-.024*(1-t*t),s*t*.572,.002) for t in steps(21)],.003,black,5)
                continue
            pts=[self.top(z,(.81-.109*t)*s,.002) for t,z in zip(steps(29),samples(nose,end,29))]
            self.trace(pts,.0038,seal,5)
            self.trace([self.top(z,s*(.423+.116*t),.0045) for t,z in zip(steps(29),samples(nose,end,29))],.0054,paint,6)
            self.trace([self.top(nose-.027*(1-t*t),s*t*.81,.003) for t in steps(17)],.003,black,5)
    def mirrors(self):
        d=self.d
        for s in (-1,1):
            q=d.glass[0]+(.213 if self.i!=13 else .089)
            y=self.belt(q)+(.091 if self.big else .063)
            mount=self.side(s,q-.063,self.belt(q-.063)-.022)
            width=d.W+(.103 if self.big else .085)
            if not self.lite:
                self.solid(*mount,.084,.064,.112,dark,.524,10)
                self.trace([mount,(s*(d.W-.027),y-.061,q),(s*width,y-.026,q+.024)],.022,dark,7)
            else:self.tube([mount,(s*width,y-.017,q+.024)],.026,dark)
            w,h=(.222,.139) if self.big else (.204,.111)
            def ring(t,k):
                out=[]
                for j in range(self.count(24,10)):
                    a=j*2*pi/self.count(24,10)
                    dx=.5*w*round_power(cos(a),.66)*k
                    dy=.5*h*round_power(sin(a),.69)*k
                    out.append((s*(width+dx),y+dy+.121*dx,q+t-.233*dx))
                return out
            self.grid([ring(t,k) for t,k in [(-.142,.059),(-.116,.651),(-.074,.942),(-.009,1),(.042,.96)]],paint,True)
            self.grid([ring(.042,.96),ring(.065,.919),ring(.065,.843),ring(.055,.827)],dark,True)
            self.panel(ring(.055,.827),metal)
            if not self.lite:
                line=ring(-.017,1.008)
                self.trace(line[13:]+line[:2],.0053,graphite,5)
                self.trace(line[17:23],.0035,chrome,4)
    def hide_for_seats(self,start):
        # High bit identifies the cowl in the compact stream. This lets an
        # inspection camera sit on the dash without cutting into a door.
        for j in range(start,len(self.mats)):
            k,c=self.mats[j];self.mats[j]=(k|128,c)
    def cabin(self):
        from seats import upholstery,side_trim,rear_cabin
        d=self.d
        x,z,y,top,r=d.interior
        z0,a,peak,c,z1=d.roof
        # Curving instrument brow, full-depth passenger fascia and a floating console.
        tone=(13,{6:0xb6b4aa,7:0x434449,8:0xbd3d2e,9:0x393b40,10:0x453a30,11:0x565a5e,12:0xb4603b,13:0xe0c7a8,14:0xe6e6e2,16:0xb6b2a9,17:0x433531,18:0xbb353a}[self.i])
        dashStart=len(self.mats)
        lip=[];rail=[]
        for u in samples(-1,1,self.count(26,10)):
            dx=.76*u;rise=.071*gauss(dx,-x,.223)
            Y=self.belt(z0)-.018+rise-.026*u*u
            Z=z-.613-.094*u*u+.051*gauss(dx,-x,.191)
            lip.append([(dx,Y-.19,z0-.032),(dx,Y+.029,z0+.047),(dx,Y+.046,(z0+Z)*.5),(dx,Y,Z)])
            rail.append([(dx,Y,Z),(dx,Y-.026,Z+.006),(dx,Y-.106,Z-.017),(dx,Y-.131,Z-.028),(dx,y-.217,Z-.101)])
        self.grid(lip,dark)
        self.grid([row[:2] for row in rail],black)
        self.grid([row[1:3] for row in rail],tone)
        self.grid([row[2:] for row in rail],seal)
        if not self.lite:self.trace([row[1] for row in rail],.005,chrome,5)
        self.hide_for_seats(dashStart)
        for s in (-1,1):
            upholstery(self.i,self.lite,self.grid,self.panel,self.trace,self.solid,x*s,z,y,top)
            if r:
                rearH=self.roof_point(r+.137,0)[1]-.129
                upholstery(self.i,self.lite,self.grid,self.panel,self.trace,self.solid,x*s,r,y+.05,rearH,True)
            # Upholstered interior sill below each side window.
            lines=[]
            for q in samples(d.glass[0]-.028,d.glass[3],self.count(16,6)):
                h=self.belt(q)
                w=self.topWidth(q)
                lines.append([(s*(w-.014),h-.009,q),(s*(w-.105),h-.023,q),
                              (s*(w-.119),h-.086,q),(s*(w-.102),h-.178,q),(s*(w-.121),y-.182,q)])
            self.grid(lines,black)
            if not self.lite:
                side_trim(self.i,self.grid,self.panel,self.trace,self.solid,s,x,z,y,top,.746 if self.big else .696)
                self.trace([row[2] for row in lines],.009,tone,5)
                self.trace([row[1] for row in lines],.004,graphite,4)
        self.panel([(-.864,y-.115,z0),(.864,y-.115,z0),(.863,y-.115,z1),(-.863,y-.115,z1)],seal)
        self.panel([(-.767,y-.132,z1),(.767,y-.132,z1),(.762,self.belt(z1),z1),(-.762,self.belt(z1),z1)],dark)
        if self.lite:return
        if self.i not in (6,11,14):
            self.grid([[(x,y-.012,q) for x,y,q in [self.roof_point(zz,u) for u in samples(-.988,.988,13)]] for zz in samples(a,c,9)],(87,0x191b1f))
        rear_cabin(self.i,self.grid,self.panel,self.trace,self.solid,z,y,top,r)
        self.solid(0,y+.039,z-.274,.194,.209,.726,black,.44,12)
        self.solid(0,y+.138,z-.12,.198,.064,.327,dark,.52,12)
        self.solid(0,y+.157,z-.438,.169,.028,.183,dark,.366,12)
        for x1 in (-.048,.048):
            loop=oval(x1,z-.419,.077,.077,1,24)
            self.panel([(a,y+.174,b) for a,b in loop],seal)
            self.trace([(a,y+.174,b) for a,b in loop+[loop[0]]],.003,graphite)
        if not self.mid:
            self.solid(0,y+.144,z-.553,.194,.069,.061,black,.412,14)
        else:
            for q in (-.048,0,.048):
                self.solid(q,y+.158,z-.521,.036,.018,.034,graphite,.368,8)
        self.solid(0,y+.15,z-.202,.21,.072,.299,(87,0x282a2e),.441,14)
        for s in (-1,1):
            self.trace([(s*.089,y+.185,z-.069),(s*.089,y+.185,z-.233),(s*.078,y+.178,z-.335)],.0026,tone,4)
        dashStart=len(self.mats)
        Y=self.belt(z0)-.029;Z=z-.517
        self.solid(-x,Y-.093,Z+.031,.159,.123,.087,black,.59,12)
        for s in (-1,1):
            self.trace([(-x+s*.159,Y-.065,Z-.002),(-x+s*.091,Y-.09,Z+.039),(-x,Y-.095,Z+.058)],.022,graphite)
        loop=[]
        for j in range(39):
            a=j*2*pi/38
            dy=round_power(sin(a),.738 if self.i in (8,14) else .94)
            loop.append((-x+.171*round_power(cos(a),.809),Y-.078+dy*.151,Z-.061*dy))
        self.trace(loop,.017,black,7)
        self.solid(0,Y+.016 if self.i==14 else Y-.067,Z-.052,.327 if self.i==14 else .206,.158,.026,seal,.27,12)
        self.solid(0,Y+.019 if self.i==14 else Y-.064,Z-.033,.311 if self.i==14 else .189,.148,.014,(13,0x33465b),.27,12)
        a=d.roof[1]
        self.solid(0,self.H-.157,a+.132,.252,.075,.043,black,.39,10)
        self.trace([(0,self.H-.13,a+.132),(0,self.H-.032,a+.053)],.009,dark)
        self.hide_for_seats(dashStart)

def build(i,lite,pts,faces,styles,solid,tube):
    shell=Skin(i,lite,pts,faces,styles,solid,tube)
    shell.body()
    if i>=16:
        from prototypes import fit
    else:
        from fascias import fit
    fit(shell)
    return shell.L
