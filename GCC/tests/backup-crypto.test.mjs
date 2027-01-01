import test from 'node:test'
import assert from 'node:assert/strict'
import {encryptBackup,decryptBackup,isEncryptedBackup,PLAIN_LIMIT,ENCRYPTED_LIMIT} from '../backup-crypto.mjs'
const password='Synthetic backup test 2026!'
const original=new Blob([JSON.stringify({fixture:'합성 사진/옷장',photo:'AQID'})])
test('encrypted envelope random salt and nonce and exact byte roundtrip',async()=>{
 const a=await encryptBackup(original,password),b=await encryptBackup(original,password)
 assert.equal(a.size,original.size+52)
 assert(await isEncryptedBackup(a));assert(!(await isEncryptedBackup(original)))
 const x=new Uint8Array(await a.arrayBuffer()),y=new Uint8Array(await b.arrayBuffer())
 assert.notDeepEqual(x.slice(8,24),y.slice(8,24));assert.notDeepEqual(x.slice(24,36),y.slice(24,36))
 assert.deepEqual(await (await decryptBackup(a,password)).arrayBuffer(),await original.arrayBuffer())
 assert(!new TextDecoder().decode(x).includes('합성 사진'))
})
test('wrong password or modified authenticated header/ciphertext/tag fails closed',async()=>{
 const enc=await encryptBackup(original,password),bytes=new Uint8Array(await enc.arrayBuffer())
 await assert.rejects(decryptBackup(enc,'incorrect synthetic password'),/authentication/)
 for(const i of [8,24,36,bytes.length-1]){
  const mutated=bytes.slice();mutated[i]^=1
  await assert.rejects(decryptBackup(new Blob([mutated]),password),/authentication/)
 }
 const mutated=bytes.slice();mutated[0]^=1
 await assert.rejects(decryptBackup(new Blob([mutated]),password),/invalid/)
 await assert.rejects(decryptBackup(enc.slice(0,36),password),/size/)
})
test('invalid password length and file limits rejected without encryption',async()=>{
 await assert.rejects(encryptBackup(original,'short'),/password-length/)
 await assert.rejects(encryptBackup(original,'x'.repeat(257)),/password-length/)
 await assert.rejects(encryptBackup(new Blob([]),password),/size/)
 await assert.rejects(encryptBackup(new Blob([new Uint8Array(PLAIN_LIMIT+1)]),password),/size/)
 await assert.rejects(decryptBackup(new Blob([new Uint8Array(ENCRYPTED_LIMIT+1)]),password),/size/)
})
