/** Standard browser layout. Never retain a browser-owned Gamepad between polls. */
function analog(raw=0) {
  return Math.abs(raw)<0.18?0:Math.sign(raw)*Math.min(1,(Math.abs(raw)-0.18)/0.82)
}

export class Pad {
  private held=0
  private fresh=0
  x=0
  y=0
  turn=0
  tilt=0
  read(pad:Gamepad|null) {
    let mask=0
    if(pad) for(let i=0;i<16;i++) if(pad.buttons[i]?.pressed) mask|=1<<i
    this.fresh=mask & ~this.held
    this.held=mask
    this.x=analog(pad?.axes[0])
    this.y=analog(pad?.axes[1])
    this.turn=analog(pad?.axes[2])
    this.tilt=analog(pad?.axes[3])
  }
  down(n:number){ return !!(this.held & (1<<n)) }
  pressed(n:number){ return !!(this.fresh & (1<<n)) }
}
