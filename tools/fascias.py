"""The panel, bezel, reflector, lamp guide and clear cover are separate skins.
All coordinates are in metres in local car space. The bumper and the overlying
pieces use the same curved projections on both levels of detail.
"""
from sculpt import *

reflect=(13,0x67161a)
smoke=(13,0x1b1720)
brushed=(25,0x858994)
stripe=(16,0xf41a0e)

def mirror(half):
    return [(-x,y) for x,y in reversed(half)]+half

def trim(o,proj,points,r,material,depth=.024,loop=False):
    """Interpolate lines in panel space before projecting onto the sheet."""
    out=[]
    for a,b in zip(points,points[1:]+(points[:1] if loop else [])):
        N=max(1,round(hypot(b[0]-a[0],b[1]-a[1])/o.count(.055,.113)))
        for t in steps(N)[:-1]:out.append(proj(*tween(a,b,t),depth))
    out.append(proj(*(points[0] if loop else points[-1]),depth))
    o.trace(out,r,material,o.count(6,4))

def pipe(o,p,loop,r=.012,color=red,depth=.027,rounding=.25):
    pts=outline(loop,rounding,o.count(4,1),o.count(.056,.132))
    o.trace([p(x,y,depth) for x,y in pts+[pts[0]]],r,color,o.count(6,4))

def lens(o,p,shape,mat=smoke,depth=.016,corners=.155):
    o.stamp(p,shape,mat,seal,.009,corners,depth)
    if not o.lite:o.stamp(p,shape,clear,None,0,corners,depth+.029)

def diode(o,p,x,y,w,h,depth=.025,color=led):
    o.stamp(p,rect(x,y,w,h),color,None,0,.166,depth)

def return_lens(o,s,x0,z0,layers):
    """Fold the light round the real rear corner, following both sheets.
    A straight chord from the fascia to the fender would cut through paint."""
    # Slight positive thickness at the join is shared by the two surfaces.
    def path(y):
        x1=o.shoulder(o.L,y)
        cap=[]
        for t in steps(o.count(6,3)):
            x,q,z=o.rear(s*mix(x0,x1,t),y,.024-.012*t)
            cap.append((x+s*.01*t*t,q,z))
        for t in steps(o.count(7,4))[1:]:
            x,q,z=o.side(s,mix(o.L,z0,t),y,.01)
            cap.append((x,q,z+.012*(1.-t)**2))
        return cap
    for lo,hi,finish in layers:
        o.grid([path(y) for y in samples(lo,hi,2 if hi-lo>.044 else 1)],finish)

def install_rear(o):
    d=o.d;i=o.i;py,pw=d.plate
    # The lower mask forms a deep exhaust surround. Its upper edge defines the
    # rear valance, its bottom rolls back into the floor between the wheels.
    edge={
      6:[(.34,.319),(.428,.372),(.746,.367),(.821,.292)],
      7:[(.276,.296),(.525,.368),(.786,.372),(.833,.276)],
      8:[(.247,.401),(.519,.414),(.744,.426),(.849,.497)],
      9:[(.335,.277),(.57,.321),(.793,.349),(.848,.272)],
      10:[(.364,.343),(.596,.376),(.759,.331),(.797,.25)],
      11:[(.366,.403),(.574,.41),(.807,.446),(.865,.416)],
      12:[(.371,.371),(.603,.376),(.804,.405),(.826,.347)],
      13:[(.298,.343),(.527,.37),(.803,.392),(.865,.503)],
      14:[(.371,.367),(.567,.386),(.738,.371),(.796,.338)]
    }[i]
    height=curve(edge)
    # Sweep the diffuser over the lower valance. Horizontal samples preserve
    # the deeply curved return under the rear bumper.
    sh=d.ground
    sw=edge[-1][0]
    rows=[];tips=[]
    for x in samples(-sw,sw,o.count(40,14)):
        h=height(abs(x))
        floor=sh+.009
        row=[o.rear(x,mix(h,floor,t),.014+sin(t*pi)*.009) for t in steps(o.count(8,3))]
        rows.append(row)
        tips.append([row[-1],o.rear(x,sh-.018,.038),o.rear(x,sh-.038,.021),
                     o.rear(x,sh-.014,-.177)])
    o.grid(rows,dark);o.grid(tips,black if i in (8,12,14) else seal)
    o.trace([row[0] for row in rows],.008,seal,5)
    if i not in (8,10,13):
        # Painted surround with a shadowed lip, recessed above the bumper.
        # Follow its curved section explicitly instead of spanning it with a
        # fan of triangles, which pierces sharply raked deck lids.
        bottom=pw*(.653 if i in (6,11,14) else .716)
        top=pw*(.747 if i in (6,11,14) else .606)
        rows=[]
        for t in steps(o.count(12,6)):
            y=py+mix(.098,-.081,t)
            w=mix(top,bottom,ease(t))
            rows.append([o.rear(x*w,y,.011+.003*(1.-x*x)) for x in samples(-1,1,o.count(14,7))])
        o.grid(rows,dark if i==12 else paint)
        o.trace(rows[0],.0045,seal,o.count(6,4))
        for sideIndex in [0,-1]:o.trace([r[sideIndex] for r in rows],.0036,black,o.count(6,4))
    if not o.lite:
        for s in (-1,1):
            x=s*pw*.301
            diode(o,o.rear,x,py+.081,.061,.006,.015,metal)
            # Flush circular parking sensors, a camera over the plate.
            x=s*(.764 if i!=10 else .645)
            y=max(edge[-1][1]+.042,.479)
            o.stamp(o.rear,oval(x,y,.029,.029,1,13),paint,black,.003,0,.006)
        o.stamp(o.rear,oval(0,py+.082,.019,.018,1,10),seal,metal,.003,0,.018)
    # Cars with a full-width strip have a single continuous lens and a shaped
    # light guide. The ends sweep up and turn back toward the centre.
    if i==9:
        shape=mirror([(.658,.902),(.807,.868),(.854,.814),(.85,.726),(.725,.697),(.466,.696)])
        lens(o,o.rear,shape,seal,.017,.137)
        light=mirror([(.657,.871),(.798,.845),(.818,.797),(.801,.746),(.635,.724),(.433,.724)])
        pipe(o,o.rear,light,.015,red,.032,.143)
    if i==10:
        # A narrow unbroken red blade sits in a wider black recess. Its
        # crowned cover follows the end stations instead of clipping the lid.
        bars=[]
        for u in samples(-1,1,o.count(52,20)):
            x=.712*u;h=.752+.018*u**6
            bars.append([o.rear(x,h+y+.004*u**8*t,d) for t,(y,d) in enumerate(
                [(.037,-.003),(.036,.02),(.018,.022),(-.026,.023),(-.064,.019),(-.07,-.003)])])
        o.grid(bars,seal)
        for y,r,m in [(.014,.003,reflect),(.006,.009,red),(-.009,.004,ruby)]:
            o.trace([o.rear(u*.712,.752+y+.018*u**6,.032) for u in samples(-1,1,o.count(54,20))],r,m,6)
        if not o.lite:
            o.grid([[o.rear(u*.712,.752+y+.018*u**6,d) for u in samples(-1,1,44)]
                    for y,d in [(.029,.021),(.014,.043),(-.012,.045),(-.049,.027)]],clear)
    if i==13:
        shape=mirror([(.441,.784),(.711,.763),(.849,.737),(.895,.626),(.842,.397),(.661,.317),(.331,.34)])
        o.stamp(o.rear,shape,intake,seal,.018,.238,.017)
        o.stamp(o.rear,mirror([(.249,.548),(.391,.481),(.353,.365),(.204,.327)]),black,graphite,.007,.153,.023)
        strip=mirror([(.516,.69),(.783,.716),(.842,.689),(.85,.622),(.761,.6),(.409,.606)])
        lens(o,o.rear,strip,reflect,.026,.216)
        trim(o,o.rear,mirror([(.386,.656),(.633,.664),(.778,.68)]),.012,red,.044)
    if i in (11,14):
        o.stamp(o.rear,rect(0,.844 if i==11 else .818,1.202,.04 if i==11 else .028),graphite,seal,.004,.089,.017)
    # Central brake lamp with narrow dark frame, set into the body on low-deck cars.
    if i in (7,8,9,12):
        y=o.belt(o.L)-.025
        o.stamp(o.rear,rect(0,y,.298,.023),reflect,seal,.003,.197,.013)
        diode(o,o.rear,0,y,.269,.008,.019,red)
    if i in (6,11):
        q=d.roof[3]+.054
        vals=[]
        for x in samples(-.253,.253,12):
            pos=o.roof_point(q,x)
            vals.append((pos[0],pos[1]+.003,pos[2]+.018))
        o.trace(vals,.017,seal);o.trace([(x,y+.003,z+.013) for x,y,z in vals],.007,red)
    for s in (-1,1):
        p=lambda x,y,t=0:o.rear(s*x,y,t)
        side=o.projectSide(s)
        # Model-specific lenses and outer shoulder returns.
        if i==6:
            shape=[(.429,1.063),(.807,1.088),(.843,1.041),(.841,.912),(.517,.894),(.434,.956)]
            lens(o,p,shape,dark,.018,.197)
            inset=[(.454,1.049),(.796,1.071),(.826,1.031),(.82,.989),(.485,.973)]
            o.stamp(p,inset,reflect,None,0,.119,.028)
            trim(o,p,[(.45,1.021),(.461,1.047),(.592,1.055),(.81,1.068)],.011,stripe,.033)
            trim(o,p,[(.462,.991),(.666,1.0),(.82,1.011)],.012,ruby,.032)
            trim(o,p,[(.524,.931),(.649,.939),(.813,.953)],.012,chrome,.026)
            if not o.lite:
                for x in samples(.489,.801,13):
                    y=.995+.054*(x-.489)
                    trim(o,p,[(x,y+.043),(x+.009,y)],.005,ruby,.031)
                for x in samples(.549,.79,10):
                    y=.932+.053*(x-.549)
                    trim(o,p,[(x,y-.011),(x+.003,y+.013)],.0025,black,.039)
            # A wrap lens follows the fender right to its shared corner with
            # the rear cap. Both LED guides turn inwards at the joint.
            o.stamp(side,[(2.067,1.061),(2.344,1.073),(2.361,.917),(2.142,.934)],reflect,seal,.008,.182,.007)
            bend=lambda y:o.L-.101+.024*(y-.96)
            return_lens(o,s,.803,2.311,[(.914,.942,seal),(.942,.964,metal),(.964,.99,black),(.99,1.024,ruby),(1.024,1.052,reflect),(1.052,1.069,stripe),(1.069,1.08,dark)])
            trim(o,side,[(2.115,1.048),(2.251,1.055),(bend(1.061),1.061)],.008,ruby,.009)
            trim(o,side,[(2.176,.954),(bend(.953),.953)],.009,metal,.008)
            o.stamp(p,[(.671,.481),(.828,.495),(.806,.436),(.713,.424)],reflector,dark,.008,.137,.009)
        elif i==7:
            shape=[(.312,.819),(.785,.83),(.83,.776),(.806,.681),(.423,.663),(.334,.697)]
            lens(o,p,shape,smoke,.018,.204)
            for dx in [0,.226]:
                rise=.01 if dx else 0.
                ring=[(dx+x,rise+y) for x,y in [(.343,.762),(.356,.794),(.503,.793),(.554,.765),(.569,.724),(.559,.692),(.393,.693),(.354,.722)]]
                pipe(o,p,ring,.011,red,.031,.271)
                trim(o,p,[(dx+.38,rise+.744),(dx+.53,rise+.744)],.01,metal,.028)
                if not o.lite:
                    trim(o,p,[(dx+.384,rise+.757),(dx+.515,rise+.757)],.003,brushed,.033)
                    trim(o,p,[(dx+.399,rise+.718),(dx+.539,rise+.718)],.003,ruby,.03)
            o.stamp(p,rect(.693,.392,.198,.028),reflector,dark,.004,.229,.012)
        elif i==8:
            shape=[(.302,.748),(.373,.783),(.768,.791),(.85,.745),(.82,.646),(.391,.619),(.33,.643)]
            lens(o,p,shape,seal,.019,.062)
            for x in (.357,.582):
                rise=.019 if x>.5 else 0
                path=[(x+.018,.674+rise),(x+.061,.646+rise),(x+.215,.656+rise),(x+.198,.716+rise),(x+.139,.745+rise),(x+.056,.747+rise)]
                trim(o,p,path,.014,red,.032)
                trim(o,p,[(x+.062,.704+rise),(x+.159,.697+rise)],.008,metal,.029)
            o.stamp(p,[(.589,.594),(.813,.635),(.811,.487),(.698,.452),(.571,.451)],intake,seal,.009,.144,.017)
            trim(o,p,[(.55,.416),(.829,.452)],.009,reflector,.026)
            if not o.lite:
                for h in (.486,.528,.568):trim(o,p,[(.631,h),(.803,h+.015)],.006,graphite,.022)
        elif i==9:
            trim(o,p,[(.402,.793),(.595,.796),(.777,.81)],.011,metal,.032)
            if not o.lite:
                for u in samples(.469,.742,13):
                    trim(o,p,[(u,.784),(u+.01,.809)],.002,dark,.046)
            o.stamp(p,[(.802,.586),(.872,.594),(.851,.363),(.802,.335)],intake,seal,.006,.247,.016)
            trim(o,side,[(1.997,.666),(2.061,.43)],.011,reflector,.019)
        elif i==10:
            trim(o,p,[(.426,.714),(.61,.714),(.69,.727)],.005,metal,.028)
            if not o.lite:
                for t in steps(9):
                    x=.493+.18*t
                    trim(o,p,[(x,.723+.007*t*t),(x+.011,.737+.008*t*t)],.003,ruby,.032)
            # Side intake, reflector and fin behind the rear tire.
            o.stamp(p,[(.574,.402),(.763,.417),(.783,.289),(.735,.206),(.596,.208)],intake,seal,.016,.239,.021)
            trim(o,p,[(.518,.439),(.754,.451)],.009,reflector,.031)
            return_lens(o,s,.701,o.L-.154,[(.73,.768,smoke),(.768,.785,red),(.785,.793,dark)])
        elif i==11:
            lens(o,p,[(.302,.905),(.818,.958),(.869,.904),(.821,.81),(.539,.771),(.389,.798)],smoke,.019,.087)
            trim(o,p,[(.337,.89),(.623,.911),(.836,.931)],.012,red,.032)
            for n in range(7):
                x=.416+n*.055
                pos=.82+.051*(n/6)**2
                trim(o,p,[(x-.019,pos+.041),(x+.014,pos+.012),(x+.005,pos-.014)],.0095,red,.029)
            trim(o,p,[(.663,.81),(.824,.858),(.838,.906)],.008,red,.03)
            trim(o,p,[(.777,.307),(.839,.398)],.009,reflector,.038)
            return_lens(o,s,.79,o.L-.197,[(.852,.907,reflect),(.907,.927,red),(.927,.941,smoke)])
        elif i==12:
            for x,r in [(.472,.091),(.713,.119)]:
                def roundel(k):return oval(x,.786,r*2*k,r*2*k,1,o.count(30,14))
                lens(o,p,roundel(1),reflect,.021,0)
                pipe(o,p,roundel(.763),.016,red,.035,0)
                o.stamp(p,roundel(.469),metal if x>.5 else graphite,black,.006,0,.037)
                if not o.lite:
                    pipe(o,p,roundel(.417),.004,chrome,.04,0)
                    pipe(o,p,roundel(.916),.004,ruby,.041,0)
            trim(o,p,[(0,.341),(.344,.343),(.433,.148),(.775,.148)],.007,metal,.033)
        elif i==13:
            trim(o,p,[(.778,.68),(.81,.676),(.815,.648),(.789,.628),(.499,.624)],.0095,red,.044)
            trim(o,p,[(.299,.309),(.561,.323),(.833,.365)],.007,graphite,.043)
        elif i==14:
            lens(o,p,[(.296,.861),(.541,.893),(.729,.884),(.804,.796),(.794,.754),(.486,.744),(.334,.772)],smoke,.017,.133)
            trim(o,p,[(.327,.844),(.534,.865),(.587,.86),(.611,.848),(.626,.825),(.628,.783),(.745,.79)],.012,red,.032)
            trim(o,p,[(.629,.784),(.523,.782),(.428,.779),(.347,.791)],.009,red,.032)
            trim(o,p,[(.61,.84),(.609,.802),(.62,.789)],.009,ruby,.032)
            # Smoked lens turns the corner under the deck line.
            o.stamp(side,[(o.L-.388,.776),(o.L-.139,.861),(o.L-.06,.853),(o.L-.062,.742),(o.L-.354,.754)],smoke,seal,.005,.21,.006)
            return_lens(o,s,.742,o.L-.128,[(.751,.789,smoke),(.789,.806,reflect),(.806,.85,smoke)])
            trim(o,p,[(.374,.816),(.518,.823),(.558,.812)],.007,graphite,.029)
            trim(o,p,[(.6,.451),(.743,.458)],.009,reflector,.021)
            trim(o,p,[(.466,.928),(.476,.888),(.47,.745),(.363,.536),(.095,.525),(.0,.525)],.0042,seal,.032)
        # Reflector and lower vent panels have a rolled, dark lip, and hide the
        # inboard ends of the actual tubular outlet geometry.
        if d.tip[2]:
            x,r,n=d.tip
            if i!=13:
                dx=.147*(n-1)
                width=2.45*r+dx if i!=11 else 3.11*r
                shape=oval(x+dx*.5,.237,width,r*2.32,.671,o.count(20,10))
                o.stamp(p,shape,seal,black,.008,0,.026)
        if i in (7,8,10,12,13):
            for x in ([.396,.556,.69] if i==13 else [.116,.307]):
                y=sh-.011
                z=o.rear(x,y)[2]
                sub=[(y-.047,z-.204),(y-.051,z+.028),(y+.158,z+.051),(y+.227,z-.081)]
                for a in (-.009,.009):
                    o.panel([(s*(x+a),y,z) for y,z in sub],dark)
                for a,b in zip(sub,sub[1:]):
                    o.panel([(s*(x-.009),*a),(s*(x+.009),*a),(s*(x+.009),*b),(s*(x-.009),*b)],black)
    if i==10:
        top=o.projectTop(1)
        shape=[(-.447,1.667),(.447,1.667),(.48,1.937),(-.48,1.937)]
        o.stamp(top,shape,intake,seal,.012,.14,.012)
        for x in samples(-.414,.414,o.count(20,10)):
            trim(o,top,[(x,1.686),(x*1.079,1.931)],.009,black,.024)
        for s in (-1,1):trim(o,top,[(s*.016,1.677),(s*.016,1.916)],.006,ruby,.032)
        # Raised wing on two swept uprights. The backlight is visible
        # through the gap below the wing when seen from chase height.
        for s in (-1,1):
            o.grid([[(s*x,y,z) for x in (.387,.438)] for y,z in
                [(.854,1.88),(.963,1.934),(.968,2.057),(.918,2.044),(.854,1.964),(.854,1.88)]],black)
        wing=[]
        for u in samples(-1,1,o.count(36,16)):
            z=2.028-.105*u**4
            y=.991-.026*u*u-.035*u**8
            wing.append([(u*.715,y+a,z+b) for a,b in [
                (-.014,-.115),(.007,-.091),(.019,.057),(.024,.124),(.019,.137),
                (-.005,.131),(-.022,.09),(-.031,-.076)]])
        o.grid(wing,paint,True)
        o.panel(wing[0],dark);o.panel(wing[-1],dark)
        o.trace([r[5] for r in wing[6:-6]],.006,red)
    if i==12:diode(o,o.rear,0,.186,.206,.025,.041,reflector)
    tailgate(o)

def tailgate(o):
    """Sweep the shut lines, load sill and bumper creases at the same stations
    as the skin and the car-specific lenses, including in the chase camera."""
    i=o.i;d=o.d
    def band(w,h,camber,profile,coating=paint):
        # Each cross-section is a list of (height, stand-off) points. The
        # crown fades into the body, avoiding exposed ends at oblique angles.
        ribs=[]
        for u in samples(-1,1,o.count(26,12)):
            x=w*u;y=h+camber*u*u
            ribs.append([o.rear(x,y+dy,mix(-.004,lift,1-abs(u)**8)) for dy,lift in profile])
        o.grid(ribs,coating)
    if i==6:
        # Raised pull above the number plate, lower release recess, sill tread.
        band(.468,.894,.004,[(.04,-.004),(.011,.011),(.002,.026),(-.013,.014),(-.019,-.002)])
        band(.61,.707,.014,[(.017,-.003),(.002,.009),(-.008,.017),(-.027,-.005)])
        band(.689,.519,.019,[(.02,-.006),(.015,.013),(-.004,.019),(-.015,.02),(-.021,-.005)],dark)
        band(.691,.368,.012,[(.036,-.007),(.014,.009),(-.014,.022),(-.023,-.007)])
        band(.343,.268,.004,[(.026,.008),(.02,.033),(-.026,.029),(-.035,.015)],carbon)
        o.stamp(o.rear,[(-.096,.631),(.096,.631),(.076,.588),(-.076,.588)],seal,graphite,.007,.188,.014)
        trim(o,o.rear,[(-.067,.612),(.067,.612)],.006,brushed,.02)
        if not o.lite:
            for x in samples(-.57,.57,26):
                y=.513+.019*(x/.689)**2
                trim(o,o.rear,[(x-.005,y-.006),(x+.004,y+.012)],.002,black,.021)
            for y,h in [(.805,.008),(.757,.008)]:
                trim(o,o.rear,[(-.278,y),(-.244,y)],h,graphite,.012)
    if i==7:
        band(.81,.662,.012,[(.013,-.006),(.007,.009),(0,.018),(-.017,-.004)])
        band(.745,.375,.013,[(.022,-.004),(.01,.019),(-.012,.024),(-.019,-.007)])
    if i==8:
        band(.713,.448,.002,[(.028,-.006),(.009,.022),(-.009,.021),(-.018,-.005)])
        band(.53,.232,.027,[(.017,.009),(.009,.046),(-.012,.049),(-.026,.011)],black)
    if i==9:
        band(.647,.689,.004,[(.015,-.004),(.006,.013),(-.006,.016),(-.019,-.006)])
        band(.66,.339,.011,[(.014,-.008),(.006,.016),(-.015,.019),(-.023,-.006)])
        band(.516,.264,.025,[(.017,.014),(.008,.041),(-.013,.038),(-.026,.009)],carbon)
    if i==10:
        band(.72,.671,.031,[(.018,-.006),(.008,.018),(-.008,.014),(-.027,-.005)])
        band(.629,.31,.02,[(.031,.012),(.022,.042),(-.009,.046),(-.037,.018)],dark)
    if i==11:
        band(.717,.512,.025,[(.024,-.003),(.02,.009),(.004,.015),(-.011,.016),(-.027,-.007)])
        band(.836,.425,.045,[(.021,-.005),(.009,.017),(-.02,.024),(-.026,-.006)],graphite)
        band(.68,.247,.021,[(.03,.012),(.021,.031),(-.006,.033),(-.018,.012)],intake)
    if i==12:
        band(.56,.721,.009,[(.03,-.005),(.014,.014),(.003,.021),(-.018,-.005)])
        band(.774,.433,.004,[(.02,-.007),(.012,.014),(-.011,.019),(-.016,-.007)])
    if i==13:
        band(.798,.749,-.028,[(.039,-.005),(.021,.026),(.003,.033),(-.018,.007)],dark)
        band(.797,.322,.059,[(.031,.008),(.021,.046),(-.016,.044),(-.026,.009)],carbon)
    if i==14:
        band(.525,.734,.026,[(.007,-.004),(.003,.014),(-.004,.019),(-.012,-.005)],graphite)
        band(.651,.492,.027,[(.039,-.003),(.011,.013),(.003,.017),(-.033,-.006)])
        band(.755,.332,.03,[(.024,.008),(.014,.026),(-.008,.032),(-.014,.018)],black)
    for s in (-1,1):
        p=lambda x,y,t=0:o.rear(s*x,y,t)
        if i==6:
            trim(o,p,[(.68,1.127),(.676,1.075),(.676,.91)],.005,seal,.041)
            trim(o,p,[(.676,.911),(.691,.788),(.679,.655),(.65,.576),(.617,.554),(.49,.543),(.1,.536),(.0,.536)],.005,seal,.014)
            trim(o,p,[(.671,.623),(.73,.636),(.824,.663),(.859,.664)],.004,black,.009)
        if i==7:
            trim(o,p,[(.322,.887),(.296,.833),(.289,.725),(.285,.665),(.0,.665)],.0046,seal,.021)
        if i==8:
            trim(o,p,[(.518,.834),(.439,.807),(.273,.799),(.221,.685),(.213,.66)],.004,seal,.015)
            trim(o,p,[(.26,.532),(.449,.493),(.566,.484)],.006,black,.011)
        if i==9:
            trim(o,p,[(.546,.94),(.595,.887),(.774,.85),(.819,.806),(.809,.737),(.754,.692),(.663,.681),(.171,.672),(0,.672)],.0046,seal,.015)
            trim(o,p,[(.381,.301),(.661,.369),(.765,.388)],.008,reflector,.019)
            for k in range(4):
                y=.39+.05*k
                trim(o,p,[(.811,y),(.85,y+.017)],.006,graphite,.023)
        if i==10:
            trim(o,p,[(.624,.809),(.627,.799),(.581,.786)],.0044,seal,.014)
            trim(o,p,[(.272,.364),(.469,.393),(.612,.417)],.004,black,.014)
        if i==11:
            trim(o,p,[(.699,.977),(.638,.947),(.61,.891),(.57,.809)],.0044,seal,.039)
            trim(o,p,[(.57,.809),(.591,.683),(.598,.606),(.55,.554),(.466,.546),(.122,.535),(0,.535)],.0044,seal,.016)
            trim(o,p,[(.666,.397),(.757,.46),(.845,.484)],.012,reflector,.021)
        if i==12:
            trim(o,p,[(.399,.933),(.364,.883),(.344,.763),(.311,.721),(.189,.706),(0,.706)],.0044,seal,.016)
        if i==13:
            trim(o,p,[(.231,.52),(.401,.517),(.59,.463),(.642,.444)],.007,graphite,.031)
        if i==14:
            trim(o,p,[(.464,.419),(.615,.422),(.731,.423)],.006,black,.014)
        if not o.lite and i!=13:
            y=.453 if i in (6,11) else .378 if i==14 else .401
            x=.311 if i!=8 else .382
            o.stamp(p,oval(x,y,.023,.023,1,12),paint,black,.003,0,.012)

def fit(o):
    install_rear(o)
    bumper(o)
    lateral(o)

def projector(o,p,x,y,w=.062,h=.06,depth=.035):
    # Clear cover is stamped independently. The low beam has a polished
    # inner drum, outside ring and a slightly blue condensed optic.
    if o.lite:
        diode(o,p,x,y,w*.7,h*.52,depth)
        return
    ring=lambda k:oval(x,y,w*k,h*k,.878,16)
    o.stamp(p,ring(1.19),graphite,metal,.004,0,depth-.009)
    o.stamp(p,ring(.921),dark,None,0,0,depth-.004)
    o.stamp(p,ring(.718),led,None,0,0,depth)
    trim(o,p,[(x-w*.31,y-h*.19),(x+w*.305,y-h*.19)],.0033,brushed,depth+.001)

def coupe_optic(o,s):
    # Build the lamp in tilted lens space. The inner barrel and clear shell
    # follow the same ellipse. Blend its perimeter into the actual fender.
    cx=.613; cy=.693; cz=-1.979
    def optic(x,y,d=0):
        return (s*(cx+x+.084*y+.145*d),cy+.742*y+.668*d,cz+.668*y+.168*x-.742*d)
    angles=[2*pi*j/o.count(44,18) for j in range(o.count(44,18))]
    def ring(r,push):
        return [optic(.14*r*cos(a),.165*r*sin(a),push) for a in angles]
    top=o.projectTop(s)
    rim=ring(1.085,.008)
    edge=[]
    for a in angles:
        x=cx+.181*cos(a)+.013*sin(a)
        z=-2.05+.203*sin(a)
        p=top(min(x,o.topWidth(z)-.001),z,-.003)
        if x>o.topWidth(z):p=o.side(s,z,o.belt(z)-(x-o.topWidth(z))*.252,-.004)
        edge.append(p)
    o.grid([[(u,v+.009*bump(t),w-.009*bump(t)) for u,v,w in
             [tween(a,b,t) for a,b in zip(edge,rim)]] for t in steps(o.count(5,2))]
           +[ring(1.039,.011),ring(1.026,.009)],paint,True)
    o.grid([ring(1.026,.009),ring(.984,.008),ring(.958,-.004)],seal,True)
    o.grid([ring(.974,.007),ring(.954,.01),ring(.935,.009),ring(.91,-.002)],brushed,True)
    o.grid([ring(.934,.002),ring(.83,-.007),ring(.26,-.01),ring(.004,-.01)],seal,True)
    if not o.lite:
        trim(o,optic,[(-.116,.004),(-.049,.004),(.042,.004),(.116,.004)],.004,metal,.003)
        for q in (-1,1):
            o.stamp(optic,oval(0,q*.069,.18,.103,.718,22),black,graphite,.006,0,.001)
            trim(o,optic,[(-.086,.046*q),(-.06,.092*q),(.055,.095*q),(.079,.048*q)],.0032,brushed,.007)
    for a in (-1,1):
        for q in (-1,1):
            x=.055*a;y=.060*q
            if not o.lite:
                o.stamp(optic,oval(x,y,.065,.054,.55,16),graphite,brushed,.004,0,.007)
                o.stamp(optic,oval(x,y,.05,.043,.67,12),seal,None,0,0,.01)
            diode(o,optic,x,y,.036,.028,.014)
    if not o.lite:
        # A continuous dome with gradually rotating normals catches the light.
        o.grid([ring(t,.028-.018*t*t) for t in samples(.0001,.981,8)],clear,True)

def bumper(o):
    i=o.i;d=o.d
    top=o.projectTop(1)
    # A lower lip seen from below is a closed folded panel. Its side returns
    # run back toward the arches, following the front overhang.
    y=d.ground
    rows=[]
    for u in samples(-1,1,o.count(34,12)):
        x=u*o.shoulder(-d.L,y)*1.015
        lift=(.063 if i in (6,14) else .031)*u**6
        h=y+lift
        rows.append([o.front(x,h+.054,-.022),o.front(x,h+.022,.011),
                     o.front(x,h+.009,.055),o.front(x,h-.014,.04),
                     o.front(x,h-.018,-.201)])
    o.grid([r[:3] for r in rows],paint if i in (6,9,14) else black)
    o.grid([r[2:] for r in rows],dark)
    for r in [rows[0],rows[-1]]:o.panel(r,dark)
    if i==6:
        # Separate vertical grille openings, deep hexagonal wire and a lower scoop.
        o.stamp(o.front,rect(0,.858,1.141,.215),black,graphite,.016,.138,.012)
        for m in range(-3,4):
            x=m*.137
            o.stamp(o.front,rect(x,.868,.121,.186),intake,graphite,.011,.237,.024)
            if not o.lite:pipe(o,o.front,rect(x,.87,.117,.179),.0044,metal,.03,.217)
        o.stamp(o.front,mirror([(.323,.713),(.396,.651),(.25,.652)]),seal,black,.006,.17,.011)
        o.stamp(o.front,mirror([(.457,.523),(.569,.321),(.485,.26),(.151,.254)]),intake,dark,.024,.373,.017)
        o.stamp(o.front,rect(0,.348,.133,.133),black,seal,.012,.389,.027)
    elif i==7:
        o.stamp(o.front,mirror([(.567,.711),(.573,.598),(.312,.566)]),intake,dark,.012,.17,.016)
        o.stamp(o.front,mirror([(.353,.533),(.465,.471),(.419,.189),(.371,.153)]),intake,seal,.027,.217,.022)
        if not o.lite:
            for j in range(3):trim(o,o.front,[(-.409,.242+j*.086),(.409,.242+j*.086)],.008,black,.029)
        # Recessed heat extractor set into its own raised panel.
        o.stamp(top,mirror([(.242,-2.044),(.327,-1.872),(.355,-1.313),(.162,-1.245)]),carbon,dark,.013,.197,.022)
        o.stamp(top,mirror([(.211,-2.014),(.263,-1.802),(.213,-1.707)]),intake,seal,.012,.16,.037)
        trim(o,top,[(-.244,-1.814),(.244,-1.814)],.012,graphite,.044)
    elif i==8:
        o.stamp(o.front,mirror([(.372,.384),(.471,.185),(.339,.149)]),intake,dark,.014,.093,.012)
        o.stamp(o.front,rect(0,.264,.284,.206),seal,black,.006,.096,.015)
    elif i==9:
        # Narrow upper grille, painted bumper bridge and the large cooling mouth.
        o.stamp(o.front,mirror([(.519,.745),(.468,.594),(.29,.568)]),intake,seal,.018,.136,.019)
        o.stamp(o.front,mirror([(.424,.482),(.521,.203),(.315,.184)]),intake,dark,.016,.247,.02)
        o.stamp(o.front,rect(0,.516,.723,.032),seal,black,.008,.205,.013)
        o.stamp(top,mirror([(.214,-2.205),(.296,-2.064),(.309,-1.68),(.157,-1.493)]),paint,black,.004,.203,.025)
        o.stamp(top,mirror([(.196,-2.157),(.237,-2.049),(.195,-1.993)]),intake,seal,.013,.162,.041)
    elif i==10:
        o.stamp(o.front,mirror([(.309,.383),(.279,.188),(.173,.164)]),intake,seal,.011,.123,.014)
        trim(o,o.front,[(-.29,.295),(.29,.295)],.009,black,.024)
    elif i==11:
        o.stamp(o.front,mirror([(.491,.758),(.599,.653),(.491,.233),(.403,.185)]),intake,seal,.026,.089,.022)
        if not o.lite:
            pipe(o,o.front,mirror([(.491,.758),(.599,.653),(.491,.233),(.403,.185)]),.007,graphite,.026,.089)
            trim(o,o.front,[(-.424,.216),(.424,.216)],.009,graphite,.033)
        for x in [-.34,.34]:
            o.stamp(o.front,oval(x,.526,.123,.115,.914,16),seal,black,.007,0,.032)
    elif i==12:
        o.stamp(o.front,mirror([(.369,.612),(.467,.496),(.521,.193),(.434,.164)]),dark,seal,.013,.121,.015)
        o.stamp(o.front,mirror([(.349,.588),(.286,.443),(.144,.429)]),intake,black,.013,.164,.024)
        o.stamp(o.front,mirror([(.329,.368),(.362,.208),(.284,.199)]),intake,seal,.014,.113,.024)
        trim(o,o.front,[(-.372,.595),(-.271,.419),(.271,.419),(.372,.595)],.018,graphite,.033)
    elif i==13:
        # Arch with a taper toward the sill and a longitudinal centre ridge.
        arch=mirror([(.061,.576),(.149,.524),(.186,.419),(.177,.204),(.133,.141),(.071,.138)])
        o.stamp(o.front,arch,intake,seal,.024,.111,.028)
        pipe(o,o.front,arch,.009,metal,.039,.12)
        trim(o,top,[(0,-2.237),(0,-1.356)],.009,paint,.011)
    elif i==14:
        o.stamp(o.front,mirror([(.31,.651),(.127,.62),(.048,.603)]),seal,graphite,.005,.156,.014)
        o.stamp(o.front,mirror([(.447,.337),(.504,.246),(.453,.204),(.259,.193)]),intake,dark,.013,.274,.017)
    for s in (-1,1):
        p=lambda x,y,t=0:o.front(s*x,y,t)
        h=o.projectTop(s)
        side=o.projectSide(s)
        if i==6:
            lens(o,p,[(.473,.969),(.784,.992),(.827,.943),(.812,.826),(.712,.812),(.541,.786),(.469,.823)],dark)
            trim(o,p,[(.508,.939),(.758,.959),(.789,.942),(.782,.872),(.716,.855),(.634,.875),(.514,.852)],.009,led,.032)
            projector(o,p,.676,.909,.082,.067)
            if not o.lite:projector(o,p,.563,.899,.062,.053)
            o.stamp(p,[(.621,.467),(.815,.489),(.796,.289),(.656,.271)],intake,seal,.015,.128,.019)
            o.stamp(h,[(.412,-1.998),(.594,-1.897),(.566,-1.522),(.396,-1.629)],intake,black,.012,.127,.012)
            trim(o,p,[(.127,.722),(.131,.647)],.009,paint,.019)
        elif i==7:
            lens(o,p,[(.424,.694),(.742,.728),(.778,.695),(.761,.619),(.656,.577),(.488,.58)],dark)
            trim(o,p,[(.467,.621),(.542,.603),(.653,.608),(.752,.651),(.751,.701)],.009,led,.034)
            projector(o,p,.621,.657,.088,.068)
            o.stamp(p,[(.548,.414),(.799,.502),(.809,.291),(.508,.218)],intake,seal,.019,.149,.018)
            trim(o,p,[(.646,.439),(.632,.266)],.014,black,.034)
        elif i==8:
            loop=[(.365,-2.224),(.607,-2.144),(.775,-1.802),(.798,-1.643),(.682,-1.726),(.492,-2.043)]
            lens(o,h,loop,seal,.015,.109)
            trim(o,h,[(.413,-2.182),(.608,-2.096),(.751,-1.815),(.767,-1.733)],.0108,led,.031)
            projector(o,h,.606,-2.015,.072,.096)
            trim(o,h,[(.484,-2.112),(.651,-1.891)],.006,metal,.032)
            o.stamp(p,[(.486,.377),(.796,.417),(.811,.192),(.586,.173),(.427,.233)],intake,seal,.018,.127,.019)
            trim(o,p,[(.484,.296),(.789,.326)],.014,black,.035)
            trim(o,p,[(.512,.225),(.437,.381)],.012,paint,.034)
        elif i==9:
            lens(o,p,[(.455,.753),(.698,.772),(.791,.737),(.801,.659),(.715,.611),(.524,.607)],dark)
            trim(o,p,[(.493,.722),(.641,.748),(.762,.723),(.769,.677),(.732,.65),(.542,.641)],.01,led,.034)
            projector(o,p,.679,.694,.087,.074)
            o.stamp(p,[(.564,.494),(.783,.569),(.815,.354),(.696,.287),(.559,.33)],intake,black,.016,.242,.016)
            trim(o,p,[(.61,.316),(.703,.296),(.785,.367)],.009,graphite,.027)
            o.stamp(h,[(.404,-1.967),(.567,-1.872),(.542,-1.602),(.384,-1.669)],intake,seal,.008,.17,.012)
            for z in [-1.871,-1.81,-1.742]:trim(o,h,[(.406,z),(.559,z+.046)],.009,black,.022)
        elif i==10:
            coupe_optic(o,s)
            shape=[(.343,.392),(.706,.413),(.755,.381),(.736,.191),(.665,.168),(.314,.167)]
            o.stamp(p,shape,intake,seal,.014,.162,.018)
            lens(o,p,[(.34,.416),(.703,.461),(.719,.41),(.335,.369)],black,.023,.106)
            trim(o,p,[(.369,.393),(.619,.424),(.698,.424)],.0068,led,.031)
            for y in (.209,.263,.317):
                o.grid([[p(x,y+.017*t+h,d) for t,x in zip(steps(12),samples(.338,.726,12))]
                       for h,d in [(-.014,.022),(.0,.038),(.007,.034),(.012,.018)]],dark)
            trim(o,p,[(.315,.164),(.687,.171),(.724,.193)],.011,paint,.037)
        elif i==11:
            lens(o,p,[(.456,.769),(.76,.797),(.826,.765),(.778,.663),(.621,.652),(.521,.699)],dark)
            trim(o,p,[(.488,.758),(.766,.779)],.0075,led,.034)
            for n in range(6):
                x=.566+.036*n
                trim(o,p,[(x,.755+.004*n),(x+.029,.727+.002*n)],.0085,led,.032)
            trim(o,p,[(.542,.691),(.617,.677),(.722,.687)],.006,metal,.024)
            o.stamp(p,[(.638,.599),(.812,.626),(.833,.259),(.51,.193)],intake,seal,.022,.109,.019)
            trim(o,p,[(.56,.234),(.781,.302),(.793,.596)],.016,graphite,.031)
        elif i==12:
            shape=[(.453,-2.218),(.704,-2.175),(.771,-1.919),(.808,-1.626),(.702,-1.695),(.552,-1.997)]
            lens(o,h,shape,dark,.016,.11)
            trim(o,h,[(.513,-2.179),(.659,-2.148),(.715,-2.022),(.759,-1.776)],.011,led,.033)
            trim(o,h,[(.51,-2.177),(.605,-2.063),(.727,-1.934)],.008,metal,.026)
            projector(o,h,.671,-2.022,.062,.084)
            projector(o,h,.702,-1.88,.061,.081)
            o.stamp(p,[(.617,.458),(.79,.486),(.784,.234),(.72,.215)],intake,seal,.013,.124,.022)
            diode(o,p,.715,.426,.105,.015,.035)
            o.stamp(h,[(.355,-1.881),(.482,-1.765),(.482,-1.541),(.373,-1.702)],dark,graphite,.012,.057,.014)
        elif i==13:
            lens(o,p,[(.29,.559),(.684,.593),(.768,.564),(.762,.479),(.661,.446),(.349,.456)],seal)
            for a in range(4):
                x=.367+a*.091
                y=.507+.007*a
                trim(o,p,[(x-.025,y+.028),(x-.032,y-.023),(x+.021,y-.023),(x+.034,y+.025)],.009,led,.032)
                if not o.lite:diode(o,p,x,y,.021,.023,.028,metal)
            o.stamp(p,[(.229,.451),(.738,.438),(.799,.322),(.73,.18),(.214,.158)],intake,black,.018,.172,.015)
            trim(o,p,[(.218,.331),(.746,.339)],.016,paint,.031)
            trim(o,p,[(.224,.251),(.723,.246)],.009,black,.028)
            trim(o,p,[(.236,.441),(.723,.439)],.009,graphite,.035)
        elif i==14:
            # Inset boomerang with a single low-beam projector.
            path=[(.354,-2.462),(.578,-2.45),(.731,-2.339),(.809,-2.092),(.669,-2.145),(.506,-2.32)]
            lens(o,h,path,seal,.014,.161)
            trim(o,h,[(.411,-2.428),(.588,-2.405),(.709,-2.328),(.778,-2.146),(.647,-2.217),(.464,-2.393)],.009,led,.032)
            projector(o,h,.642,-2.308,.077,.076)
            o.stamp(p,[(.482,.446),(.805,.523),(.733,.42),(.532,.406)],dark,seal,.011,.101,.019)
            trim(o,p,[(.49,.434),(.747,.487)],.007,led,.031)
            trim(o,p,[(.775,.482),(.792,.255)],.009,black,.013)
        if not o.lite:
            mark_y=min(.498,o.belt(-o.L+.292)-.089)
            trim(o,side,[(-o.L+.221,mark_y),(-o.L+.346,mark_y+.008)],.007,amber,.016)
            # Paint transitions to the fender at a rolled lip instead of a
            # sharp corner. A secondary return continues to the sill.
            at=-o.L+.006
            q=min(d.f-d.rf-.092,-o.L+.389)
            guide=[]
            for t in steps(10):
                z=mix(at,q,t)
                guide.append([side(z,d.ground+.059-.032*t,.001),
                              side(z,d.ground+.015,.034*(1-t)+.004),
                              side(z,d.ground-.008,.03*(1-t)+.004)])
            o.grid(guide,black if i in (7,8,10,11,12,13) else paint)

def lateral(o):
    """Deep side scoops, arch outlets, applied rocker extensions and returns."""
    d=o.d;i=o.i
    for s in (-1,1):
        p=o.projectSide(s)
        if i==6:
            # Pressed shoulder above the sill and the raised lower character line.
            pts=[]
            for z in samples(-.973,.886,o.count(27,8)):
                y=.504+.062*z
                pts.append([p(z,y+.041,-.006),p(z,y+.021,.008),p(z,y+.003,.018),p(z,y-.037,-.001)])
            o.grid(pts,paint)
            if not o.lite:
                for k in (-1,1):
                    for q in (.861,.205):
                        x=.775+.117*q
                        y=.539+.028*q
                        a=o.front(s*x,y)
                        if k>0:o.solid(*a,.019,.014,.012,graphite,.64,8)
        elif i==7:
            # Bowed blade developing from a shallow crease behind the front wheel.
            pts=[]
            for t in steps(o.count(22,7)):
                z=mix(-1.024,.879,t)
                y=.294+.109*t*t
                pts.append([p(z,y+.054,-.011),p(z,y,.018*bump(t)),p(z,y-.018,-.002)])
            o.grid(pts,paint)
            if not o.lite:
                trim(o,p,[(1.964,.606),(2.158,.641)],.008,reflector,.014)
                trim(o,p,[(-1.007,.155),(.348,.15),(.925,.201)],.012,black,.035)
        elif i==8:
            # The intake sits in the rear edge of the door, with a swept
            # forward point at the belt, and a separate hollow lower return.
            loops=[]
            for t in steps(o.count(19,7)):
                u=ease(t/.731)
                y=.822-.489*t
                a=.03+.606*u-.197*t**9
                gap=.287*(sin(t*pi)**.59)
                b=a+gap
                points=[p(mix(a,b,f),y,.018+.015*f) for f in (0,.253,.628,1)]
                loops.append(points)
            o.grid(loops,intake)
            lip=[[r[0],(r[0][0]+s*.037,r[0][1]+.004,r[0][2]-.007),
                     (r[0][0]+s*.064,r[0][1]+.011,r[0][2]+.016),r[1]] for r in loops]
            o.grid(lip,graphite)
            o.trace([r[2] for r in lip],.012,black)
            o.trace([r[-1] for r in loops],.009,paint)
            trim(o,p,[(.039,.824),(.243,.783),(.323,.745)],.007,graphite,.042)
            # Small switch under the spear and the lower crease off the front rim.
            o.stamp(p,rect(.266,.76,.121,.028),dark,black,.004,.247,.046)
            pts=[]
            for t in steps(o.count(20,8)):
                z=mix(-.923,.534,t);y=.265+.244*t
                pts.append([p(z,y+.058,-.003),p(z,y,.029*bump(t)),p(z,y-.093,-.002)])
            o.grid(pts,paint)
            trim(o,p,[(1.992,.616),(2.164,.657)],.007,ruby,.018)
        elif i==9:
            pts=[]
            for t in steps(o.count(25,7)):
                z=mix(-1.099,.915,t);y=.39+.017*t+.301*t**3
                pts.append([p(z,y+.109,-.007),p(z,y+.015,.025*bump(t)),p(z,y-.068,.006),p(z,y-.126,-.014)])
            o.grid(pts,paint)
            trim(o,p,[(-1.11,.176),(.596,.159),(.979,.191)],.016,black,.054)
        elif i==10:
            # Turbo-style secondary duct ahead of the wider driven axle.
            shape=[(.593,.636),(.851,.787),(.884,.68),(.772,.504),(.525,.436)]
            o.stamp(p,shape,intake,seal,.018,.208,.016)
            trim(o,p,[(.552,.458),(.732,.492),(.836,.608),(.881,.74)],.0098,graphite,.028)
        elif i==11:
            trim(o,p,[(-1.061,.178),(.057,.174),(.765,.191),(.993,.252)],.019,graphite,.048)
            if not o.lite:
                trim(o,p,[(-1.051,.728),(-.222,.757),(.602,.797),(.979,.863)],.0039,paint,.007)
        elif i==12:
            v=[(-.919,.691),(-.697,.723),(-.724,.52),(-.62,.188),(-.801,.235)]
            o.stamp(p,v,intake,seal,.01,.111,.016)
            trim(o,p,[(-.942,.685),(-.732,.718),(-.72,.488),(-.639,.21)],.017,graphite,.028)
            trim(o,p,[(-.659,.229),(.341,.185),(.981,.298)],.022,black,.022)
            trim(o,p,[(-.857,.603),(-.746,.622)],.011,metal,.032)
        elif i==13:
            # Two-tone carbon flank, the channel along the sill and the C return
            # behind the seat are all curved in depth, not a side graphic.
            shape=[(.433,.77),(.71,.831),(.928,.739),(.796,.401),(.482,.232),(-.164,.185),(.188,.398)]
            o.stamp(p,shape,black,seal,.018,.129,.013)
            o.stamp(p,[(.493,.722),(.772,.748),(.724,.421),(.344,.301)],intake,dark,.015,.106,.025)
            contour=[]
            for t in steps(o.count(27,10)):
                z=.158+.502*sin(t*1.767)
                y=.157+(o.belt(.649)-.16)*(1-cos(pi*.5*t))
                contour.append(p(z,y,.039))
            for t in steps(o.count(16,7))[1:]:
                z=.649-.521*(1-cos(t*1.572))
                v=.962*sin(t*1.572)
                contour.append(o.side_window(z,v,s,.022))
            for t in steps(o.count(18,8))[1:]:
                z=.128-.882*t
                contour.append(o.side_window(z,.962-.134*t**3,s,.018))
            o.trace(contour,.0128,metal,7)
            trim(o,p,[(-.901,.199),(-.406,.149),(.186,.154)],.013,metal,.032)
            trim(o,p,[(-.823,.213),(-.217,.171),(.362,.193)],.023,black,.033)
        elif i==14:
            trim(o,p,[(-1.03,.184),(.21,.174),(.938,.229)],.018,black,.042)
            if not o.lite:
                o.stamp(p,[(2.294,.86),(2.476,.878),(2.466,.748),(2.317,.766)],reflect,seal,.006,.193,.013)
                trim(o,p,[(2.341,.78),(2.469,.784)],.008,ruby,.021)
