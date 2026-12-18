"""Coachbuilt long-tail, F5 and canopy bodies. All gauges in metres."""
from fascias import *

def forebody(o):
    i=o.i
    # A splitter with a rolled leading edge and two swept corner vanes.
    floor=o.d.ground
    lip=[]
    for u in samples(-1,1,o.count(46,20)):
        x=u*o.shoulder(-o.L,floor)*1.063
        y=floor-.008+.026*u**8
        z=.052+.036*u**4
        lip.append([o.front(x,y+a,z+b) for a,b in [(.053,-.18),(.015,-.014),(.007,.013),(-.008,.015),(-.017,-.017),(-.012,-.293)]])
    o.grid(lip,carbon)
    for p in (lip[0],lip[-1]):o.panel(p,carbon)
    grille={16:[(.382,.281),(.732,.326),(.807,.122),(.415,.119)],
            17:[(.382,.277),(.509,.143),(.386,.133)],
            18:[(.359,.219),(.449,.107),(.326,.091)]}[i]
    o.stamp(o.front,mirror(grille),intake,carbon,.014,.151,.018)
    if i==16:
        trim(o,o.front,[(0,.321),(0,.106)],.013,carbon,.034)
    if i==17:
        o.stamp(o.projectTop(1),mirror([(.337,-1.356),(.271,-1.706),(.201,-1.897)]),carbon,seal,.006,.179,.009)
    for s in (-1,1):
        p=lambda x,y,d=0:o.front(x*s,y,d)
        side=o.projectSide(s);h=o.projectTop(s)
        if i==16:
            # Teardrop with a longitudinal guide and three inset low beams.
            sh=[(.666,-2.241),(.749,-2.174),(.803,-1.883),(.722,-1.904),(.655,-2.07),(.63,-2.188)]
            lens(o,h,sh,seal,.015,.321)
            trim(o,h,[(.664,-2.196),(.742,-2.156),(.782,-1.936),(.753,-1.951)],.007,led,.026)
            for n in range(3):projector(o,h,.695+n*.018,-2.146+.072*n,.035,.052,.028)
            o.stamp(p,[(.431,.263),(.689,.282),(.683,.148),(.424,.169)],black,seal,.012,.21,.03)
            trim(o,p,[(.452,.203),(.615,.217)],.008,brushed,.039)
            trim(o,h,[(.493,-1.722),(.523,-1.459)],.008,carbon,.006)
            for j in range(3):
                trim(o,h,[(.603,-1.617+j*.046),(.723,-1.576+j*.046)],.008,seal,.005)
        elif i==17:
            # The long narrow eyebrow sits on top of the rolling front arch.
            shape=[(.555,-2.23),(.642,-2.196),(.77,-1.954),(.803,-1.758),(.729,-1.823),(.616,-2.067)]
            lens(o,h,shape,seal,.015,.192)
            trim(o,h,[(.591,-2.201),(.671,-2.038),(.725,-1.936),(.786,-1.806)],.0074,led,.023)
            for n in range(3):
                x=.637+n*.032;z=-2.088+.073*n
                trim(o,h,[(x,z),(x+.056,z+.023)],.0068,led,.026)
            o.stamp(p,[(.411,.285),(.731,.319),(.714,.162),(.557,.154)],intake,carbon,.021,.259,.018)
            trim(o,p,[(.305,.276),(.343,.15)],.008,black,.034)
            trim(o,p,[(.412,.291),(.533,.148),(.67,.144)],.013,paint,.032)
            for n in range(4):
                z=-1.556+.057*n
                trim(o,h,[(.521,z),(.683,z+.029)],.0088,dark,.006)
        else:
            sh=[(.49,-2.24),(.705,-2.182),(.816,-1.803),(.688,-1.915)]
            lens(o,h,sh,seal,.016,.125)
            trim(o,h,[(.567,-2.203),(.696,-2.163),(.792,-1.883),(.656,-2.006)],.0077,led,.024)
            for n in range(2):projector(o,h,.661+.043*n,-2.115+.086*n,.057,.078,.026)
            o.stamp(p,[(.466,.283),(.745,.298),(.741,.123),(.619,.12),(.613,.208),(.451,.216)],intake,carbon,.014,.088,.019)
            trim(o,p,[(.537,.196),(.612,.123)],.011,black,.025)
            for n in range(4):
                z=-1.426+.066*n
                trim(o,h,[(.539,z),(.677,z-.02)],.007,dark,.006)
        trim(o,side,[(o.d.f-.473,.361),(o.d.f-.441,.397)],.006,amber,.012)
        # A solid vane returns the splitter into the lower side of the nose.
        q=o.d.f-o.d.rf-.053
        o.grid([[side(z,y,d) for y,d in [(floor+.066,-.009),(floor+.015,.026),(floor-.003,.036),(floor-.009,-.081)]]
                for z in samples(-o.L,q,o.count(14,6))],carbon)

def inlet(o,s):
    i=o.i;p=o.projectSide(s)
    # Side duct mouth, deep inner mesh and a painted folded lip.
    sh={16:[(-.749,.554),(-.269,.569),(.415,.634),(.831,.744),(.673,.437),(.37,.211),(-.512,.201),(-.644,.281)],
        17:[(.149,.706),(.681,.786),(.959,.691),(.784,.369),(.429,.343),(.149,.448)],
        18:[(-.805,.377),(-.214,.434),(.691,.631),(.972,.679),(.699,.279),(.481,.174),(-.668,.157)]}[i]
    # A recessed side channel feeds a smaller vertical radiator throat.
    # The sill and shoulder turn into the opening on different curves.
    center={16:(.518,.437),17:(.632,.562),18:(.632,.416)}[i]
    outline3=outline(sh,.207,o.count(4,2),.071)
    def line(scaleY,scaleZ,lip):
        return [p(mix(center[0],z,scaleZ),mix(center[1],y,scaleY),lip(z,y)) for z,y in outline3]
    rim=line(1.,1.,lambda z,y:-.008)
    roll=line(.96,.975,lambda z,y:.014+.019*ease((z+.19)/.73))
    crease=line(.896,.871,lambda z,y:.031+.041*ease((z+.33)/.818))
    frame=line(.765,.637,lambda z,y:.029+.021*ease((z+.33)/.818))
    o.grid([rim,roll,crease],paint if i!=18 else graphite,True)
    o.grid([crease,frame,line(.735,.554,lambda z,y:.01)],carbon if i!=17 else black,True)
    inside=[(mix(center[0],z,.624),mix(center[1],y,.814)) for z,y in sh]
    o.stamp(p,inside,intake,seal,.01,.211,.012)
    if i==16:
        # Sculpted door skin overlaps the front of the scalloped inlet.
        blade=[]
        for t in steps(o.count(18,8)):
            z=mix(-.724,.489,t)
            tip=.32*ease((t-.73)/.27)
            blade.append([p(z-.138*v*t**3,.585-.318*v+.082*t+tip*v*.64,
                      -.005+.126*bump(t)**.681*(1.29-v*.573)+.075*t**4)
                       for v in steps(8)])
        o.grid(blade,paint)
        o.grid([[v,p(w,y,.012)] for v in blade[-1] for x,y,w in [v]],carbon)
        o.trace([r[-1] for r in blade],.017,carbon)
        o.trace([r[3] for r in blade],.005,graphite)
    if i==17:
        # Continue painted shoulder into the lip ahead of the rear tire.
        o.grid([[p(.093+.663*t-.117*v,.708+.07*t-.197*v*(1-t),.007+.065*v*t)
            for v in steps(5)] for t in steps(o.count(18,6))],paint)
    if i==18:
        blade=[]
        for t in steps(o.count(17,7)):
            z=mix(-.76,.58,t)
            top=.392+.136*t+.12*t**4
            blade.append([p(z,top+y,u) for u,y in [(0.,.043),(.037,.009),(.097,-.061),(.108,-.085),(.036,-.123),(0.,-.132)]])
        o.grid(blade,carbon)
        o.trace([row[1] for row in blade],.008,metal)
        o.stamp(p,[(.201,.297),(.749,.503),(.699,.335),(.421,.208)],carbon,None,0,.19,.029)
        trim(o,p,[(-.612,.162),(.564,.185),(.914,.573)],.016,graphite,.029)
    blade=[]
    for t in steps(o.count(24,8)):
        z=mix(o.d.f+o.d.rf+.033,o.d.r-o.d.rr-.055,t)
        y=o.d.ground+.013+.13*t**6+.048*(1-t)**8
        blade.append([p(z,y+.041,-.006),p(z,y+.008,.041),p(z,y-.023,.058),p(z,o.d.ground-.012,-.061)])
    o.grid(blade,carbon)
    if i==17: o.trace([r[1] for r in blade],.0041,metal)
    if not o.lite:
        # A wing mirror neck with a continuous brushed outer edge.
        trim(o,p,[(-.867,.654),(-.723,.737),(-.614,.749)],.006,black,.016)

def deck(o):
    i=o.i
    d=o.d
    start=d.roof[-1]+.018
    vent=o.projectTop(1)
    end=o.L-.121
    sh=mirror([(.389,start),(.367,mix(start,end,.47)),(.247,end)])
    o.stamp(vent,sh,intake,carbon,.023,.198,.013)
    for z in samples(start+.045,end-.078,o.count(12,6)):
        trim(o,vent,[(-.29,z),(.0,z-.043),(.29,z)],.012,carbon,.029)
    if i==17:
        # Central bridge from the roof intake, curved towards the deck.
        span=[]
        for t in steps(o.count(22,7)):
            z=mix(.157,2.073,t)
            rise=o.H+.027-.332*t*t
            width=.169-.061*t
            span.append([(width*u,rise-.059*u*u,z) for u in samples(-1,1,8)]+[(.123,rise-.134,z),(-.123,rise-.134,z)])
        o.grid(span,carbon,True)
        o.panel(span[0],seal);o.panel(span[-1],carbon)
    for s in (-1,1):
        p=o.projectTop(s)
        if i==16:
            # Two separately cambered vertical stabilisers over the long tail.
            fin=[]
            for t in steps(o.count(18,8)):
                z=1.235+t*.879
                x=.326+.107*t
                a,b,c=p(x,z,-.007)
                rise=.198*min(1.,t/.586,(1-t)/.206)+.008
                fin.append([(a+s*u,b+v,c+w) for u,v,w in
                     [(-.032,0.,0.),(-.006,rise,z*.103),(.009,rise-.003,z*.106),(.029,.042,0.),(.037,0.,0.)]])
            o.grid(fin,carbon,True)
            for q in (fin[0],fin[-1]):o.panel(q,carbon)
            o.trace([r[2] for r in fin],.0036,graphite)
        if i==18:
            # Outer flying buttress and kicked-up trailing fence.
            span=[]
            for t in steps(o.count(18,8)):
                z=mix(1.275,2.232,t)
                x,y,q=p(.432+.138*t,z,-.006)
                rise=.195*ease(t/.82)
                span.append([(x+s*dx,y+dy,q+dz) for dx,dy,dz in [
                    (-.067,.028,0),(.144*t,rise,-.026),(.174*t,rise+.014,0),
                    (.19*t,rise,.032),(.041,.009,.023),(.005,-.036,0)]])
            o.grid(span,carbon,True);o.panel(span[-1],carbon)
        else:
            for j in range(o.count(5,3)):
                z=start+.134+j*.071
                trim(o,p,[(.501,z),(.62,z+.02)],.008,seal,.009)

def tail(o):
    i=o.i
    cut={16:[(.003,.675),(.409,.713),(.797,.668),(.846,.574),(.877,.311),(.796,.174)],
         17:[(.273,.668),(.497,.701),(.839,.671),(.831,.488),(.517,.31),(.432,.216)],
         18:[(.036,.663),(.611,.663),(.846,.578),(.893,.268),(.794,.164)]}[i]
    o.stamp(o.rear,mirror(cut),intake,carbon,.02,.136,.015)
    # Laminate the diffuser; use the same swept section to locate its ribs.
    height=curve({16:[(0,.434),(.254,.401),(.389,.284),(.783,.212),(.848,.25)],
                  17:[(0,.305),(.341,.326),(.497,.239),(.769,.26),(.86,.199)],
                  18:[(0,.169),(.168,.426),(.369,.502),(.761,.462),(.853,.312)]}[i])
    def diffuser(x):
        a=abs(x);h=height(a)
        return [o.rear(x,y,z) for y,z in [(h+.022,.01),(h,.045),(h-.024,.047),
            (h-.071,.039),(.118,.018),(.087,.073),(.064,.069),(.078,-.292)]]
    rows=[diffuser(x) for x in samples(-.835,.835,o.count(48,18))]
    o.grid(rows[:],carbon)
    o.trace([r[1] for r in rows],.007,graphite)
    for s in (-1,1):
        p=lambda x,y,d=0:o.rear(s*x,y,d)
        if i==16:
            sh=[(.329,.742),(.564,.802),(.749,.796),(.839,.758),(.686,.709),(.461,.719)]
            lens(o,p,sh,dark,.018,.245)
            trim(o,p,[(.366,.737),(.598,.749),(.725,.757),(.794,.769),(.661,.781),(.536,.776)],.009,red,.034)
            trim(o,p,[(.381,.465),(.597,.473)],.009,reflector,.027)
            o.stamp(p,[(.796,.551),(.852,.604),(.858,.39),(.777,.275)],seal,carbon,.012,.197,.022)
        elif i==17:
            sh=[(.275,.725),(.636,.783),(.798,.747),(.827,.666),(.699,.546),(.349,.553)]
            lens(o,p,sh,seal,.023,.236)
            trim(o,p,[(.322,.701),(.531,.724),(.663,.734),(.764,.715),(.794,.679),(.693,.598),(.499,.594)],.011,red,.039)
            trim(o,p,[(.357,.663),(.577,.681),(.726,.666)],.005,metal,.038)
            for j in range(7):
                trim(o,p,[(.398+j*.04,.627),(.419+j*.04,.65)],.005,ruby,.034)
            o.stamp(p,[(.403,.437),(.683,.476),(.831,.411),(.801,.249),(.472,.224)],intake,carbon,.016,.163,.023)
            trim(o,p,[(.286,.263),(.376,.35),(.5,.431),(.724,.446),(.797,.387)],.012,paint,.032)
        else:
            shape=[(.231,.705),(.454,.783),(.715,.767),(.84,.66),(.725,.644),(.394,.658)]
            lens(o,p,shape,seal,.017,.179)
            trim(o,p,[(.331,.687),(.657,.689),(.764,.688),(.683,.736),(.538,.747)],.011,red,.031)
            trim(o,p,[(.422,.715),(.646,.715)],.0057,ruby,.029)
            o.stamp(p,[(.398,.44),(.687,.453),(.802,.288),(.575,.266)],seal,carbon,.008,.215,.063)
        for j in ([.302,.467,.695] if i==16 else [.114,.256,.452] if i==17 else [.225,.431,.76]):
            sh=diffuser(j)
            end=sh[1][1]
            z=sh[1][2]
            rib=[(.078,z-.329),(.046,z+.055),(.108,z+.084),(end-.021,z+.039),(end-.01,z-.046)]
            for offset in (-.008,.008):o.panel([(s*(j+offset),y,w) for y,w in rib],carbon)
            o.grid([[(s*(j+dx),y,w) for dx in (-.008,.008)] for y,w in rib+[rib[0]]],graphite)
    if i==16:
        o.stamp(o.rear,mirror([(.161,.634),(.132,.458),(.052,.446)]),seal,brushed,.009,.247,.036)
    if i==17:
        o.stamp(o.rear,rect(0,.566,.605,.168),seal,graphite,.007,.198,.031)
    for s in (-1,1):
        p=o.projectSide(s)
        z=o.L
        g=[(z-.46,.219),(z-.292,.38),(z-.096,.529),(z,.545),(z,.237),(z-.096,.14)]
        o.stamp(p,g,carbon,seal,.007,.274,.013)
        trim(o,p,[(z-.287,.268),(z-.103,.433),(z-.041,.5)],.008,graphite,.023)
        trim(o,p,[(z-.223,.725),(z-.102,.736),(z-.044,.738)],.0045,reflector,.005)
        y,w=o.d.plate
        diode(o,o.rear,s*w*.292,y+.082,.048,.009,.028,metal)

def fit(o):
    forebody(o)
    for s in (-1,1):inlet(o,s)
    deck(o)
    tail(o)
