import * as T from 'three'

// One folded half, mirrored in X. Origin sits on the clasp at shoulder height.
export function mantle(side:number) {
  const mesh = new T.PlaneGeometry(1,1,28,22)
  const {position:p,uv}=mesh.attributes
  const colors=new Float32Array(p!.count*3)
  const color=new T.Color()
  for(let i=0;i<p!.count;i++) {
    const u=uv!.getX(i), v=1-uv!.getY(i)
    const fold=Math.cos(u*17+v)*0.71+Math.sin(u*7-v)*0.48
    p!.setXYZ(i,side*(u*(6+5*v)+v*v*1.15),-v*(13.5+u*1.45+0.4*fold),v*(fold-1.4*v)+u*u*1.8)
    color.setHex(v>0.95 || u>0.955 || u<0.04 ? 0xf3ad47 : 0xab1830)
    color.multiplyScalar(0.78-0.21*fold).toArray(colors,i*3)
  }
  mesh.setAttribute('color',new T.BufferAttribute(colors,3))
  mesh.computeVertexNormals()
  return mesh
}

export const velvet=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})

/** Small, repeatable linear-space surface tiles. Built once, only for High and Ultra. */
function tile(kind:'fur'|'hide'|'iron'|'oak') {
  const n=128
  const bytes=new Uint8Array(n*n*4)
  let seed=9
  for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const rand=seed/4294967296
    const wave=x+3*Math.sin(y*0.087)+Math.sin(0.2*y+x)
    const grain=kind==='oak'?0.65+0.15*Math.sin(1.1*wave)+0.1*Math.sin(0.4*wave)+0.17*rand
      :kind==='fur'?0.63+0.18*Math.sin(x*2+Math.sin(y*0.6))+rand*0.36
      :kind==='iron'?0.84+0.11*rand+0.05*Math.cos(y*1.9)
      :0.56+0.35*rand+0.1*Math.sin(wave)
    const v=Math.max(0,Math.min(255,Math.round(grain*255)))
    bytes.set([v,v,v,255],(y*n+x)*4)
  }
  const map=new T.DataTexture(bytes,n,n)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.generateMipmaps=true
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.needsUpdate=true
  return new T.MeshStandardMaterial({ map,bumpMap:map,bumpScale:kind==='iron'?0.32:0.73,
    roughness:kind==='iron'?0.36:kind==='hide'?0.59:0.89,metalness:kind==='iron'?0.57:0.02 })
}
export function finishes(){
  return { oval:tile('fur'), metal:tile('iron'), pack:tile('hide'), block:tile('oak') }
}
