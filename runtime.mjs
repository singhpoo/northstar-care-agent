import {runLocalSupport} from './public/core/agent.js';
import {saveRun} from './signal.mjs';

export const DEFAULT_ENGINE='local-rules';
export function runtimeInfo(engine=DEFAULT_ENGINE){
  if(!['local-rules','openai'].includes(engine))throw new Error('AGENT_ENGINE must be local-rules or openai.');
  return {engine:engine==='openai'?'openai-sdk':'local-rules',apiKeyRequired:engine==='openai',model:engine==='openai'?(process.env.OPENAI_MODEL||'gpt-6-luna'):'No language model'};
}
export const LOG_PATH=new URL(DEFAULT_ENGINE==='openai'?'./logs/runs.jsonl':'./logs/local-runs.jsonl',import.meta.url);
export async function runSupport(input,{engine=DEFAULT_ENGINE,logPath,...options}={}){
  runtimeInfo(engine);
  if(engine==='openai')return (await import('./agent.mjs')).runSupport(input,{...options,...(logPath?{logPath}:{})});
  const result=await runLocalSupport(input,options);
  await saveRun(result.run,logPath||new URL('./logs/local-runs.jsonl',import.meta.url));
  return result;
}
