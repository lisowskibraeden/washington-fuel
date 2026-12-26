import {COUNTY} from './county.js';
import {calculateWorksheet} from './minimum.js?v=worksheet';
export const TERMINAL_SOURCE='https://old.axxispetro.com/download/wisconsin-cta.txt';
// Terminal branch: adjusted cost including taxes and delivery, plus 9.18%.
// Sources: DATCP Unfair Sales Act guidance, Wisconsin DOR fuel tax FAQ, IRS Pub 510.
// The report tax treatment, product mapping and $0.025 delivery are assumptions.
const PRODUCT_LABELS={ULC10:'conventional regular E10','87RE10':'reformulated regular E10'};
export const productLabel=product=>PRODUCT_LABELS[product]||product;
// Each county uses its nearest quoted terminal. Six southeast counties require
// reformulated gasoline (87RE10); the rest use conventional ULC10.
export function parseTerminalReport(text,terminal=COUNTY.terminal){
 const lines=text.replace(/\r/g,'').split('\n');
 const start=lines.findIndex(line=>new RegExp(`^${terminal.id}\\s+[A-Z].*Date:`,'i').test(line));
 if(start<0)throw Error(`${terminal.city} terminal ${terminal.id} missing from AXXIS report.`);
 const section=[];for(const line of lines.slice(start)){if(section.length&&/^\d{3}\s+[A-Z]/.test(line))break;section.push(line)}
 const date=section[0].match(/Date:\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}:\d{2}\s*[AP]M)/i);
 const header=section.find(line=>/^Supplier\s+/.test(line))?.trim().split(/\s+/).slice(1);
 const values=section.find(line=>/^Contract Average\s+/.test(line))?.replace(/^Contract Average\s+/,'').trim().split(/\s+/);
 const index=header?.indexOf(terminal.product);
 if(!date||!header||!values||header.length!==values.length||index<0||!/^\d+\.\d{4}$/.test(values[index]))throw Error(`Invalid ${terminal.city} ${terminal.product} report.`);
 const reportDate=`${date[3]}-${date[1].padStart(2,'0')}-${date[2].padStart(2,'0')}`;
 const stamp=Date.parse(reportDate+'T00:00:00Z');
 if(!Number.isFinite(stamp)||new Date(stamp).toISOString().slice(0,10)!==reportDate)throw Error('Invalid terminal report date.');
 const wholesale=Number(values[index]);if(wholesale<=0||wholesale>20)throw Error('Invalid terminal price.');
 return {schemaVersion:1,terminal:terminal.id,city:terminal.city,product:terminal.product,reportDate,reportTime:date[4],wholesale,source:TERMINAL_SOURCE};
}
// Public reports do not provide a retailer's private costs or eligible history.
// Use the latest quote as an explicit proxy for each cost, never as verified inputs.
export function estimatedWorksheetInputs(report,saleDate=report?.reportDate,terminal=COUNTY.terminal){
 if(report?.schemaVersion!==1||report.terminal!==terminal.id||report.product!==terminal.product||!Number.isFinite(report.wholesale)||report.wholesale<=0||report.wholesale>20)return null;
 const date=Date.parse(saleDate+'T00:00:00Z');if(!Number.isFinite(date))return null;
 return {saleDate,purchaseDate:new Date(date-86400e3).toISOString().slice(0,10),terminalPrior:String(report.wholesale),terminalPurchase:'',invoice:String(report.wholesale),replacement:String(report.wholesale),sellerType:'retailer',federalTax:'0.184',stateTax:'0.309',inspectionFee:'0.020',terminalDelivery:'0.025',purchaseDelivery:'0.025',invoiceDelivery:'0.025',replacementDelivery:'0.025'};
}
export function terminalEstimate(report,{saleDate=report?.reportDate,terminal=COUNTY.terminal}={}){
 const inputs=estimatedWorksheetInputs(report,saleDate,terminal);if(!inputs)return null;
 const result=calculateWorksheet(inputs);if(result.errors.length)return null;
 return {...result,inputs,assumed:true,wholesale:report.wholesale,delivery:0.025,base:result.terminalBase};
}
