import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type {Pose} from './game'
export const ink=0x191629,shoe=0x292741,cream=0xffefc6,gold=0xffb21d,red=0xf64028,blue=0x29628a,metal=0xa4c3cf
export type Node=T.Object3D
export function group(p:Node,x=0,y=0,z=0){
 const g=new T.Group();g.position.set(x,y,z);p.add(g);return g
}
const shapes=[new T.BoxGeometry(),new RoundedBoxGeometry(1,1,1,2,.18),new T.SphereGeometry(.5,16,12),new T.CylinderGeometry(.5,.5,1,20),new T.TorusGeometry(.41,.09,8,24),new T.SphereGeometry(.5,12,8),new T.ConeGeometry(.5,1,12)]
const lit=new T.MeshStandardMaterial({roughness:.79}),flat=new T.MeshBasicMaterial(),shade=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.24,depthWrite:false})
export function shape(p:Node,k:number,c:number,x:number,y:number,z:number,a:number,b=a,d=a,style=0){
 const n=group(p,x,y,z);n.scale.set(a,b,d);n.userData={k,style,color:new T.Color(c)}
 return n
}
type Args=[p:Node,c:number,x:number,y:number,z:number,a:number,b?:number,d?:number]
export const box=(...a:Args)=>shape(a[0],0,...tail(a))
function tail([,c,x,y,z,a,b,d]:Args){return [c,x,y,z,a,b,d] as const}
export const round=(...a:Args)=>shape(a[0],1,...tail(a))
export const ball=(...a:Args)=>shape(a[0],2,...tail(a))
export const cyl=(...a:Args)=>shape(a[0],3,...tail(a))
export const ring=(...a:Args)=>shape(a[0],4,...tail(a))
export const glow=(p:Node,c:number,x:number,y:number,z:number,a:number,b=a,d=a)=>shape(p,2,c,x,y,z,a,b,d,1)
export function shadow(p:Node,x:number,z:number,a:number,b:number){
 for(let i=0;i<3;i++)shape(p,3,0x080c24,x,.008+i*.003,z,a*(1-i*.19),.004,b*(1-i*.19),2)
}
// Batch articulated meshes by shape. The rig is a separate transform hierarchy.
export function batch(scene:T.Scene,root:Node){
 const sets=new Map<number,Node[]>()
 root.traverse(o=>{
 if(o.userData.k==null)return
 const id=o.userData.k+o.userData.style*10
 if(!sets.has(id))sets.set(id,[])
 sets.get(id)!.push(o)
 })
 const batches=Array.from(sets,([id,parts])=>{
 const mesh=new T.InstancedMesh(shapes[id%10],[lit,flat,shade][Math.floor(id/10)],parts.length)
 mesh.frustumCulled=false;scene.add(mesh)
 parts.forEach((p,i)=>mesh.setColorAt(i,p.userData.color))
 return {parts,mesh}
 })
 function update(){
 root.updateMatrixWorld()
 for(const {parts,mesh} of batches){
 parts.forEach((p,i)=>mesh.setMatrixAt(i,p.matrixWorld))
 mesh.instanceMatrix.needsUpdate=true
 }}
 update()
 return {update,dispose(){for(const {mesh} of batches){scene.remove(mesh);mesh.dispose()}}}
}
const skins=[0xbb6034,0xf19859,0x974825,0xd87b41,0xffac67],hairs=[0x211327,0x2b1920,0x130f1b,0x36212e]
export function person(parent:Node,id:number,shirt=0x161726,rider=false){
 const skin=skins[id%5],hair=hairs[id%4],pants=[0x424671,0x325483,0x343458,0x54394c][id%4]
 const root=group(parent),hip=group(root,0,.46),body=group(hip),head=group(body,0,.82)
 shadow(root,0,.03,1,.59)
 round(body,shirt,0,.235,0,.52+(id%3)*.026,.54,.34)
 cyl(body,skin,0,.53,0,.22,.16)
 cyl(body,shirt,0,.48,0,.3,.075)
 round(head,skin,0,0,0,.65,.59,.58)
 ball(head,skin,0,-.07,.31,.105,.103,.10)
 if(!rider)round(head,hair,0,.236,-.035,.713,.29,.64)
 if(!rider)round(head,hair,0,.07,-.21,.69,.44,.29)
 if(!rider){
 for(let i=-1;i<=1;i++)ball(head,hair,i*.204,.29+Math.sin(i+id)*.044,.106,.36,.26+(id%3)*.065,.42).rotation.z=.3
 if(id%3===2)ball(head,hair,.14,.44,-.14,.39)
 if(id%3===0)round(head,hair,-.1,.22,.26,.55,.16,.15).rotation.z=.22
 }else{
 ball(head,red,0,.238,-.147,.958,.812,.87)
 round(head,red,0,.24,.21,.96,.15,.6)
 round(head,ink,0,.168,.23,.96,.059,.6)
 round(head,cream,0,.284,.386,.9,.041,.22)
 ball(head,0xff9271,-.19,.526,.148,.23,.069,.103).rotation.z=.4
 round(head,ink,0,-.135,.296,.33,.07,.046)
 for(const i of [-1,1])round(head,ink,i*.068,-.145,.325,.16,.053,.04).rotation.z=-i*.24
 round(body,gold,0,.265,.18,.035,.46,.034)
 round(body,cream,.14,.329,.18,.112,.064,.03)
 }
 const limbs=[-1,1].map(s=>{
 ball(head,skin,s*.316,-.035,0,.132,.175,.14)
 if(rider){
 ball(head,red,s*.365,.005,-.055,.20,.49,.49)
 ball(head,ink,s*.399,-.02,.02,.13,.23,.22)
 }
 ball(head,ink,s*.137,0,.29,.058,.095,.037)
 glow(head,0xfff7ea,s*.137-.008,.023,.31,.019)
 round(head,hair,s*.14,.096,.296,.12,.033,.032).rotation.z=s*(rider?-.24:Math.sin(id)*.13)
 if(id%4===1&&!rider)ring(head,ink,s*.14,.006,.31,.246,.232,.108)
 const leg=group(hip,s*.127,0,0),knee=group(leg,0,-.19,0)
 round(leg,pants,0,-.088,0,.19,.27,.2)
 round(knee,pants,0,-.08,0,.178,.235,.17)
 round(knee,shoe,0,-.174,.043,.202,.138,.283)
 round(knee,cream,0,-.214,.048,.21,.062,.293)
 const arm=group(body,s*.272,.398,0),elbow=group(arm,0,-.326,0)
 round(arm,shirt,0,-.09,0,.213,.27,.27)
 cyl(arm,skin,0,-.245,0,.142,.2)
 ball(elbow,skin,0,0,0,.146)
 cyl(elbow,skin,0,-.154,0,.14,.31)
 const hand=group(elbow,0,-.345,0)
 round(hand,skin,0,0,0,.196,.232,.154)
 ball(hand,skin,-s*.094,.024,.036,.083,.126,.096)
 return {arm,elbow,leg,knee,s,hand}
 })
 if(id%4===1&&!rider)box(head,ink,0,.02,.319,.08,.025,.02)
 else if(!rider&&id%4===2)round(head,hair,0,-.205,.155,.604,.20,.31)
 round(head,rider?cream:0x722f2b,0,-.191,.302,.127,.037,.021)
 function act(pose:Pose,t:number,walk=0,lower=0){
 const f=t*5+id,dance=pose==='dance',bounce=Math.sin(f*.54)
 hip.position.y=.46+(walk?.037*Math.abs(Math.sin(walk)):dance?.044*Math.sin(t*13):.012*bounce)
 body.rotation.z=dance?.34+.136*Math.sin(t*7):bounce*.021
 head.rotation.x=-.24+.04*bounce
 head.rotation.y=.107*Math.sin(f*.24)
 for(const {arm,elbow,s,leg,knee} of limbs){
 leg.rotation.x=walk?s*.58*Math.sin(walk):0
 knee.rotation.x=walk?.56*Math.max(0,-s*Math.cos(walk)):0
 arm.rotation.x=walk?-s*.38*Math.sin(walk):0
 const wave=pose==='wave'&&s===1
 const amount=lower?Math.min(1,lower/.12):1
 arm.rotation.z=s*(.23+(dance?1.27:pose==='up'?2.17:wave?1.79:0)*amount)
 elbow.rotation.z=s*(wave?(1.04+.37*Math.sin(f*2))*amount:pose==='up'?.24:dance?.14:0)
 elbow.rotation.x=-.14
 }}
 act('idle',0)
 return {root,body,head,limbs,hip,act}
}
