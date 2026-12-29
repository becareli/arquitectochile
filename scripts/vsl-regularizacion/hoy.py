# Versión «hoy»: solo lo que ya rige (sin el tramo 6Bb de la ley nueva; plazo vigente: fines de 2027)
import os,sys;os.environ["VSL_PLAZO"]="2027"
import rv
from multiprocessing import Pool
A,B=4977,4977+735
def corte(a):
    del rv.SC[24:27]
    f=rv.caps;rv.caps=lambda:[c for c in f() if not(159<c[0][1]<190.7)]
    rv.run(a)
if __name__=="__main__":
    os.makedirs("hy",exist_ok=True)
    with Pool(3,maxtasksperchild=1) as p:
        r=[p.apply_async(rv.run,((4950,A,"hy/11.mp4"),)),p.apply_async(corte,((B,5850,"hy/12.mp4"),)),p.apply_async(rv.run,((9450,9900,"hy/21.mp4"),))]
        [x.get() for x in r]
    open("hy/l.txt","w").writelines(f"file '{'' if n in(11,12,21) else '../sv/'}{n:02d}.mp4'\n" for n in range(24))
