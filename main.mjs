import {parseArgs} from 'node:util';
import {runSupport} from './agent.mjs';
import {scenarios} from './scenarios.mjs';

const {values,positionals}=parseArgs({options:{scenarios:{type:'boolean'},version:{type:'string',default:'v2'},message:{type:'string'},case:{type:'string'}},allowPositionals:true});
if(values.scenarios){
  const selected=values.case?scenarios.filter(item=>item.id===values.case):scenarios;
  if(!selected.length)throw new Error('Unknown scenario.');
  let failed=0;
  for(const item of selected){
    const {run}=await runSupport(item.input,{version:values.version,scenario:item.id,fault:item.fault});
    const expected=typeof item.outcome==='string'?item.outcome:item.outcome[values.version];
    const required=Array.isArray(item.tools)?item.tools:item.tools[values.version];
    const names=run.spans.filter(span=>span.type==='tool').map(span=>span.name);
    const passed=run.status==='success'&&run.outcome===expected&&required.every(name=>names.includes(name));
    if(!passed)failed++;
    console.log(JSON.stringify({scenario:item.id,version:values.version,status:run.status,outcome:run.outcome,expected,tools:names,tokens:run.tokens,duration:+run.duration.toFixed(2),passed,error:run.error}));
  }
  process.exitCode=failed?1:0;
}else{
  const message=values.message||positionals.join(' ')||'Where is my order NS-1001?';
  const {reply,run}=await runSupport(message,{version:values.version});
  console.log(reply);console.log(JSON.stringify({runId:run.id,outcome:run.outcome,tokens:run.tokens,log:'logs/runs.jsonl'}));
  if(run.status==='error')process.exitCode=1;
}
