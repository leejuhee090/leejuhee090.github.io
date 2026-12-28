import './lint-md.mjs'
import {execFileSync} from 'node:child_process'
import {readdirSync} from 'node:fs'
const run=(...args)=>execFileSync(process.execPath,args,{stdio:'inherit'})
for(const name of readdirSync('GCC/lab').filter(n=>n.startsWith('PixelDay-'))){
 const dir='GCC/lab/'+name
 for(const file of readdirSync(dir).filter(f=>f.endsWith('.mjs')))run('--check',dir+'/'+file)
}
run('--test','GCC/tests/wardrobe.test.mjs','GCC/tests/phone.test.mjs','GCC/tests/measurements.test.mjs','GCC/tests/friend-widget.test.mjs','GCC/tests/room-model.test.mjs','GCC/lab/RoomWalkingReview/layout.test.mjs','GCC/lab/RoomWalkingReview/motion.test.mjs','GCC/lab/RoomWalkingReview/avatar-adapters.test.mjs','GCC/tests/room-avatar-handoff.test.mjs')
