export function fixedClock(hz){
 let remaining=0
 const step=1/hz
 return (dt,advance)=>{
  remaining+=Math.min(.1,Math.max(dt,0))
  while(remaining>=step){
   remaining-=step
   if(advance(step)===false){remaining=0;break}
  }
 }
}
