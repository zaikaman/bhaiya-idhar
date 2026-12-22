import * as T from 'three'
import {group,box,ball,shape,batch,person,ink,gold,red,cream} from './art'
import {build} from './set'
import {shuffle,clamp,parade,type World,type Point} from './game'
import type {Subject} from './local'
export type State={phase:string,age:number,shot?:Shot,labels:string[],reduced:boolean}
export type Shot={people:Subject[],answer:string,image:string}
export function makeWorld(canvas:HTMLCanvasElement,w:World){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,100)
 const close=new T.PerspectiveCamera(37,1,.08,55)
 const stage=group(new T.Group()),cast=group(new T.Group())
 scene.background=new T.Color(0x15233e)
 scene.fog=new T.FogExp2(0x1f355b,.043)
 const hemi=new T.HemisphereLight(0xfff9ff,0x98abe6,1.45),key=new T.DirectionalLight(0xffdcab,2),rim=new T.DirectionalLight(0x8fccff,3.2)
 key.position.set(-6,9,5);rim.position.set(1,5,-6)
 scene.add(hemi,key,rim)
 const set=build(scene,stage,cast,w),{ravi,rider,phone,bag,band}=set
 const students=w.people.map((_,i)=>person(cast,i))
 const circles=w.people.map(()=>shape(cast,4,0xffcf33,0,0,0,1.45,1.45,.42,1))
 const fixed=batch(scene,stage),live=batch(scene,cast)
 const extras=group(new T.Group())
 let crowd:ReturnType<typeof batch>|undefined
 function fill(){
 for(let i=0;i<35;i++){
 const p=group(extras)
 const col=i%2?0xc36b38:0xf29f60
 p.position.set((i%2?1:-1)*(w.X+1.35+Math.floor(i/12)*1.02),0,(i%12>>1)*1.87-4.34)
 box(p,ink,0,.76,0,.63,.59,.38)
 shape(p,1,col,0,1.32,0,.65,.59,.58)
 shape(p,1,ink,0,1.57,0,.7,.27,.64)
 for(const s of [-1,1]){
 box(p,0x323a67,s*.135,.24,0,.21,.48,.23)
 ball(p,ink,s*.135,1.34,.294,.052,.085,.033)
 box(p,col,s*.342,.647,0,.118,.46,.16)
 }}
 crowd=batch(scene,extras)
 }
 let width=0,height=0
 const tilt=.65
 function frame(cam:T.OrthographicCamera,a:number,photo=false,wide=0){
 const h=Math.max(w.tall?11:7.7,(w.tall?10.3:16.6)/a)
 const size=(photo?h:Math.max(h,w.tall?15:10.75))*(1+wide*(w.tall?.85:.46))
 cam.left=-size*a/2;cam.right=-cam.left;cam.bottom=-size/2;cam.top=-cam.bottom
 const y=photo?1.23:.83
 cam.position.set(0,30*Math.sin(tilt)+y,30*Math.cos(tilt))
 cam.lookAt(0,y,0);cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 function draw(state:State){
 const {phase,age,labels,shot,reduced}=state
 const W=canvas.clientWidth,H=canvas.clientHeight
 if(W!==width||H!==height){
 width=W;height=H;renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));renderer.setSize(width,height,false)
 }
 const intro=phase==='intro',title=phase==='title'||intro&&age<2.8
 const wide=intro&&age>=2.8?(reduced?1:clamp(Math.min(age-2.8,5.8-age)*2,0,1)):0
 if(wide&&!crowd){fill();set.trees.position.y=-20;fixed.update()}
 if(!wide&&crowd){crowd.dispose();crowd=undefined;set.trees.position.y=0;fixed.update()}
 if(wide&&crowd){
 extras.children[34].position.z=5.01+(reduced?0:Math.max(0,4.5-age)*2)
 crowd.update()
 }
 frame(camera,width/height,false,wide)
 const t=reduced?0:title?age:w.time
 set.animate(t)
 const reveal=phase==='reveal',found=reveal&&labels.length===1,win=found&&labels[0]===shot?.answer
 const handoff=found?clamp((age-.3)/1.27,0,1):0
 const target=found?shot!.people.find(p=>p.label===labels[0])!:w.me
 const finale=win&&w.night===3&&age>2.7
 const rx=w.tall?1.35:4.36,rz=w.Z+2.97
 w.people.forEach((p,i)=>{
 const actor=students[i],chosen=reveal&&labels.includes(shot!.people.find(a=>a.index===i)?.label??'')
 actor.root.position.set(p.x,0,p.z)
 if(finale&&p===w.others[0]){
 actor.root.position.set(w.me.x+(w.me.x>0?-1:1),0,w.me.z+.28)
 actor.body.rotation.z=.4
 }
 actor.act(p.pose,t,p.walk,p===w.me?Math.max(0,w.lower-w.time):0)
 if(chosen&&handoff>.75)actor.limbs[0].arm.rotation.x=-1.6
 const circle=circles[i]
 circle.position.set(p.x,chosen?.049:-4,p.z)
 circle.rotation.x=-Math.PI/2
 })
 const start=title&&!intro&&!reduced?Math.pow(Math.max(0,1-age/1.35),3)*2.2:0
 const pos=title?0:rx
 rider.bike.position.set(pos+start,0,rz);rider.bike.rotation.y=title?-.71:-1.33
 rider.bike.scale.setScalar(title?1:.87)
 const riding=title||!found
 const side=target.x>0?-1:1
 ravi.root.scale.setScalar(title?1.18:1)
 ravi.root.position.set((pos+start+.11)*(1-handoff)+(target.x+side*.94)*handoff,title?.335:riding?.28:0,(rz-.13)*(1-handoff)+(target.z+.27)*handoff)
 ravi.root.rotation.y=title?-.32:found?-side*1.45:Math.PI
 ravi.act('idle',t,found&&handoff<1?age*17:0)
 if(riding){
 for(const l of ravi.limbs){l.leg.rotation.x=-1.46;l.leg.rotation.z=l.s*.44;l.knee.rotation.x=1.4;l.arm.rotation.x=-1.2}
 }
 const [a,b]=ravi.limbs
 if(title){
 ravi.head.rotation.x=.06+.041*Math.sin(t*2);ravi.head.rotation.y=-.22
 ravi.head.rotation.z=.092+.044*Math.cos(t*2)
 a.arm.rotation.set(-.23,0,-1.39);a.elbow.rotation.set(-.24,0,-1.82)
 b.arm.rotation.set(-1.27,0,.09);b.elbow.rotation.set(-.48,-.37,-.42)
 phone.rotation.set(.25,.42,0)
 }else if(reveal){
 a.arm.rotation.x=-1.31;b.arm.rotation.x=-1.13
 if(!labels.length){a.arm.rotation.z=-1.87;a.elbow.rotation.z=-1.36}
 else if(!found)b.arm.rotation.z=1.27+Math.sin(age*8)*.8
 }
 phone.scale.setScalar(title?1:0)
 bag.position.set(pos+start+.72,.99,rz-.62)
 bag.rotation.y=-.4
 if(found){
 bag.position.copy(ravi.root.position);bag.position.x-=side*.46;bag.position.y=.866;bag.position.z+=.18
 if(handoff>=1&&win)bag.position.x=target.x+side*.34
 }
 band.forEach((actor,i)=>{
 const x=parade(w)+(i-1.5)*1.01
 actor.root.position.set(win?(i-1.5)*1.25:x,0,w.Z+.44)
 actor.root.rotation.y=win?0:.78
 actor.act(win?'up':'idle',win?age:t,t*10)
 if(win)actor.limbs.forEach(l=>l.elbow.rotation.z=l.s*(1.38+.47*Math.sin(age*15)))
 })
 if(title){
 const ratio=width/height,tall=ratio<.91
 const center=tall?.047:-Math.min(1.46,ratio*.674)
 close.aspect=ratio;close.fov=tall?55:37
 close.position.set(center,1.54,rz+(tall?4.96:4.86));close.lookAt(center,tall?1.465:1.22,rz)
 close.updateProjectionMatrix()
 }
 if(scene.fog instanceof T.FogExp2)scene.fog.density=title?.061:0
 live.update();renderer.render(scene,title?close:camera)
 }
 const project=(p:Point,y=0,cam=camera,W=width,H=height)=>{
 const v=new T.Vector3(p.x,y,p.z).project(cam)
 return {x:(1+v.x)*W/2,y:(1-v.y)*H/2}
 }
 function ground(x:number,y:number){
 const v=new T.Vector3(2*x/width-1,1-2*y/height,0).unproject(camera)
 return {x:v.x,z:v.z-v.y/Math.tan(tilt)}
 }
 function capture(){
 const W=w.tall?948:1376,H=w.tall?1092:726
 const cam=camera.clone();frame(cam,W/H,true)
 const marks=w.people.map(p=>project(p,0,cam,W,H))
 const unit=W/(cam.right-cam.left)
 // Check silhouettes from the rider's side before printing the foot tags.
 const front=band.filter(a=>Math.abs(a.root.position.x)<w.X+1).map(a=>project(a.root.position,0,cam,W,H))
 const obstacles=[...front,...w.props.slice(0,2).map(p=>project(p,0,cam,W,H))]
 const covered=(p:Point,q:Point)=>q.z>p.z&&q.z-p.z<1.66&&Math.abs(p.x-q.x)<.54
 const hidden=new Set(w.people.filter(p=>w.people.some(q=>covered(p,q))||band.some(a=>covered(p,a.root.position))||w.props.slice(0,2).some(q=>covered(p,q))))
 if(hidden.has(w.me))throw Error('hidden')
 const labels=shuffle([...'ABCDEFGHIJKL'])
 const people:Subject[]=w.people.flatMap((p,i)=>hidden.has(p)?[]:[{x:p.x,z:p.z,pose:p.pose,label:labels[i],index:i}])
 // The photograph is from Ravi's side. Keep his own equipment out of frame.
 for(const node of [ravi.root,rider.bike,bag])node.position.y-=20
 live.update()
 const target=new T.WebGLRenderTarget(W,H,{samples:4})
 target.texture.colorSpace=T.SRGBColorSpace
 const buf=new Uint8Array(W*H*4)
 renderer.setRenderTarget(target);renderer.render(scene,cam)
 renderer.readRenderTargetPixels(target,0,0,W,H,buf)
 renderer.setRenderTarget(null);target.dispose()
 for(const node of [ravi.root,rider.bike,bag])node.position.y+=20
 live.update()
 const cv=document.createElement('canvas');cv.width=W;cv.height=H
 const ctx=cv.getContext('2d')!,im=ctx.createImageData(W,H)
 for(let i=0;i<H;i++)im.data.set(buf.subarray(i*W*4,(i+1)*W*4),(H-1-i)*W*4)
 ctx.putImageData(im,0,0)
 const r=Math.round(unit*.174)
 ctx.font='bold '+Math.round(1.42*r)+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle'
 const tags:{x:number,y:number}[]=[]
 marks.forEach(({x,y},i)=>{
 if(hidden.has(w.people[i]))return
 const best=[0,-.38,.38,-.62,.62].map(d=>({x:x+d*unit,y:y+r*1.25})).find(tag=>
 tags.every(t=>Math.hypot(t.x-tag.x,t.y-tag.y)>r*2.16)&&
 [...marks,...obstacles].every((q,j)=>i===j||Math.abs(q.x-tag.x)>unit*.49||tag.y>q.y+r||tag.y<q.y-unit*1.59))
 if(!best)throw Error('overlap')
 tags.push(best)
 if(best.x!==x){
 ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(best.x,best.y);ctx.lineWidth=3;ctx.strokeStyle='#fff5ce';ctx.stroke()
 }
 x=best.x;y=best.y
 ctx.fillStyle='#111627';ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill()
 ctx.strokeStyle='#fff5ce';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#fff';ctx.fillText(labels[i],x,y+1)
 })
 return {people,answer:labels[w.people.indexOf(w.me)],image:cv.toDataURL('image/jpeg',.91)}
 }
 function dispose(){set.dispose();crowd?.dispose();fixed.dispose();live.dispose();renderer.dispose()}
 return {draw,project,ground,capture,dispose}
}
