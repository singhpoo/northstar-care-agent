export {createRecorder,safeError} from './public/core/recording.js';
import {appendFile, mkdir, readFile} from 'node:fs/promises';
import {dirname} from 'node:path';
import {fileURLToPath} from 'node:url';


export async function saveRun(record, path) {
  if(path instanceof URL)path=fileURLToPath(path);
  await mkdir(dirname(path),{recursive:true});
  await appendFile(path,JSON.stringify(record)+'\n',{mode:0o600});
}
export async function readRuns(path) {
  try{return (await readFile(path,'utf8')).trim().split('\n').filter(Boolean).map(line=>JSON.parse(line));}
  catch(error){if(error.code==='ENOENT')return [];throw error;}
}
