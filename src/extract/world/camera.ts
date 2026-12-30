/** Camera looks down local -Z. Simulation north is -Y (world -Z). */
export function relativeMove(x:number,y:number,yaw:number) {
  const c=Math.cos(yaw), s=Math.sin(yaw)
  return {moveX:x*c+y*s, moveY:y*c-x*s}
}

export function orbit(field:HTMLElement) {
  let pointer:number|null = null, x=0, y=0
  const view = { yaw: Math.PI, lift: 0, sensitivity: 1 }
  function rotate(dx:number,dy:number) {
    view.yaw -= dx*5.6*view.sensitivity/Math.max(360,field.clientWidth)
    view.lift=Math.min(38,Math.max(-19,view.lift+dy*0.24*view.sensitivity))
  }
  document.addEventListener('mousemove',e=>{
    if (document.pointerLockElement===field) rotate(e.movementX,e.movementY)
  })
  field.addEventListener('pointerdown',e=>{
    if(document.pointerLockElement===field || (e.pointerType==='mouse' && e.button!==2)) return
    if(pointer!=null || !(e.target instanceof Element) || !e.target.closest('#stage')) return
    pointer=e.pointerId
    x=e.clientX
    y=e.clientY
    field.setPointerCapture(pointer)
  })
  field.addEventListener('pointermove',e=>{
    if(e.pointerId!==pointer) return
    rotate(e.clientX-x,e.clientY-y)
    x=e.clientX
    y=e.clientY
  })
  field.addEventListener('lostpointercapture',e=>{ if(e.pointerId===pointer) pointer=null })
  return view
}
