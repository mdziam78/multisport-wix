import { PhotonImage } from '@cf-wasm/photon';
import { BuilderError } from '@/features/builder/http';
const invalid=()=>new BuilderError(422,'Wybierz poprawny JPEG, PNG lub WebP: do 5 MiB i 20 megapikseli.');
// Read bounded header dimensions before allocating decoded pixels. The decoder
// then verifies the complete raster; re-encoding discards EXIF/GPS and other metadata.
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
  let image:PhotonImage|undefined;
  try {
    image=PhotonImage.new_from_byteslice(bytes);
    if(image.get_width()!==meta.width||image.get_height()!==meta.height)throw invalid();
    const output=image.get_bytes_webp(); if(!output.length||output.length>5242880)throw invalid();
    return {bytes:output,mime:'image/webp',width:meta.width,height:meta.height};
  } catch {throw invalid();} finally {image?.free();}
}
