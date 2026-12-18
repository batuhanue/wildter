import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'

test('Meshy PBR terrain tile atlases match manifest hashes and cover all 10 source models',()=>{
 const manifest=JSON.parse(fs.readFileSync('reports/terrain-tiles.json','utf8'))
 assert.equal(manifest.tileSize,512)
 assert.equal(manifest.layers.length,15)
 const sources=new Set(manifest.layers.map(l=>l.source))
 assert.deepEqual([...sources].sort(),[
  'Asphalt_Road_Tile','Autumn_Path_Tile','Cobblestone_Road_Tile','Dirt_Track_Tile','Forest_Trail_Tile',
  'Grass_Meadow_Tile','Gravel_Road_Tile','Muddy_Track_Tile','Rocky_Mountain_Tile','Swamp_Wetland_Tile'
 ])
 for(const entry of [manifest.albedo,manifest.pbr]){
  const bytes=fs.readFileSync(entry.file)
  assert.equal(bytes.length,entry.bytes)
  assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.sha256)
 }
})
