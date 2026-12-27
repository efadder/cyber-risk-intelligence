'use strict';
const {readFileSync} = require('node:fs');
const model = require('./docs/model.js');

function read(path) {
  const text = readFileSync(path, 'utf8');
  if (Buffer.byteLength(text) > 100000) throw new Error('Input too large');
  return JSON.parse(text);
}
try {
  const [command, path] = process.argv.slice(2);
  switch(command) {
    case 'run': {
      const s = path ? read(path) : model.initial();
      console.log(JSON.stringify(model.record(s),null,2));
      break;
    }
    case 'verify': {
      if (!path) throw new Error('Supply a decision file');
      const inputs = model.replay(read(path));
      const r = model.solve(inputs).current;
      console.log('MATCH |',r.ready?'HUMAN REVIEW':'HOLD','| BRL',r.total);
      break;
    }
    default: throw new Error('Usage: node cli.js run [inputs.json] | verify decision.json');
  }
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
}
