const {test}=require('node:test');
const assert=require('node:assert/strict');
const M=require('../docs/model');
const example=name=>require('../examples/'+name+'.json');
const retest=()=>structuredClone(example('retest'));

test('initial inputs and published record are reproducible',()=>{
  assert.deepEqual(M.initial(),example('baseline'));
  assert.deepEqual(M.record(M.initial()),example('decision'));
});
test('unverified controls still incur full cost',()=>{
  const {current,best}=M.solve(M.initial());
  assert.equal(current.cost,121000);
  assert.equal(current.measured.expected,286550);
  assert.equal(current.total,407550);
  assert.equal(current.measured.exceed,19.1272);
  assert.equal(current.planned.exceed,3.670744);
  assert.deepEqual(current.blockers,['restore.late','scope.expired','appetite']);
  assert.equal(best,null);
});
test('one new test produces a different feasible portfolio',()=>{
  const {best,feasible,current}=M.solve(example('recovery'));
  assert.equal(feasible.length,1);
  assert.equal(current.ready,false);
  assert.deepEqual(best.ids,['restore','dual','contain']);
});
test('lowest expected cost and lowest tail exposure are distinct objectives',()=>{
  const {best,current,feasible}=M.solve(retest());
  assert.equal(feasible.length,2);
  assert.equal(best,current);
  assert.equal(best.total,236668);
  assert.ok(best.measured.exceed>feasible[1].measured.exceed);
});
test('a common shock can reverse eligibility without an evidence change',()=>{
  const {current}=M.solve(example('stress'));
  assert.deepEqual(current.blockers,['appetite']);
});
test('exact budget and recovery limits pass',()=>{
  const s=retest();
  s.evidence.scope.age=30; s.budget=121000; s.restoreHours=4;
  assert.ok(M.solve(s).current.ready);
  s.budget--;
  assert.deepEqual(M.solve(s).current.blockers,['budget']);
});
test('strict threshold excludes equal loss; equality at appetite passes',()=>{
  const s={...retest(),threshold:3050000,appetite:0,selected:[]};
  assert.ok(M.solve(s).current.ready);
  s.threshold--;
  assert.ok(!M.solve(s).current.ready);
});
test('budget below all costs never invents a funded option',()=>{
  assert.equal(M.solve({...retest(),budget:0}).best,null);
});
test('zero effectiveness isolates control cost',()=>{
  const {base,current}=M.solve({...retest(),realization:0});
  assert.deepEqual(current.measured,base);
});
test('shared shock changes event co-occurrence',()=>{
  const {base}=M.solve(M.initial());
  const independent=base.events.reduce((p,e)=>p*e.annual,1);
  assert.ok(base.outcomes.at(-1)[1]>independent);
});
for (const [field,value,reason] of [
  ['age',31,'expired'], ['independent',false,'conflict'],
  ['passed',false,'failed'], ['inScope',false,'scopeMismatch']
]) test('withhold benefit on '+reason,()=>{
  const s=retest();
  s.evidence.dual[field]=value;
  const c=M.solve(s).current;
  assert.ok(c.blockers.includes('dual.'+reason));
  assert.equal(c.measured.events[1].expected,178500);
  assert.equal(c.cost,121000);
});
test('replay survives JSON key reordering',()=>{
  const {inputs,version,decision,unit}=M.record(retest());
  assert.deepEqual(M.replay({inputs,decision,version,unit}),inputs);
});
for(const [label,edit] of [
  ['edited result',r=>r.decision.current.total++],
  ['edited scenario',r=>r.inputs.stress++],
  ['unsupported model',r=>r.version='2'],
  ['unrecognized fields',r=>r.inputs.note='extra']
]) test('reject '+label,()=>{
  const r=M.record(retest());edit(r);
  assert.throws(()=>M.replay(r));
});
test('reject noncanonical scenarios rather than coerce values',()=>{
  for(const v of [Infinity,NaN,'90',null,true,1.3,-1,101])
    assert.throws(()=>M.solve({...retest(),stress:v}));
  for(const selected of [['dual','dual'],['other'],null])
    assert.throws(()=>M.solve({...retest(),selected}));
  const s=retest();s.evidence.restore.independent='yes';
  assert.throws(()=>M.solve(s));
});
test('all portfolios conserve mass and obey expected loss bounds',()=>{
  for(const stress of [0,1,15,50,90,100]) for(const realization of [0,33,99,100]) {
    const r=M.solve({...retest(),stress,realization});
    assert.equal(new Set(r.portfolios.map(p=>p.ids.join())).size,32);
    for(const {measured:m} of r.portfolios) {
      assert.ok(Math.abs(m.outcomes.reduce((p,b)=>p+b[1],0)-1)<1e-8);
      assert.ok(m.outcomes.every(([loss,p])=>loss>=0 && p>=0));
      assert.ok(m.expected<=r.base.expected && m.es95>=m.expected);
      assert.ok(m.es95<=m.outcomes.at(-1)[0]);
    }
  }
});
