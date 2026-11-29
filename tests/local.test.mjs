import test from 'node:test';
import assert from 'node:assert/strict';
import {runLocalSupport} from '../public/core/agent.js';
import {scenarios} from '../scenarios.mjs';

test('all twelve actual local workflows execute tools without any network calls or model usage',async()=>{
  const originalFetch=globalThis.fetch;globalThis.fetch=()=>{throw new Error('Network use is forbidden in the local engine');};
  try{
    for(const version of ['v1','v2'])for(const item of scenarios){
      const {run}=await runLocalSupport(item.input,{version,scenario:item.id,fault:item.fault,executionLocation:'browser'});
      assert.equal(run.status,'success');assert.equal(run.outcome,typeof item.outcome==='string'?item.outcome:item.outcome[version]);
      const names=run.spans.filter(step=>step.type==='tool').map(step=>step.name),required=Array.isArray(item.tools)?item.tools:item.tools[version];
      for(const name of required)assert.ok(names.includes(name),`${version}/${item.id} requires ${name}`);
      assert.equal(run.runtime,'local-rules');assert.equal(run.synthetic,false);assert.equal(run.usageApplicable,false);assert.equal(run.tokens,null);assert.equal(run.cost,null);assert.equal(run.spans.filter(step=>step.type==='llm').length,0);
      assert.ok(run.spans.every(step=>Number.isFinite(step.duration)&&step.duration>=0));
      if(item.id==='lookup-outage')assert.equal(run.spans.filter(step=>step.name==='lookup_order').length,version==='v2'?2:1);
    }
  }finally{globalThis.fetch=originalFetch;}
});
test('a follow-up order number completes the previously requested refund workflow',async()=>{
  const first=await runLocalSupport('I would like a refund.');assert.equal(first.run.outcome,'needs_information');
  const second=await runLocalSupport('NS-1004',{history:first.history,conversationId:first.run.conversationId});
  assert.equal(second.run.outcome,'pending_approval');assert.equal(second.run.conversationId,first.run.conversationId);assert.match(second.reply,/No refund has been issued/);
  const third=await runLocalSupport('Can I return it?',{history:second.history,conversationId:second.run.conversationId});assert.equal(third.run.outcome,'resolved');assert.match(third.reply,/30-day/);
});
test('unknown requests ask for clarification and policy questions use a recorded policy tool',async()=>{
  const unknown=await runLocalSupport('What is the weather?');assert.equal(unknown.run.outcome,'needs_information');
  const policy=await runLocalSupport('What is the return policy?');assert.equal(policy.run.outcome,'resolved');assert.ok(policy.run.spans.some(step=>step.name==='get_return_policy'));
});
test('a delayed-order handoff explains the observed delivery problem',async()=>{
  const result=await runLocalSupport('My order NS-1002 is late. Can someone help?');
  assert.equal(result.run.outcome,'escalated');assert.match(result.reply,/NS-1002 is delayed/);assert.match(result.reply,/carrier update is pending/);
});
