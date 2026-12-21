# Independent recomputation of the Keystimate engine, written from the published rules, not from the JS.
import json, subprocess
def pmt(r,n,pv): return pv*r/(1-(1+r)**-n)
ARCH={760:[.0058,.0038,.0028,.0019],740:[.0070,.0053,.0038,.0020],720:[.0087,.0066,.0046,.0023],700:[.0099,.0078,.0055,.0025],
      680:[.0121,.0096,.0065,.0028],660:[.0154,.0128,.0090,.0038],640:[.0165,.0133,.0091,.0040],620:[.0186,.0142,.0094,.0044]}
def pmi(d,score):
    if d>=.2: return 0
    row=next(v for k,v in sorted(ARCH.items(),reverse=True) if score>=k)
    return row[0 if d<.05 else 1 if d<.10 else 2 if d<.15 else 3]
price,tax,ins,rate=400000,5880,1800,.0725
fees=7500+price*(.0013+.01)                      # fixed fees + owner's title + 1% buyer transfer tax
prepaid_fixed=ins+ins/12*2+tax/12*3               # 12 months insurance + 2 months insurance escrow + 3 months tax escrow
def solve(cash,program,score=0):
    # fixed point: down = cash - closing - prepaids, where per-diem interest depends on the loan, and upfront fees on down%
    down=cash/2
    for _ in range(200):
        d=down/price; base=price-down
        up={'conventional':0,'fha':.0175,'va':(.0125 if d>=.10 else .015 if d>=.05 else .0215),'usda':.01}[program]
        loan=base*(1+up); perdiem=round(loan*rate/360,2)*15
        new=max(0,cash-fees-prepaid_fixed-perdiem)
        if abs(new-down)<1e-7: break
        down=new
    d=down/price; base=price-down
    mi={'conventional':base*pmi(d,score) if program=='conventional' else 0,'fha':base*(.0055 if d<.05 else .005),'va':0,'usda':loan*.0035}[program]/12
    pi=pmt(rate/12,360,loan)
    return dict(down=down,loan=loan,mi=round(mi,2),pi=pi,total=pi+tax/12+ins/12+round(mi,2),ctc=down+fees+prepaid_fixed+perdiem)
mine={'conventional_60000':solve(60000,'conventional',745),'conventional_120000':solve(120000,'conventional',700),
      'fha_40000':solve(40000,'fha'),'va_20000':solve(20000,'va'),'usda_15000':solve(15000,'usda')}
eng=json.loads(subprocess.check_output(['node',__import__('os').path.join(__import__('os').path.dirname(__file__),'check_engine.js')]))
worst=0
for k,v in mine.items():
    for f in ['down','loan','mi','pi','total']:
        diff=abs(v[f]-eng[k][f]); worst=max(worst,diff)
        print(f"{k:20s} {f:6s} python {v[f]:12.2f}  engine {eng[k][f]:12.2f}  diff {diff:.4f}")
# affordability: monthly at engine's price must equal the 28% target, and $1 more must exceed it
def monthly_at(P,cash=80000,buf=5000,cr=.03,tr=.0147,insm=150,score=745):
    down=max(0,cash-buf-P*cr); base=P-down; d=down/P
    return pmt(rate/12,360,base)+P*tr/12+insm+round(base*pmi(d,score)/12,2)
A=eng['afford']['price']; print('afford', A, round(monthly_at(A),2), round(monthly_at(A+1),2), 'target', 12000*.28)
print('WORST DIFF', round(worst,4))
