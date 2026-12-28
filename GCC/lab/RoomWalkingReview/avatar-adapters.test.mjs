import test from 'node:test'
import assert from 'node:assert/strict'
import {createAvatarAdapters} from './avatar-adapters.js'
const rig=(marker)=>({avatar:{marker},body:{},head:{},upperArms:[{},{}],forearms:[{},{}],upperLegs:[{},{}],lowerLegs:[{},{}],ankles:[{},{}]})
test('separate approved design adapters supply the same independent rig contract',async()=>{
 const registry=createAvatarAdapters()
 registry.register('design-a.v1',async({color})=>rig('first-'+color))
 registry.register('design-b.v2',()=>rig('second'))
 assert.deepEqual(registry.list(),['design-a.v1','design-b.v2'])
 assert.equal((await registry.build('design-a.v1',{color:'sage'})).avatar.marker,'first-sage')
 assert.equal((await registry.build('design-b.v2',{})).avatar.marker,'second')
 assert.throws(()=>registry.register('design-a.v1',()=>rig('dup')),TypeError)
 await assert.rejects(registry.build('unknown.v1',{}),/Unknown/)
})
test('incomplete model must be rejected before installing it over current design',async()=>{
 const registry=createAvatarAdapters()
 registry.register('broken.v1',()=>({avatar:{},body:{}}))
 await assert.rejects(registry.build('broken.v1',{}),/Unsupported/)
})
