# A purr: a rattle of short thuds, 26 a second on the way in and 23 on the way out, over a breath of noise. Loops without a seam.
import numpy as np, wave, sys
R=22050; rng=np.random.default_rng(7)
parts=[(1.25,26.5,.8),(1.45,23.,1.)]; gap=.12
N=int(R*sum(p[0]+gap for p in parts)); out=np.zeros(N)
def lp(x,f):
    X=np.fft.rfft(x); F=np.fft.rfftfreq(len(x),1/R); return np.fft.irfft(X/(1+(F/f)**4),len(x))
noise=rng.standard_normal(N); n1=lp(noise,420); n1/=n1.std()
F=np.fft.rfftfreq(N,1/R)
t0=0
for dur,rate,loud in parts:
    n=int(dur*R); a=int(t0*R); tt=np.arange(n)/R
    env=np.sin(np.pi*np.clip(tt/dur,0,1))**.55
    seg=np.zeros(n+4000); t=0.0
    while t<dur-.02:
        i=int(t*R); L=1800; s=np.arange(L)/R; amp=.8+.4*rng.random()
        for f,d,g in ((62,38,1),(118,55,.8),(205,80,.45),(390,120,.2),(720,190,.08)):
            seg[i:i+L]+=amp*g*np.exp(-s*d)*np.sin(2*np.pi*f*(1+.03*rng.standard_normal())*s)
        t+=1/rate*(1+.05*rng.standard_normal())
    seg=seg[:n]
    trem=.55+.45*np.abs(np.sin(np.pi*rate*tt))
    out[a:a+n]+=loud*env*(seg+.13*n1[a:a+n]*trem)
    t0+=dur+gap
X=np.fft.rfft(out); X*= (F/45)**2/(1+(F/45)**2); out=np.fft.irfft(X,N)
f=int(.01*R); out[:f]*=np.linspace(0,1,f); out[-f:]*=np.linspace(1,0,f)
out=np.tanh(1.3*out/np.abs(out).max())/np.tanh(1.3)*.7
w=wave.open(sys.argv[1],"wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((out*32767).astype("<i2").tobytes()); print(N/R, np.sqrt((out**2).mean()))
