// Optional, local-only backup envelope. Web Crypto, not a custom cipher.
// Version 1 fixes all algorithm parameters. Header is authenticated as AAD.
const MAGIC = new TextEncoder().encode('PDBAK001')
const HEADER = 8 + 16 + 12
const TAG = 16
export const PLAIN_LIMIT = 64 * 1024 * 1024
export const ENCRYPTED_LIMIT = PLAIN_LIMIT + HEADER + TAG
const ITERATIONS = 600000
const codec = new TextEncoder()
function fail(code){throw Error(code)}
export function cryptoAvailable(){return !!(globalThis.isSecureContext !== false && globalThis.crypto?.subtle && globalThis.crypto?.getRandomValues)}
function matchMagic(bytes){return bytes.length >= MAGIC.length && MAGIC.every((v,i)=>bytes[i]===v)}
export async function isEncryptedBackup(file){
  return !!file && matchMagic(new Uint8Array(await file.slice(0,MAGIC.length).arrayBuffer()))
}
function validPassword(password, isNew){
  if(typeof password!=='string'||password.length===0||password.length>256||(isNew&&Array.from(password).length<12))fail('password-length')
}
async function keyFrom(password,salt,usage){
  if(!cryptoAvailable())fail('crypto-unavailable')
  const bytes=codec.encode(password)
  try{
    const base=await globalThis.crypto.subtle.importKey('raw',bytes,'PBKDF2',false,['deriveKey'])
    return await globalThis.crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:ITERATIONS,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,[usage])
  }finally{bytes.fill(0)}
}
export async function encryptBackup(file,password){
  if(!cryptoAvailable())fail('crypto-unavailable')
  if(!(file instanceof Blob)||file.size===0||file.size>PLAIN_LIMIT)fail('size')
  validPassword(password,true)
  const header=new Uint8Array(HEADER);header.set(MAGIC)
  const salt=header.subarray(8,24),iv=header.subarray(24,36)
  globalThis.crypto.getRandomValues(salt);globalThis.crypto.getRandomValues(iv)
  const key=await keyFrom(password,salt,'encrypt')
  const input=new Uint8Array(await file.arrayBuffer())
  try{
    const ciphertext=await globalThis.crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:header,tagLength:128},key,input)
    return new Blob([header,ciphertext],{type:'application/octet-stream'})
  }finally{input.fill(0)}
}
export async function decryptBackup(file,password){
  if(!cryptoAvailable())fail('crypto-unavailable')
  if(!(file instanceof Blob)||file.size<=HEADER+TAG||file.size>ENCRYPTED_LIMIT)fail('size')
  validPassword(password,false)
  const header=new Uint8Array(await file.slice(0,HEADER).arrayBuffer())
  if(!matchMagic(header))fail('invalid')
  const key=await keyFrom(password,header.subarray(8,24),'decrypt')
  let plain
  try{plain=await globalThis.crypto.subtle.decrypt({name:'AES-GCM',iv:header.subarray(24,36),additionalData:header,tagLength:128},key,await file.slice(HEADER).arrayBuffer())}
  catch{fail('authentication')}
  if(plain.byteLength===0||plain.byteLength>PLAIN_LIMIT)fail('size')
  const output=new Blob([plain],{type:'application/json'});new Uint8Array(plain).fill(0)
  return output
}
