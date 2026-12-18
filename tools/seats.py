"""Seat upholstery. Ribs, bolsters and shoulder wings are curved in three axes.
The steel pickup and the nine road cars share these manufacturing primitives.
"""
from math import sin,pi,cos,exp

# outer leather, centre insert, contrasting stitch, open shoulder harness
palette={
 6:(0x1c1e23,0xd6d5cf,0xc5bfaf,False),7:(0x1d2024,0x42434a,0xc94737,True),
 8:(0x202127,0xa83930,0xe64238,True),9:(0x1f2124,0x343840,0x999da0,False),
 10:(0x27292c,0x3d4146,0xc7a16d,False),11:(0x1f2125,0x3b4047,0xc1473e,False),
 12:(0x272628,0xb0603a,0xd4bbb0,False),13:(0x191a20,0xe7d0ae,0xc0a176,True),
 14:(0xefefea,0xe0e1df,0x9ea0a5,False),15:(0x14171d,0x23272e,0xabb2b7,False),
 16:(0x202124,0xd6cebc,0xd2a059,True),17:(0x151719,0x49342a,0xcf6a34,True),
 18:(0x26282d,0x212123,0xbf2a24,True)
}

def upholstery(v,lite,grid,panel,trace,solid,x,z,bottom,top,backrow=False):
    outer,insert,stitch,slots=palette[v]
    leather=(87,outer);pad=(86,insert);thread=(88,stitch)
    piping=(13,0x101217);steel=(25,0x969da6)
    width=.248 if backrow else (.282 if v in (6,11,15) else .254)
    bucket=v in (7,8,10,12,13,16,17,18) and not backrow
    scale=top-bottom
    separate=(v in (6,9,11,12) or backrow)
    if backrow:slots=False
    def samples(n):return [i/n for i in range(n+1)]
    def bump(t,c,w):return exp(-((t-c)/w)**2)
    def soften(t,start,end):
        f=max(0,min(1,(t-start)/(end-start)))
        return f*f*(3-2*f)
    def side(u,t):
        # Seat shoulders taper into a moulded head support. The EV touring
        # seat has a smooth, higher shoulder. Supercar buckets grip the ribs.
        if v==14:spread=.965-.062*bump(t,.304,.164)+.06*bump(t,.553,.188)
        elif v in (6,11,15):spread=.963-.062*bump(t,.304,.161)+.078*bump(t,.531,.161)+.05*bump(t,.106,.101)
        elif v==13:spread=.921-.077*bump(t,.302,.191)+.074*bump(t,.565,.163)+.032*bump(t,.091,.081)
        else:spread=.919-.115*bump(t,.319,.153)+(.163 if bucket else .092)*bump(t,.546,.139)+.078*bump(t,.116,.115)
        if separate:spread*=1-.084*soften(t,.57,.748)
        else:
            spread*=1.-(.447 if bucket else .339)*soften(t,.563,.852)
            if t>.916:spread*=1-.184*((t-.916)/.084)**2
        return width*u*spread
    def back(u,t):
        bolster=bump(abs(u),.797,.182)*(.101 if v==13 else .119 if bucket else .071 if v in (14,15) else .092)
        reach=.547+.536*bump(t,.24,.132)+.887*bump(t,.529,.092)
        fade=1.-soften(t,.58,.802)
        dx=side(u,t)
        y=bottom+scale*t-(.039 if separate else .029)*abs(u)**3*(t/(.75 if separate else 1.))**4
        yaw=.163*t+.036*bump(t,.61,.262)-.038*bump(t,.197,.13)
        if backrow:yaw*=.72
        # The centre pad rolls into the stitched joint at each side. The head
        # support projects forward and has a full radius at the crown.
        ribs=.006*cos(t*15*pi)*bump(u,0,.466)*fade
        depth=-.071-.024*(1-u*u)-bolster*reach*fade-ribs
        depth+=.025*soften(abs(u),.899,1)+.016*bump(abs(u),.551,.066)
        if not separate:depth-=.051*bump(t,.88,.104)*(1-u*u)-.024*soften(t,.945,1.)
        else:depth+=.016*soften(t,.709,.749)
        return x+dx,y,z+yaw+depth
    lo=.747 if separate else 1.
    T=[lo*t for t in samples(5 if lite else 20)]
    if not lite:T=sorted(set(T+[.052,.115,.198,.308,.428,.546,lo-.02,lo-.009]))
    U=[-1,-.742,-.56,0,.56,.742,1] if lite else [-1,-.964,-.885,-.747,-.617,-.552,-.435,-.22,0,.22,.435,.552,.617,.747,.885,.964,1]
    k=2 if lite else 5
    for span,m in [(U[:k+1],leather),(U[k:-k],pad),(U[-k-1:],leather)]:
        if m==pad and not separate and v in (7,8,10,13,15):
            cut=next(j for j,t in enumerate(T) if t>.72)
            grid([[back(u,t) for u in span] for t in T[:cut+1]],pad)
            grid([[back(u,t) for u in span] for t in T[cut:]],leather)
        else:grid([[back(u,t) for u in span] for t in T],m)
    rear=lambda u,t:(x+side(u,t)*.963,back(u,t)[1]-.008,z+t*.165+.047+.038*(1-u*u)-.039*soften(t,lo-.08,lo))
    grid([[rear(u,t) for u in U[::2]] for t in T],piping)
    for t in [0,lo]:
        grid([[back(u,t) for u in U],[rear(u,t) for u in U]],leather)
    for s in (-1,1):
        rows=[]
        for t in T:
            a,b=back(s,t),rear(s,t)
            rows.append([a,(x+1.034*side(s,t),a[1],a[2]*.56+b[2]*.44),b])
        grid(rows,leather)
        if lite:continue
        trace([back(s*.552,t) for t in T],.0028,thread,5)
        trace([back(s*.934,t) for t in T],.0024,thread,4)
        if not backrow and v in (6,10,13,15):
            trace([back(s*.901,t) for t in T],.0017,thread,4)
        if separate:
            trace([(x+s*.078,bottom+.683*scale,z+.116),(x+s*.078,top-.067,z+.127)],.008,steel,6)
        if slots:
            # Deep dark seat-belt eye with a stitched return around the shoulder.
            cut=[]
            for j in range(20):
                a=2*pi*j/20
                if v==13:
                    p=back(s*(.357+.132*cos(a)+.029*sin(a)),.656+.041*sin(a)-.023*cos(a))
                else:
                    p=back(s*(.328+.179*cos(a)),.671+.024*sin(a)+.008*cos(a))
                cut.append((p[0],p[1],p[2]-.013))
            panel(cut,piping)
            trace(cut+[cut[0]],.0073,(13,0x07090c),6)
            trace([(a,b,c-.006) for a,b,c in cut+[cut[0]]],.0032,(25,0x514d49 if v==13 else 0x71757c),5)
            trace([(a,b,c-.009) for a,b,c in cut+[cut[0]]],.0015,thread,4)
    if separate:
        # Independent padded head restraint with its lower seam and two posts.
        ht=.216*scale
        rows=[]
        for t,w in [(0,.763),(.053,.894),(.184,.986),(.402,1),(.644,.988),(.79,.922),(.89,.867),(.965,.746),(1,.522)]:
            row=[]
            for j in range(10 if lite else 20):
                a=2*pi*j/(10 if lite else 20)
                power=lambda x:(-1 if x<0 else 1)*abs(x)**.652
                row.append((x+w*.159*power(cos(a)),top-ht*(1-t),z+.13-.027*t+w*.107*power(sin(a))))
            rows.append(row)
        grid(rows,leather,True);panel(rows[0],leather);panel(rows[-1],leather)
        if not lite:
            trace(rows[2]+[rows[2][0]],.0024,thread,4)
            for j in (11,19):trace([row[j] for row in rows],.0022,thread,4)
    if lite:return
    def cushion(u,t):
        height=.102*bump(abs(u),.77,.193)*(.56+.44*bump(t,.437,.331))+.049*bump(t,.7,.224)-.021*bump(t,.28,.32)
        return x+width*u*(.946+.052*sin(pi*t)),bottom+.008+height-.014*(1-u*u),z-.04-.53*t
    for span,m in [(U[:k+1],leather),(U[k:-k],pad),(U[-k-1:],leather)]:
        grid([[cushion(u,t) for u in span] for t in samples(11)],(89,insert) if m==pad else m)
    grid([[cushion(u,1) for u in U],[(x+width*u*.94,bottom-.076,z-.589) for u in U],
          [(x+width*u*.89,bottom-.11,z-.544) for u in U]],leather)
    for s in (-1,1):
        trace([cushion(.552*s,t) for t in samples(9)],.0026,thread,4)
        grid([[cushion(s,t) for t in samples(8)],[(x+width*s*.928,bottom-.083,z-.053-.521*t) for t in samples(8)]],leather)
    for t in (.198,.308,.428,.546) if v in (6,7,9,12) else (.198,.546) if v in (8,10,15) else (.198,):
        trace([back(u,t) for u in U[k:-k]],.0021,piping,4)
    if not backrow:
        for c in (-.608,.608):
            trace([back(c,t) for t in T if t<.733],.0016,thread,4)
        for j in (.614,.862):
            trace([cushion(u,j) for u in U[k:-k]],.0021,piping,4)
    if not backrow:
        s=-1 if x<0 else 1
        solid(x-s*width,bottom+.006,z-.162,.04,.081,.059,piping,.36,8)
        solid(x-s*width,bottom+.051,z-.162,.035,.015,.052,(13,0xc34a3d),.37,8)

def side_trim(v,grid,panel,trace,solid,s,x,z,low,high,outer):
    """The armrest rolls up into the pull. A webbing belt, buckle and door
    release are readable in the inward-facing garage inspection camera."""
    _,insert,line,_=palette[v]
    leather=(87,0x25272e if v not in (13,14) else 0x493e36 if v==13 else 0xd8d9db)
    black=(13,0x101218);bead=(88,line)
    alloy=(25,0x737b86)
    def door(q,y,amount=.0):
        return s*(outer-.051*exp(-((q+.23)/.481)**2)-amount),low+y,z+q
    skin=[]
    top=.505 if v==6 else .542 if v in (7,8,11) else .515
    for j in range(33):
        t=j/32;q=-.655+t*1.349
        f=exp(-((q+.45)/.22)**2)
        y=.14+.116*f-.021*sin(pi*t)
        skin.append([door(q,top+.021,-.012),door(q,top,.013),door(q,top-.051,.014),
                     door(q,.317+.024*f,.019),door(q,y+.081,.009),door(q,y+.045,.023),
                     door(q,y+.032,.082),door(q,y+.016,.099),door(q,y-.027,.106),
                     door(q,y-.053,.069),door(q,y-.072,.017),door(q,-.143,.003)])
    for start,end,mat in [(0,2,leather),(2,3,black),(3,5,(87,insert if v in (6,8,13) else 0x27292c)),(5,9,leather),(9,11,black)]:
        grid([row[start:end+1] for row in skin],mat)
    for a,mat,r in [(2,bead,.0026),(3,alloy,.0033),(7,bead,.0024),(9,black,.0031)]:
        trace([row[a] for row in skin],r,mat,5)
    solid(*door(-.284,.395,.028),.028,.071,.216,black,.534,12)
    trace([door(-.368,.389,.047),door(-.292,.382,.059),door(-.196,.419,.043)],.011,alloy,7)
    points=[]
    for j in range(14):
        t=j/13
        points.append(door(-.315+.164*t,.209+.179*t,.078+.022*sin(pi*t)-.044*t))
    solid(*points[-1],.066,.054,.077,black,.532,10)
    solid(*points[0],.058,.055,.062,leather,.497,10)
    trace(points,.025,leather,9)
    trace([(a-s*.022,b+.006,c-.009) for a,b,c in points],.0026,bead,4)
    solid(*door(-.258,.143,.079),.058,.016,.176,black,.41,10)
    for j in range(3):
        solid(*door(-.308+j*.049,.155,.081),.03,.014,.034,alloy,.41,7)
    belt=[]
    for j in range(15):
        t=j/14
        x0=x+.274+.048*t+.014*sin(t*5)
        h=low+.043+t*(high-low-.113)
        q=z-.117+.316*t
        belt.append([(s*x0,h,q-.027),(s*(x0+.006),h,q-.024),
                     (s*(x0+.022),h,q+.019),(s*(x0+.018),h,q+.026)])
    grid(belt,(87,0x121317))
    trace([row[0] for row in belt],.0022,black,4)
    solid(*belt[-1][1],.04,.082,.094,black,.41,10)
    solid(*belt[9][1],.031,.061,.084,alloy,.344,10)
    solid(*belt[9][0],.038,.034,.064,black,.344,10)

def rear_cabin(v,grid,panel,trace,solid,z,base,high,back):
    """Furnish the space between the front seats. A separate forward-curving
    bulkhead closes the engine bay of a two-seater. The other cabins have a
    sprung centre pad, a head restraint and an armrest above the rear bench."""
    outer,insert,line,_=palette[v]
    leather=(87,outer);bead=(88,line);hide=(86,insert)
    black=(13,0x15181e);silver=(25,0x8c929e)
    if not back:
        q=z+.368
        def wall(x,y,lift=.0):
            u=(y-base)/(high-base)
            return (x,y,q-.036*abs(x)**2-.08*(1.-u)**2-.041*(x/.72)**4-lift)
        for lo,hi,mat in [(-.114,.24,black),(.24,.43,leather),(.43,high-base-.09,(87,0x17181e))]:
            grid([[wall(i*.071,base+lo+(hi-lo)*j/6) for i in range(-10,11)] for j in range(7)],mat)
        for h in (.259,high-base-.103):
            trace([wall(i*.071,base+h,.002) for i in range(-10,11)],.005,bead if h<.31 else black,5)
        if v==13:
            # The continuous rolled spine turns down from the roof, then
            # flows into the centre armrest. Chrome on the inside radius.
            lines=[]
            for j in range(29):
                t=j/28
                y=base+.102+(high-base-.029)*t
                q0=q-.095-.288*(1.-t)**6-.122*t**6
                w=.059+.076*(1.-t)**5+.037*t**6
                lines.append([(-w*1.28,y,q+.013),(-w*1.06,y,q0+.038),(-w,y,q0),(-w*.77,y,q0-.011),
                              (0,y,q0-.024),(w*.77,y,q0-.011),(w,y,q0),(w*1.06,y,q0+.038),(w*1.28,y,q+.013)])
            grid(lines,leather)
            for i in (2,6):
                trace([r[i] for r in lines],.006,silver,6)
                trace([r[3 if i==2 else 5] for r in lines],.0028,(88,0xe0d8c9),5)
            for direction in (-1,1):
                line0=[wall(direction*(.119+.371*t*t),high-.11-.317*t,.023) for t in [k/20 for k in range(21)]]
                trace(line0,.011,black,6)
                trace([(x,y,z-.01) for x,y,z in line0],.0041,silver,5)
        else:
            # Chamfered speaker ring in the upholstered upper bulkhead.
            y=high-.269
            ring=lambda r,offset:[wall(r*cos(pi*j/16),y+r*sin(pi*j/16),offset) for j in range(32)]
            panel(ring(.094,.016),(85,0x33373c))
            trace(ring(.097,.017)+[ring(.097,.017)[0]],.005,black)
            trace(ring(.081,.019)+[ring(.081,.019)[0]],.0026,silver)
            for s in (-1,1):
                trace([wall(.146*s,high-.111,.006),wall(.138*s,high-.354,.026),wall(.121*s,base+.161,.034)],.005,bead)
        return
    depth=back+.05
    tall=v in (6,9,11,14,15)
    top=high-(.129 if tall else .178)
    h=top-base
    # Centre backrest blends into the inboard bolsters of the two outboard seats.
    def point(x,t,lift=0):
        q=depth-.152+.128*t+.023*x*x-.029*sin(pi*t)-.014*cos(4*pi*t)
        return x*(.206-.031*t),base+.04+t*.685*h-.017*x*x,q-lift
    solid(0,base+.088,depth-.204,.439,.157,.488,leather,.38,12)
    grid([[point(i/8,j/14) for i in range(-8,9)] for j in range(15)],leather)
    for s in (-1,1):
        trace([point(.884*s,t/14,.002) for t in range(15)],.0025,bead,4)
        trace([point(.791*s,t/14,.003) for t in range(15)],.002,black,4)
    for t in (.31,.688):
        trace([point(i/9,t,.002) for i in range(-7,8)],.003,black,4)
    if tall:
        for s in (-1,1):
            trace([(s*.064,base+.606*h,depth+.005),(s*.064,base+.842*h,depth+.011)],.007,silver,6)
        solid(0,base+.81*h,depth,.288,.202*h,.153,leather,.513,16)
        trace([(i*.014,base+.784*h,depth-.077+.025*(i/9)**4) for i in range(-9,10)],.0025,bead,4)
        # Centre shoulder belt runs to an inboard latch. Pull two edges over
        # the actual seat in 3D so the webbing follows its lumbar curve.
        strap=[]
        for j in range(14):
            t=j/13
            w=.916-.956*t
            strap.append([point(w+.104,t,.008),point(w-.104,t,.008)])
        grid(strap,(87,0x141519))
        for edge in (0,1):trace([row[edge] for row in strap],.0017,black,4)
        if v in (6,11,15):
            y=base+.22
            solid(0,y,depth-.302,.223,.087,.346,leather,.339,12)
            for s in (-1,1):
                trace([(s*.097,y+.04,depth-q) for q in (.179,.316,.435)],.003,bead,5)
                solid(s*.046,y+.043,depth-.392,.079,.016,.079,silver,.922,12)
                solid(s*.046,y+.049,depth-.392,.068,.013,.068,black,.922,12)
