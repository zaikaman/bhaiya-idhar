import * as T from 'three'
import {group,box,batch,person} from './art'
import {shuffle,type World,type Point} from './game'
import type {Subject} from './local'
export function makeWorld(canvas:HTMLCanvasElement,w:World){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,100)
 const stage=group(new T.Group()),cast=group(new T.Group())
 scene.background=new T.Color(0x243454)
 const hemi=new T.HemisphereLight(0xfff8ff,0xafb4e8,1.7),key=new T.DirectionalLight(0xffdbad,2.15),rim=new T.DirectionalLight(0x8fccff,3)
 key.position.set(-6,9,5);rim.position.set(1,5,-6)
 scene.add(hemi,key,rim)
 box(stage,0x63758a,0,-.1,0,60,.2,40)
 const students=w.people.map((_,i)=>person(cast,i))
 const fixed=batch(scene,stage),live=batch(scene,cast)
 let width=0,height=0
 const tilt=.65
 function frame(cam:T.OrthographicCamera,a:number,photo=false){
 const h=Math.max(w.tall?10.6:7.25,(w.tall?10:16.2)/a)
 const size=photo?h:Math.max(h,w.tall?15:10.1)
 cam.left=-size*a/2;cam.right=-cam.left;cam.bottom=-size/2;cam.top=-cam.bottom
 cam.position.set(0,30*Math.sin(tilt)+.92,30*Math.cos(tilt))
 cam.lookAt(0,.92,0);cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 function draw(){
 const W=canvas.clientWidth,H=canvas.clientHeight
 if(W!==width||H!==height){
 width=W;height=H;renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));renderer.setSize(width,height,false)
 }
 frame(camera,width/height)
 w.people.forEach((p,i)=>{
 const actor=students[i];actor.root.position.set(p.x,0,p.z);actor.act(p.pose,w.time,p.walk,p===w.me?w.lower-w.time>0?w.lower-w.time:0:0)
 })
 live.update();renderer.render(scene,camera)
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
 const W=w.tall?876:1344,H=w.tall?1152:704
 const cam=camera.clone();frame(cam,W/H,true)
 const marks=w.people.map(p=>project(p,0,cam,W,H))
 const unit=W/(cam.right-cam.left)
 const labels=shuffle([...'ABCDEFGHIJKL'])
 const people:Subject[]=w.people.map(({x,z,pose},i)=>({x,z,pose,label:labels[i]}))
 const target=new T.WebGLRenderTarget(W,H,{samples:4})
 target.texture.colorSpace=T.SRGBColorSpace
 const buf=new Uint8Array(W*H*4)
 renderer.setRenderTarget(target);renderer.render(scene,cam)
 renderer.readRenderTargetPixels(target,0,0,W,H,buf)
 renderer.setRenderTarget(null);target.dispose()
 const cv=document.createElement('canvas');cv.width=W;cv.height=H
 const ctx=cv.getContext('2d')!,im=ctx.createImageData(W,H)
 for(let i=0;i<H;i++)im.data.set(buf.subarray(i*W*4,(i+1)*W*4),(H-1-i)*W*4)
 ctx.putImageData(im,0,0)
 const r=Math.round(unit*.174)
 ctx.font='bold '+Math.round(1.42*r)+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle'
 marks.forEach(({x,y},i)=>{
 y+=r*1.1
 ctx.fillStyle='#111627';ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill()
 ctx.strokeStyle='#fff5ce';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#fff';ctx.fillText(labels[i],x,y+1)
 })
 return {people,answer:labels[w.people.indexOf(w.me)],image:cv.toDataURL('image/jpeg',.91)}
 }
 function dispose(){fixed.dispose();live.dispose();renderer.dispose()}
 return {draw,project,ground,capture,dispose}
}
export type Shot=ReturnType<ReturnType<typeof makeWorld>['capture']>

