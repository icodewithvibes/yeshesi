// Queue edges until a fixed step actually consumes them. A tap shorter than a
// slow display frame must not be lost or turn into a full frame of steering.
const left=k=>k==='ArrowLeft'||k==='KeyA'
const steering=k=>left(k)||k==='ArrowRight'||k==='KeyD'
export class Steering{
 constructor(){this.clear()}
 clear(){this.q=[];this.held=new Map();this.down=new Map();this.value=0}
 key(code,pressed,at){
  if(!steering(code)||this.down.has(code)===pressed)return
  if(pressed)this.down.set(code,at)
  else{at=Math.max(this.down.get(code)+10,at);this.down.delete(code)}
  this.q.push({at,code,pressed})
 }
 sample(at){
  while(this.q.length&&this.q[0].at<=at){
   const {code,pressed}=this.q.shift()
   if(pressed)this.held.set(code,left(code)?-1:1)
   else this.held.delete(code)
   this.value=0
   // When both keys are down the most recent direction wins.
   for(const x of this.held.values())this.value=x
  }
  return this.value
 }
}
