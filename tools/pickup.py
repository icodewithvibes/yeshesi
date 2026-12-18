"""Cyphertruck panels, glazing, lamps and cabin. Blender coordinates are converted on export.
Coordinates here are metres, with the nose facing negative Z, right along positive X.
The detail and driving versions share every panel break and wheel opening.
"""
from math import cos, pi, sin

FRONT = -1.96315
REAR = 1.67185
NOSE = -2.635
APEX = -.442
TAIL = 2.680
SILL = .377
BLACK = (13, 0x101317)
RUBBER = (13, 0x1c2025)
TRIM = (13, 0x333940)
SILVER = (25, 0x9da3a9)
PANEL = (10, 0xffffff)
GLASS = (11, 0x15202e)
CLEAR = (27, 0xd7e6f1)
WHITE = (12, 0xf8fcff)
RED = (16, 0xff170b)
AMBER = (12, 0xff8308)

def pickup(lite, pts, faces, styles, solid, tube):
    # Stampings meet with hard normals. Vertices are shared within a panel only.
    def panel(vertices, mat=PANEL):
        start = len(pts)
        faces.append(tuple(range(start, start+len(vertices))))
        pts.extend(vertices)
        styles.append(mat)

    def paths(first, second, mat=PANEL):
        assert len(first) == len(second)
        for j in range(len(first)-1):
            panel((first[j],first[j+1],second[j+1],second[j]), mat)

    def folded(rows, materials):
        # Each row is a section through the same series of creases.
        for a,b in zip(rows,rows[1:]):
            for j,mat in enumerate(materials):
                panel((a[j],a[j+1],b[j+1],b[j]),mat)

    def box(x,y,z,w,h,d,mat=BLACK):
        a,b=x-w*.5,x+w*.5
        c,e=y-h*.5,y+h*.5
        f,g=z-d*.5,z+d*.5
        r=lambda h:[(a,h,f),(b,h,f),(b,h,g),(a,h,g)]
        lo,hi=r(c),r(e)
        paths(lo+[lo[0]],hi+[hi[0]],mat)
        panel(lo,mat);panel(hi,mat)

    def height(z):
        # One continuous plane from hood to windscreen and one from roof to gate.
        return 1.7938+(z-APEX)*((1.7938-belt(NOSE))/(APEX-NOSE) if z<APEX else (belt(TAIL)-1.7938)/(TAIL-APEX))

    def belt(z):return 1.063+(z-NOSE)*.03934
    def width(z):return .979-.033*max(0,(-2.32715-z)/.30785)-.009*max(0,(z-2.34)/.34)
    def side_x(y,z):
        return width(z)-.014*(belt(z)-y)-.073*max(0,(.555-y)/.178)
    def top_x(y,z):
        return width(z)-.25*(y-belt(z))
    def window_y(z):return 1.166+.044*(z+2.10)
    def ridge(z):return top_x(height(z),z)
    def edge(z,y,s,delta=0):return (s*(side_x(y,z)+delta),y,z)
    def roof(z,y,s,delta=0):return (s*(top_x(y,z)+delta),y,z)
    def tip(z,s):return roof(z,height(z),s)
    def lower(z):return .551+.002*z
    box(0,.314,-.112,1.393,.106,4.964,RUBBER)
    box(0,.433,-.311,1.328,.16,4.495,BLACK)
    # The sealed wells are behind the front and rear tires, never over them.
    for s in (-1,1):
        for center in (FRONT,REAR):
            arch=[(-.629,.558),(-.364,1.014),(.364,1.014),(.629,.558)]
            inner=[(-.543,.519),(-.31,.927),(.31,.927),(.543,.519)]
            sections=[]
            for (u,y),(v,h) in zip(arch,inner):
                z=center+u
                sections.append([edge(z,y,s,-.007),edge(z,y,s,.005),
                    (s*1.0158,y*.48+h*.52,center+.62*u+.38*v),
                    (s*1.014,h+.009,center+v),(s*.683,h+.009,center+v)])
            folded(sections,[BLACK,TRIM,RUBBER,BLACK])
            # Above the arch the steel is separate from the lip.
            for (u,y),(v,h) in zip(arch,arch[1:]):
                z1,z2=center+u,center+v
                panel([edge(z1,y,s),edge(z2,h,s),edge(z2,belt(z2),s),edge(z1,belt(z1),s)])
            panel([(s*.683,.331,center-.542)]+[r[-1] for r in sections]+[(s*.683,.331,center+.542)],BLACK)
            for j,sgn in [(0,-1),(-1,1)]:
                z=center+sgn*.629
                end=[(s*.875,.327,z),(s*.929,.327,z),(s*1.012,.327,z-.013*sgn),
                     (s*1.008,.31,z-.084*sgn),(s*.687,.31,z-.084*sgn)]
                folded([sections[j],end],[BLACK,TRIM,RUBBER,BLACK])
                panel(end,BLACK)
            if not lite:
                # Recessed suspension and the rear-facing cameras on front flares.
                tube([(s*.787,.79,center),(s*.787,.948,center)],.046,TRIM,9)
                for j in range(4):
                    tube([(s*.805,.812+j*.031,center-.046),(s*.805,.82+j*.031,center+.046)],.009,RUBBER)
                if center==FRONT:
                    solid(s*1.016,.975,center+.347,.009,.034,.034,BLACK,.74,8)
                    solid(s*1.021,.975,center+.347,.008,.018,.018,SILVER,.72,8)
                # Flush charging lid is on the driver's rear arch, no exterior fuel cap.
                if center==REAR and s==-1:
                    tube([(s*1.016,.794,center+.407),(s*1.017,.828,center+.464),
                          (s*.976,.877,center+.447)],.003,BLACK,5)

        intervals=[(NOSE,FRONT-.629),(FRONT+.629,-1.303),(-1.303,-.209),(-.209,.91),
                   (.91,REAR-.629),(REAR+.629,2.34),(2.34,TAIL)]
        for z1,z2 in intervals:
            def flank(z):
                bot=lower(z) if z<FRONT or z>REAR else SILL
                return [edge(z,bot,s),edge(z,.558,s),edge(z,belt(z),s)]
            folded([flank(z1),flank(z2)],[PANEL,PANEL])
        # Folded lower sill, with an angled return at either end.
        folded([[(s*x,y,z) for x,y in [(.835,.38),(.948,.373),(.981,.357),
                     (.984,.269),(.925,.256),(.657,.266)]] for z in [FRONT+.55,REAR-.55]],
               [BLACK,TRIM,RUBBER,BLACK,BLACK])
        if not lite:
            box(s*.985,.335,-.145,.002,.006,2.432,TRIM)
        # Doors. Carry the crease and the narrow seal across the rocker bevel.
        for z in (-1.303,-.209,.91):
            rows=[]
            for y in (SILL,.558,belt(z)):
                rows.append([edge(z+d,y,s,.0025) for d in (-.004,.004)])
            folded(rows,[BLACK])
        for z1,z2 in zip([NOSE,-2.32715,FRONT+.629,-1.303,-.209,.91,2.34],
                         [-2.32715,FRONT+.629,-1.303,-.209,.91,2.34,TAIL]):
            # A 3 mm rolled shoulder catches a continuous moving highlight.
            def roll(z):
                y=belt(z)
                return [edge(z,y-.003,s,.0006),edge(z,y,s,.0019),roof(z,y+.003,s,.0006)]
            folded([roll(z1),roll(z2)],[PANEL,PANEL])
        # The glass is inset into a steel perimeter. The rear quarter has a straight
        # trailing upright; it does not follow the sloping stainless bed sail.
        a,b,c=-2.128,.91,.91
        ups=lambda z:height(z)-.063
        low=lambda z:roof(z,window_y(z),s)
        high=lambda z:roof(z,ups(z),s)
        panel([tip(NOSE,s),tip(a,s),high(a),low(a),roof(a,belt(a),s)])
        def ledge(z):return [roof(z,belt(z),s),low(z)]
        for z1,z2 in ((a,-1.303),(-1.303,-.209),(-.209,b)):
            paths(ledge(z1),ledge(z2))
        # Narrow dark reveal below the windows and three continuous steel pillars.
        for p,q in ((a,APEX),(APEX,c)):
            panel([tip(p,s),tip(q,s),high(q),high(p)])
        panel([high(c),tip(c,s),tip(TAIL,s),roof(b,belt(b),s),low(b)])
        # A coplanar layer for each material. Do not overlap glass and metal.
        def gasket(z1,z2,upper):
            h1,h2=(ups(z1),ups(z2)) if upper else (window_y(z1),window_y(z2))
            d=-.017 if upper else .017
            # Taper into the sharp front corner without crossing the lower seal.
            g1=h1+((-1 if upper else 1)*.001 if z1==a else d)
            g2=h2+d
            panel([roof(z1,h1,s),roof(z2,h2,s),roof(z2,g2,s),roof(z1,g1,s)],BLACK)
            paths([roof(z1,g1,s),roof(z2,g2,s)],
                  [roof(z1,g1,s,-.012),roof(z2,g2,s,-.012)],RUBBER)
        gasket(a,-1.982,False);gasket(-1.982,b,False)
        gasket(a,-1.982,True);gasket(-1.982,APEX,True);gasket(APEX,c,True)
        def win(z,y):return roof(z,y,s,-.011)
        def winlo(z):return win(z,window_y(z)+.016)
        def winhi(z):return win(z,ups(z)-.016)
        # Triangular quarter light, front and rear glass, and black key pillars.
        panel([low(a),high(a),winhi(-1.982),winlo(-1.982)],BLACK)
        panel([winlo(-1.982),winhi(-1.982),winhi(-1.141),winlo(-1.206)],GLASS)
        panel([winlo(-1.206),winhi(-1.141),winhi(-1.123),winlo(-1.181)],BLACK)
        panel([winlo(-1.181),winhi(-1.123),winhi(APEX),winhi(-.32),winlo(-.335)],GLASS)
        panel([winlo(-.335),winhi(-.32),winhi(-.168),winlo(-.172)],BLACK)
        panel([winlo(-.172),winhi(-.168),winhi(.811),winlo(.819)],GLASS)
        panel([winlo(.819),winhi(.811),high(c),low(b)],BLACK)
        if not lite:
            for z in (-.247,.856):
                y=window_y(z)+.082
                panel([roof(z+u,y+v,s,-.008) for u,v in [(-.017,0),(.017,0),(.017,.016),(-.017,.016)]],(13,0x758394))
            for z in (-1.303,-.209,.91):
                paths([roof(z-.004,belt(z),s,.003),roof(z-.004,window_y(z),s,.003)],
                      [roof(z+.004,belt(z),s,.003),roof(z+.004,window_y(z),s,.003)],BLACK)
            tube([roof(-.218,window_y(-.218),s,-.004),roof(-.219,ups(-.219),s,-.004)],.004,TRIM,4)
        # Triangular rear-view housings with a mounting stalk, beveled lip and mirror face.
        mount=[(s*.945,1.196,-1.303),(s*.975,1.213,-1.205),(s*1.099,1.226,-1.211),(s*1.103,1.204,-1.265)]
        panel(mount,BLACK)
        box(s*1.013,1.188,-1.257,.164,.036,.073,BLACK)
        perimeter=[(.978,1.182),(.989,1.295),(1.031,1.352),(1.195,1.27),
                   (1.207,1.212),(1.193,1.182),(.978,1.182)]
        def cap(z,k):
            return [(s*(1.075+(x-1.075)*k),1.239+(y-1.239)*k,z-.35*(x-1.08)) for x,y in perimeter]
        front,mid,back,mirror=cap(-1.443,.14),cap(-1.296,1),cap(-1.166,.97),cap(-1.16,.84)
        panel(front[:-1],RUBBER);paths(front,mid,TRIM);paths(mid,back,RUBBER)
        paths(back,mirror,BLACK);panel(mirror[:-1],SILVER)

    # One planar hood, wide low windshield, panoramic roof and ribbed cargo shutter.
    def line(z,i=0,y=0):return [(s*(ridge(z)-i),height(z)+y,z) for s in (-1,1)]
    def across(z1,z2,mat,inset=0,offset=0):
        paths(line(z1,inset,offset),line(z2,inset,offset),mat)
    def rails(z1,z2,margin,mat):
        for i in (0,1):
            paths([line(z1)[i],line(z1,margin)[i]],[line(z2)[i],line(z2,margin)[i]],mat)
    across(NOSE,-2.167,PANEL)
    for z1,z2,mat,side in [(-2.167,-2.12,BLACK,.023),(-2.12,-.593,GLASS,.046),
                            (-.593,APEX,BLACK,.064),(APEX,-.409,BLACK,.058),(-.409,.832,GLASS,.052),
                            (.832,.943,BLACK,.052)]:
        rails(z1,z2,side,RUBBER)
        across(z1,z2,mat,side)
    if not lite:
        # Single long wiper on the driver side with a folded arm and a camera pod.
        def wipe(z,dx,h):return (-ridge(z)+dx,height(z)+h,z)
        tube([wipe(-2.125,.141,.015),wipe(-1.928,.068,.038),wipe(-1.329,.069,.037)],.017,BLACK)
        tube([wipe(-2.105,.066,.02),wipe(-.635,.073,.019)],.015,RUBBER)
        solid(*wipe(-2.107,.125,.017),.106,.043,.094,BLACK,.4,10)
        panel([(-.136,height(-.572)-.004,-.572),(.136,height(-.572)-.004,-.572),
               (.057,height(-.778)-.004,-.778),(-.057,height(-.778)-.004,-.778)],BLACK)
    for s in (-1,1):
        for z1,z2 in [(.943,1.09),(1.09,2.554),(2.554,TAIL)]:
            def lip(z):
                y=height(z)
                return [tip(z,s),(s*.803,y,z),(s*.782,y-.014,z),(s*.772,y-.027,z)]
            folded([lip(z1),lip(z2)],[PANEL,RUBBER,BLACK])
    def bed(z,h):return [(s*.773,height(z)-.025+h,z) for s in (-1,1)]
    paths(line(.943,.052),bed(.943,0),BLACK)
    # 35 ribs with a recessed seal. At chase distance a 7 mm gap is
    # subpixel, so retain its actual coverage in the shutter material.
    shutter=(93,0x333940)
    if lite:
        paths(bed(.943,0),bed(2.576,0),shutter)
    else:
        for j in range(35):
            a=.943+1.633*j/35
            b=.943+1.633*(j+1)/35
            paths(bed(a,0),bed(a+.004,.0015),shutter)
            paths(bed(a+.004,.0015),bed(b-.004,.0015),shutter)
            paths(bed(b-.004,.0015),bed(b,0),shutter)
    paths(bed(2.576,0),bed(2.583,.017),BLACK)
    paths(bed(2.583,.017),line(TAIL,.198),RUBBER)
    # Rear header closes the passenger cell, including the shortened driving mesh.
    box(0,1.08,.931,1.58,.762,.032,BLACK)
    # The top bar wraps over two mitred corners. The actual headlamps sit in the
    # much lower slot above the bumper, under individual clear covers.
    nose=[(-.946,NOSE),(-.614,-2.756),(0,-2.774),(.614,-2.756),(.946,NOSE)]
    for i,((x,z),(u,v)) in enumerate(zip(nose,nose[1:])):
        def front(x,z):
            y=height(z)
            return [(x,h,z-d) for h,d in [(y,0),(y-.009,.002),(y-.017,.005),
                    (y-.061,.005),(y-.071,.002),(y-.082,0),(.567,.014),
                    (.559,.01),(.509,.01)]]
        if z!=NOSE or v!=NOSE:
            p=[(x,height(z),z),(u,height(v),v)]
            if v!=NOSE:p.append((u,height(NOSE),NOSE))
            if z!=NOSE:p.append((x,height(NOSE),NOSE))
            panel(p)
        folded([front(x,z),front(u,v)],[PANEL,RUBBER,WHITE,BLACK,SILVER,PANEL,TRIM,BLACK])
        if not lite:
            def lens(x,z):
                y=height(z)
                return [(x,y-.009,z-.004),(x,y-.019,z-.010),(x,y-.051,z-.011),(x,y-.069,z-.005)]
            folded([lens(x,z),lens(u,v)],[CLEAR]*3)
        def module(x,z,offset=0):
            return [(x,.519,z-.021-offset),(x,.553,z-.021-offset)]
        if i in (0,3):
            s=-1 if i==0 else 1
            for a,b,material in [(.0,.048,BLACK),(.048,.135,AMBER),(.135,.201,RUBBER),
                                  (.201,.933,WHITE),(.933,1,BLACK)]:
                def right(q):
                    return module(s*(.946-.332*q),NOSE-.121*q)
                paths(right(a),right(b),material)
            paths(module(s*.946,NOSE,.004),module(s*.614,-2.756,.004),CLEAR)
        else:
            s=-1 if i==1 else 1
            for j in range(1 if lite else 5):
                k=1 if lite else 5
                def led(t):return module(s*(.404+.192*t),-2.756-.018*(.21-.21*t))
                paths(led(j/k),led((j+.91)/k),WHITE)
            paths(module(s*.401,-2.762,.003),module(s*.613,-2.756,.004),CLEAR)
    # Bumper corners taper through the side view and wrap under the front trunk.
    for s in (-1,1):
        def bumper(x,z):
            return [(s*x,.508,z+.048),(s*x,.495,z+.012),(s*x,.459,z),
                    (s*x,.326,z+.018),(s*x*.967,.279,z+.092),(s*x*.855,.264,z+.198)]
        folded([bumper(.639,-2.829),bumper(.96,-2.689),bumper(.962,-2.495)],
               [TRIM,RUBBER,RUBBER,RUBBER,BLACK])
        panel(bumper(.962,-2.495),BLACK)
        panel([(s*.928,.501,NOSE),(s*.946,.566,NOSE),(s*.962,.556,-2.583),(s*.965,.504,-2.576)],BLACK)
        panel([(s*.946,.513,NOSE-.022),(s*.946,.553,NOSE-.022),(s*.956,.554,-2.564),(s*.956,.513,-2.564)],AMBER)
        # The mud deflector angles in behind the bumper return. Its tip must
        # clear the tire on full lock and stay inside the front overhang.
        def deflector(x):
            return [(s*x,.346,-2.651),(s*x,.307,-2.604),
                    (s*(x-.022),.195,-2.545),(s*(x-.022),.189,-2.505),
                    (s*(x-.026),.327,-2.493)]
        folded([deflector(.713),deflector(.959)],[BLACK,RUBBER,BLACK,BLACK])
        panel(deflector(.959),BLACK)
        panel(deflector(.713),BLACK)
        # Fill the return underneath the lamp wells.
        paths([(s*.614,.512,-2.775),(s*.946,.512,-2.643)],
              [(s*.639,.498,-2.82),(s*.959,.486,-2.673)],BLACK)
    def vent(x):
        z=-2.8414+abs(x)*.019
        return [(x,.51,z+.048),(x,.495,z+.012),(x,.459,z),
                (x,.44,z+.004),(x,.432,z+.025),(x,.342,z+.025),(x,.331,z+.013),
                (x,.326,z+.018),(x*.967,.279,z+.092),(x*.855,.264,z+.198)]
    folded([vent(x) for x in (-.639,0,.639)],
           [TRIM,RUBBER,RUBBER,BLACK,BLACK,RUBBER,TRIM,RUBBER,BLACK])
    for y in (.366,.398,.425):
        for s in (-1,1):
            a,b=(0,y,-2.834),(s*.641,y,-2.82)
            if not lite:tube([a,b],.005,TRIM,4)
            else:box(s*.317,y,-2.828,.633,.01,.008,TRIM)
    if not lite:
        for i in range(-5,6):
            x=i*.113
            box(x,.388,-2.819+abs(x)*.019,.009,.095,.019,RUBBER)
        box(0,.419,-2.837,.077,.051,.008,RUBBER)
        solid(0,.421,-2.84,.026,.026,.002,SILVER,.91,8)
        for s in (-1,1):box(s*.564,.388,-2.827,.086,.028,.008,TRIM)

    # Rear light band set *into* a broad smoked lens. Positions also drive the
    # centre brake cutout and the two end lamps in the material shader.
    tail_y=height(TAIL)
    tw=width(TAIL)
    folded([[(x,y,z) for y,z in [(tail_y,TAIL),(tail_y-.01,TAIL+.005),
           (1.164,TAIL+.005),(1.154,TAIL+.003),(1.137,TAIL+.012),
           (.604,TAIL-.015),(.565,TAIL-.029),(.53,TAIL-.058)]] for x in [-tw,tw]],
           [RUBBER,BLACK,TRIM,PANEL,PANEL,PANEL,BLACK])
    def rear(x,y,z):return (x,y,TAIL+z)
    for lo,hi in [(-.961,-.823),(-.806,.806),(.823,.961)]:
        def light(x):
            return [rear(x,1.245,.009),rear(x,1.24,.011),rear(x,1.217,.011),rear(x,1.212,.009)]
        folded([light(lo),light(hi)],[(16,0x8d120b),RED,(16,0x7c0304)])
        if not lite:
            def shield(x):
                return [rear(x,tail_y-.011,.009),rear(x,1.236,.014),rear(x,1.167,.01)]
            folded([shield(lo),shield(hi)],[CLEAR,CLEAR])
    for s in (-1,1):
        x=s*tw
        # Lower rear quarter and side reflectors.
        panel([(x,tail_y,TAIL),(x,1.144,TAIL+.012),(x,.532,TAIL-.011),
               (s*.894,.532,TAIL-.066),(s*.891,1.184,TAIL-.054)],RUBBER)
        panel([(x,.557,TAIL),(x,.604,TAIL-.015),(x,1.137,TAIL+.012),(x,1.164,TAIL+.005),(x,tail_y,TAIL)],PANEL)
        box(s*.806,.524,2.49,.30,.072,.437,BLACK)
        box(s*.964,.533,2.582,.012,.022,.102,(16,0xb92b19))
        box(s*.906,.532,2.711,.074,.022,.011,(16,0xbb1807))
        if not lite:
            box(s*.815,1.21,2.689,.008,.115,.004,BLACK)
    box(0,.488,2.632,1.751,.139,.131,BLACK)
    # Recessed license plate well and step-down centre, without a full-width cube.
    def bumperRear(x,z):
        return [(x,.498,z-.259),(x,.505,z-.017),(x,.493,z),
                (x,.366,z-.002),(x,.315,z-.096),(x,.254,z-.349)]
    for s in (-1,1):
        end=bumperRear(.998*s,2.732)
        inside=bumperRear(.302*s,2.8414)
        folded([inside,bumperRear(.766*s,2.8414),end],
               [TRIM,RUBBER,RUBBER,RUBBER,BLACK])
        panel(inside,BLACK)
        paths(end,[(s*.972,.495,2.242),(s*1.007,.488,2.265),(s*1.009,.467,2.26),
                   (s*.997,.357,2.272),(s*.965,.311,2.36),(s*.939,.256,2.283)],RUBBER)
        if not lite:
            for j in range(6):
                box(s*.518,.505,2.693+j*.021,.374,.005,.005,BLACK)
    box(0,.307,2.637,.89,.096,.253,BLACK)
    box(0,.298,2.776,.602,.087,.085,RUBBER)
    box(0,.355,2.749,.614,.052,.181,TRIM)
    box(0,.464,2.73,.505,.177,.025,BLACK)
    box(0,.267,2.802,.118,.081,.042,RUBBER)
    if not lite:
        box(0,.268,2.825,.086,.058,.011,BLACK)
        box(0,.571,2.675,.064,.029,.031,BLACK)
        solid(0,.573,2.693,.019,.019,.003,SILVER,.9,8)
        box(0,.545,2.691,.307,.007,.032,(13,0x99a0ac))

    # Visible through the exterior glass: high-backed front buckets, rear bench,
    # full-width dashboard, centre tablet, upper door trim and steering yoke.
    from seats import upholstery,side_trim,rear_cabin
    def quilt(rows,mat,loop=False):
        start=len(pts);n=len(rows[0])
        for row in rows:pts.extend(row)
        for i in range(len(rows)-1):
            for j in range(n if loop else n-1):
                a=start+n*i+j;b=start+n*i+(j+1)%n
                faces.append((a,b,b+n,a+n));styles.append(mat)
    for s in (-1,1):
        upholstery(15,lite,quilt,panel,tube,solid,.405*s,.091,.58,1.516)
        upholstery(15,lite,quilt,panel,tube,solid,.405*s,.704,.62,1.389,True)
        if lite:continue
        side_trim(15,quilt,panel,tube,solid,s,.405,.091,.58,1.516,.773)
        box(s*.852,1.012,-.114,.102,.318,2.067,RUBBER)
        box(s*.792,1.134,-.114,.008,.018,2.065,(13,0x9eb8cc))
    if not lite:
        solid(0,.624,-.152,.238,.223,.715,RUBBER,.362,12)
        solid(0,.747,-.014,.225,.062,.339,(87,0x282932),.467,16)
        for s in (-1,1):
            tube([(s*.094,.772,.107),(s*.094,.777,-.099),(s*.088,.769,-.161)],.0023,(88,0x898e91),4)
            solid(.048*s,.744,-.298,.085,.012,.085,TRIM,.859,12)
            solid(.048*s,.751,-.298,.076,.009,.076,BLACK,.877,12)
        rear_cabin(15,quilt,panel,tube,solid,.091,.58,1.516,.704)
    cowl=len(styles)
    box(0,1.061,-1.04,1.786,.172,.641,RUBBER)
    box(0,1.078,-.71,1.637,.089,.031,(13,0xb9bdc6))
    box(0,1.12,-.676,1.622,.007,.021,(13,0xa3cfff))
    box(0,1.143,-.607,.427,.267,.023,BLACK)
    box(0,1.144,-.592,.397,.239,.007,(13,0x27384c))
    if not lite:

        steering=[(-.581,1.137,-.523),(-.544,1.234,-.508),(-.263,1.234,-.508),
                 (-.227,1.137,-.523),(-.282,.996,-.54),(-.532,.996,-.54),(-.581,1.137,-.523)]
        tube(steering,.021,BLACK,8)
        box(-.405,1.124,-.529,.284,.087,.054,BLACK)
    for j in range(cowl,len(styles)):
        k,col=styles[j];styles[j]=(k|128,col)
