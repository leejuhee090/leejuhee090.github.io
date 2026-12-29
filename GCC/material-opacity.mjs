export const OPACITY_VALUES=Object.freeze([100,80,55])
export const opacityPercent=value=>OPACITY_VALUES.includes(value)?value:100
export const validOpacity=value=>value===undefined||OPACITY_VALUES.includes(value)
export const rgbaSampleValid=value=>Array.isArray(value)&&value.length===4&&value.every(v=>Number.isInteger(v)&&v>=0&&v<=255)
export const samplesValid=value=>value===undefined||!!value&&typeof value==='object'&&!Array.isArray(value)&&Object.entries(value).every(([k,v])=>['main','accent','scarf'].includes(k)&&rgbaSampleValid(v))
