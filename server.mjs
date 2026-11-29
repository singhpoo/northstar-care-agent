import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,extname,sep} from 'node:path';
import {randomUUID} from 'node:crypto';
import {runSupport,runtimeInfo,LOG_PATH} from './runtime.mjs';
import {readRuns,safeError} from './signal.mjs';

const port=process.env.PORT===undefined?4174:Number(process.env.PORT),root=fileURLToPath(new URL('./public/',import.meta.url));
const sessions=new Map();let active=false;
const signalOrigins=new Set(['http://127.0.0.1:4173','http://localhost:4173','https://signal-observability.vercel.app']);
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'};
function json(res,status,body,headers={}){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...headers});res.end(JSON.stringify(body));}
async function body(req){let input='';for await(const part of req){input+=part;if(Buffer.byteLength(input)>16384)throw new Error('Message is too large.');}return JSON.parse(input||'{}');}
const server=createServer(async(req,res)=>{
  try{
    const origin=req.headers.origin,host=req.headers.host;
    const activePort=server.address().port;
    const localOrigins=new Set([`http://127.0.0.1:${activePort}`,`http://localhost:${activePort}`]);
    if(![`127.0.0.1:${activePort}`,`localhost:${activePort}`].includes(host)){json(res,403,{error:'Local host required.'});return;}
    const pathname=new URL(req.url,`http://${host}`).pathname;
    const readOrigin=!origin||localOrigins.has(origin)||signalOrigins.has(origin);
    const cors=origin&&readOrigin?{'Access-Control-Allow-Origin':origin,'Vary':'Origin','Access-Control-Allow-Private-Network':'true'}:{};
    if(req.method==='OPTIONS'){
      if(!readOrigin){json(res,403,{error:'Origin not allowed.'});return;}
      res.writeHead(204,{...cors,'Access-Control-Allow-Methods':'GET, OPTIONS','Access-Control-Allow-Headers':'Content-Type'});res.end();return;
    }
    if(pathname==='/health'&&req.method==='GET'){json(res,200,{status:'ok',apiKeyConfigured:Boolean(process.env.OPENAI_API_KEY),...runtimeInfo()});return;}
    if(pathname==='/api/signal'&&req.method==='GET'){
      if(!readOrigin){json(res,403,{error:'Origin not allowed.'});return;}
      const runs=(await readRuns(LOG_PATH)).slice(-2000);
      json(res,200,{schema:'signal.agent.v1',agent:{name:'Northstar Care',environment:'test',testData:true,description:'Keyless customer service agent · fictional orders, actual execution telemetry',...runtimeInfo(),runtime:runtimeInfo().engine,usageApplicable:false},runs},cors);return;
    }
    if(pathname==='/api/chat'&&req.method==='POST'){
      if(origin&&!localOrigins.has(origin)){json(res,403,{error:'Open the local agent app to send a message.'});return;}
      if(active){json(res,429,{error:'A request is already running. Try again when it finishes.'});return;}
      const input=await body(req);
      if(typeof input.message!=='string'||!input.message.trim()||input.message.length>2000){json(res,400,{error:'Enter a message between 1 and 2,000 characters.'});return;}
      const id=sessions.has(input.conversationId)?input.conversationId:randomUUID();
      const session=sessions.get(id)||{history:[],turns:0};
      if(session.turns>=10){json(res,409,{error:'Start a new conversation to continue; this test session has reached 10 turns.'});return;}
      active=true;
      try{
        const result=await runSupport(input.message,{conversationId:id,history:session.history,version:input.version==='v1'?'v1':'v2',fault:input.simulateOutage===true?'order_timeout':null,scenario:typeof input.scenario==='string'&&/^[a-z0-9-]{1,80}$/.test(input.scenario)?input.scenario:input.simulateOutage?'interactive-outage':'interactive'});
        sessions.set(id,{history:result.history,turns:session.turns+1});
        if(sessions.size>100)sessions.delete(sessions.keys().next().value);
        json(res,200,{reply:result.reply,run:result.run,conversationId:id});
      }finally{active=false;}return;
    }
    if(req.method!=='GET'){json(res,405,{error:'Method not allowed.'});return;}
    const file=resolve(root,'.'+decodeURIComponent(pathname==='/'?'/index.html':pathname));
    if(!file.startsWith(root.endsWith(sep)?root:root+sep)){json(res,403,{error:'Not allowed.'});return;}
    try{const data=await readFile(file);res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream','Cache-Control':'no-cache'});res.end(data);}catch{json(res,404,{error:'Not found.'});}
  }catch(error){json(res,400,{error:safeError(error)});}
});
server.listen(port,'127.0.0.1',()=>{const actual=server.address().port;console.log(`Northstar Care: http://127.0.0.1:${actual}\nSignal endpoint: http://127.0.0.1:${actual}/api/signal`);});
