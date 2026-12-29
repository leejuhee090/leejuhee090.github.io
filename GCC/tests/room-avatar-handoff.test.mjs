import test from 'node:test'
import assert from 'node:assert/strict'
import {roomAvatarSnapshot} from '../room-avatar-handoff.js'
test('room avatar handoff whitelists current design, only selected garments and current profile key',()=>{
 const appearance={avatarType:2,face:{model:13,color:'#AABBCC',iris:'#abcdef',photo:'private'},hair:{model:49,shape:'waist',color:'#583932',ombre:true,end:'#c27a65',sprite:'private'},photo:'private',name:'private'}
 const outfit={top:{id:'photo-top-1',cat:'top',name:'셔츠',color:'#123456',sleeve:'long',photo:'private',sprite:'private',affiliateUrl:'private'},skirt:{id:'custom-testing',cat:'skirt',name:'스커트',color:'#ABCDEF',hemPct:212},other:{id:'bad',cat:'other'}}
 assert.deepEqual(roomAvatarSnapshot(appearance,outfit,'pixelday.test.wardrobe.v1'),{schema:1,appearance:{avatarType:2,face:{model:13,color:'#aabbcc',iris:'#abcdef'},hair:{variant:'original',model:49,shape:'waist',color:'#583932',end:'#c27a65',ombre:true}},outfit:[{id:'photo-top-1',cat:'top',name:'셔츠',color:'#123456',sleeve:'long'},{id:'custom-testing',cat:'skirt',name:'스커트',color:'#abcdef',hemPct:212}],profileKey:'pixelday.test.wardrobe.v1'})
 assert.equal(JSON.stringify(roomAvatarSnapshot(appearance,outfit,'pixelday.test.wardrobe.v1')).includes('private'),false)
})
test('room avatar handoff does not claim a user has configured an avatar when none is present',()=>{
 assert.equal(roomAvatarSnapshot({}, {}, 'pixelday.web.v1'),null)
 assert.equal(roomAvatarSnapshot({avatarType:1},{}, 'unrecognized'),null)
 assert.deepEqual(roomAvatarSnapshot({face:{model:888,color:'invalid'},hair:{shape:'bob',color:'#000000'}},{top:{id:'wrong',cat:'outer'}},'pixelday.web.v1'),{schema:1,appearance:{avatarType:2,face:{},hair:{variant:'original',shape:'bob',color:'#000000'}},outfit:[],profileKey:'pixelday.web.v1'})
})
