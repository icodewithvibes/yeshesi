"""Bake YesHesi's original vehicle loops. Needs NumPy and ffmpeg/libvorbis.

One mono bank decodes off the game thread. Each two-second slot has a
1.5-second periodic middle plus 250 ms guard bands for the decoder.
"""
from pathlib import Path
import subprocess
import numpy as np

rate = 24000
size = rate * 3 // 2
t = np.arange(size) / rate
f = np.fft.rfftfreq(size, 1 / rate)
tau = 2 * np.pi
out = Path(__file__).resolve().parents[1] / 'drive' / 'acoustics.ogg'
# Cylinders, exhaust bank arrivals, header resonance, collector resonance,
# unevenness, intake whine (engine order), rasp. Indices match the cars.
profiles = [
    (6, '121212', 134, 482, .23, 0, .39),    # Tupra
    (8, '12121212', 274, 892, .09, 0, .88),  # 458
    (4, '1212', 157, 687, .29, 0, .63),
    (8, '12212112', 104, 306, .54, 6, .21),
    (6, '122112', 176, 749, .44, 0, .61),
    (8, '12112212', 92, 349, .75, 0, .76),
    (8, '12122121', 104, 426, .62, 12, .55),
    (8, '12212112', 138, 508, .58, 10, .71),
    (8, '12212112', 159, 610, .47, 0, .78),
    (8, '12122121', 113, 389, .69, 14, .83),  # Hellcat
    (6, '121212', 153, 533, .35, 0, .48),
    (8, '12211221', 119, 347, .53, 0, .38),
    (6, '122112', 146, 457, .42, 0, .73),
    (16, '1234432112433421', 121, 376, .38, 0, .44),
    (0, '', 0, 0, .24, 7, .13),
    (0, '', 0, 0, .36, 5, .22),
    (8, '12121212', 198, 786, .18, 0, .87),
    (8, '12212112', 126, 512, .73, 0, .97),
    (8, '12121212', 214, 692, .26, 0, .69),
    None,  # turbulent air
    (6, '121212', 381, 1182, .11, 9, .98),
    (6, '121212', 418, 1386, .21, 11, .83),
    (6, '121212', 341, 938, .14, 8, .77),
    (6, '121212', 388, 1505, .25, 10, .94),
    None, None, None, None  # dry tires, water, panel resonance, tire scrub
]


def rms(x):
    return x / (1.e-9 + np.sqrt(np.mean(x*x)))


def band(hz, spread):
    return np.exp(-.5 * ((f - hz) / spread)**2)


def shape(x, response):
    return np.fft.irfft(np.fft.rfft(x) * response)


def make(i):
    rng = np.random.default_rng(3907 + i * 153)

    def noise(hz, width):
        return rms(shape(rng.standard_normal(size), band(hz, width)))

    def partial(hz, phase=0):
        return np.sin(tau * np.round(hz * 1.5) / 1.5 * t + phase)

    breath = noise(5, 5)
    slow = noise(1.6, 1.9)
    if i == 19:
        # A broad, low-frequency displacement as the two bodies overlap.
        v = noise(106, 68) + .62*noise(355, 144) + .29*noise(941, 515)
        v = v * (.9 + .22*breath + .21*noise(22, 16)) + .16*noise(2370, 1950)
    elif i == 24:
        v = .49*noise(396, 139) + noise(846, 299) + .5*noise(1380, 327)
        v = v*(.9+.083*breath+.072*noise(16, 14)) + .32*noise(2143, 751)
    elif i == 25:
        v = (.6*noise(1321, 728) + noise(3220, 2050) + .45*noise(5820, 1970))
        v = v*(.94+.132*breath+.104*noise(47, 25))
    elif i == 26:
        v = noise(96, 25) + .91*noise(222, 47) + .35*noise(423, 56)
        v += (.34*noise(980, 410) + .21*noise(2867, 993))*(.9+.37*noise(39, 21))
    elif i == 27:
        v = noise(476, 156) + .74*noise(1056, 316)
        v += (.72*noise(791, 56) + .49*noise(1343, 86))*(1+.28*noise(28, 23))
    else:
        cylinders, banks, chamber, collector, offset, whine, grit = profiles[i]
        base = 72 if i >= 20 else 24   # cycle frequency at 8640 / 2880 RPM
        if cylinders:
            # Two crank turns. Model unequal runner lengths, exhaust
            # crossover, blowdown and the first two reflected pressure waves.
            delta = np.zeros(size)
            every = rate/(base*cylinders)
            arrival = rng.uniform(-.08, .08, cylinders)*offset
            strength = rng.uniform(.91, 1.03, cylinders)
            for n in range(int(base*1.5)*cylinders):
                k = n % cylinders
                bank = int(banks[k])-1
                swing = (.068 if bank%2 else -.069) * offset
                jitter = .009*rng.normal() + .021*np.sin(n*.41)
                j = int(every*(n+arrival[k]+swing+jitter))
                gain = strength[k]*(1-offset*.71*(bank%2)+.076*rng.normal())
                delay = int(rate*(.00176 + .00048*bank))
                for nudge, amount in [(0, 1), (delay, -.59), (2*delay, .214),
                                      (int(.00537*rate), .147), (int(.0142*rate), .146)]:
                    delta[(j+nudge) % size] += gain*amount
            # Finite-length combustion and multiple damped resonant modes.
            body = .53 * band(chamber, chamber*.43) + .31*band(collector, collector*.26)
            rasp = .272*band(collector*2.21, collector*.45)+.191*band(2344,756)+.116*band(3900,1020)
            horn = rms(shape(delta, body)) + grit*.379*rms(shape(delta, rasp))
            horn += .15*partial(base*2)+.213*partial(base*cylinders*.5,.77)
            vibration = (1+.061*slow+.041*breath)
            horn *= vibration
            v = np.tanh(horn*(.82+grit*.41)) + .096*horn
            # Bank spacing gives cross-plane V8s a second, deeper beat.
            # Offset pipe lengths on each side so the rumble has a loose
            # double pulse. A flat-plane engine keeps its regular cadence.
            if i in (3, 5, 6, 7, 8, 9, 11, 17):
                uneven = (1+.167*breath+.12*noise(21, 13))
                deep = (.76*partial(4*base,.33) + .56*partial(3*base,2.3)
                        + .43*partial(2*base,1.4) + .27*partial(6*base,.19))
                v += offset*.83*uneven*np.tanh(deep*1.294)
                v += .19*noise(176, 110)*(.5+deep**2)
            elif i in (0, 4, 10, 12):
                v += .24*partial(base*3,.53)+.19*partial(base*5,.6)
            if i in (5, 7, 9, 17):
                v += .149*noise(1269, 807)*(.6+uneven*uneven)
            if i in (1, 16, 18):
                v += .215*partial(16*base,.37)+.161*noise(1441, 282)
            v += (.08+.026*grit)*noise(collector*1.83, collector*.84)*(.67+v*v)
            v += .034*noise(1743, 990) + .047*noise(chamber, 41)
            if whine:
                v += .069*partial(base*whine,.5)*vibration+.023*partial(base*whine*2)
        else:
            rotor = base*whine
            v = partial(rotor*2) + .58*partial(rotor*4,.4)+.29*partial(rotor*6,.23)
            v += .58*partial(rotor) + .36*partial(rotor*2.016,.63)
            v += noise(rotor*3, rotor*1.7)*.29 + noise(127,59)*.5
            v *= 1+.059*breath
    v = shape(v, (f*f/(f*f+42**2)) * np.exp(-(f/8500)**6))
    v = .86*np.tanh(rms(v)*.383)
    # Keep a predictable RMS level after the limiter.
    v = .216*rms(v)
    assert np.max(np.abs(v)) < 1 and np.all(np.isfinite(v))
    return np.pad(v, rate//4, mode='wrap')


if __name__ == '__main__':
    full = np.concatenate([make(n) for n in range(len(profiles))])
    subprocess.run(['ffmpeg', '-nostdin', '-hide_banner', '-loglevel', 'error',
                    '-f', 'f32le', '-ar', str(rate), '-ac', '1', '-i', 'pipe:0',
                    '-c:a', 'libvorbis', '-q:a', '4', '-map_metadata', '-1',
                    '-y', str(out)], check=True, input=full.astype('<f4').tobytes())
    print(out.name, len(full)/rate, 's', out.stat().st_size, 'bytes')
