import { PhotonImage } from '@cf-wasm/photon';
import { BuilderError } from '../builder/errors';
const invalid=()=>new BuilderError(422,'Wybierz poprawny JPEG, PNG lub WebP: do 5 MiB i 20 megapikseli.');
// Read bounded header dimensions before allocating decoded pixels. The decoder
// then verifies the complete raster. Metadata is removed from the original
// compressed container: no lossy conversion, alpha loss or output size inflation.
export function imageHeader(b:Uint8Array) {
  if(b.length<16||b.length>5242880) throw invalid();
  const v=new DataView(b.buffer,b.byteOffset,b.byteLength);
  const str=(start:number,len:number)=>String.fromCharCode(...b.subarray(start,start+len));
  let mime='',width=0,height=0;
  if(str(1,3)==='PNG'&&b[0]===137&&str(12,4)==='IHDR'&&b.length>=33) { mime='image/png';width=v.getUint32(16);height=v.getUint32(20); }
  else if(str(0,4)==='RIFF'&&str(8,4)==='WEBP') {
    mime='image/webp'; const kind=str(12,4);
    if(kind==='VP8X'&&b.length>=30) {if(b[20]&2) throw invalid(); width=1+b[24]+(b[25]<<8)+(b[26]<<16);height=1+b[27]+(b[28]<<8)+(b[29]<<16);}
    else if(kind==='VP8 '&&b.length>=30&&b[23]===157&&b[24]===1&&b[25]===42) {width=v.getUint16(26,true)&16383;height=v.getUint16(28,true)&16383;}
    else if(kind==='VP8L'&&b.length>=25&&b[20]===47) {width=1+b[21]+((b[22]&63)<<8);height=1+(b[22]>>6)+(b[23]<<2)+((b[24]&15)<<10);}
  } else if(b[0]===255&&b[1]===216) {
    mime='image/jpeg'; let p=2;
    while(p+4<=b.length) {if(b[p++]!==255) throw invalid();while(b[p]===255)p++;const marker=b[p++];if(marker===218||marker===217)break;if(marker===1||marker>=208&&marker<=215)continue;const n=v.getUint16(p);if(n<2||p+n>b.length)throw invalid();if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker)&&n>=7){height=v.getUint16(p+3);width=v.getUint16(p+5);break;}p+=n;}
  }
  if(!width||!height||width*height>20000000)throw invalid();return {mime,width,height};
}
export function cleanImage(bytes:Uint8Array,declaredMime:string) {
  const meta=imageHeader(bytes); if(meta.mime!==declaredMime)throw invalid();
  const output=stripMetadata(bytes,meta.mime);
  let image:PhotonImage|undefined;
  try {
    image=PhotonImage.new_from_byteslice(bytes);
    if(image.get_width()!==meta.width||image.get_height()!==meta.height)throw invalid();
    if(!output.length||output.length>5242880)throw invalid();
    return {bytes:output,mime:meta.mime,width:meta.width,height:meta.height};
  } catch {throw invalid();} finally {image?.free();}
}
function join(chunks:Uint8Array[]){const result=new Uint8Array(chunks.reduce((n,c)=>n+c.length,0));let at=0;for(const c of chunks){result.set(c,at);at+=c.length;}return result;}
function stripMetadata(b:Uint8Array,mime:string){
  const v=new DataView(b.buffer,b.byteOffset,b.byteLength),text=(p:number)=>String.fromCharCode(...b.subarray(p,p+4));
  if(mime==='image/png'){
    const chunks=[b.subarray(0,8)];let p=8,ended=false;
    while(p+12<=b.length){const size=v.getUint32(p),end=p+12+size;if(end>b.length)throw invalid();const kind=text(p+4);if(['IHDR','PLTE','IDAT','IEND','tRNS','gAMA','sRGB'].includes(kind))chunks.push(b.subarray(p,end));p=end;if(kind==='IEND'){ended=true;break;}}
    if(!ended)throw invalid();return join(chunks);
  }
  if(mime==='image/webp'){
    const total=v.getUint32(4,true)+8;if(total>b.length)throw invalid();const chunks:Uint8Array[]=[];let p=12,pixels=0;
    while(p+8<=total){const size=v.getUint32(p+4,true),end=p+8+size+(size%2);if(end>total)throw invalid();const kind=text(p);if(['VP8 ','VP8L'].includes(kind)){const inner=imageHeader(join([b.subarray(0,12),b.subarray(p,end)])),outer=imageHeader(b);if(inner.width!==outer.width||inner.height!==outer.height||++pixels!==1)throw invalid();}if(['VP8 ','VP8L','ALPH','VP8X'].includes(kind)){const c=b.slice(p,end);if(kind==='VP8X'){if(size!==10)throw invalid();c[8]&=~(32|8|4);}chunks.push(c);}p=end;}
    if(p!==total||pixels!==1)throw invalid();const data=join(chunks),header=b.slice(0,12);new DataView(header.buffer).setUint32(4,4+data.length,true);return join([header,data]);
  }
  const chunks=[b.subarray(0,2)];let p=2,ended=false;
  while(p<b.length){const start=p;if(b[p++]!==255)throw invalid();while(b[p]===255)p++;const marker=b[p++];if(marker===217){chunks.push(b.subarray(start,p));ended=true;break;}if(marker===1||marker>=208&&marker<=215){chunks.push(b.subarray(start,p));continue;}if(p+2>b.length)throw invalid();const size=v.getUint16(p),end=p+size;if(size<2||end>b.length)throw invalid();if(!(marker>=224&&marker<=239)&&marker!==254)chunks.push(b.subarray(start,end));p=end;
    if(marker===218){const scan=p;while(p<b.length){if(b[p]!==255){p++;continue;}let next=p+1;while(b[next]===255)next++;if(b[next]===0||b[next]>=208&&b[next]<=215){p=next+1;continue;}break;}chunks.push(b.subarray(scan,p));}
  }
  if(!ended)throw invalid();return join(chunks);
}
