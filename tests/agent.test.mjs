import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {Usage} from '@openai/agents';
import {runSupport} from '../agent.mjs';

// Implements the SDK's public Model interface; no API calls or production log writes.
function scriptedModel(steps){let index=0;return {async getResponse(request){const step=steps[index++];assert.ok(step,'Unexpected extra model turn');return {usage:new Usage({inputTokens:10,outputTokens:3,totalTokens:13,requests:1}),output:typeof step==='function'?step(request):[step]};},async *getStreamedResponse(){throw new Error('Streaming not used in this test');}};}
const call=(name,args,id='test-call')=>({type:'function_call',name,arguments:JSON.stringify(args),callId:id,status:'completed'});
const answer=(outcome,reply='Here is the next step.')=>({type:'message',role:'assistant',status:'completed',content:[{type:'output_text',text:JSON.stringify({reply,outcome,ticketId:null})}]});
async function isolated(options,fn){const dir=await mkdtemp(join(tmpdir(),'northstar-test-'));try{return await fn(await runSupport('Where is order NS-1001?',{...options,logPath:join(dir,'runs.jsonl'),model:'scripted-test-model'}));}finally{await rm(dir,{recursive:true,force:true});}}

test('the actual SDK loop executes the tool and captures both attempts on recovery',async()=>{
  const model=scriptedModel([call('lookup_order',{orderId:'NS-1001'}),request=>{assert.match(JSON.stringify(request.input),/in_transit/);return [answer('resolved')];}]);
  await isolated({version:'v2',fault:'order_timeout',modelAdapter:model},({run})=>{
    assert.equal(run.status,'success');assert.equal(run.outcome,'resolved');assert.equal(run.outcomeSource,'agent');assert.equal(run.synthetic,true);
    const tools=run.spans.filter(step=>step.type==='tool');assert.equal(tools.length,2);assert.equal(tools[0].status,'error');assert.equal(tools[1].status,'success');assert.equal(tools[0].callId,tools[1].callId);assert.equal(tools[1].attempt,2);
    assert.equal(run.spans.filter(step=>step.type==='llm').length,2);assert.equal(run.tokens,26);
  });
});
test('application handoff evidence overrides an incorrectly reported resolved outcome',async()=>{
  const model=scriptedModel([call('lookup_order',{orderId:'NS-1001'},'lookup'),call('create_handoff',{orderId:'NS-1001',reason:'Lookup unavailable'},'handoff'),answer('resolved')]);
  await isolated({version:'v1',fault:'order_timeout',modelAdapter:model},({run})=>{assert.equal(run.status,'success');assert.equal(run.outcome,'escalated');assert.equal(run.outcomeSource,'application');assert.match(run.ticketId,/^CASE-/);assert.equal(run.spans.filter(step=>step.name==='lookup_order').length,1);});
});
test('an out-of-policy refund cannot be reported as a pending approved action',async()=>{
  const model=scriptedModel([call('prepare_refund_draft',{orderId:'NS-1003',reason:'Late return'}),answer('pending_approval')]);
  await isolated({modelAdapter:model},({run})=>{assert.equal(run.status,'error');assert.equal(run.outcome,'unknown');assert.match(run.error,/OutcomeValidationError/);assert.match(run.spans.find(step=>step.name==='prepare_refund_draft').output,/"created":false/);});
});
