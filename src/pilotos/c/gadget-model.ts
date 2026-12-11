import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import type { Mission } from './gadget-demo'

export interface DeviceView {
 update(title:string,rows:readonly string[],step:number,status:string,statusLabel:string,demo:string):void
 view(which:'front'|'back'|'reset'):void
 zoom(direction:number):void
 dispose():void
}
type Options={reduced:boolean;help:string;onSelect:(m:Mission)=>void;onAction:()=>void;onFailure:()=>void}
export function createDeviceView(host:HTMLElement,opts:Options):DeviceView{
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'})
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.6))
 renderer.outputColorSpace=THREE.SRGBColorSpace
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18
 renderer.setClearColor(0xffffff,0)
 const canvas=renderer.domElement
 canvas.tabIndex=0;canvas.setAttribute('aria-label',opts.help);canvas.setAttribute('role','img')
 host.append(canvas)
 const scene=new THREE.Scene()
 const camera=new THREE.PerspectiveCamera(35,1,.1,80)
 camera.position.set(0,.08,7.8);camera.lookAt(0,0,0)
 const pmrem=new THREE.PMREMGenerator(renderer)
 const room=new RoomEnvironment()
 const env=pmrem.fromScene(room,.05)
 room.dispose();pmrem.dispose()
 scene.environment=env.texture
 scene.add(new THREE.HemisphereLight(0xffffff,0x7c8594,2.1))
 const light=new THREE.DirectionalLight(0xfff8eb,3.1);light.position.set(-4,6,7);scene.add(light)
 const rim=new THREE.DirectionalLight(0xb6d8ff,2.2);rim.position.set(5,2,-4);scene.add(rim)
 const body=new THREE.Group();scene.add(body)
 const metal=new THREE.MeshPhysicalMaterial({color:0x78838f,metalness:.91,roughness:.3,clearcoat:.32})
 const darkMetal=new THREE.MeshPhysicalMaterial({color:0x151b22,metalness:.65,roughness:.34,clearcoat:.23})
 const polished=new THREE.MeshStandardMaterial({color:0xb2bcc5,metalness:.96,roughness:.22})
 const rubber=new THREE.MeshStandardMaterial({color:0x0a1017,roughness:.64})
 const keyMat=new THREE.MeshPhysicalMaterial({color:0x343f49,metalness:.7,roughness:.29,clearcoat:.5})
 const blue=new THREE.MeshStandardMaterial({color:0x75dceb,emissive:0x26accb,emissiveIntensity:.8,metalness:.25,roughness:.3})
 const black=new THREE.MeshBasicMaterial({color:0x080d13})
 const hits:THREE.Object3D[]=[]
 const mesh=(w:number,h:number,d:number,r:number,m:THREE.Material,x=0,y=0,z=0)=>{
   const a=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,4,r),m);a.position.set(x,y,z);body.add(a);return a
 }
 // Concept shell, based on the public drawing and approved OceanOS steel / dark rail direction.
 mesh(2.0,2.86,.39,.18,metal)
 mesh(1.96,2.82,.055,.16,polished,0,0,.205)
 mesh(1.91,2.77,.075,.15,darkMetal,0,0,.24)
 mesh(1.84,2.70,.035,.13,rubber,0,0,.286)
 mesh(1.86,2.72,.06,.15,darkMetal,0,0,-.218)
 mesh(1.73,2.58,.018,.13,metal,0,0,-.255)
 // The touch display is a texture, not an image of a screen: it updates with the test state.
 const screen=document.createElement('canvas');screen.width=768;screen.height=1200
 const ctx=screen.getContext('2d')!
 const texture=new THREE.CanvasTexture(screen);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())
 const display=new THREE.Mesh(new THREE.PlaneGeometry(1.36,2.40),new THREE.MeshBasicMaterial({map:texture}))
 display.position.set(.18,.055,.309);body.add(display);display.userData.action=true;hits.push(display)
 const rail=mesh(.34,2.43,.035,.065,black,-.70,.05,.312);void rail
 const mapping:Mission[]=['home','quote','voice','nfc']
 mapping.forEach((m,i)=>{
  const y=.7-i*.46
  const key=mesh(.26,.31,.062,.06,keyMat,-.70,y,.344);key.userData.mission=m;hits.push(key)
  const dot=mesh(.055,.055,.012,.023,i===2?blue:polished,-.70,y,.381);dot.userData.mission=m;hits.push(dot)
 })
 // Machined side controls, speaker grille, seams and USB-C opening (conceptual placement).
 const talk=mesh(.09,.48,.17,.045,keyMat,1.015,.38,0);talk.userData.action=true;hits.push(talk)
 mesh(.08,.25,.13,.03,polished,1.008,.79,0)
 mesh(.32,.05,.13,.022,rubber,0,-1.435,0)
 mesh(.19,.023,.07,.01,polished,0,-1.462,0)
 for(let i=0;i<7;i++){const hole=new THREE.Mesh(new THREE.SphereGeometry(.021,12,8),black);hole.scale.z=.28;hole.position.set(.08+i*.088,-1.29,.31);body.add(hole)}
 for(const x of [-.78,.78])for(const y of [-1.2,1.2]){
  const screw=new THREE.Mesh(new THREE.CircleGeometry(.033,20),rubber);screw.rotation.y=Math.PI;screw.position.set(x,y,-.266);body.add(screw)
 }
 // Back label and NFC antenna guide, intentionally not a claim about the final enclosure.
 const backTexCanvas=document.createElement('canvas');backTexCanvas.width=512;backTexCanvas.height=680
 const bc=backTexCanvas.getContext('2d')!;bc.clearRect(0,0,512,680)
 bc.strokeStyle='rgba(23,34,47,.42)';bc.lineWidth=2
 for(let i=0;i<3;i++){bc.beginPath();bc.roundRect(132+i*12,150+i*12,248-i*24,248-i*24,38-i*5);bc.stroke()}
 bc.fillStyle='#182431';bc.textAlign='center';bc.font='600 26px system-ui';bc.fillText('NFC',256,282)
 bc.font='600 35px system-ui';bc.fillText('OCEAN',256,480);bc.font='18px system-ui';bc.fillText('OG-001  /  CONCEPT',256,513)
 const backTex=new THREE.CanvasTexture(backTexCanvas);backTex.colorSpace=THREE.SRGBColorSpace
 const backLabel=new THREE.Mesh(new THREE.PlaneGeometry(1.52,2.14),new THREE.MeshBasicMaterial({map:backTex,transparent:true,depthWrite:false}))
 backLabel.position.z=-.268;backLabel.rotation.y=Math.PI;body.add(backLabel);backLabel.userData.mission='nfc';hits.push(backLabel)
 // Soft contact shadow using a generated gradient; no texture/network dependency.
 const shadowCanvas=document.createElement('canvas');shadowCanvas.width=128;shadowCanvas.height=128
 const sc=shadowCanvas.getContext('2d')!;const gr=sc.createRadialGradient(64,64,2,64,64,64);gr.addColorStop(0,'rgba(36,30,24,.23)');gr.addColorStop(1,'rgba(36,30,24,0)');sc.fillStyle=gr;sc.fillRect(0,0,128,128)
 const shadowTex=new THREE.CanvasTexture(shadowCanvas)
 const shadow=new THREE.Mesh(new THREE.PlaneGeometry(3.3,1.7),new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false}))
 shadow.rotation.x=-Math.PI/2;shadow.position.y=-1.53;scene.add(shadow)
 const fitText=(text:string,x:number,y:number,max:number,size:number,color:string,weight=500)=>{
   ctx.fillStyle=color;ctx.font=weight+' '+size+'px system-ui, sans-serif'
   if(ctx.measureText(text).width>max){const ratio=max/ctx.measureText(text).width;ctx.font=weight+' '+Math.max(15,Math.floor(size*ratio))+'px system-ui, sans-serif'}
   ctx.fillText(text,x,y,max)
 }
 let disposed=false,frame=0,visible=true
 let targetX=opts.reduced?0:.13,targetY=opts.reduced?0:-.42,targetZ=7.8
 body.rotation.set(targetX,targetY,0)
 const draw=()=>{if(disposed||!visible)return;renderer.render(scene,camera)}
 const schedule=()=>{if(disposed||!visible||frame)return;frame=requestAnimationFrame(tick)}
 function tick(){frame=0;if(disposed||!visible)return
  const k=opts.reduced?1:.24
  body.rotation.x+=(targetX-body.rotation.x)*k;body.rotation.y+=(targetY-body.rotation.y)*k;camera.position.z+=(targetZ-camera.position.z)*k
  draw()
  if(Math.abs(targetX-body.rotation.x)+Math.abs(targetY-body.rotation.y)+Math.abs(targetZ-camera.position.z)>.003)schedule()
 }
 const resize=()=>{const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();schedule()}
 const ro=new ResizeObserver(resize);ro.observe(host);resize()
 const io=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)schedule();else if(frame){cancelAnimationFrame(frame);frame=0}});io.observe(host)
 const ray=new THREE.Raycaster(),point=new THREE.Vector2()
 let drag:{id:number;x:number;y:number;lastX:number;lastY:number;moved:boolean}|null=null
 canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,moved:false};canvas.setPointerCapture(e.pointerId)})
 canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.lastX,dy=e.clientY-drag.lastY;drag.lastX=e.clientX;drag.lastY=e.clientY;if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>6)drag.moved=true;if(!drag.moved)return;targetY+=dx*.009;targetX=THREE.MathUtils.clamp(targetX+dy*.007,-.85,.85);schedule()})
 canvas.addEventListener('pointerup',e=>{if(!drag||drag.id!==e.pointerId)return;const d=drag;drag=null;if(d.moved)return;const r=canvas.getBoundingClientRect();point.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(point,camera)
  // Raycast the whole device so hidden rear controls cannot be clicked through the housing.
  const hit=ray.intersectObjects(body.children,false)[0]?.object
  if(hit&&hits.includes(hit)){if(hit.userData.mission)opts.onSelect(hit.userData.mission as Mission);else if(hit.userData.action)opts.onAction()}
 })
 canvas.addEventListener('pointercancel',()=>{drag=null})
 canvas.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();if(e.key==='ArrowLeft')targetY-=.25;if(e.key==='ArrowRight')targetY+=.25;if(e.key==='ArrowUp')targetX=Math.max(-.85,targetX-.15);if(e.key==='ArrowDown')targetX=Math.min(.85,targetX+.15);schedule()})
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();opts.onFailure()},{once:true})
 function update(title:string,rows:readonly string[],step:number,status:string,statusLabel:string,demo:string){
  const g=ctx.createLinearGradient(0,0,768,1200);g.addColorStop(0,'#344653');g.addColorStop(.48,'#182630');g.addColorStop(1,'#080d14');ctx.fillStyle=g;ctx.fillRect(0,0,768,1200)
  ctx.globalAlpha=.16;ctx.strokeStyle='#9bb8c9';ctx.lineWidth=3;for(let i=0;i<12;i++){ctx.beginPath();ctx.moveTo(0,160+i*38);ctx.bezierCurveTo(300,-30+i*38,440,430+i*38,768,150+i*38);ctx.stroke()}ctx.globalAlpha=1
  fitText('OCEAN OS',44,77,530,42,'#f4f7fa',700);fitText(demo,44,122,680,23,'#a2e5ee',600)
  fitText(title,44,218,680,51,'#f4f7fa',650)
  const color=status==='done'?'#75e6b6':status==='cancelled'?'#ef6464':'#73ddec'
  ctx.strokeStyle=color;ctx.lineWidth=5;ctx.beginPath();ctx.arc(384,352,76,0,Math.PI*2);ctx.stroke()
  ctx.lineWidth=4;ctx.beginPath();for(let i=0;i<100;i++){const x=265+i*2.4;const y=352+Math.sin(i*.32)*Math.sin(i*Math.PI/100)*(status==='running'?35:12);if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)}ctx.stroke()
  fitText(statusLabel,44,478,680,34,color,600)
  rows.forEach((row,i)=>{const y=526+i*139;const done=status!=='cancelled'&&(i<step||(status==='done'&&i===step));ctx.fillStyle=i===step?'rgba(115,221,236,.15)':'rgba(244,247,250,.06)';ctx.beginPath();ctx.roundRect(42,y,684,115,24);ctx.fill();ctx.strokeStyle=done?'#75e6b6':i===step?color:'rgba(244,247,250,.18)';ctx.lineWidth=2;ctx.stroke();fitText((done?'✓  ':String(i+1)+'  ')+row,68,y+67,632,33,done?'#75e6b6':'#f4f7fa',550)})
  fitText('OG-001   /   DEMO',44,1155,680,25,'#9daeba',600);texture.needsUpdate=true;schedule()
 }
 return {
  update,
  view(which){targetX=which==='reset'&&!opts.reduced?.13:0;targetY=which==='back'?Math.PI:which==='reset'&&!opts.reduced?-.42:0;schedule()},
  zoom(direction){targetZ=THREE.MathUtils.clamp(targetZ-direction*.65,6.8,10);schedule()},
  dispose(){if(disposed)return;disposed=true;cancelAnimationFrame(frame);ro.disconnect();io.disconnect();scene.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();const mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(m=>m.dispose())}});texture.dispose();backTex.dispose();shadowTex.dispose();env.dispose();renderer.dispose();canvas.remove()}
 }
}
