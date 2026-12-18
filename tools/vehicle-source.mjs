import fs from 'node:fs'
import path from 'node:path'
import * as T from 'three'
import {FBXLoader} from 'three/addons/loaders/FBXLoader.js'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {createHash} from 'node:crypto'
export const names=['body','wheel','chassis','front','rear','rack','seat','steering','tailgate']
const sources=JSON.parse(fs.readFileSync('reports/asset-inventory.json')).inputs[0].assets
export function source(i){
 const entry=sources[i],file=path.resolve(process.argv[2],entry.file)
 const bytes=fs.readFileSync(file)
 if(createHash('sha256').update(bytes).digest('hex')!==entry.sha256)throw Error(entry.file)
 // Read only geometry. Use the separately named PBR maps instead of FBX Phong slots.
 const manager=new T.LoadingManager()
 manager.addHandler(/.*/, {load:()=>new T.Texture(),setPath(){return this}})
 globalThis.window={URL}
 const root=new FBXLoader(manager).parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
 root.updateMatrixWorld()
 const mesh=root.getObjectByProperty('isMesh',true)
 const geo=mergeVertices(mesh.geometry.applyMatrix4(mesh.matrixWorld),1e-6)
 geo.center().computeBoundingBox()
 return {geo,base:file.slice(0,-4),size:geo.boundingBox.getSize(new T.Vector3()).toArray()}
}
