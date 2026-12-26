import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {findCounty,render,startingData} from '../scripts/setup.mjs';
import {iconPNG} from '../scripts/icon.mjs';
import {verifiedMatch} from '../scripts/verified.mjs';
import {parseTerminalReport,terminalEstimate} from '../site/terminal.js';
const load=name=>JSON.parse(fs.readFileSync(new URL(`../data/${name}.json`,import.meta.url),'utf8'));
const counties=load('counties'),terminalHistory=load('terminal-history'),verified=load('verified-addresses');
const report=fs.readFileSync(new URL('fixtures/terminal-report.txt',import.meta.url),'utf8');
test('all 72 Wisconsin counties have complete settings',()=>{
 const all=Object.entries(counties);assert.equal(all.length,72);assert.equal(new Set(all.map(([,c])=>c.fips)).size,72);
 for(const [slug,c] of all){
  assert.equal(c.slug,slug);assert.match(c.fips,/^55\d{3}$/);assert.match(c.zip||'',/^5\d{4}$/,slug);
  assert.ok(c.lat>42&&c.lat<47.5&&c.lon>-93.1&&c.lon<-86.5&&c.radiusKm>10,slug);
  assert.ok(c.towns.length>1&&c.towns.length<=30,slug);
 }
});
test('reformulated gasoline is used only in the six counties that require it',()=>{
 assert.deepEqual(Object.values(counties).filter(c=>c.terminal.product==='87RE10').map(c=>c.slug).sort(),['kenosha','milwaukee','ozaukee','racine','washington','waukesha']);
 assert.deepEqual(counties.dane.terminal,{id:'967',city:'Madison, WI',product:'ULC10'});
 assert.deepEqual(counties.washington.terminal,{id:'969',city:'Milwaukee, WI',product:'87RE10'});
});
test('every county reads its own terminal and product from a real report',()=>{
 for(const c of Object.values(counties)){const r=parseTerminalReport(report,c.terminal);assert.equal(r.terminal,c.terminal.id);assert.ok(terminalEstimate(r,{terminal:c.terminal}).price>2,c.slug)}
 assert.equal(parseTerminalReport(report,counties.washington.terminal).wholesale,2.2492);
});
test('every county can be rendered and starts without invented station prices',()=>{
 const templates=['index.html','manifest.webmanifest','icon.svg','README.md'].map(f=>fs.readFileSync(new URL('../templates/'+f,import.meta.url),'utf8'));
 for(const c of Object.values(counties)){
  for(const [i,t] of templates.entries()){const out=render(t,c);assert.doesNotMatch(out,/\{\{/);if(c.slug!=='dane'&&i<3)assert.doesNotMatch(out,/Dane (?:Fuel|County)|967/,c.slug)}
  const data=startingData(c,{terminalHistory,verified});
  assert.deepEqual(data.prices.stations,[]);assert.equal(data.terminal.product,c.terminal.product);assert.ok(data['minimum-history'].records.length>10,c.slug);
  assert.equal(iconPNG(c.name[0]+'F',192).subarray(1,4).toString(),'PNG');
 }
});
test('county names are matched exactly, with common spellings accepted',()=>{
 for(const name of ['Washington','washington county','WASHINGTON'])assert.equal(findCounty(counties,name).fips,'55131');
 assert.equal(findCounty(counties,'Saint Croix').fips,'55109');assert.equal(findCounty(counties,'St. Croix').fips,'55109');assert.equal(findCounty(counties,'Fond du Lac').slug,'fond-du-lac');
 assert.throws(()=>findCounty(counties,'Cook'));assert.throws(()=>findCounty(counties,''));
});
test('the setup workflow offers every county',()=>{
 const workflow=fs.readFileSync(new URL('../.github/workflows/setup-county.yml',import.meta.url),'utf8');
 assert.deepEqual([...workflow.matchAll(/^ {10}- (.+)$/gm)].map(m=>findCounty(counties,m[1]).slug),Object.keys(counties));
});
test('a confirmed address counts only for its own county and exact address',()=>{
 const s={address:'820 Hetzel Wy',city:'Slinger',state:'WI'};
 assert.equal(verifiedMatch(s,verified,'55131').countyFips,'55131');assert.equal(verifiedMatch(s,verified,'55133'),null);
 assert.equal(verifiedMatch({...s,address:'821 Hetzel Wy'},verified,'55131'),null);assert.equal(verifiedMatch({...s,state:'IL'},verified,'55131'),null);
});
