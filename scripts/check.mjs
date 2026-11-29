import {readdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
for(const file of [...readdirSync(new URL('../',import.meta.url)).filter(file=>file.endsWith('.mjs')),...readdirSync(new URL('../public/',import.meta.url),{recursive:true}).filter(file=>file.endsWith('.js')).map(file=>`public/${file}`)]){
  const result=spawnSync(process.execPath,['--check',file],{stdio:'inherit',cwd:new URL('../',import.meta.url)});if(result.status)process.exit(result.status);
}
console.log('Agent modules passed syntax checks.');
