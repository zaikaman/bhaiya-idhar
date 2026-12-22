import * as T from 'three'
import {group,shape,box,ball,ring,cyl,round,glow,shadow,person,cream,gold,red,blue,ink,metal,type Node} from './art'
import type {World} from './game'
const teal=0x148c85,wood=0x985131,brick=0xb56e56
export function scooter(parent:Node,c:number){
 const bike=group(parent)
 shadow(bike,0,0,1,2.34)
 for(const s of [-1,1]){
 const wheel=group(bike,0,.318,s*.706)
 cyl(wheel,ink,0,0,0,.62,.19).rotation.z=Math.PI/2
 cyl(wheel,metal,0,0,0,.39,.21).rotation.z=Math.PI/2
 cyl(wheel,0x465870,0,0,0,.24,.22).rotation.z=Math.PI/2
 cyl(bike,metal,s*.142,.57,.7,.055,.53)
 round(bike,metal,s*.433,1.373,.533,.036,.344,.036).rotation.z=-s*.45
 ball(bike,ink,s*.54,1.52,.53,.25,.17,.095)
 round(bike,ink,s*.428,1.25,.52,.32,.087,.105)
 round(bike,cream,s*.268,.84,.736,.07,.22,.05)
 round(bike,0xff6e12,s*.27,.86,.766,.049,.14,.024)
 }
 round(bike,c,0,.293,-.075,.614,.138,1.41)
 round(bike,c,0,.563,-.52,.778,.46,1)
 round(bike,c,0,.675,.584,.705,.857,.324).rotation.x=-.168
 round(bike,c,0,.632,.798,.37,.192,.68)
 round(bike,ink,0,.823,-.458,.695,.177,1.1)
 round(bike,0x5c2d30,0,.872,-.458,.685,.116,1.075)
 round(bike,metal,0,1.082,.511,.155,.294,.172)
 round(bike,c,0,1.247,.529,.74,.25,.28)
 cyl(bike,metal,0,1.256,.652,.30,.124).rotation.x=1.571
 const lamp=glow(bike,0xffefad,0,1.256,.714,.252,.252,.068)
 round(bike,cream,0,.961,.736,.26,.084,.066)
 round(bike,ink,0,.835,.761,.125,.031,.022)
 return {bike,lamp}
}
function texture(w:number,h:number,paint:(ctx:CanvasRenderingContext2D)=>void){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 paint(canvas.getContext('2d')!)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}
export function build(scene:T.Scene,stage:Node,cast:Node,w:World){
 const {X,Z,tall,props}=w
 let seed=47
 const rnd=()=>{seed=seed*16807%2147483647;return seed/2147483647}
 const painted:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>[]=[]
 function plane(map:T.Texture,x:number,y:number,z:number,a:number,b:number){
 const m=new T.Mesh(new T.PlaneGeometry(a,b),new T.MeshBasicMaterial({map,transparent:true}))
 m.position.set(x,y,z);scene.add(m);painted.push(m);return m
 }
 function sign(text:string,x:number,y:number,z:number,a:number,b:number,bg='#15344b',fg='#ffedbb'){
 const map=texture(768,Math.round(768*b/a),ctx=>{
 const h=ctx.canvas.height
 ctx.fillStyle=bg;ctx.fillRect(0,0,768,h)
 ctx.strokeStyle=fg;ctx.lineWidth=5;ctx.strokeRect(11,11,746,h-22)
 ctx.font=(h*.78)+'px "Lilita One"';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=fg;ctx.fillText(text,384,h*.54,710)
 })
 return plane(map,x,y,z,a,b)
 }
 const halo=texture(128,128,c=>{
 const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#ffc54caa');g.addColorStop(.27,'#ff922640');g.addColorStop(1,'#ff812500');c.fillStyle=g;c.fillRect(0,0,128,128)
 })
 function light(x:number,y:number,z:number,r=.15){
 glow(stage,0xffeda7,x,y,z,r,r*1.3,r)
 const p=plane(halo,x,y,z+r*.45,r*7,r*7)
 p.material.blending=T.AdditiveBlending;p.material.depthWrite=false
 }
 const map=texture(2048,1536,ctx=>{
 ctx.scale(64,64);ctx.translate(16,12)
 ctx.fillStyle='#293956';ctx.fillRect(-16,-12,32,24)
 ctx.fillStyle='#455670';ctx.fillRect(-X-1,-Z-.5,2*X+2,2*Z+1.3)
 for(let i=-15;i<=15;i++)for(let j=-10;j<=10;j++){
 ctx.fillStyle='rgba(8,24,54,'+(rnd()*.085)+')';ctx.fillRect(i,j,1,1)
 }
 for(let i=0;i<15600;i++){
 ctx.fillStyle=rnd()>.5?'#fff2bd10':'#04092318';ctx.fillRect(rnd()*32-16,rnd()*24-12,rnd()*.07,.024)
 }
 for(const [x,z,r,col] of [[X-1,-Z,5,'#ffb359cd'],[-X,-Z,5,'#fca6587a'],[0,-Z,4,'#80deff55'],[-X+1,Z,4,'#ffe39568'],[X-2,Z,5,'#ff865250'],[0,0,6,'#91c8d734']] as const){
 const g=ctx.createRadialGradient(x,z,0,x,z,r);g.addColorStop(0,col);g.addColorStop(1,'#c3c4df00');ctx.fillStyle=g;ctx.fillRect(x-r,z-r,r*2,r*2)
 }
 ctx.strokeStyle='#ffedc462';ctx.lineWidth=.046
 ctx.setLineDash([.74,.32]);ctx.strokeRect(-X-.06,-Z-.13,2*X+.12,2*Z+.26)
 ctx.setLineDash([]);ctx.beginPath();ctx.arc(0,0,1.36,0,Math.PI*2);ctx.stroke()
 ctx.strokeStyle='#fff0d5b0';ctx.lineWidth=.07;ctx.setLineDash([1.35,.83]);ctx.beginPath();ctx.moveTo(-16,Z+3);ctx.lineTo(16,Z+3);ctx.stroke()
 })
 plane(map,0,0,0,32,24).rotation.x=-Math.PI/2
 box(stage,0x293956,0,-.16,0,60,.3,48)
 for(let i=-22;i<=22;i++){
 box(stage,i%2?0xd89230:ink,i*.74,.044,Z+.74,.73,.132,.27)
 box(stage,0x33455a,i*.74,.05,-Z-.34,.729,.19,.59)
 }
 // Hostel blocks, water tanks, lights and clotheslines
 for(let j=-2;j<=2;j++){
 const x=j*6.4,z=-Z-6.1
 const h=6.8+(j%2)*1.32
 box(stage,j%2?0x243752:0x344762,x,h/2,z,6.36,h,3)
 box(stage,0x1b2c42,x,h,z,6.52,.22,3.14)
 cyl(stage,0x13293a,x+1,h+.53,z,1.5,1.16)
 for(let k=0;k<3;k++)cyl(stage,0x293d53,x+1,h+.25+k*.36,z,1.53,.063)
 for(let i=0;i<4;i++){
 const y=1.12+i*1.55
 box(stage,0x1b3047,x,y-.65,z+1.65,6.41,.096,.36)
 for(let a=-2;a<=2;a++){
 const u=x+a*1.24
 box(stage,0x142539,u,y,z+1.52,.867,1.06,.12)
 if(rnd()>.49){
 box(stage,0xffbe63,u,y,z+1.594,.72,.91,.025).userData.style=1
 box(stage,0x302e40,u,y,z+1.626,.039,.91,.04)
 box(stage,0x302e40,u,y+.18,z+1.625,.72,.035,.04)
 }
 }
 }
 }
 box(stage,ink,-3.2,4.72,-Z-3.15,5,.032,.03)
 for(let i=0;i<6;i++){
 const x=-5.1+i*.73
 const col=[cream,teal,red,0x56387c,gold,cream][i]
 box(stage,col,x,4.39,-Z-3.15,.46,.62,.065)
 box(stage,col,x,4.591,-Z-3.15,.67,.197,.058)
 }
 const trees=group(stage)
 for(const s of [-1,1]){
 for(let i=-11;i<12;i++){
 box(stage,i%2?cream:ink,s*(X+.64),.093,i*.74,.31,.2,.73)
 }
 for(let i=0;i<6;i++){
 const x=s*(X+1.8+rnd()),z=3.6-i*2.65
 cyl(trees,0x462c36,x,1.51,z,.36,3.3)
 for(let k=0;k<10;k++)shape(trees,5,[0x145349,0x126259,0x194760,0x28696a][k%4],x+rnd()*2-1,2.45+rnd()*2,z+rnd()*2-1,1.9,1.87,1.88)
 for(let k=0;k<7;k++)shape(trees,5,0x164b42,x+rnd()*2-1,.33,z+rnd()*1.5-.75,1,.93,1)
 }
 }
 const back=-Z-.86,g=tall?1.47:2.31
 for(const s of [-1,1]){
 box(stage,0x607680,s*(g+4.1),.788,back,7.7,1.576,.32)
 box(stage,0x99a79f,s*(g+4.1),1.61,back,7.76,.15,.48)
 round(stage,0xd59050,s*g,1.48,back,.61,2.96,.62)
 box(stage,brick,s*g,2.86,back,.8,.28,.84)
 box(stage,brick,s*g,.3,back,.76,.6,.78)
 light(s*g,2.4,back+.34,.25)
 box(stage,blue,s*g*.5,.61,back,g-.12,1.22,.176)
 for(let i=0;i<7;i++)box(stage,0x245774,s*(i+.5)*g/7,1.13,back+.1,.062,2.25,.085)
 box(stage,blue,s*g*.5,2,back+.1,g,.089,.09)
 box(stage,0x64aabd,s*g*.5,1.089,back+.146,g,.071,.078)
 }
 round(stage,0xb95639,0,2.96,back,g*2+.95,.91,.76)
 sign('HOSTEL GATE 3',0,2.96,back+.395,g*2+.73,.78)
 // Garland of bulbs over the gate
 for(let i=-20;i<=20;i++){
 const x=i*.5,y=3.34+Math.pow(x/6,2)*.69
 box(stage,ink,x,y+.15,back+.35,.52,.032,.034).rotation.z=x*.038
 cyl(stage,ink,x,y+.072,back+.35,.034,.173)
 light(x,y,back+.35,.115)
 }

 for(let i=0;i<80;i++){
 const x=rnd()*21-10.5,z=-Z-rnd()*3,y=1.5+rnd()*5
 glow(stage,0xffe784,x,y,z,.014+rnd()*.031)
 }
 const left=-X+.38
 sign('LAN NIGHT',left+1.52,1.11,back+.21,1.32,.66,'#eec06a','#361b37').rotation.z=.14
 sign('NO EXTRAS',left+1.48,.51,back+.21,1.19,.46,'#98412c').rotation.z=-.08
 const chair=group(stage,left,.1,back+.62)
 round(chair,red,0,.395,0,.77,.084,.67);round(chair,red,0,.72,-.27,.74,.74,.115)
 for(const s of [-1,1])for(const f of [-1,1])cyl(chair,red,s*.316,.203,f*.23,.067,.42)
 const guard=person(cast,8,0xbd945a)
 guard.root.position.set(left,.16,back+.56);guard.root.rotation.y=.4
 guard.head.rotation.x=.44
 guard.head.rotation.x=.025;round(guard.head,0x736045,0,.372,.1,.86,.15,.715)
 for(const l of guard.limbs){l.leg.rotation.x=-1.45;l.knee.rotation.x=1.4}
 const dog=group(cast,left+.58,.03,back+1.0)
 shadow(dog,0,0,1.12,.78)
 ball(dog,0xe09149,0,.17,0,.81,.35,.51)
 const muzzle=group(dog,-.262,.235,.166)
 ball(muzzle,0xf8b45b,0,0,0,.45,.4,.4)
 for(const s of [-1,1]){
 ball(muzzle,wood,s*.21,.048,0,.13,.238,.18)
 ball(muzzle,ink,s*.094,.052,.176,.049,.058,.045)
 }
 ball(muzzle,cream,0,-.048,.189,.229,.137,.114);ball(muzzle,ink,0,-.012,.238,.063)
 const parked=scooter(stage,gold)
 parked.bike.position.set(props[0].x,0,props[0].z);parked.bike.rotation.y=1.31
 light(props[0].x+.735,1.26,props[0].z+.2,.186)
 const post=group(stage,props[1].x,0,props[1].z)
 shadow(post,0,0,1.22,1)
 cyl(post,ink,0,.14,0,.875,.28);cyl(post,red,0,.794,0,.75,1.19)
 cyl(post,0xad2726,0,1.37,0,.85,.106);ball(post,red,0,1.411,0,.798,.36,.795)
 round(post,ink,0,1.123,.355,.41,.105,.064)
 sign('POST',props[1].x,.805,props[1].z+.39,.484,.238,'#b42a18')
 // Tea stall
 const sx=X-1,sz=back-.4
 const stall=group(stage,sx,0,sz)
 shadow(stall,0,0,4,1.75)
 round(stall,teal,0,.51,0,3.25,1.05,1.36)
 box(stall,wood,0,1.081,0,3.43,.114,1.52)
 box(stall,0x704138,0,1.62,-.69,3.3,1.39,.134)
 sign('CUTTING  Rs 10',sx,.605,sz+.69,1.81,.49,'#115450')
 for(const s of [-1,1]){
 box(stall,wood,s*1.527,1.67,.43,.092,1.43,.093)
 light(sx+s*1.33,2.09,sz+.6,.208)
 for(let i=0;i<3;i++)round(stall,[red,gold,0x55ac3d][i],s*1.17,2.02-i*.271,.724,.258,.28,.093).rotation.z=s*.132
 }
 box(stall,teal,0,2.374,0,3.72,.23,1.9)
 for(let i=-6;i<=6;i++)round(stall,i%2?cream:red,i*.28,2.231,.932,.284,.31,.19)
 sign('ChaiGPT',sx,2.689,sz+.965,2.88,.698,'#10665f','#ffed8f')
 ball(stall,metal,-.61,1.383,.31,.654,.55,.593)
 cyl(stall,ink,-.61,1.635,.31,.383,.074)
 ring(stall,ink,-.866,1.539,.31,.52,.5,.24)
 cyl(stall,metal,-.299,1.51,.35,.14,.52).rotation.z=-.95
 for(let i=0;i<5;i++)cyl(stall,i%2?cream:brick,.15+i*.187,1.253,.54,.16,.241)
 const fan=group(cast,sx+.35,1.78,sz-.57)
 for(let i=0;i<3;i++){const rotor=group(fan);rotor.rotation.z=i*2.094;round(rotor,metal,.186,0,0,.346,.105,.066)}
 const steam=Array.from({length:4},()=>shape(cast,2,cream,sx-.11,1.83,sz+.35,.047,.094,.049,2))
 const point=new T.PointLight(0xffac47,7,5)
 point.position.set(sx,2.03,sz+1.12);scene.add(point)
 const lantern=new T.PointLight(0xffcc72,8,5);lantern.position.set(left,2.73,back+1);scene.add(lantern)
 const rider=scooter(cast,red)
 const ravi=person(cast,3,red,true)
 const phone=group(ravi.limbs[0].hand,0,-.12,.081)
 round(phone,ink,0,0,0,.228,.416,.064)
 round(phone,0x24446a,0,0,.035,.193,.38,.024)
 ball(phone,metal,.062,.139,.052,.045)
 const bag=group(cast)
 round(bag,red,0,0,0,.65,.64,.56)
 ring(bag,cream,0,.3,0,.3,.32,.114)
 for(const s of [-1,1])round(bag,cream,0,0,.29*s,.34,.09,.036).rotation.z=s*.34
 const band=w.night===3?Array.from({length:4},(_,i)=>{
 const a=person(cast,i+4,[0xff4074,gold,teal,0xf75225][i])
 round(a.head,i%2?red:gold,0,.28,0,.83,.292,.76)
 ball(a.head,cream,0,.524,0,.136,.35,.117).rotation.z=.36
 const drum=group(a.body,0,.04,.392)
 if(i%2){
 cyl(drum,gold,.04,.14,0,.103,.6).rotation.z=1.57
 shape(drum,6,gold,.38,.14,0,.4,.46,.4).rotation.z=1.57
 ring(drum,cream,.61,.14,0,.42,.42,.28).rotation.y=1.57
 return a
 }
 cyl(drum,wood,0,0,0,.46,.614).rotation.z=1.57
 for(let j=-2;j<=2;j++)cyl(drum,cream,j*.15,0,0,.478,.04).rotation.z=1.57
 return a
 }):[]
 return {trees,rider,ravi,bag,phone,band,parked,animate(t:number){
 fan.rotation.z=t*2
 muzzle.rotation.x=-.21-.17*Math.cos(t)
 steam.forEach((v,i)=>{const f=(t+i*.25)%1;v.position.y=1.705+f*.47;v.position.x=sx-.086+Math.sin(f*9)*.048})
 },dispose(){for(const p of painted){p.geometry.dispose();p.material.map?.dispose();p.material.dispose()}}}
}
