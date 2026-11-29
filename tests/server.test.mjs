import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';

test('local app serves its UI and readable Signal feed, and blocks cross-origin model requests',async()=>{
  const child=spawn(process.execPath,['server.mjs'],{cwd:new URL('../',import.meta.url),env:{...process.env,OPENAI_API_KEY:'',OPENAI_BASE_URL:'',PORT:'0'},stdio:['ignore','pipe','pipe']});
  let output='';const ready=new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(new Error('Server did not become ready')),10000);
    child.stdout.on('data',data=>{output+=data;const found=output.match(/Northstar Care: (http:\/\/127\.0\.0\.1:\d+)/);if(found){clearTimeout(timer);resolve(found[1]);}});
    child.once('error',reject);child.once('exit',code=>{clearTimeout(timer);reject(new Error(`Server exited ${code}`));});
  });
  try{
    const base=await ready;
    const health=await (await fetch(base+'/health')).json();assert.equal(health.apiKeyRequired,false);assert.equal(health.apiKeyConfigured,false);assert.equal(health.engine,'local-rules');
    assert.match(await (await fetch(base)).text(),/Northstar Care/);
    const feed=await fetch(base+'/api/signal',{headers:{Origin:'https://signal-observability.vercel.app'}});
    assert.equal(feed.headers.get('Access-Control-Allow-Origin'),'https://signal-observability.vercel.app');
    const data=await feed.json();assert.equal(data.schema,'signal.agent.v1');assert.ok(Array.isArray(data.runs));
    assert.equal((await fetch(base+'/api/signal',{headers:{Origin:'https://unrelated.example'}})).status,403);
    assert.equal((await fetch(base+'/api/chat',{method:'POST',headers:{Origin:'https://unrelated.example','Content-Type':'application/json'},body:JSON.stringify({message:'Help'})})).status,403);
    assert.equal((await fetch(base+'/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:''})})).status,400);
    assert.ok(!JSON.stringify(data).includes(process.env.OPENAI_API_KEY||'not-a-key-marker'));
  }finally{child.kill('SIGTERM');if(child.exitCode===null)await once(child,'exit');}
});
