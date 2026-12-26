// Draws the two-letter app icon as a PNG without any image library.
import {deflateSync} from 'node:zlib';
const FONT={A:'01110 10001 10001 11111 10001 10001 10001',B:'11110 10001 10001 11110 10001 10001 11110',C:'01111 10000 10000 10000 10000 10000 01111',D:'11110 10001 10001 10001 10001 10001 11110',E:'11111 10000 10000 11110 10000 10000 11111',F:'11111 10000 10000 11110 10000 10000 10000',G:'01111 10000 10000 10011 10001 10001 01111',I:'11111 00100 00100 00100 00100 00100 11111',J:'00111 00010 00010 00010 00010 10010 01100',K:'10001 10010 10100 11000 10100 10010 10001',L:'10000 10000 10000 10000 10000 10000 11111',M:'10001 11011 10101 10101 10001 10001 10001',O:'01110 10001 10001 10001 10001 10001 01110',P:'11110 10001 10001 11110 10000 10000 10000',R:'11110 10001 10001 11110 10100 10010 10001',S:'01111 10000 10000 01110 00001 00001 11110',T:'11111 00100 00100 00100 00100 00100 00100',V:'10001 10001 10001 10001 10001 01010 00100',W:'10001 10001 10001 10101 10101 11011 10001'};
const BACK=[0x17,0x4b,0x3e],INK=[0xe0,0xed,0xac];
const CRC=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0});
const crc=buffer=>{let c=0xffffffff;for(const b of buffer)c=CRC[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0};
function chunk(type,data){
 const body=Buffer.concat([Buffer.from(type),data]),out=Buffer.alloc(body.length+8);
 out.writeUInt32BE(data.length,0);body.copy(out,4);out.writeUInt32BE(crc(body),body.length+4);return out;
}
export function iconPNG(text,size){
 const glyphs=[...text].map(c=>{if(!FONT[c])throw Error(`No icon letter for ${c}`);return FONT[c].split(' ')});
 const columns=glyphs.length*6-1,cell=Math.floor(size*.56/columns);
 const left=Math.floor((size-columns*cell)/2),top=Math.floor((size-7*cell)/2);
 const rows=Buffer.alloc(size*(size*3+1));
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const column=Math.floor((x-left)/cell),row=Math.floor((y-top)/cell);
  const on=column>=0&&column<columns&&row>=0&&row<7&&glyphs[Math.floor(column/6)][row][column%6]==='1';
  rows.set(on?INK:BACK,y*(size*3+1)+1+x*3);
 }
 const header=Buffer.alloc(13);header.writeUInt32BE(size,0);header.writeUInt32BE(size,4);header[8]=8;header[9]=2;
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',deflateSync(rows,{level:9})),chunk('IEND',Buffer.alloc(0))]);
}
