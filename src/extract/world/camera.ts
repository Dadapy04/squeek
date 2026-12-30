/** Camera looks down local -Z. Simulation north is -Y (world -Z). */
export function relativeMove(x:number,y:number,yaw:number) {
  const c=Math.cos(yaw), s=Math.sin(yaw)
  return {moveX:x*c+y*s, moveY:y*c-x*s}
}

export function orbit(field:HTMLElement) {
  let pointer:number|null = null, x=0, y=0
  const view = { yaw: Math.PI, lift: 0 }
  field.addEventListener('pointerdown',e=>{
    if(pointer!=null || !(e.target instanceof Element) || !e.target.closest('#stage')) return
    pointer=e.pointerId
    x=e.clientX
    y=e.clientY
    field.setPointerCapture(pointer)
  })
  field.addEventListener('pointermove',e=>{
    if(e.pointerId!==pointer) return
    view.yaw -= (e.clientX-x)*5.6/Math.max(360,field.clientWidth)
    view.lift=Math.min(38,Math.max(-19,view.lift+(e.clientY-y)*0.24))
    x=e.clientX
    y=e.clientY
  })
  field.addEventListener('lostpointercapture',e=>{ if(e.pointerId===pointer) pointer=null })
  return view
}
