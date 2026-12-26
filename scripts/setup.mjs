// Point this copy of the site at one Wisconsin county.
// Usage: node scripts/setup.mjs washington [--reset-data]
import fs from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {appendHistory,historyPoint} from '../site/history.js';
import {productLabel} from '../site/terminal.js';
import {iconPNG} from './icon.mjs';

const ROOT=new URL('../',import.meta.url);
const read=async name=>fs.readFile(new URL(name,ROOT),'utf8');
const json=value=>JSON.stringify(value,null,2)+'\n';

export function findCounty(counties,query){
 const key=String(query||'').trim().toLowerCase().replace(/\s+county$/,'').replace(/[^a-z0-9]+/g,'-').replace(/^saint-/,'st-').replace(/^-|-$/g,'');
 const county=counties[key];
 if(!county)throw Error(`"${query||''}" is not a Wisconsin county in data/counties.json.`);
 return county;
}
export function render(template,county){
 const values={NAME:county.name,SLUG:county.slug,SEAT:county.seat,LETTER:county.name[0],TERMINAL:county.terminal.city.split(',')[0],TERMINAL_ID:county.terminal.id,PRODUCT:county.terminal.product,PRODUCT_LABEL:productLabel(county.terminal.product)};
 return template.replace(/\{\{([A-Z_]+)\}\}/g,(token,name)=>{if(!(name in values))throw Error(`Unknown token ${token}`);return values[name]});
}
// Starting data contains real saved terminal reports only. Station prices begin with the first update.
export function startingData(county,{terminalHistory,verified,now=new Date().toISOString()}){
 const reports=terminalHistory.reports.filter(r=>r.terminal===county.terminal.id&&r.product===county.terminal.product)
  .map(r=>({schemaVersion:1,city:county.terminal.city,...r,source:terminalHistory.source}));
 if(!reports.length)throw Error(`No saved ${county.terminal.product} reports for terminal ${county.terminal.id}.`);
 let history={schemaVersion:1,records:[]};
 for(const report of reports)history=appendHistory(history,historyPoint(report,{reconstructed:true,recordedAt:now,terminal:county.terminal}));
 const cache={};
 for(const address of verified.addresses[county.fips]||[])cache[address]={countyFips:county.fips,countyAuthority:'Verified station address list',checkedAt:verified.asOf+'T00:00:00.000Z'};
 return {
  terminal:{...reports.at(-1),attemptedAt:reports.at(-1).retrievedAt,lastError:null},
  'minimum-history':history,
  'county-cache':cache,
  prices:{schemaVersion:1,fuel:'regular',scope:`${county.name} County, Wisconsin`,source:null,attemptedAt:null,lastSuccessAt:null,status:'not-run',message:'Waiting for the first station update.',pages:[],stations:[]}
 };
}
export async function setup(query,{resetData=false,log=console.log}={}){
 const county=findCounty(JSON.parse(await read('data/counties.json')),query);
 const current=(await read('site/county.js').catch(()=>'')).match(/"fips": "(\d+)"/)?.[1];
 const changed=current!==county.fips;
 // The template's own README is replaced on first setup; later edits to a county README are kept.
 const newReadme=changed||(await read('README.md').catch(()=>'# County Fuel template')).startsWith('# County Fuel template');
 const write=(name,content)=>fs.writeFile(new URL(name,ROOT),content);
 await write('site/county.js',`// Written by scripts/setup.mjs. Edit "towns" to change which communities are searched.\nexport const COUNTY = ${JSON.stringify(county,null,2)};\n`);
 for(const [template,target] of [['index.html','site/index.html'],['manifest.webmanifest','site/manifest.webmanifest'],['icon.svg','site/icon.svg'],...(newReadme?[['README.md','README.md']]:[])])await write(target,render(await read('templates/'+template),county));
 for(const size of [192,512])await write(`site/icon-${size}.png`,iconPNG(county.name[0]+'F',size));
 for(const file of ['package.json','package-lock.json']){
  const data=JSON.parse(await read(file));data.name=`${county.slug}-fuel`;if(data.packages?.[''])data.packages[''].name=data.name;await write(file,json(data));
 }
 if(changed||resetData){
  const data=startingData(county,{terminalHistory:JSON.parse(await read('data/terminal-history.json')),verified:JSON.parse(await read('data/verified-addresses.json'))});
  await fs.mkdir(new URL('site/data/',ROOT),{recursive:true});
  for(const [name,value] of Object.entries(data))await write(`site/data/${name}.json`,json(value));
 }
 log(`${county.name} County is set: terminal ${county.terminal.id} (${county.terminal.city}), ${county.terminal.product}, ${county.towns.length} search areas.${changed||resetData?' Starting data was reset.':' Saved data was kept.'}`);
 return county;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const args=process.argv.slice(2);
 await setup(args.filter(a=>!a.startsWith('--')).join(' '),{resetData:args.includes('--reset-data')}).catch(e=>{console.error(e.message);process.exitCode=1});
}
