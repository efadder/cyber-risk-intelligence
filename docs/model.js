/* A single deterministic model for Node and the offline browser. All money in BRL. */
'use strict';
const RiskLab = (() => {
  const version = '1.0.0';
  // Conditional annual event probabilities (%). One event per scenario at most.
  const risks = [
    {id:'AZ', normal:12, stress:48, loss:900000},
    {id:'ID', normal: 8, stress:34, loss:1500000},
    {id:'AI', normal:10, stress:40, loss:650000}
  ];
  const controls = [
    {id:'restore', cost:38000, on:['AZ'], kind:'loss', effect:70},
    {id:'dual', cost:52000, on:['ID'], kind:'probability', effect:80},
    {id:'scope', cost:31000, on:['AI'], kind:'probability', effect:65},
    {id:'pim', cost:68000, on:['AZ','ID','AI'], kind:'probability', effect:35},
    {id:'contain', cost:42000, on:['ID','AI'], kind:'loss', effect:40}
  ];
  const bounds = {
    budget:[0,250000], stress:[0,100], threshold:[0,4000000],
    appetite:[0,100], realization:[0,100], rto:[1,48], restoreHours:[1,168]
  };
  const ids = controls.map(c => c.id);
  function initial() {
    return {
      budget:140000, stress:15, threshold:750000, appetite:5,
      realization:100, rto:4, restoreHours:5,
      selected:['restore','dual','scope'],
      evidence:Object.fromEntries(ids.map(id => [id,{
        age:id==='scope'?42:7, passed:true, independent:true, inScope:true
      }]))
    };
  }
  function exactKeys(obj, names, field) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj) ||
        Object.keys(obj).length !== names.length || !names.every(k=>Object.hasOwn(obj,k))) {
      throw new TypeError('Invalid fields: '+field);
    }
  }
  function integer(value, lo, hi, field) {
    if (!Number.isSafeInteger(value) || value < lo || value > hi)
      throw new RangeError('Invalid '+field);
  }
  function validate(s) {
    exactKeys(s,[...Object.keys(bounds),'selected','evidence'],'scenario');
    for (const [k,[lo,hi]] of Object.entries(bounds)) integer(s[k],lo,hi,k);
    if (!Array.isArray(s.selected) || new Set(s.selected).size !== s.selected.length ||
        !s.selected.every(id=>ids.includes(id))) throw new TypeError('Invalid selection');
    exactKeys(s.evidence,ids,'evidence');
    for (const id of ids) {
      const e = s.evidence[id];
      exactKeys(e,['age','passed','independent','inScope'],id);
      integer(e.age,0,3650,'age');
      for (const k of ['passed','independent','inScope'])
        if (typeof e[k] !== 'boolean') throw new TypeError('Invalid '+k);
    }
  }
  function gaps(s,id) {
    const e = s.evidence[id], issues = [];
    if (e.age>30) issues.push('expired');
    if (!e.passed) issues.push('failed');
    if (!e.independent) issues.push('conflict');
    if (!e.inScope) issues.push('scopeMismatch');
    if (id==='restore' && s.restoreHours>s.rto) issues.push('late');
    return issues;
  }
  const round = x=>Math.round(x*1e10)/1e10;
  const brl = x=>Math.round(Math.round(x*1e7)/1e7);
  // Sum exact outcome weights, never sample. Include just the necessary fraction
  // of a tied loss bucket at the 95% quantile for Expected Shortfall.
  function distribution(events,stress,threshold) {
    const buckets=new Map();
    for(const [state,weight] of [['normal',1-stress],['stress',stress]]) {
      for(let mask=0;mask<2**events.length;mask++) {
        let mass=weight, loss=0;
        events.forEach((event,i)=>{
          const hit=mask & (1<<i);
          mass*=hit ? event[state] : 1-event[state];
          if(hit) loss+=event.loss;
        });
        if(mass>0) buckets.set(loss,(buckets.get(loss)||0)+mass);
      }
    }
    const outcomes=[...buckets].sort(([a],[b])=>a-b);
    let remaining=.05, tail=0, exceed=0, expected=0;
    for(const [loss,mass] of [...outcomes].reverse()) {
      expected+=loss*mass;
      if(loss>threshold) exceed+=mass;
      const part=Math.min(mass,remaining);
      tail+=loss*part;
      remaining-=part;
    }
    return {outcomes:outcomes.map(([loss,p])=>[loss,round(p)]),
      expected:brl(expected), exceed:round(100*exceed), es95:brl(tail/.05)};
  }
  function impact(s,subset) {
    const events=risks.map(r=>{
      let probability=1, severity=1;
      for(const control of subset) {
        if(!control.on.includes(r.id)) continue;
        const factor=1-control.effect*s.realization/10000;
        if(control.kind==='loss') severity*=factor;
        else probability*=factor;
      }
      const normal=r.normal/100*probability, stress=r.stress/100*probability;
      const loss=brl(r.loss*severity);
      const annual=normal*(1-s.stress/100)+stress*s.stress/100;
      return {id:r.id, normal, stress, loss, annual:round(annual), expected:brl(annual*loss)};
    });
    return {...distribution(events,s.stress/100,s.threshold),events};
  }
  function evaluate(s,subset,issues) {
    const credited=subset.filter(c=>!issues[c.id].length);
    const cost=subset.reduce((v,c)=>v+c.cost,0);
    const measured=impact(s,credited);
    const planned=impact(s,subset);
    const blockers=subset.flatMap(c=>issues[c.id].map(reason=>c.id+'.'+reason));
    if(cost>s.budget) blockers.push('budget');
    if(measured.exceed>s.appetite) blockers.push('appetite');
    return {ids:subset.map(c=>c.id), cost, planned, measured,
      total:measured.expected+cost, blockers, ready:blockers.length===0};
  }
  function solve(s) {
    validate(s);
    const issues=Object.fromEntries(ids.map(id=>[id,gaps(s,id)]));
    const portfolios=Array.from({length:2**controls.length},(_,mask)=>
      evaluate(s,controls.filter((_,i)=>mask & (1<<i)),issues));
    const current=portfolios[ids.reduce((m,id,i)=>s.selected.includes(id)?m|(1<<i):m,0)];
    const feasible=portfolios.filter(p=>p.ready)
      .sort((a,b)=>a.total-b.total || a.measured.es95-b.measured.es95 || a.cost-b.cost);
    return {issues,base:portfolios[0].measured,current,portfolios,feasible,best:feasible[0]||null};
  }
  function record(s) {
    const {base,current,issues,best,feasible}=solve(s);
    return {version, unit:'BRL', inputs:JSON.parse(JSON.stringify(s)),
      decision:{base,current,issues,best,feasible:feasible.length}};
  }
  function canonical(x) {
    if(Array.isArray(x)) return x.map(canonical);
    if(x && typeof x==='object') return Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])]));
    return x;
  }
  function replay(r) {
    if(r?.version!==version) throw new Error('Unsupported version');
    if(JSON.stringify(canonical(r))!==JSON.stringify(canonical(record(r.inputs))))
      throw new Error('Record does not match recalculation');
    return r.inputs;
  }
  return {version,controls,risks,bounds,initial,validate,solve,record,replay};
})();
if(typeof module!=='undefined') module.exports=RiskLab;
