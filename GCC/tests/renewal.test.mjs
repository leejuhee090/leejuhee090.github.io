import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import path from 'node:path'
const read=f=>readFileSync(path.join('GCC',f),'utf8')
test('all active renewal pages resolve their local style sheets',()=>{
 for(const f of ['index.html','admin.html','avatar-catalog.html','privacy.html','face-lab.html','lab/RoomWalkingReview/index.html','lab/RoomWalkingReview/admin-body-3d.html']){
  const links=[...read(f).matchAll(/href="([^"]*renewal-[^"?]+\.css)(?:\?[^"]*)?"/g)]
  assert.ok(links.length,f)
  for(const [,href] of links)assert.ok(existsSync(path.resolve('GCC',path.dirname(f),href)),f+' '+href)
 }
})
test('licensed local icon registry and private D3 visual preview are separate',()=>{
 assert.match(read('icons.js'),/lucide-static/)
 assert.match(read('assets/LUCIDE-LICENSE.txt'),/ISC License/i)
 const preview=read('renewal-source-preview.js')
 assert.match(preview,/reviewArt/)
 assert.match(preview,/roomSourcePreview/)
 assert.equal(JSON.parse(read('assets/admin-review/manifest.json')).roomSourcePreview??false,false)
 assert.match(read('navigation.js'),/renewal-shell\.css/)
})
