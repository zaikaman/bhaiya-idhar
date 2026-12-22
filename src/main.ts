import {create,step} from './game'
import {makeWorld} from './world'
const w=create(),view=makeWorld(document.querySelector('canvas')!,w)
let wave=false,frozen=false
onkeydown=e=>{
 if(e.code==='Space')wave=true
 if(e.code==='KeyF'){
 frozen=true;const shot=view.capture();const img=new Image()
 img.src=shot.image;img.alt=shot.answer;document.querySelector('main')!.replaceChildren(img)
 }}
onkeyup=()=>wave=false
setInterval(()=>{if(!frozen)step(w,0,0,wave?'wave':'idle')},1000/60)
function run(){view.draw();requestAnimationFrame(run)}run()

