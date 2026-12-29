// No network; live framing samples observed color values, not averaged fabricated swatches.
import {pixelPalette,rgbaHex} from './photo-colors.mjs'
export function frameColors(image,limit=5){
 const samples=[];for(let i=0;i<image.data.length;i+=4)samples.push(Array.from(image.data.subarray(i,i+4)))
 return pixelPalette(samples,limit).map(p=>({...p,hex:rgbaHex(p.rgba)}))
}
