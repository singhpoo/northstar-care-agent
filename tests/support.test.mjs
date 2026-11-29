import test from 'node:test';
import assert from 'node:assert/strict';
import {refundDraft,returnEligibility,findOrder} from '../support.mjs';
import {createRecorder} from '../signal.mjs';

test('refunds require an eligible order and never move money',()=>{
  assert.equal(returnEligibility('NS-1004').eligible,true);
  assert.deepEqual({...refundDraft('NS-1004','Does not fit'),draftId:null},{created:true,draftId:null,orderId:'NS-1004',amount:32,currency:'USD',reason:'Does not fit',requiresApproval:true,moneyMoved:false});
  for(const id of ['NS-1001','NS-1003','NS-9999'])assert.equal(refundDraft(id,'Please refund').created,false);
});
test('unknown orders stay unknown rather than returning guessed order information',()=>{
  assert.equal(findOrder('NS-9999'),null);assert.equal(returnEligibility('NS-9999').found,false);
});
test('a recovered tool failure remains visible on a successful execution',async()=>{
  const recorder=createRecorder({input:'Where is my order?',version:'v2',scenario:'recovery',model:'test-model'});
  const failed=recorder.span('lookup_order','tool',{orderId:'NS-1001'},'call-1',1);failed.end(null,new Error('Temporary timeout'));
  const retry=recorder.span('lookup_order','tool',{orderId:'NS-1001'},'call-1',2);retry.end({status:'in_transit'});
  const run=recorder.finish({output:{reply:'In transit',outcome:'resolved'},usage:{inputTokens:20,outputTokens:4,totalTokens:24,requests:2}});
  assert.equal(run.status,'success');assert.equal(run.outcome,'resolved');assert.equal(run.spans.filter(s=>s.status==='error').length,1);
  assert.equal(run.spans[2].attempt,2);assert.equal(run.spans[2].parentId,run.spans[0].id);assert.equal(run.tokens,24);
  assert.equal(run.cost,null);assert.equal(run.synthetic,false);assert.equal(run.testData,true);assert.equal(run.environment,'test');
  assert.ok(run.spans.every(span=>span.duration>=0));
});
test('an API failure does not invent token counts or customer outcomes',()=>{
  const recorder=createRecorder({input:'Help',version:'v1',model:'test-model'});
  const run=recorder.finish({error:new Error('429 no credits remaining')});
  assert.equal(run.status,'error');assert.equal(run.tokens,null);assert.equal(run.cost,null);assert.equal(run.outcome,'unknown');
  assert.match(run.error,/credits/);assert.equal(run.transcript.at(-1).role,'assistant');
});
