"""Render the original garage ambience and short tactile cues. Needs NumPy and FFmpeg.
No recordings or third-party music are used. Run with python tools/garage-audio.py.
"""
import math
import subprocess
from pathlib import Path

import numpy as np

DEST = Path(__file__).resolve().parents[1] / 'drive'
SR = 32000
TAU = 2 * math.pi
rng = np.random.default_rng(87122)


def encode(name, data, quality):
    count = len(data)
    peak = np.abs(data).max()
    packed = np.rint(np.clip(data, -1., 1.) * 32766).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR),
                    '-ac', '2', '-i', 'pipe:0', '-map_metadata', '-1', '-c:a',
                    'libvorbis', '-q:a', str(quality), str(DEST / (name + '.ogg'))],
                   input=packed, check=True)
    rms = 20 * np.log10(np.mean(data*data)**.5)
    print(name, round(count / SR, 3), round(peak, 3), 'peak,', round(rms, 2), 'dB RMS')


def seconds(length):
    return np.arange(round(SR*length)) / SR


def put(track, at, s, pan=0):
    # Wrap tails over the bar line so the loop point never cuts a release.
    start = round(at * SR) % len(track)
    delta = min(len(s), len(track)-start)
    gains = np.sqrt([.5*(1-pan), .5*(1+pan)])
    track[start:start+delta] += s[:delta, None] * gains
    if delta < len(s):
        track[:len(s)-delta] += s[delta:, None] * gains


def hz(midi):
    return 440 * 2**((midi-69) / 12)


def noise(length, lo, hi):
    t = seconds(length)
    spectrum = np.fft.rfft(rng.normal(0, 1, len(t)))
    f = np.fft.rfftfreq(len(t), 1/SR)
    spectrum *= (1 - np.exp(-(f/lo)**2))*np.exp(-(f/hi)**2)
    x = np.fft.irfft(spectrum, len(t))
    return x / np.std(x)


def wash(track, delays):
    # Alternating reflections from the far concrete wall and a soft stereo return.
    air = np.zeros_like(track)
    dry = track
    for lag, gain in delays:
        side = np.roll(dry[:, ::-1], round(lag*SR), axis=0)
        dry = (side * 2 + np.roll(side, 4, axis=0) + np.roll(side, -4, axis=0)) * .25
        air += dry * gain
    return air


def lounge():
    beat = .75
    track = np.zeros((24 * 4 * round(beat*SR), 2))
    keys = np.zeros_like(track)
    chords = [
        (38, [53, 57, 60, 64]), (38, [52, 57, 60, 65]),
        (34, [53, 57, 60, 62]), (34, [53, 57, 62, 67]),
        (41, [52, 55, 57, 60]), (36, [52, 55, 58, 62]),
        (31, [50, 53, 57, 58]), (33, [52, 55, 59, 62]),
    ]
    # A short electric tine transient, sustained body and a slightly detuned pair.
    def strike(at, note, gain, hold, pan, tine=.38):
        t = seconds(hold + 1.51)
        phase = TAU * hz(note) * t + .003*np.sin(t*17 + pan)
        tap = np.exp(-t*.92)
        fm = tine*np.sin(phase*2.015)*np.exp(-t*6.1)
        x = .59*np.sin(phase+fm)+.345*np.sin(phase*1.0026+.09+fm)
        x += .113*np.sin(phase*1.999+.038)*tap+.05*np.sin(phase*3.001)*np.exp(-t*6)
        damper = (1-np.exp(-t*89))*np.exp(-t*.528)*np.exp(-np.maximum(t-hold, 0)*6.7)
        put(keys, at, x*damper*gain, pan)

    def bass(at, note, hold, gain):
        t = seconds(hold+.4)
        env = (1-np.exp(-t*68))*np.exp(-t*.86-16*np.maximum(0, t-hold))
        phase = TAU*hz(note)*t+.094*(1-np.exp(-t*31))
        put(track, at, np.tanh(.9*np.sin(phase)+.242*np.sin(phase*2)+.056*np.sin(phase*3))*env*gain)

    def kit(at, gain):
        t = seconds(.65)
        phase = TAU*(49*t + 1.75*(1-np.exp(-t*44)))
        put(track, at, .56*gain*np.sin(phase)*(1-np.exp(-t*831))*np.exp(-t*12.1))

    melody = [([], []), ([.76, 1.55, 3.02], [76, 72, 69]),
              ([], []), ([.48, 1.02, 2.8], [69, 74, 72]),
              ([1.78], [67]), ([.03, 3.54], [64, 67]),
              ([.52, 1.76], [69, 65]), ([2.3], [64])]
    for bar in range(24):
        i = bar % 8
        base, chord = chords[i]
        at = 4*bar*beat
        st = bar//8
        for j,n in enumerate(chord):
            # Small attack offsets and alternate voicings keep the chord clear.
            variant = 12 if st == 2 and i in (0, 2, 4) and j == 0 else 0
            strike(at+.012*j+rng.uniform(0,.021), n+variant, .084-j*.007, beat*(3.12+i%2*.4), -.46+.274*j)
        if i in (1, 4, 7):
            for j,n in enumerate(chord[1:]):
                strike(at+beat*(2.59+.007*j), n, .036, beat*.58, .1+.094*j)
        if st != 0 or i >= 3:
            times, notes = melody[i]
            for j, (p,n) in enumerate(zip(times, notes)):
                if st==2 and i in (3, 4) and j==1:
                    continue
                variant = (2 if i==1 else -2) if st==2 and j==0 and i in (1,3) else 0
                strike(at+p*beat, n+variant, .042 if st!=1 else .051, beat*.93, (-1)**i*.34, .66)
        bass(at, base, 1.61, .31)
        if i != 7:
            bass(at+beat*(2.56 if i%2==0 else 2.79), base+(7 if i in (0,3) else 0), .58, .16)
        if bar < 4 or bar >= 22:
            continue
        for step in ([0, 2.76] if i%2 else [0, 1.79, 2.56]):
            kit(at+beat*step, .62 if step==0 else .36)
        for step in [1, 3]:
            p = at+beat*step+.019
            t = seconds(.25)
            rim = (noise(.25, 670, 4770)*.041 + np.sin(TAU*t*323)*.034)*np.exp(-t*37)
            put(track, p, rim, -.185)
            put(track, p+.014, rim*.41, .21)
        for step in range(8 if i!=7 else 6):
            p = at+(.5*step+(.063 if step%2 else .008))*beat
            t = seconds(.19)
            hat = noise(.19,4900,8960)*np.exp(-t*(66 if step!=5 else 43))
            put(track, p, hat*rng.uniform(.004, .012) * (.68 if not step%2 else 1.), .22)
    keys += wash(keys, [(.059,.18),(.088,.109),(.121,.076),(.107,.093),(.188,.13),(.559,.08),(.561,.035)])
    for i in range(2):
        track[:,i] += noise(len(track)/SR, 235, 2580)*.00145
    track += keys
    track = np.tanh(track*2.03)
    encode('lounge', track*.915, 2)

def signals():
    # Twelve 1.5 s slots. The short mechanical sounds are damped metal,
    # plastic and relay models. A single audio buffer plays per gesture.
    slots = 12
    pack = np.zeros((int(slots*1.5*SR), 2))

    def hit(at, freq, size, gain, pan=0, resonances=(1, 2.16, 3.75, 6.18), snap=.28):
        t = seconds(min(size*9,1.014))
        a = (1-np.exp(-t*1545))
        s = np.zeros_like(t)
        for i,p in enumerate(resonances):
            tone = freq*p
            if tone>12500:
                break
            s += np.sin(TAU*tone*t+.151*i)*np.exp(-t/size*(1+.259*i))/(1+i*.82)
        s += noise(len(t)/SR, 900, 7950)*snap*np.exp(-t/(.003+size*.063))
        put(pack,at,s*gain*a,pan)

    def key(slot, start, note, strength, length=.144, pan=0):
        hit(slot*1.5+start,hz(note),length,strength*.72,pan,(1,2.001,3.039,5.096),.058)

    def sweep(at, span, weight=.089):
        t = seconds(span)
        a = np.sin(t/span*math.pi)**1.76
        s = (.69*noise(span,128,635)+.08*noise(span,1388,6207))
        put(pack,at,s*a*weight,-.23)
        put(pack,at+.02,s*a*weight*.81,.28)

    def detent(at, strength, pan, pitch=1.):
        # A pawl hitting a tooth with a short plastic case resonance.
        t = seconds(.065)
        rim = noise(.065,710,7373)*np.exp(-t*276)
        body = noise(.065,180,837)*np.exp(-t*147)*.6
        put(pack,at,(rim+body)*strength*(1-np.exp(-t*5180)),pan)
        hit(at+.002,437*pitch,.0079,strength*.63,pan,(1,1.493,3.83,5.62),.38)
        hit(at+.003,1259*pitch,.0083,strength*.244,pan,(1,1.368,2.29),.45)

    for i,(f,g) in enumerate([(488,.345),(643,.29),(571,.26)]):
        at = 1.5*i+.017
        detent(at, .153, -.1, f/503)
        hit(at, f*.38,.014,g*.71,resonances=(1,1.59,2.2),snap=.41)
        hit(at+.016,2.39*f,.0091,.048,-.1)
    # Open a sheet, leave it, then change car.
    for i in [3,4]:
        at = i*1.5
        sweep(at+.01, .184, .056)
        hit(at+.02,157 if i==3 else 361,.048,.289)
        hit(at+.075,657 if i==3 else 185,.026,.119)
    sweep(7.51,.415,.096)
    hit(7.553,132,.085,.26,resonances=(1,1.45,2.93))
    hit(7.703,251,.022,.143)
    # Twisting the selector through detents, release the old part.
    for j in range(4):
        detent(9.019+j*.036,.138+.012*j,-.32+j*.183,1.01+rng.uniform(-.05,.05))
    hit(9.161,177,.022,.207)
    for j in range(8):
        detent(10.522+.018*j+.0018*j*j,.142,-.3,1.13+rng.uniform(-.04,.04))
    sweep(10.61,.216,.064)
    hit(10.783,126,.04,.294,-.12)
    detent(10.784,.124,-.14)
    # Seat a component, torque and latch.
    hit(12.022,113,.053,.429,-.12)
    detent(12.028,.156,-.12)
    detent(12.074,.134,.17)
    hit(12.032,317,.041,.149)
    hit(12.072,194,.028,.276,.12)
    hit(12.088,1832,.024,.071,.25)
    # Debiting the wallet, a credit arriving, and a rank up.
    for i in [9, 10, 11]:
        hit(1.5*i+.013,193,.051,.257)
    key(9,.025,69,.125,.088,-.3)
    key(9,.085,76,.118,.16,.29)
    key(9,.146,81,.071,.18,.15)
    key(10,.022,74,.104,.114,-.18)
    key(10,.095,81,.119,.149,.15)
    key(10,.193,88,.046,.131)
    key(11,.017,50,.233,.213)
    for j,n in enumerate([62,65,69,76,81]):
        key(11,.024+j*.068,n,.162-j*.021,.23,-.38+j*.177)
    for i in range(slots):
        a,b=int(1.5*i*SR),int(1.5*(i+1)*SR)
        s = pack[a:b]
        echo = wash(s, [(.028,.114),(.037,.08),(.083,.04)])
        echo[:int(.032*SR)] = 0
        s += echo
        s[-int(.14*SR):] *= np.linspace(1,0,int(.14*SR))[:,None]
    encode('actions',np.tanh(2.03*pack)*.91,4)


if __name__ == '__main__':
    signals()
    lounge()
