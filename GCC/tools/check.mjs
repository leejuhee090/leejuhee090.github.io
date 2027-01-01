import './lint-md.mjs'
import {execFileSync} from 'node:child_process'
import {readdirSync} from 'node:fs'
const run=(...args)=>execFileSync(process.execPath,args,{stdio:'inherit'})
for(const name of readdirSync('GCC/lab').filter(n=>n.startsWith('PixelDay-'))){
 const dir='GCC/lab/'+name
 for(const file of readdirSync(dir).filter(f=>f.endsWith('.mjs')))run('--check',dir+'/'+file)
}
run('--test','GCC/tests/wear-stack.test.mjs','GCC/tests/camisole.test.mjs','GCC/tests/neckline-fit.test.mjs','GCC/tests/inner-recommendation.test.mjs','GCC/tests/upper-boundary.test.mjs','GCC/tests/neck-shape-suggestion.test.mjs','GCC/tests/attached-scarf.test.mjs','GCC/tests/v2-family.test.mjs','GCC/tests/renewal.test.mjs','GCC/tests/native-stock-contract.test.mjs','GCC/tests/rear-garment.test.mjs','GCC/tests/wardrobe.test.mjs','GCC/tests/garment-recipe.test.mjs','GCC/tests/photo-fit-rules.test.mjs','GCC/tests/layer-decision.test.mjs','GCC/tests/live-camera-colors.test.mjs','GCC/tests/photo-colors.test.mjs','GCC/tests/phone.test.mjs','GCC/tests/measurements.test.mjs','GCC/tests/friend-widget.test.mjs','GCC/tests/room-model.test.mjs','GCC/lab/RoomWalkingReview/layout.test.mjs','GCC/lab/RoomWalkingReview/motion.test.mjs','GCC/lab/RoomWalkingReview/avatar-adapters.test.mjs','GCC/tests/room-avatar-handoff.test.mjs','GCC/lab/RoomWalkingReview/render-resources.test.mjs','GCC/lab/RoomWalkingReview/shared-appearance.test.mjs')

// Isolated authenticated live-room HTTP regression uses synthetic accounts and a temporary DB.
for(const file of readdirSync('GCC/lab/RoomLiveReview/PixelDay-Phone').filter(f=>f.endsWith('.mjs')))run('--check','GCC/lab/RoomLiveReview/PixelDay-Phone/'+file)
run('GCC/lab/RoomLiveReview/live-http-test.mjs')

run('GCC/lab/RoomLiveReview/appearance-http-test.mjs')
run('--test','GCC/tests/backup-crypto.test.mjs','GCC/tests/public-preview-key.test.mjs')

run('--test','GCC/tests/room-context.test.mjs')
run('--test','GCC/tests/head-shape.test.mjs')
