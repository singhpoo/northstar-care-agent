import {cp,mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const destination=process.argv[2];if(!destination)throw new Error('Provide the destination directory for the static app.');
const target=resolve(destination);await mkdir(target,{recursive:true});
await cp(new URL('../public/',import.meta.url),target,{recursive:true});
await writeFile(resolve(target,'config.js'),"export const MODE='browser';\nexport const SIGNAL_URL='../?connect=browser%3Anorthstar-care';\n");
let sourceCommit=null,sourceDirty=null;
try{const cwd=fileURLToPath(new URL('../',import.meta.url));sourceCommit=execFileSync('git',['rev-parse','HEAD'],{cwd,encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();sourceDirty=Boolean(execFileSync('git',['status','--porcelain'],{cwd,encoding:'utf8'}).trim());}catch{}
await writeFile(resolve(target,'build-info.json'),JSON.stringify({repository:'https://github.com/singhpoo/northstar-care-agent',sourceCommit,sourceDirty,mode:'browser',apiKeyRequired:false},null,2)+'\n');
console.log(`Exported the keyless browser agent to ${target}`);
