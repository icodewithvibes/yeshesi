"""Vehicle package dimensions and longitudinal design stations.
Measurements are in metres except for the first four dimensions in each
specification. Those are the quoted US test-car measurements in inches.
The remaining control points are hand estimates from the walkarounds.
"""
import json
from pathlib import Path

class Package:
    def __init__(self,car,inches,axles,panels,lights,roof,glass,belt,section,front,rear,plate,tip,interior):
        self.id=car
        length,width,height,wb=(x*.0254 for x in inches)
        self.L=length/2;self.W=width/2;self.H=height;self.wb=wb
        offset,self.rf,self.rr,self.tf,self.tr,self.twf,self.twr=axles
        self.f=offset-wb*.5;self.r=offset+wb*.5
        self.ground,self.bow,self.fcorner,self.rcorner,self.arch,self.flare=panels
        self.head,self.tail,self.headX,self.tailX=lights
        self.roof=roof;self.glass=glass;self.belt=belt;self.section=section
        self.front=front;self.rear=rear;self.plate=plate;self.tip=tip;self.interior=interior

    def runtime(self):
        return dict(L=self.L,W=self.W,H=self.H,front=self.f,rear=self.r,
            radius=[self.rf,self.rr],track=[self.tf,self.tr],tire=[self.twf,self.twr],
            head=[self.headX,self.head],tail=[self.tailX,self.tail],
            plate=self.plate,tip=self.tip,seat=self.interior,
            deck=self.belt[-1][1],corner=[self.fcorner,self.rcorner])

# axles = wheelbase offset, front and rear radius, track halves, tire widths
# panels = sill height, roll into shoulder, corner sweeps, opening shape, flare
# roof = windshield bottom, leading edge of roof, apex, trailing edge, rear glass bottom
# glass = start, first pillar, second pillar, side glass end, tumblehome, shoulder rise
# belt = height of unbroken top surface above the axles, section = side width gains
# front/rear map height to depth inward from the tips. Body and lamps share these.
# plate = centre height and width, tip = inner outlet centre, outlet radius, count per side
# interior = driver half-spacing, backrest bottom z, cushion y, head restraint top, rear seat z
cars={}
def package(i,*args):cars[i]=Package(i,*args)

package(6,(189.8,76.5,67.9,114.7),
 (-.098,.379,.379,.817,.818,.295,.295),
 (.193,.092,.279,.234,2.62,.039),(.899,.999,.704,.669),
 (-1.179,-.381,.287,1.552,2.225),(-.962,.135,1.037,1.906,.177,.067),
 [(-2.5,1.02),(-2.21,1.096),(-1.55,1.135),(-1.12,1.123),(-.41,1.12),(.79,1.154),(1.91,1.18),(2.5,1.124)],
 [(-2.5,.934),(-2.18,.972),(-1.53,.998),(-.66,.968),(.47,.964),(1.41,1),(2.11,.99),(2.5,.938)],
 [(.13,.069),(.234,.016),(.522,.0),(.68,.058),(.825,.046),(1.078,.085)],
 [(.15,.08),(.33,.018),(.454,0),(.541,.003),(.574,.038),(.632,.064),(.702,.054),(.795,.091),(.894,.071),(.921,.042),(.96,.061),(1.16,.123)],
 (.789,.373),(.559,.062,2),(.425,.018,.597,1.51,1.004))
package(7,(188.3,74.7,52.4,110.7),
 (-.035,.339,.345,.803,.804,.285,.305),
 (.124,.093,.299,.225,2.08,.016),(.636,.748,.707,.585),
 (-1.051,-.243,.293,.759,1.593),(-.864,.335,.39,1.166,.212,.085),
 [(-2.45,.731),(-2.126,.777),(-1.593,.863),(-1.034,.894),(-.42,.923),(.658,.963),(1.394,.972),(1.903,.932),(2.48,.887)],
 [(-2.45,.904),(-2.05,.942),(-1.38,.995),(-.49,.944),(.296,.948),(1.28,1),(1.88,.997),(2.48,.944)],
 [(.087,0),(.246,.051),(.398,.047),(.57,.01),(.616,.027),(.783,.089)],
 [(.1,.088),(.277,.026),(.45,0),(.585,.047),(.735,.087),(.93,.03)],
 (.45,.387),(.592,.061,2),(.386,.192,.323,1.183,.997))
package(8,(182.3,76.1,48.6,107.2),
 (.035,.325,.346,.825,.795,.245,.305),
 (.111,.113,.398,.234,2.03,.016),(.508,.702,.667,.627),
 (-1.499,-.471,-.02,.318,1.635),(-1.206,.259,.369,.773,.218,.088),
 [(-2.39,.422),(-2.099,.514),(-1.584,.712),(-1.196,.766),(-.484,.803),(.189,.881),(.947,.924),(1.619,.905),(2.39,.837)],
 [(-2.44,.894),(-1.986,.971),(-1.311,1),(-.681,.951),(.112,.941),(.851,.993),(1.467,1),(2.39,.952)],
 [(.096,.013),(.173,0),(.355,.066),(.455,.033),(.642,.117)],
 [(.109,.092),(.274,.053),(.52,.005),(.667,.055),(.842,.016)],
 (.575,.397),(.599,.062,2),(.39,.003,.293,1.119,0))
package(9,(201.,78.3,57.6,120.),
 (-.077,.358,.358,.825,.829,.305,.305),
 (.151,.093,.274,.234,2.12,.064),(.695,.804,.684,.638),
 (-1.257,-.294,.181,.829,1.865),(-1.067,.099,1.024,1.381,.196,.085),
 [(-2.585,.787),(-2.312,.823),(-1.697,.891),(-1.04,.936),(-.451,.954),(.248,.981),(1.483,1.023),(2.012,.999),(2.6,.932)],
 [(-2.6,.889),(-2.15,.947),(-1.57,.992),(-.746,.949),(.148,.944),(1.365,.995),(1.963,.985),(2.6,.929)],
 [(.125,.034),(.277,.038),(.473,0),(.61,.027),(.713,.045),(.848,.103)],
 [(.123,.071),(.272,.017),(.45,0),(.62,.026),(.775,.092),(.977,.036)],
 (.442,.393),(.694,.083,1),(.413,.053,.419,1.306,1.044))
package(10,(178.5,74.8,50.9,96.5),
 (.122,.331,.356,.792,.802,.255,.315),
 (.133,.123,.389,.315,2.03,.01),(.631,.736,.683,.603),
 (-1.082,-.39,.121,.577,1.647),(-.895,.234,.311,1.141,.192,.064),
 [(-2.35,.506),(-1.955,.661),(-1.37,.771),(-.98,.816),(-.25,.827),(.558,.865),(1.204,.904),(1.634,.89),(2.32,.805)],
 [(-2.34,.807),(-1.923,.935),(-1.034,.977),(-.247,.906),(.369,.934),(1.34,1),(1.894,.969),(2.3,.851)],
 [(.11,.056),(.215,.016),(.376,0),(.53,.048),(.692,.246)],
 [(.1,.078),(.249,.019),(.432,0),(.593,.05),(.77,.059),(.884,.164)],
 (.483,.406),(.657,.083,1),(.37,.135,.332,1.12,.928))
package(11,(196.7,76.8,58.6,115.3),
 (-.038,.354,.354,.832,.827,.285,.285),
 (.141,.102,.295,.192,2.22,.036),(.728,.869,.671,.641),
 (-1.316,-.399,.411,1.481,2.21),(-1.099,.14,1.106,1.807,.177,.081),
 [(-2.6,.806),(-2.206,.857),(-1.578,.937),(-1.02,.965),(-.312,.974),(.928,1.012),(1.661,1.029),(2.566,.989)],
 [(-2.6,.915),(-1.969,.981),(-1.55,1),(-.587,.965),(.55,.969),(1.446,1),(1.942,.988),(2.51,.94)],
 [(.099,0),(.216,.022),(.473,.019),(.612,0),(.832,.096)],
 [(.115,.067),(.266,.027),(.442,.001),(.519,.022),(.637,.099),(.794,.083),(.99,.138)],
 (.663,.416),(.666,.089,1),(.422,.061,.429,1.339,1.051))
package(12,(185.4,74.6,53.9,109.4),
 (.053,.355,.356,.797,.803,.255,.285),
 (.128,.095,.321,.194,2.065,.024),(.592,.784,.708,.651),
 (-1.113,-.168,.223,.688,1.553),(-.872,.386,.464,1.175,.201,.095),
 [(-2.42,.644),(-2.006,.761),(-1.389,.864),(-.771,.914),(-.15,.93),(.809,.965),(1.464,.981),(2.017,.957),(2.43,.937)],
 [(-2.44,.868),(-2.096,.953),(-1.352,1),(-.557,.941),(.464,.961),(1.467,1),(1.896,.984),(2.46,.932)],
 [(.11,.008),(.243,.055),(.417,.001),(.564,.033),(.727,.094)],
 [(.12,.052),(.27,.021),(.416,0),(.613,.094),(.784,.061),(.967,.106)],
 (.568,.394),(.533,.072,2),(.395,.189,.35,1.222,.977))
package(13,(178.9,80.2,47.7,106.7),
 (.076,.332,.355,.873,.831,.285,.355),
 (.112,.128,.376,.188,2.04,.017),(.517,.664,.646,.636),
 (-1.344,-.444,.065,.437,1.024),(-1.006,.389,.43,.809,.247,.029),
 [(-2.342,.599),(-1.947,.678),(-1.403,.743),(-.964,.762),(-.16,.794),(.577,.846),(1.341,.879),(1.938,.84),(2.43,.817)],
 [(-2.32,.791),(-1.957,.959),(-1.293,.999),(-.644,.916),(.18,.884),(.834,.961),(1.476,1),(1.983,.977),(2.391,.922)],
 [(.104,0),(.21,.037),(.39,.022),(.495,0),(.681,.153)],
 [(.085,.095),(.229,.013),(.416,.058),(.57,.084),(.692,.027),(.839,.049)],
 (.462,.426),(.078,.072,2),(.405,.025,.297,1.079,0))
package(14,(197.7,78.2,56.3,116.5),
 (-.045,.34,.348,.824,.823,.265,.295),
 (.137,.107,.318,.263,2.016,.018),(.643,.832,.687,.617),
 (-1.314,-.446,.151,.756,1.889),(-1.098,.112,1.028,1.48,.197,.096),
 [(-2.61,.681),(-2.267,.744),(-1.6,.84),(-1.074,.898),(-.415,.917),(.703,.964),(1.484,.997),(2.1,.968),(2.65,.913)],
 [(-2.61,.828),(-2.044,.967),(-1.505,.989),(-.412,.947),(.462,.953),(1.386,1),(2.168,.973),(2.62,.876)],
 [(.096,.018),(.251,.051),(.415,0),(.638,.042),(.726,.106)],
 [(.089,.161),(.261,.016),(.426,0),(.554,.041),(.683,.139),(.802,.079),(.949,.089)],
 (.627,.377),(0,0,0),(.404,.031,.358,1.243,1.045))

def export_specs(base):
    data={key: {k:round(v,6) if isinstance(v,float) else v for k,v in value.runtime().items()} for key,value in cars.items()}
    from sculpt import Skin
    for key,d in cars.items():
        o=Skin(key,False,None,None,None,None,None)
        # The game attaches swappable parts at exactly the same stations as Blender.
        info=data[key]
        info['plateZ']=max(o.rear(0,d.plate[0]+dy)[2] for dy in (-.072,0,.072))+.013
        fh=[.884,.66,.471,.684,.453,.691,.484,.562,.641][key-6]
        bh=[.961,.758,.777,.758,.711,.824,.814,.786,.86][key-6]
        info['mark']=[fh,o.front(0,fh,.038)[2],bh,o.rear(0,bh,.035)[2]]

        info['lampZ']=[o.front(d.headX,d.head,.055)[2],o.rear(d.tailX,d.tail,.053)[2]]
        if key in (8,10,12,14):
            x,z={8:(.606,-2.015),10:(.579,-1.903),12:(.671,-2.022),14:(.642,-2.308)}[key]
            target=o.projectTop(1)(x,z,.043)
            info['lampZ'][0]=target[2]-.015
            info['head']=target[:2]
        low=d.L-.17
        if key in (6,11):low=d.roof[3]-.053
        wp=(.503,o.H-.044,low) if o.big else o.top(low,.59)
        info['mount']=[abs(wp[0]),wp[1],wp[2]]
        info['rails']=[n for j in range(5) for n in o.top(d.L-.091,j*.219)]
        info['plateBase']=min(o.rear(.5*d.plate[1],d.plate[0]+dy)[2] for dy in (-.072,0,.072))-.009
        info['word']=[.419,.635 if key==6 else .607 if key in (7,9,12) else .743 if key==11 else .576]
        if key in (8,10,13,14):info['word']=[0.,[.698,.662,.556,.752][(8,10,13,14).index(key)]]
        info['word'].append(o.rear(*info['word'],.034)[2])
        # The badges sit on the fascia, following its vertical rake.
        info['slope']=[(project(x,y+.022)[2]-project(x,y-.022)[2])/.044 for project,x,y in
            [(o.front,0,fh),(o.rear,0,bh),(o.rear,*info['word'][:2])]]
        info['outletZ']=o.rear(d.tip[0],.237,.074 if key==13 else .059)[2]
        for k,v in info.items():
            if isinstance(v,float):info[k]=round(v,5)
            if isinstance(v,(list,tuple)):info[k]=[round(x,6) for x in v]
        # Project a small set of actual design stations for cars at a distance.
        # Compact millimetre integers cost a few kB and need no extra downloads.
        z0,a,peak,c,z1=d.roof
        roof=o.roof_profile()
        knots={-d.L,d.L,z0,a,peak,c,z1,d.glass[1],(z0+a)*.5,(c+z1)*.5}
        for axle,radius in [(d.f,d.rf),(d.r,d.rr)]:
            for f in (-1.25,-.87,0,.87,1.25):knots.add(axle+radius*f)
        def station(z):
            h=o.belt(z)
            w,_,sideZ=o.side(1,z,h*.68)
            r,_,topZ=o.side(1,z,h)
            glass=z0<z<z1
            X,Y,Z=roof(z,1) if glass else o.top(z,1)
            _,H,A=roof(z,0) if glass else o.top(z,0)
            values=(w,sideZ,r,h,topZ,X,Y,Z,H,A,max(d.ground,o.opening(z)))
            return [round(v*1000) for v in values]+[int(glass),int(z0<=z<a or c<=z<z1)]
        info['outline']=[station(z) for z in sorted(knots)]
        info['cap']=[round(t*1000) for pair in d.rear for t in pair]
    path=Path(base)/'drive'/'fitment.js'
    path.write_text('// Generated from tools/patterns.py. Dimensions in metres.\nexport const fitted='+'{\n'+',\n'.join(' '+json.dumps(str(i))+': '+json.dumps(values,separators=(',',':')) for i,values in data.items())+'\n}'+'\n',encoding='utf8')

if __name__=='__main__':export_specs(Path(__file__).resolve().parents[1])
