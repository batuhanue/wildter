import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

test('Asset A: inventory structure and original counts, no raw models required',()=>{
 const {inputs}=JSON.parse(fs.readFileSync('reports/asset-inventory.json','utf8'))
 const car=inputs.find(x=>x.members['.fbx'])
 const village=inputs.find(x=>x.members['.glb'])
 assert.deepEqual(car.members,{'.png':36,'.fbx':9})
 assert.deepEqual(village.members,{'.glb':10})
 assert.equal(car.assets.length,9)
 assert.equal(village.assets.length,10)
 const hashes=new Set()
 for(const archive of inputs){
  assert.match(archive.sha256,/^[0-9a-f]{64}$/)
  let triangles=0
  for(const asset of archive.assets){
   assert(!hashes.has(asset.sha256))
   hashes.add(asset.sha256)
   assert.match(asset.sha256,/^[0-9a-f]{64}$/)
   assert.equal(asset.materials.length,1)
   for(const part of asset.parts){
    assert(part.vertices>0&&part.triangles>0)
    assert(part.localBounds[0].every((v,i)=>v<part.localBounds[1][i]))
    triangles+=part.triangles
   }
   const images=Object.values(asset.images)
   assert.equal(images.length,archive===car?4:3)
   for(const image of images){
    assert.match(image.sha256,/^[0-9a-f]{64}$/)
    assert.equal(image.width,2048)
    assert.equal(image.height,2048)
   }
   if(archive===car){
    const keys=asset.textures.map(t=>t.id)
    assert.equal(keys.length,4)
    const linked=new Set()
    for(const texture of asset.textures){
     assert.equal(texture.identicalSidecars.length,1)
     const name=texture.identicalSidecars[0]
     assert.equal(asset.images[name].sha256,texture.embedded.sha256)
     linked.add(name)
    }
    assert.equal(linked.size,4)
    assert.equal(asset.connections.length,4)
    assert(asset.connections.every(c=>keys.includes(c.texture)&&asset.materials.includes(c.material)))
   }else{
    const slots=asset.materials[0].slots
    for(const name of ['normalTexture','baseColorTexture','metallicRoughnessTexture'])
     assert(images[slots[name]])
   }
  }
  assert.equal(triangles,archive.triangles)
 }
 assert.equal(car.triangles,99790)
 assert.equal(village.triangles,28113)
})
