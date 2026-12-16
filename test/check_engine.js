const C=require(require('path').join(__dirname,'..','prototype','keystone-calc.js'));
const fees=[{amount:2000},{amount:650},{amount:2600},{amount:1200},{amount:300},{amount:750}];
function run(program,price,cash,score,extra){return C.houseCost({price,annualTax:5880,insuranceYear:1800,hoaMonthly:0,sellerCredit:extra&&extra.credit||0},
 Object.assign({program,firstTime:true,score,cash,rate:0.0725,pointsRate:0,termYears:30,fixedFees:fees,ownerTitleRate:0.0013,buyerTransferTaxRate:0.01,
 insurancePrepaidMonths:12,taxDueMonths:0,insuranceEscrowMonths:2,taxEscrowMonths:3,aggregateAdjustmentMonths:0,perDiemDays:15,daysPerYear:360,
 cashCovers:'down payment + closing costs',grossMonthlyIncome:12000,monthlyDebts:600,housingRatioLimit:0.28,debtRatioLimit:0.43},extra||{}));}
const out={};
for (const [p,cash,sc] of [['conventional',60000,745],['conventional',120000,700],['fha',40000,660],['va',20000,0],['usda',15000,700]]) {
  const r=run(p,400000,cash,sc); out[p+'_'+cash]={down:r.down,loan:r.loan,base:r.baseLoan,mi:r.monthly.pmi,pi:r.monthly.principalInterest,total:r.monthly.total,closing:r.closingCosts,prepaids:r.prepaids,ctc:r.cashToClose,f:r.findings.map(f=>f.id)};
}
const r=run('conventional',400000,60000,745,{credit:20000}); out.credit={credit:r.sellerCredit,cap:r.sellerCreditCap,down:r.down,ctc:r.cashToClose,f:r.findings.map(f=>f.id)};
const s=run('conventional',400000,8000,745); out.short={down:s.down,short:s.cashShort,f:s.findings.map(f=>f.id)};
const A=C.affordability({program:'conventional',firstTime:true,score:745,rate:0.0725,termYears:30,propertyTaxRate:0.0147,insuranceMonthly:150,hoaMonthly:0,closingCostRate:0.03,movingBuffer:5000,cashForPurchase:80000,grossMonthlyIncome:12000,housingRatioLimit:0.28,debtRatioLimit:0.43,monthlyDebts:600,takeHomeMonthly:1e9,monthlySpending:0,monthlyCushion:0});
out.afford={price:A.price,by:A.limitedBy,lenderPrice:A.lenderPrice,monthly:A.monthly,pay:A.lenderPayment,down:A.down,mi:A.mi};
console.log(JSON.stringify(out,null,1));
