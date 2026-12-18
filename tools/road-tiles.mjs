// Copies the Meshy road tile models into public/terrain/tiles with 1K WebP textures.
// node tools/road-tiles.mjs <folder with the unzipped Meshy_AI_*_Tile folders>
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {textureCompress,weld,prune} from '@gltf-transform/functions'
const src=process.argv[2]
const ids={Asphalt_Road:'asphalt',Cobblestone_Road:'cobblestone',Gravel_Road:'gravel',Dirt_Track:'dirt',Forest_Trail:'forest_trail',Autumn_Path:'autumn_path',Muddy_Track:'mud_track',Rocky_Mountain:'rock_trail',Swamp_Wetland:'swamp_trail',Grass_Meadow:'grass_meadow'}
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS)
for(const dir of fs.readdirSync(src)){
 const key=Object.keys(ids).find(k=>dir.includes(k));if(!key)continue
 const file=fs.readdirSync(path.join(src,dir)).find(f=>f.endsWith('.glb'))
 const doc=await io.read(path.join(src,dir,file))
 await doc.transform(weld(),prune(),textureCompress({encoder:sharp,targetFormat:'webp',resize:[1024,1024],quality:85}))
 const out=`public/terrain/tiles/${ids[key]}.glb`
 await io.write(out,doc)
 console.log(out,fs.statSync(out).size)
}
