// ---------- follow-up fixes ----------
// Loaded right after app.js (see index.html). Each function below replaces the one of the same name
// in app.js and keeps its behaviour, except for the fix noted above it. Everything in the planner
// reads these names globally, so every caller picks up the replacement.
// Folding these back into app.js later is safe: delete this file and the <script> tag.

// 1. moneyRunsOut() ignored the money carried over from the last cycle, so the "Money runs out"
//    check could contradict the cycle's own total (compute() does count the carry).
function moneyRunsOut(C){
  const ev=[{d:C.start,v:C.salary},...(C.carry>0?[{d:C.start,v:C.carry}]:[]),
    ...C.inc.map(o=>({d:o.d,v:num(o.x.amount)})),...C.lines.map(l=>({d:l.date,v:-l.need}))].sort((a,b)=>a.d-b.d||b.v-a.v);
  let bal=0;for(const e of ev){bal+=e.v;if(bal<-0.004)return e.d}return null;
}

// 2. A bill BillBuddy is still waiting to send a statement for ("expected") has no Paid button, so it
//    can never be marked paid: it must not keep a cycle from finishing early, and it is not
//    "past due, not marked paid".
const paidOrExpected=l=>isPaid(l.i)||!!l.i.expected;
function trackClose(C){
  if(viewNext||draft||!cloudReady||S.closed||S.done)return false;
  const k=cycleKey();if(S.stay===k)return false;
  if(!C.lines.length||!C.lines.every(paidOrExpected))return false;
  const left=cents(Math.max(0,C.surplus)),nk=keyOf(C.next);
  S.closed={key:k,start:iso(C.start),end:iso(C.end),at:Date.now(),left,prevCarry:S.carry&&S.carry.key===k?S.carry:null};
  S.done=k;S.carry={key:nk,amount:left};S.cycleLeft={key:nk,amount:0};delete S.reopened;
  expirePlannedBills();
  save();return true;
}
function paintCycleBar(C){
  const bar=$('#cycleBar');if(!bar)return;
  const r=S.reopened,allPaid=!!C&&C.lines.length>0&&C.lines.every(paidOrExpected);
  // "Go to current cycle" only while every bill in this cycle is paid; unpaid bills hide it
  if(r&&!S.closed&&!viewNext&&Date.now()-num(r.at)<DAY&&cycleKey()===r.key&&allPaid){
    bar.hidden=false;
    bar.innerHTML=`<span>You went back to ${fmtD(parseD(r.start))} – ${fmtD(parseD(r.end))}.</span><button class="ghost sm" type="button" id="currentBtn">Go to current cycle</button>`;
    return;
  }
  const c=S.closed,open=!!c&&!viewNext&&Date.now()-num(c.at)<DAY;
  bar.hidden=!open;if(!open)return;
  const until=new Date(num(c.at)+DAY),a=parseD(c.start),b=parseD(c.end);
  bar.innerHTML=`<span>All bills paid · moved to the next cycle. You can go back to ${fmtD(a)} – ${fmtD(b)} until ${until.toLocaleString('en-PH',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}.</span><button class="ghost sm" type="button" id="reopenBtn">Go back</button>`;
}
function monitor(tab){
  const C=compute(),out=[],add=(lv,t)=>out.push({lv,t}),t0=new Date();t0.setHours(0,0,0,0);
  const days=d=>Math.round((d-t0)/DAY),plural=(n,w)=>n+' '+w+(n===1?'':'s');
  const late=C.lines.filter(l=>!isPaid(l.i)&&!l.i.expected&&l.date<t0);      // expected: no statement yet, nothing to mark
  if(tab==='cycle'){
    if(C.gap>0.004)add('bad','Short '+peso(C.gap)+' this cycle');
    const out1=moneyRunsOut(C);if(out1)add('bad','Money runs out '+fmtD(out1));
    if(late.length)add('bad',plural(late.length,'bill')+' past due, not marked paid');
    const extra=C.surplus-Math.max(0,num(S.buffer));if(extra>0.004)add('ok',peso(extra)+' extra to pay ahead');
    if(!out.length)add('ok','Every bill is covered');
  }else if(tab==='bills'){
    const start=C.start,vis=S.items.filter(i=>!isHiddenPaid(i)&&inCycle(i,start));
    late.slice(0,2).forEach(l=>add('bad',l.i.name+' was due '+fmtD(l.date)));
    const noAmt=vis.filter(i=>!(num(i.amount)>0)).length;if(noAmt)add('warn',plural(noAmt,'bill')+' without an amount');
    const soon=C.lines.filter(l=>!isPaid(l.i)&&!l.i.expected&&days(l.date)>=0&&days(l.date)<=3).sort((a,b)=>a.date-b.date);
    if(soon.length)add('warn',soon[0].i.name+' due '+(days(soon[0].date)===0?'today':days(soon[0].date)===1?'tomorrow':'in '+days(soon[0].date)+' days')+(soon.length>1?' (+'+(soon.length-1)+' more)':''));
    if(!out.length)add('ok','All set this cycle');
  }else if(tab==='inst'){
    const loans=S.items.filter(i=>i.kind==='loan');
    loans.filter(i=>i.left==null||i.left==='').forEach(i=>add('warn',i.name+': add payments left'));
    const no4=loans.filter(i=>!billed(i)&&!last4Of(i)).length;if(no4)add('warn',plural(no4,'installment')+' missing last 4 digits');
    loans.filter(i=>realRate(i)>3).forEach(i=>add('warn',i.name+' costs about '+realRate(i).toFixed(1)+'%/mo'));
    loans.filter(i=>num(i.left)===1&&!isPaid(i)).forEach(i=>add('ok',i.name+' ends with its next payment'));
    if(!out.length)add('ok',loans.length?'Installments on track':'No installments');
  }else if(tab==='acct'){
    S.accounts.forEach(a=>{const L=num(a.limit);if(L>0){const p=usedOf(a)/L*100;if(p>UTIL_MAX)add('bad',a.name+' at '+p.toFixed(0)+'% of its limit')}});
    const noL=S.accounts.filter(a=>!(num(a.limit)>0)).length;if(noL)add('warn',plural(noL,'card')+' without a limit');
    const no4=S.accounts.filter(a=>!a.last4).length;if(no4)add('warn',plural(no4,'card')+' missing last 4 digits');
    if(!out.length)add('ok',S.accounts.length?'Every card under 20%':'No cards');
  }else if(tab==='money'){
    // money from earlier cycles is hidden and cleared on its own, so it needs no check
    const C0=C.start,bad=S.income.filter(x=>{const d=parseD(x.date);return !(d&&d<C0)&&(!(num(x.amount)>0)||!d)}).length;
    if(bad)add('warn',bad+' '+(bad===1?'entry needs':'entries need')+' an amount and date');
    if(C.other>0)add('ok',peso(C.other)+' arriving this cycle');
    if(!out.length)add('ok','Nothing extra this cycle');
  }else if(tab==='borrow'){
    const kn=S.sources.filter(known),noRate=S.sources.length-kn.length;
    if(!S.sources.length)add(C.gap>0.004?'warn':'ok',C.gap>0.004?'Add creditors to compare':'No creditors yet');
    if(noRate)add('warn',plural(noRate,'creditor')+' without an interest rate');
    if(kn.length){const c=kn.map(x=>({x,e:effRate(x)})).sort((a,b)=>a.e-b.e)[0];add('ok','Cheapest: '+c.x.name+' ('+(c.e*100).toFixed(2)+'%/mo)')}
  }else if(tab==='ahead'){
    let first=null,last=null;
    for(let m=0,d=C.start;m<36;m++,d=shiftCycle(d,1)){const free=(m?salaryOf(d,true):C.salary)-loansIn(d)-fixedIn(d);if(free<-0.004&&!first)first=d;if(loansIn(d)>0)last=d}
    if(first)add('bad','Short in the '+fmtD(first)+' cycle');
    if(last)add('ok','Installments done after '+MON[last.getMonth()]+' '+last.getFullYear());
    if(!out.length)add('ok','No installments');
  }
  return out;
}

// 3. dueIn() is what the loan check, the forecast and the Plan tab add bills up with. loanDates() works
//    from "payments left", so a loan whose payments left was never entered counted for nothing there
//    while This cycle counted it. It now counts in the cycle its due date falls in.
function dueIn(start){
  return withLivePlanner(()=>{
    const end=shiftCycle(start,1);
    const unknown=S.items.filter(l=>l.kind==='loan'&&!billed(l)&&num(l.amount)>0&&!hasPaymentCount(l));
    const extra=unknown.reduce((s,l)=>{
      const d=parseD(l.bbDue);
      if(start>cycleStart()){if(d&&d>=start&&d<end)return s}        // futureBillRows already lists this one
      else if(paidInCycle(l))return s;                               // loansIn already counts this cycle's payment
      const due=d||dueDate(dayOf(l),start);
      return s+(due>=start&&due<end?num(l.amount):0);
    },0);
    if(start>cycleStart())return futureBillRows(start).reduce((sum,{item})=>sum+num(item.amount),0)+extra;
    return S.items.filter(i=>i.kind!=='loan'&&num(i.amount)>0&&inCycle(i,start)).reduce((sum,i)=>sum+num(i.amount),0)+loansIn(start)+extra;
  });
}

// 4. loanDates() stopped at 60 payments although MAX_TERM allows 120, so the payment schedule, the
//    "all done by" month and the Plan tab cut long installments short.
function loanDates(l){
  const d0=dueDate(dayOf(l),cycleStart()),n=Math.max(0,Math.round(num(l.left)))+(paidInCycle(l)?1:0),out=[];
  for(let k=0;k<Math.min(n,MAX_TERM);k++){const f=new Date(d0.getFullYear(),d0.getMonth()+k,1);out.push(new Date(f.getFullYear(),f.getMonth(),Math.min(dayOf(l),dim(f.getFullYear(),f.getMonth()))))}
  return out;
}

// app.js already drew the page once while booting, before these replacements existed.
if(typeof renderAll==='function')renderAll();
