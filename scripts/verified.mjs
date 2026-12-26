// Addresses already confirmed in a county. Used when the Census geocoder cannot place one.
import fs from 'node:fs';
export const loadVerified=()=>JSON.parse(fs.readFileSync(new URL('../data/verified-addresses.json',import.meta.url),'utf8'));
export function verifiedMatch(station,verified,fips){
 const key=`${station.address}, ${station.city}, WI`.toUpperCase();
 return station.state==='WI'&&verified.addresses[fips]?.includes(key)?{countyFips:fips,countyAuthority:'Verified station address list'}:null;
}
