const messages=document.querySelector('#messages'),form=document.querySelector('#chat-form'),input=document.querySelector('#message'),send=document.querySelector('#send');
let conversationId=null,busy=false;
const outcomeLabel={resolved:'Question answered',escalated:'Human review needed',needs_information:'Waiting for information',pending_approval:'Approval needed',unknown:'Outcome not established'};
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function bubble(content,role){const node=document.createElement('div');node.className=`bubble ${role}`;node.textContent=content;messages.append(node);messages.scrollTop=messages.scrollHeight;return node;}
function renderRun(run){
  const tools=run.spans.filter(span=>span.type==='tool');
  document.querySelector('#run-summary').innerHTML=`<dl><dt>Execution</dt><dd>${escape(run.status)}</dd><dt>Customer outcome</dt><dd>${escape(outcomeLabel[run.outcome])}</dd><dt>Measured duration</dt><dd>${run.duration.toFixed(2)}s</dd><dt>API tokens</dt><dd>${run.tokens??'Not captured'}</dd><dt>Version</dt><dd>${escape(run.agentVersion)}</dd></dl>${tools.length?tools.map(step=>`<div class="step ${step.status}"><span>${escape(step.name)}${step.attempt>1?` · retry ${step.attempt-1}`:''}</span><span>${step.status==='error'?'Failed':`${step.duration.toFixed(3)}s`}</span></div>`).join(''):'<p>No tools ran before the request ended.</p>'}`;
}
async function ask(message){
  if(busy||!message.trim())return;busy=true;send.disabled=true;
  messages.querySelector('.welcome')?.remove();bubble(message,'user');input.value='';const pending=bubble('Looking into that…','assistant');
  try{
    const response=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message,conversationId,version:document.querySelector('#version').value,simulateOutage:document.querySelector('#outage').checked})});
    const result=await response.json();if(!response.ok)throw new Error(result.error||'Request failed.');
    conversationId=result.conversationId;pending.textContent=result.reply;
    const tag=document.createElement('span');tag.className='outcome';tag.textContent=outcomeLabel[result.run.outcome];pending.append(tag);renderRun(result.run);
    if(result.run.status==='error'){
      const detail=bubble(result.run.error,'error');
      if(/credits|quota/i.test(result.run.error)){const a=document.createElement('a');a.href='https://platform.openai.com/settings/organization/billing';a.target='_blank';a.rel='noopener';a.textContent=' Open API billing ↗';detail.append(a);}
    }
  }catch(error){pending.remove();bubble(error.message,'error');}
  finally{busy=false;send.disabled=false;messages.scrollTop=messages.scrollHeight;input.focus();}
}
form.addEventListener('submit',event=>{event.preventDefault();ask(input.value.trim());});
input.addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();form.requestSubmit();}});
document.querySelectorAll('[data-prompt]').forEach(button=>button.addEventListener('click',()=>{input.value=button.dataset.prompt;input.focus();}));
document.querySelector('#new-chat').addEventListener('click',()=>{if(busy)return;conversationId=null;messages.replaceChildren();bubble('Hi! What can I help you with?','assistant');input.focus();});
document.querySelector('#export').addEventListener('click',async()=>{const response=await fetch('/api/signal');const feed=await response.json();const url=URL.createObjectURL(new Blob([JSON.stringify(feed,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='northstar-care-runs.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
