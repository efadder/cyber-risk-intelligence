// Exercise actual UI events with a minimal DOM adapter. No network or dependencies.
// Live checks still cover browser layout, file picker and keyboard navigation.
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

function start(language='en') {
  const nodes={}, handlers={};
  const stub=id=>nodes[id]??={addEventListener(k,v){handlers[k]=v;}};
  const document={
    documentElement:{}, getElementById:stub,
    addEventListener(type,fn){handlers[type]=fn;}
  };
  const sandbox=vm.createContext({
    document, innerWidth:1280, navigator:{language}, location:{hash:''},
    window:{scrollTo(){},addEventListener(){}},
    setTimeout(){},clearTimeout(){},FormData:class{constructor(f){return f;}}
  });
  const scripts=fs.readFileSync('docs/index.html','utf8').matchAll(/<script defer src="([\w.]+)(?:\?[^"]+)?"/g);
  for (const [,file] of scripts) vm.runInContext(fs.readFileSync('docs/'+file,'utf8'),sandbox);
  return {
    text:()=>nodes.main.innerHTML,
    click:go=>handlers.click({target:{closest(){return {dataset:{go}};}},preventDefault(){}}),
    submit:form=>handlers.submit({target:form,preventDefault(){}}),
    load:obj=>handlers.change({target:{files:[{size:100,text:async()=>JSON.stringify(obj)}]}}),
    status:()=>nodes.notice.textContent
  };
}

test('navigate, retest, sort, compare and reset in both languages',()=>{
  const ui=start();
  assert.match(ui.text(),/19.13%/);
  ui.click('retest');
  assert.match(ui.text(),/3.67%/);
  ui.click('compare');
  assert.equal((ui.text().match(/<tr/g)||[]).length,33);
  ui.click('mix:0');
  assert.match(ui.text(),/26.04%/);
  ui.click('lang');
  ui.click('method');
  assert.match(ui.text(),/Um choque compartilhado/);
  ui.click('reset');
  assert.match(ui.text(),/19,13%/);
});
test('save a full form and compute the risk under stress',()=>{
  const ui=start();
  ui.click('controls');
  assert.match(ui.text(),/Apply and review/);
  const s=require('../examples/stress.json');
  const form=new Map(Object.entries(s));
  for (const [id,e] of Object.entries(s.evidence)) {
    for(const [k,v] of Object.entries(e)) if(v!==false) form.set(id+'-'+k,v);
    if(s.selected.includes(id)) form.set(id,true);
  }
  ui.submit(form);
  assert.match(ui.text(),/6.43%/);
});
test('valid records restore controls; failed replay preserves current state',async()=>{
  const ui=start('pt-BR');
  const r=require('../examples/decision.json');
  await ui.load(r);
  assert.equal(ui.status(),'Recálculo confirmado');
  const prior=ui.text();
  await ui.load({...r,version:'invalid'});
  assert.match(ui.status(),/inválido/);
  assert.equal(ui.text(),prior);
});
