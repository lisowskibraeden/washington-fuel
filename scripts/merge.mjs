import {mergeStations,stationTime} from './core.mjs';
const RETENTION_MS=7*86400e3;
// Chains whose own prices are collected alongside GasBuddy's.
const chain=s=>s.name.match(/kwik trip|stop[ -]n[ -]go|7-eleven|speedway/i)?.[0].toLowerCase().replaceAll('-',' ')??null;
const official=s=>s.timeBasis==='retrieved';
// Southeast Wisconsin also uses grid numbers: "W164 N11233 Squire Dr" and "W164N11233 Squire Drive" are one address.
const houseNumber=s=>s.address.match(/^\s*([NSEW]\s*\d+\s*[NSEW]\s*\d+|\d+)/i)?.[1].toUpperCase().replace(/\s/g,'')??null;
const city=s=>s.city.toUpperCase().replace(/[^A-Z]/g,'');
// Only distinctive street words: "2402 W Broadway" is Madison in one feed, Monona in the other.
const streetWords=s=>new Set(s.address.toUpperCase().replace(/^\s*\d+/,'').split(/[^A-Z]+/).filter(w=>w.length>4&&!['NORTH','SOUTH','STREET','AVENUE','DRIVE','COUNTY','HIGHWAY'].includes(w)));
export function sameStore(a,b){
 if(!chain(a)||chain(a)!==chain(b)||!houseNumber(a)||houseNumber(a)!==houseNumber(b))return false;
 if(city(a)===city(b))return true;
 const words=streetWords(b);return [...streetWords(a)].some(w=>words.has(w));
}
// An unavailable source contributes nothing new, so its earlier reports stay, with
// their original times. Display filtering still drops anything older than 24 hours.
export function combineStations(previous,fresh,{now=Date.now()}={}){
 const merged=mergeStations(previous,fresh).filter(s=>now-Date.parse(stationTime(s))<RETENTION_MS);
 // GasBuddy lists these chains too, under different ids. Keep the newer quote per store.
 const time=s=>Date.parse(stationTime(s)),dropped=new Set();
 for(const a of merged.filter(official))for(const b of merged.filter(s=>!official(s)&&sameStore(a,s)))dropped.add(time(a)>=time(b)?b:a);
 return merged.filter(s=>!dropped.has(s));
}
