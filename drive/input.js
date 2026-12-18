// Queue edges until a fixed step actually consumes them. A tap shorter than a
// slow display frame must not be lost or turn into a full frame of steering.
const left=k=>k==='ArrowLeft'||k==='KeyA'
const steering=k=>left(k)||k==='ArrowRight'||k==='KeyD'
export class Steering{
 constructor(){this.clear()}
 clear(){this.q=[];this.held=new Map();this.down=new Map();this.value=0;this.tick=0;this.downTick=new Map()}
 key(code,pressed,at){
  if(!steering(code)||this.down.has(code)===pressed)return
  if(pressed)this.down.set(code,at)
  else{at=Math.max(this.down.get(code)+10,at);this.down.delete(code)}
  this.q.push({at,code,pressed})
 }
 // RAF timestamps mark the start of a display interval. A key delivered
 // while the GPU completes the last image can already be newer than that.
 // Take a fresh timestamp at simulation time. Work backwards in 10 ms
 // steps so even the newest event reaches the last step in this image.
 // Use this same count for both timestamps and steps. Subtracting .01
 // repeatedly can leave .009999999999999997 and skip the latest tick.
 steps(acc){return Math.floor(acc*100+1e-8)}
 sample(at){
  this.tick++
  while(this.q.length&&this.q[0].at<=at){
   const {code,pressed}=this.q[0]
   if(!pressed&&this.downTick.get(code)===this.tick)break
   this.q.shift()
   if(pressed){this.held.set(code,left(code)?-1:1);this.downTick.set(code,this.tick)}
   else this.held.delete(code)
   this.value=0
   // When both keys are down the most recent direction wins.
   for(const x of this.held.values())this.value=x
  }
  return this.value
 }
}
