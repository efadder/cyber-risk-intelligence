'use strict';
// Generate a static, script-free GitHub cover directly from the two decision records.
const M=require('../docs/model.js');
const before=M.solve(require('../examples/baseline.json'));
const after=M.solve(require('../examples/retest.json'));
const text=(x,y,s,size,color='#f5fffb',bold=400,anchor='start')=>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" font-weight="${bold}" text-anchor="${anchor}">${s}</text>`;
const line=(x,y,x2,y2,col,dash='none')=>
  `<path d="M${x} ${y}L${x2} ${y2}" stroke="${col}" stroke-width="1.5" stroke-dasharray="${dash}"/>`;
const pct=r=>r.current.measured.exceed.toFixed(2)+'%';
const left=536,base=376,width=604;
const x=v=>left+width*v/3200000;
const y=p=>base-810*p;
const teal='#58e4c9',amber='#ffc17c',muted='#b4d2d6',grid='#31535c';
const price=before.current.cost.toLocaleString('en-US');
function curve(r,c) {
  let d='M'+left+' '+y(1-r.current.measured.outcomes[0][1]);
  for(const [loss] of r.current.measured.outcomes.slice(1)) {
    const above=r.current.measured.outcomes.filter(([v])=>v>loss).reduce((sum,b)=>sum+b[1],0);
    d+='H'+x(loss)+'V'+y(above);
  }
  return `<path d="${d}H${x(3200000)}" fill="none" stroke="${c}" stroke-width="4" stroke-linejoin="round"/>
<circle cx="${x(750000)}" cy="${y(r.current.measured.exceed/100)}" r="7" fill="${c}" stroke="#0d2d36" stroke-width="3"/>`;
}
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="500" viewBox="0 0 1200 500" font-family="Arial,Helvetica,sans-serif">
<title>Cyber Risk Intelligence, two synthetic evidence states</title>
<desc>Annual probability of losing over R$750,000 falls from ${pct(before)} to ${pct(after)} when evidence for two controls is updated. Control spend is unchanged.</desc>
<rect width="1200" height="500" rx="20" fill="#0d2d36"/>
<path d="M44 46l15-8 15 8-15 8zM44 51l15 8 15-8v6l-15 8-15-8z" fill="#58e4c9"/>
${text(92,58,'CYBER RISK INTELLIGENCE',18,teal,700)}
${text(1150,58,'JOÃO FADDER   /   DECISION LAB',17,muted,600,'end')}
${line(44,91,1150,91,grid)}
${text(45,155,'Same spend.',42,'white',700)}
${text(45,204,'Different evidence.',42,'white',700)}
${text(45,252,'Chance of losing over R$750,000',22,muted)}
${text(45,282,'in a simulated year',22,muted)}
${text(45,355,pct(before),52,amber,700)}
${text(247,355,pct(after),52,teal,700)}
${text(46,389,'INITIAL REVIEW',16,amber,700)}
${text(249,389,'AFTER RETEST',16,teal,700)}
${[0,.1,.2,.3].map(p=>line(left,y(p),x(3200000),y(p),grid)+text(521,y(p)+6,(p*100)+'%',16,muted,400,'end')).join('')}
${[0,1,2,3].map(v=>text(x(v*1e6),407,v?'R$'+v+'M':'0',16,muted,400,'middle')).join('')}
${line(x(750000),146,x(750000),base,'#a5c5ce','5 5')}
${text(x(750000)+10,163,'R$750k threshold',17,muted,600)}
${curve(before,amber)}${curve(after,teal)}
${line(44,439,1150,439,grid)}
${text(45,477,'R$'+price+' annual control spend',20,'white',600)}
${text(1150,477,'3 risks     /     5 controls     /     32 portfolios',19,muted,500,'end')}
</svg>\n`;
process.stdout.write(svg);
