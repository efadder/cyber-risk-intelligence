'use strict';
const M = RiskLab;
const source = 'https://github.com/efadder/cyber-risk-intelligence';
const $ = id => document.getElementById(id);
const pages = ['overview','controls','compare','method'];
let s = M.initial(), page = 'overview', pt = location.hash==='#pt' || navigator.language.startsWith('pt');
const t = (en,br)=>pt?br:en;
const num = (v,d=0)=>v.toLocaleString(pt?'pt-BR':'en-US',{maximumFractionDigits:d});
const pct = v=>num(v,2)+'%';
const money = v=>'R$ '+num(v);
const compact = v=>v>=1000000 ? num(v/1000000,2)+'M' : num(v/1000,1)+'k';
const ctrl = id=>M.controls.find(c=>c.id===id);
function copy() {
  return {
    overview:t('Overview','Visão geral'),controls:t('Controls & evidence','Controles e evidências'),
    compare:t('Portfolios','Carteiras'),method:t('Method','Método'),
    restore:t('Recovery drill','Teste de restauração'),dual:t('Dual approval','Dupla aprovação'),
    scope:t('Retrieval isolation','Isolamento de dados'),pim:t('Just-in-time access','Acesso temporário'),
    contain:t('Incident containment','Contenção de incidentes'),
    expired:t('Evidence exceeds 30 days','Evidência com mais de 30 dias'),
    conflict:t('Independent review missing','Falta revisão independente'),
    scopeMismatch:t('Wrong asset or release','Ativo ou versão divergente'),
    failed:t('Control test failed','Falha no teste de controle'),
    late:t('Recovery time exceeded','Tempo de recuperação excedido'),
    appetite:t('Outside appetite','Fora do apetite'),budget:t('Annual budget','Orçamento anual'),
    threshold:t('Loss threshold','Limite de perda'),stress:t('Chance of stress year','Chance de ano adverso'),
    realization:t('Share of assumed efficacy','Fração da eficácia prevista'),appetiteLimit:t('Maximum breach probability','Probabilidade máxima de exceder'),
    AZ:t('Azure storage outage','Indisponibilidade no Azure'),
    ID:t('Conflicting payment rights','Conflito em pagamentos'),
    AI:t('AI disclosure of private data','Exposição de dados por IA'),
    AZowner:t('Cloud operations','Operações de nuvem'),IDowner:t('Treasury','Tesouraria'),AIowner:t('Data office','Gestão de dados'),
    inherent:t('Inherent','Inerente'),planned:t('Planned','Previsto'),measured:t('Evidence-adjusted','Com evidências'),
    risk:t('Annual loss exposure','Exposição anual a perdas'),
    cost:t('Control spend','Custo dos controles'),total:t('Total annual cost','Custo anual total'),
    reset:t('Reset','Reiniciar'),ready:t('Ready for review','Para decisão humana'),hold:t('On hold','Pendente'),
    test:t('Test passed','Teste bem-sucedido'),match:t('Same scope','Mesmo escopo'),ind:t('Independent review','Revisão independente'),
    retest:t('Simulate new evidence','Simular novas evidências'),use:t('Use this mix','Usar combinação'),
    chosen:t('Selected','Selecionada'),min:t('Lowest eligible cost','Menor custo elegível'),
    eligible:t('eligible','elegíveis'),net:t('Net benefit','Benefício líquido'),
    loss:t('Expected loss','Perda esperada'),rate:t('Breach probability','Chance de exceder')
  };
}
let L=copy();
const tag=(x,warn=false)=>'<span class="badge '+(warn?'warn':'')+'">'+x+'</span>';
const btn=(action,label,css='')=>'<button class="'+css+'" data-go="'+action+'">'+label+'</button>';
const lead=(over,title,desc,actions='')=>`<section class="row lead"><div><span class="cap">${over}</span><h1>${title}</h1><p>${desc}</p></div><div class="actions">${actions}</div></section>`;
const table=(cols,rows)=>`<div class="tableWrap"><table><thead><tr>${cols.map(v=>'<th scope="col">'+v+'</th>').join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
const row=(cells,css='')=>`<tr class="${css}">${cells.map(v=>'<td>'+v+'</td>').join('')}</tr>`;
const metric=(label,v,desc,negative=false)=>`<div class="metric"><b>${label}</b><strong class="${negative?'negative':''}">${v}</strong><span>${desc}</span></div>`;
const mix=p=>p.ids.map(id=>L[id]).join(' + ')||t('No controls','Sem controles');

// Right-continuous survival function, not a smoothed interpolation.
function chart(r) {
  const mobile=innerWidth<650,W=mobile?375:700,H=mobile?222:248;
  const series=[r.base,r.current.planned,r.current.measured];
  const max=Math.max(3200000,s.threshold*1.1);
  const x=n=>43+(W-57)*n/max;
  const maxP=Math.ceil((1-r.base.outcomes[0][1])*5)/5;
  const y=p=>H-29-(H-59)*p/maxP;
  const grid=Array.from({length:5},(_,i)=>{
    const p=i*maxP/4;
    return `<path d="M43 ${y(p)}H${W-14}" stroke="#31515b"/><text x="0" y="${y(p)+4}">${pct(p*100)}</text>`;
  });
  const ticks=[0,1,2,3].map(i=>`<text x="${x(i*1e6)}" text-anchor="middle" y="${H-5}">${i?'R$ '+i+'M':'0'}</text>`);
  const colors=['#9cb2c3','#f7b76f','#55e1ca'];
  const curves=series.map((a,i)=>{
    let d='M43 '+y(1-a.outcomes[0][1]);
    for(const [loss] of a.outcomes.slice(1)){
      const above=a.outcomes.filter(([v])=>v>loss).reduce((sum,b)=>sum+b[1],0);
      d+='H'+x(loss)+'V'+y(above);
    }
    return `<path d="${d}H${W-14}" fill="none" stroke="${colors[i]}" stroke-width="${i===2?3.3:2.3}" stroke-dasharray="${['5 4','9 5','none'][i]}" stroke-linejoin="round"/>`;
  });
  const mark=x(s.threshold), pos=y(r.current.measured.exceed/100);
  const key=['inherent','planned','measured'].map((k,i)=>`<span><i style="background:${colors[i]}"></i>${L[k]}</span>`).join('');
  return `<div class="legend">${key}</div><svg class="chart" role="img" aria-label="${L.rate} · ${pct(r.current.measured.exceed)}" viewBox="0 0 ${W} ${H}">
  ${grid.join('')}${ticks.join('')}${curves.join('')}
  <path d="M${mark} 23V${H-29}" stroke="#d7eded" stroke-dasharray="4 4"/>
  <text class="marker" x="${Math.max(55,Math.min(W-48,mark))}" y="15" text-anchor="middle">R$ ${compact(s.threshold)}</text>
  <circle cx="${mark}" cy="${pos}" r="6" fill="#55e1ca" stroke="#0d2d36" stroke-width="2"/></svg>`;
}
function brief(r) {
  const p=r.current, good=p.ready;
  const items=p.blockers.map(b=>{
    const [id,code]=b.split('.');
    const reason=code?L[code]:id==='budget'?money(p.cost)+' > '+money(s.budget):pct(p.measured.exceed)+' > '+pct(s.appetite);
    const detail=code==='late'?' · '+s.restoreHours+'h / '+s.rto+'h':code==='expired'?' · '+s.evidence[id].age+'d':'';
    return `<div class="item"><span class="bullet">!</span><div><b>${L[id]}</b><p>${reason}${detail}</p></div></div>`;
  });
  return `<aside class="card review"><div class="row"><span class="cap">${t('Decision brief','Parecer')}</span>${tag(good?L.ready:L.hold,!good)}</div>
    <h2>${good?t('Refer to the risk owner','Encaminhar ao dono do risco'):t('Resolve before sign-off','Resolver antes do aceite')}</h2>
    <div class="issues">${items.join('')||t('Within the stated limits. The operations director still needs to assess business impact and authorize any change.','Dentro dos limites. A diretoria de operações ainda precisa avaliar o impacto e autorizar qualquer mudança.')}</div>
    <small>${t('Risk owner · Operations director','Dono do risco · Diretoria de operações')}</small>
    ${s.restoreHours!==3||s.evidence.scope.age!==7 ? btn('retest',L.retest+' →','primary'):btn('compare',L.compare+' →','primary')}</aside>`;
}
function overview(r) {
  const p=r.current,m=p.measured;
  const msg=t('A year of cloud, payment and AI risk. Change the assumptions and trace the decision.',
    'Um ano de risco em nuvem, pagamentos e IA. Mude as premissas e confira a decisão.');
  return lead(t('Synthetic case  /  Financial services','Caso simulado  /  Serviços financeiros'),
    t('Would you sign off?','Você aprovaria?'),msg,btn('controls',t('Edit assumptions','Editar premissas'))+btn('reset',L.reset,'plain'))+
    `<div class="grid"><section class="plot"><span class="cap">${L.risk}</span>
    <div class="row"><strong>${pct(m.exceed)}</strong><span class="sub">${t('Risk limit','Limite')} ≤ ${pct(s.appetite)}</span></div>
    <p class="sub">${t('Chance of losing more than ','Chance de perder mais de ')}${money(s.threshold)}${t(' in a year',' em um ano')}</p>
    ${chart(r)}
    <div class="row sub"><span>${L.planned} · ${pct(p.planned.exceed)}</span><span>${L.inherent} · ${pct(r.base.exceed)}</span></div></section>
    ${brief(r)}</div>
    <div class="card metrics">
    ${metric(L.loss,money(m.expected),t('Before controls ','Sem controles ')+money(r.base.expected))}
    ${metric(L.cost,money(p.cost),t('Budget ','Orçamento ')+money(s.budget),p.cost>s.budget)}
    ${metric(L.total,money(p.total),L.net+' '+money(r.base.expected-p.total),p.total>r.base.expected)}
    ${metric('ES 95%',money(m.es95),t('Mean of worst 5% of years','Média dos 5% piores anos'))}</div>
    <section class="card section"><div class="row"><h2>${t('Risk register','Registro de riscos')}</h2>${btn('compare',r.feasible.length+'/32 '+L.eligible+' →','plain')}</div>
    ${table([t('Business event','Evento de negócio'),t('Owner','Responsável'),t('Annual chance','Chance anual'),t('Loss per event','Perda por evento'),L.inherent+' · '+t('EAL','PAE'),L.measured+' · '+t('EAL','PAE')],
      m.events.map((e,i)=>row(['<b>'+L[e.id]+'</b>',L[e.id+'owner'],pct(100*e.annual),money(e.loss),money(r.base.events[i].expected),money(e.expected)])))}
    <p class="muted">${t('EAL = expected annual loss. Annual control costs are counted separately.','PAE = perda anual esperada. Os custos anuais dos controles são separados.')}</p>
    <details><summary>${t('Inspect the exact distribution','Ver a distribuição exata')}</summary>
    ${table([t('Annual loss','Perda anual'),t('Probability','Probabilidade'),t('Above threshold?','Acima do limite?')],m.outcomes.map(([loss,mass])=>row([money(loss),num(mass*100,8)+'%',loss>s.threshold?t('Yes','Sim'):t('No','Não')])))}</details></section>`;
}
function controls(r) {
  const field=(key,value,label,lo,hi)=>`<label class="row">${label}<input type="number" min="${lo}" max="${hi}" required name="${key}" value="${value}"></label>`;
  const toggle=(key,value,label)=>`<label><input name="${key}" type="checkbox" ${value?'checked':''}>${label}</label>`;
  const vars=['budget','threshold','stress','appetite','realization','rto','restoreHours'];
  const labels=[L.budget+' (R$)',L.threshold+' (R$)',L.stress+' (%)',L.appetiteLimit+' (%)',L.realization+' (%)',
    t('Recovery target (h)','Meta de recuperação (h)'),t('Observed recovery (h)','Recuperação observada (h)')];
  const fields=vars.map((key,i)=>field(key,s[key],labels[i],...M.bounds[key]));
  return lead(t('Policy & assurance','Política e validação'),L.controls,
    t('Evidence must match the scope, pass independent testing and be at most 30 days old.',
      'Evidências devem ser do mesmo escopo, passar por teste independente e ter até 30 dias.'),btn('reset',L.reset))+
  `<form id="assumptions"><div class="twocol"><section class="card stack"><h2>${t('Business limits','Limites de negócio')}</h2>${fields.slice(0,4).join('')}</section>
    <section class="card stack"><h2>${t('Stress & recovery','Estresse e recuperação')}</h2>${fields.slice(4).join('')}
    <small>${t('Efficacy scales every effect. Recovery beyond target disqualifies the recovery drill.','A eficácia multiplica todos os efeitos. Recuperação acima da meta invalida o teste.')}</small></section></div>
    <div class="twocol section">${M.controls.map(c=>{
      const e=s.evidence[c.id];
      return `<section class="card option"><div class="row"><div class="headline">${toggle(c.id,s.selected.includes(c.id),L[c.id])}</div><b>${money(c.cost)}</b></div>
      <p class="muted">${c.on.join(' · ')} &nbsp; / &nbsp; ${c.kind==='loss'?t('Severity','Impacto'):t('Likelihood','Probabilidade')} −${pct(c.effect)} ${t('at full efficacy','com eficácia plena')}</p>
      ${field(c.id+'-age',e.age,t('Evidence age (days)','Idade da evidência (dias)'),0,3650)}
      <div class="checks">${toggle(c.id+'-passed',e.passed,L.test)}${toggle(c.id+'-independent',e.independent,L.ind)}${toggle(c.id+'-inScope',e.inScope,L.match)}</div></section>`;
    }).join('')}
    <section class="card stack"><h2>${t('Recalculate all 32 portfolios','Recalcular as 32 carteiras')}</h2>
    <p>${t('The selected controls incur cost even when the model withholds their benefit. Save the changes before switching views.','Os controles selecionados geram custo mesmo sem benefício reconhecido. Aplique antes de sair desta tela.')}</p>
    <button type="submit" class="primary">${t('Apply and review','Aplicar e revisar')} →</button>
    <small>AZ · Azure &nbsp; ID · ${t('Payments','Pagamentos')} &nbsp; AI · ${t('Data disclosure','Exposição de dados')}</small></section></div></form>`;
}
function compare(r) {
  const best=r.best, rows=r.portfolios.slice().sort((a,b)=>Number(b.ready)-Number(a.ready)||a.total-b.total||a.measured.es95-b.measured.es95||a.cost-b.cost);
  return lead('32 '+t('combinations','combinações'),L.compare,
    t('Minimize expected loss plus annual spend, subject to budget, evidence and risk appetite.','Minimize perda esperada mais custo anual, respeitando orçamento, evidências e apetite.'),btn('controls',L.controls))+
    `<section class="card"><span class="cap">${r.feasible.length} / 32 ${L.eligible}</span>
    <h2>${best?mix(best):t('No combination meets all three constraints','Nenhuma combinação atende às três condições')}</h2>
    <p class="muted">${best?L.total+' · '+money(best.total)+' / '+L.rate+' · '+pct(best.measured.exceed):
    t('Retest failed controls or review the constraints with the risk owner.','Teste novamente os controles ou discuta os limites com o dono do risco.')}</p>
    <div class="tableWrap">${table([L.controls,L.cost,L.loss,L.total,L.rate,t('Review','Revisão'),''],
    rows.map(p=>row([mix(p)+(p===best?'<small>'+L.min+'</small>':''),money(p.cost),money(p.measured.expected),money(p.total),pct(p.measured.exceed),
      p.ready?tag(L.ready):tag(L.hold,true)+'<small>'+p.blockers.map(b=>L[b.split('.')[0]]).filter((v,i,a)=>a.indexOf(v)===i).join(' · ')+'</small>',
      p===r.current?tag(L.chosen):btn('mix:'+r.portfolios.indexOf(p),L.use)],(p===r.current?'chosen ':'')+(p===best?'best':''))))}</div></section>`;
}
function method() {
  return lead('v'+M.version,L.method,t('An independent case study. All assumptions are fictional.','Estudo independente. Todas as premissas são fictícias.'))+
    `<section class="card prose"><h2>${t('One shared shock','Um choque compartilhado')}</h2>
    <p>${t('A year is normal or stressed. Three losses are independent only within that state, each occurring at most once. We enumerate eight outcomes in each state and weight them by the probability of that year. Event losses add.','O ano é normal ou adverso. As três perdas são independentes apenas dentro de cada estado e ocorrem no máximo uma vez cada. Ponderamos oito resultados por estado pela probabilidade do tipo de ano. Perdas simultâneas são somadas.')}</p>
    ${table([t('Scenario','Cenário'),'Normal',t('Stress','Adverso'),t('Impact','Impacto')],M.risks.map(r=>row([r.id+' · '+L[r.id],pct(r.normal),pct(r.stress),money(r.loss)])))}
    <h2>${t('How a control earns credit','Quando o controle recebe crédito')}</h2>
    <p>${t('Selected controls multiply either probability or impact by 1 − effect × realization. The planned case assumes every selected control works. The evidence-adjusted case applies only controls with current, matching and independently passed tests. Recovery must also meet the time objective. The retest button changes recovery to 3h and isolation evidence age to 7 days only.','Cada controle multiplica a probabilidade ou o impacto por 1 − efeito × eficácia. O cenário previsto pressupõe que todos os controles escolhidos funcionam. O ajustado exige teste aprovado, independente, no escopo e válido. A recuperação deve cumprir o prazo. O botão de simulação altera apenas a recuperação para 3h e a idade da evidência de isolamento para 7 dias.')}</p>
    <h2>${t('Decision rule','Regra de decisão')}</h2>
    <p>${t('A loss exactly at the threshold is allowed. ES 95% averages the worst 5% of years, including fractional weight at a boundary. The loss curve excludes spend. A ready portfolio needs risk and spend within limits and no outstanding control gaps. Only the owner can accept risk.','Uma perda igual ao limite é permitida. ES 95% mede a média dos 5% piores anos, incluindo a fração necessária no ponto de corte. A curva exclui custos de controle. Uma carteira elegível exige risco e custo dentro dos limites e nenhuma lacuna nos controles escolhidos. O aceite é do dono do risco.')}</p>
    <h2>${t('Replay a decision','Reproduzir a decisão')}</h2>
    <p>${t('Export JSON, then reload it with Replay. Recalculation checks consistency, not authorship. No data is uploaded. Changes stay in memory until reload.','Exporte o JSON e abra-o com Reproduzir. O recálculo verifica consistência, sem comprovar autoria. Nenhum dado é enviado. Mudanças ficam na memória até recarregar a página.')}</p>
    <p><a href="${source}/blob/main/MODEL.md">${t('Assumptions and limitations','Premissas e limitações')} ↗</a></p></section>`;
}
let result;
function render() {
  document.documentElement.lang=pt?'pt-BR':'en';
  L=copy();
  result=M.solve(s);
  $('tools').innerHTML=btn('lang',pt?'EN':'PT-BR','plain')+btn('import',t('Replay','Reproduzir'))+btn('export',t('Export JSON ↓','Exportar JSON ↓'),'primary');
  $('nav').innerHTML=pages.map(p=>`<button data-go="${p}" ${p===page?'aria-current="page"':''}>${L[p]}</button>`).join('');
  $('main').innerHTML=({overview,controls,compare,method})[page](result);
  $('footer').innerHTML=`<span>${t('Synthetic data · No automatic authorization','Dados sintéticos · Sem autorização automática')} · v${M.version}</span><a href="${source}">GitHub ↗</a>`;
}
let timer;
function notice(text) {
  clearTimeout(timer);
  $('notice').textContent=text;
  timer=setTimeout(()=>$('notice').textContent='',4500);
}
function change(next,where='overview') {
  M.validate(next);
  s=next;
  page=where;
  render();
  window.scrollTo(0,0);
}
document.addEventListener('submit',ev=>{
  ev.preventDefault();
  const form=new FormData(ev.target);
  const next=M.initial();
  for(const k in M.bounds) next[k]=Number(form.get(k));
  next.selected=[];
  for(const {id} of M.controls) {
    if(form.has(id)) next.selected.push(id);
    for(const k in next.evidence[id]) {
      const key=id+'-'+k;
      next.evidence[id][k]= k==='age'?Number(form.get(key)):form.has(key);
    }
  }
  change(next);
});
document.addEventListener('click',ev=>{
  const action=ev.target.closest('[data-go]')?.dataset.go;
  if(!action) return;
  ev.preventDefault();
  if(pages.includes(action)) return change(s,action);
  if(action==='reset') return change(M.initial());
  if(action==='lang') {pt=!pt; return render();}
  if(action==='retest') {
    s.restoreHours=3;
    s.evidence.scope.age=7;
    change(s);
    notice(t('Recovery 3h · Isolation evidence 7 days','Recuperação 3h · Evidência de isolamento 7 dias'));
  }
  if(action.startsWith('mix:')) change({...s,selected:result.portfolios[Number(action.slice(4))].ids});
  if(action==='import') $('input').click();
  if(action==='export') {
    const link=document.createElement('a');
    const blob=new Blob([JSON.stringify(M.record(s),null,2)],{type:'application/json'});
    link.href=URL.createObjectURL(blob);
    link.download='risk-decision.json';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),3000);
  }
});
$('input').addEventListener('change',async ev=>{
  const file=ev.target.files[0];
  if(!file) return;
  ev.target.value='';
  try {
    if(file.size>100000) throw new Error('Size limit');
    change(M.replay(JSON.parse(await file.text())));
    notice(t('Replay matched','Recálculo confirmado'));
  }catch {
    notice(t('Invalid or inconsistent record. No changes applied.','Registro inválido ou inconsistente. Nada foi alterado.'));
  }
});
window.addEventListener('resize',()=>{
  if(page==='overview') $('main').innerHTML=overview(result);
});
render();
