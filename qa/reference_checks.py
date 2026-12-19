"""Executable examples; not implementation tests or a production risk engine."""
import json, unittest
from pathlib import Path
from decimal import Decimal as D
from datetime import datetime
from zoneinfo import ZoneInfo
V=json.loads(Path(__file__).with_name('vectors.json').read_text())
class ReferenceChecks(unittest.TestCase):
    def test_risk_vectors(self):
        for v in V['risk']:
            with self.subTest(v['id']):
                p,s,b,f,sl,bp=map(D,[v['entry'],v['stop'],v['budget'],v['fee'],v['slip'],v['power']])
                # Conservatively reserve total fixed fees and total slippage in buying power.
                q=max(0,min(int((b-f)/(p-s+sl)),int((bp-f)/(p+sl))))
                self.assertEqual(D(q),D(v['qty']))
                self.assertEqual(q*(p-s+sl)+f,D(v['loss']))
                self.assertTrue((q+1)*(p-s+sl)+f>b or (q+1)*(p+sl)+f>bp)
    def test_invalid_stop(self):
        self.assertFalse(D('50')<D('50'))
    def test_partial_exit(self):
        self.assertEqual((100-40,40*(55-50),(100-40)*50),(60,200,3000))
    def test_partial_exit_fees(self):
        self.assertEqual(D(40)*5-D(10)*D('.4')-4,D(192))
        self.assertEqual(D(60)*50+D(10)*D('.6'),D(3006))
    def test_short(self):
        self.assertEqual((-10+4,4*(50-45),6*50),(-6,20,300))
    def test_deposit(self):
        self.assertEqual(11000-10000-1000,0)
    def test_twr(self):
        self.assertEqual(D(110)/100*D(176)/160-1,D('.21'))
        self.assertEqual(176-100-50,26)
    def test_xirr_vector(self):
        self.assertEqual(-100+D(110)/(1+D('.10')),0)
    def test_targets(self):
        self.assertEqual(4*(54-50)+6*(56-50),52)
    def test_split(self):
        self.assertEqual(200*25,100*50)
    def test_flow(self):
        for v in V['flow']:
            with self.subTest(v['id']):
                self.assertEqual((D(v['current'])-D(v['prev']))*D(v['nav']),D(v['expected']))
    def test_score(self):
        v=V['score']; w=list(map(D,v['weights'])); self.assertEqual(sum(w),1)
        self.assertEqual(sum(D(c)*x for c,x in zip(v['components'],w)),D(v['expected']))
    def test_stars(self):
        def stars(s): return 5 if s>=90 else 4 if s>=80 else 3 if s>=70 else 2 if s>=60 else 1
        self.assertEqual([stars(D('90')),stars(D('89.999')),stars(D('75'))],[5,4,3])
    def test_ties(self):
        values=[10,10,30]; p=[]
        for x in values:
            rank=1+sum(y<x for y in values)+D(sum(y==x for y in values)-1)/2
            p.append(100*(rank-1)/(len(values)-1))
        self.assertEqual(p,[25,25,100])
    def test_expectancy(self):
        x=[100,-50,0]; self.assertEqual(D(sum(x))/len(x),D(50)/3)
    def test_fx(self):
        self.assertEqual(100*510-100*500,1000)
    def test_heat(self):
        self.assertEqual(D(20+30)/10000*100,D('.5'))
    def test_dst(self):
        for month,day,hour in [(1,5,19),(7,6,18)]:
            ny=datetime(2026,month,day,9,30,tzinfo=ZoneInfo('America/New_York'))
            a=ny.astimezone(ZoneInfo('Asia/Almaty'))
            self.assertEqual((a.hour,a.minute),(hour,30))
if __name__=='__main__': unittest.main(verbosity=2)
