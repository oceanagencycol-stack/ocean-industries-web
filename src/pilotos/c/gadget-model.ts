import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import type { Mission } from './gadget-demo'
const BRAND_PATHS = ["M0.00 50.00A55.65 52.62 0 1 0 111.29 50.00A55.65 52.62 0 1 0 0.00 50.00ZM25.63 50.00A30.01 26.99 0 1 0 85.66 50.00A30.01 26.99 0 1 0 25.63 50.00Z","M225.97 36.90A55.65 52.62 0 1 0 225.97 63.10L198.32 63.10A30.01 26.99 0 1 1 198.32 36.90ZM245.07 2.91A9.91 9.91 0 0 0 245.07 22.73H334.99A9.91 9.91 0 0 0 334.99 2.91ZM245.07 40.09A9.91 9.91 0 0 0 245.07 59.91H334.99A9.91 9.91 0 0 0 334.99 40.09ZM245.07 77.27A9.91 9.91 0 0 0 245.07 97.09H334.99A9.91 9.91 0 0 0 334.99 77.27ZM350.71 100.00L398.75 0.00L425.87 0.00L473.90 100.00L446.85 100.00L412.31 30.57L377.76 100.00ZM559.65 100.00L590.42 100.00L590.42 0.00L563.82 0.00L563.82 63.84L509.49 0.00L478.73 0.00L478.73 100.00L505.33 100.00L505.33 36.16Z"]

export interface DeviceView {
 update(title:string,rows:readonly string[],step:number,status:string,statusLabel:string,demo:string,mission:Mission):void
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
 const screen=document.createElement('canvas');screen.width=900;screen.height=1320
 const ctx=screen.getContext('2d')!
 const texture=new THREE.CanvasTexture(screen);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())
 const display=new THREE.Mesh(new THREE.PlaneGeometry(1.78,2.60),new THREE.MeshBasicMaterial({map:texture}))
 display.position.set(0,.015,.309);body.add(display);display.userData.action=true;hits.push(display)
 const mapping:Mission[]=['home','quote','voice','nfc']
 const indicatorMats:THREE.MeshStandardMaterial[]=[]
 mapping.forEach((m,i)=>{
  const y=.49-i*.43
  const key=mesh(.195,.235,.032,.045,keyMat,-.72,y,.332);key.userData.mission=m;hits.push(key)
  const indicator=blue.clone();indicatorMats.push(indicator);const dot=mesh(.043,.043,.010,.018,indicator,-.72,y,.355);dot.userData.mission=m;hits.push(dot)
 })
 // Machined side controls, speaker grille, seams and USB-C opening (conceptual placement).
 const talk=mesh(.09,.48,.17,.045,keyMat,1.015,.38,0);talk.userData.mission='voice';hits.push(talk)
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
 bc.save();bc.translate(122,449);bc.scale(.45,.45);for(const d of BRAND_PATHS)bc.fill(new Path2D(d),'evenodd');bc.restore();bc.font='18px system-ui';bc.fillText('OG-001  /  CONCEPT',256,513)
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
 let targetX=opts.reduced?0:.09,targetY=opts.reduced?0:-.37,targetZ=7.35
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
  body.updateMatrixWorld(true);camera.updateMatrixWorld(true)
  const hit=ray.intersectObjects(body.children,false)[0]?.object
  if(hit&&hits.includes(hit)){if(hit.userData.mission)opts.onSelect(hit.userData.mission as Mission);else if(hit.userData.action)opts.onAction()}
 })
 canvas.addEventListener('pointercancel',()=>{drag=null})
 canvas.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();if(e.key==='ArrowLeft')targetY-=.25;if(e.key==='ArrowRight')targetY+=.25;if(e.key==='ArrowUp')targetX=Math.max(-.85,targetX-.15);if(e.key==='ArrowDown')targetX=Math.min(.85,targetX+.15);schedule()})
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(!disposed)opts.onFailure()},{once:true})
 function update(title:string,rows:readonly string[],step:number,status:string,statusLabel:string,demo:string,mission:Mission){
  const accents={home:'#73ddec',quote:'#be9cff',voice:'#9ca8ff',nfc:'#75e6b6',memory:'#9ca8ff'}
  const color=status==='done'?'#75e6b6':status==='cancelled'?'#ef6464':accents[mission]
  const g=ctx.createLinearGradient(0,0,900,1320);g.addColorStop(0,'#8b9aa7');g.addColorStop(.37,'#455767');g.addColorStop(.67,'#263744');g.addColorStop(1,'#101e29');ctx.fillStyle=g;ctx.fillRect(0,0,900,1320)
  // Organic black sidebar and satin waves follow the approved Claude UI layout.
  ctx.fillStyle='#090d12';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(100,0);ctx.lineTo(100,170);ctx.bezierCurveTo(100,230,175,245,175,320);ctx.lineTo(175,1010);ctx.bezierCurveTo(175,1090,100,1100,100,1160);ctx.lineTo(100,1320);ctx.lineTo(0,1320);ctx.closePath();ctx.fill()
  const wave=ctx.createLinearGradient(0,850,0,1320);wave.addColorStop(0,'rgba(222,239,255,.23)');wave.addColorStop(1,'rgba(222,239,255,0)');ctx.fillStyle=wave;ctx.beginPath();ctx.moveTo(175,1120);ctx.bezierCurveTo(390,960,660,1100,900,1040);ctx.lineTo(900,1320);ctx.lineTo(175,1320);ctx.fill()
  const shine=ctx.createLinearGradient(180,0,900,400);shine.addColorStop(0,'rgba(255,255,255,.12)');shine.addColorStop(.38,'rgba(255,255,255,0)');shine.addColorStop(1,'rgba(255,255,255,.03)');ctx.fillStyle=shine;ctx.fillRect(175,0,725,1320)
  ctx.save();ctx.translate(370,80);ctx.scale(.56,.56);ctx.fillStyle='#f4f7fa';for(const d of BRAND_PATHS)ctx.fill(new Path2D(d),'evenodd');ctx.restore()
  fitText('OS  /  OG-001',410,163,450,22,'#d4e0e8',550)
  ctx.textAlign='center';fitText(title,537,236,640,45,'#f4f7fa',650);fitText(demo,537,278,640,21,color,650)
  const orb=ctx.createRadialGradient(510,392,14,537,425,112);orb.addColorStop(0,'#9caebc');orb.addColorStop(.48,'#475f70');orb.addColorStop(1,'#1a2834');ctx.fillStyle=orb;ctx.strokeStyle=color;ctx.lineWidth=5;ctx.beginPath();ctx.arc(537,425,104,0,Math.PI*2);ctx.fill();ctx.stroke()
  ctx.strokeStyle=color;ctx.lineWidth=4;ctx.beginPath();for(let i=0;i<110;i++){const x=449+i*1.6;const y=425+Math.sin(i*.32)*Math.sin(i*Math.PI/110)*(status==='running'?40:12);if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)}ctx.stroke()
  fitText(statusLabel,537,570,650,34,color,650);ctx.textAlign='left'
  rows.forEach((row,i)=>{const y=617+i*125;const done=status!=='cancelled'&&(i<step||(status==='done'&&i===step));ctx.fillStyle=i===step?'rgba(220,240,255,.20)':'rgba(214,230,243,.10)';ctx.beginPath();ctx.roundRect(208,y,650,108,26);ctx.fill();ctx.strokeStyle=done?'#75e6b6':i===step?color:'rgba(244,247,250,.25)';ctx.lineWidth=2;ctx.stroke();fitText((done?'✓  ':String(i+1)+'  ')+row,236,y+64,590,32,done?'#75e6b6':'#f4f7fa',550)})
  ctx.strokeStyle=color;ctx.lineWidth=4;ctx.beginPath();for(let i=0;i<160;i++){const x=245+i*3.7;const y=1176+Math.sin(i*.15)*Math.sin(i*Math.PI/160)*19;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke()
  ctx.textAlign='center';fitText('OG-001   /   DEMO',537,1270,650,23,'#c3d2df',600);ctx.textAlign='left'
  indicatorMats.forEach((m,i)=>{m.color.set(mapping[i]===mission?color:'#66717c');m.emissive.set(mapping[i]===mission?color:'#000000');m.emissiveIntensity=mapping[i]===mission?.8:0})
  texture.needsUpdate=true;schedule()
 }
 return {
  update,
  view(which){targetX=which==='reset'&&!opts.reduced ? .09 : 0;targetY=which==='back'?Math.PI:which==='reset'&&!opts.reduced ? -.37 : 0;if(which==='reset')targetZ=7.35;schedule()},
  zoom(direction){targetZ=THREE.MathUtils.clamp(targetZ-direction*.65,6.6,10);schedule()},
  dispose(){if(disposed)return;disposed=true;cancelAnimationFrame(frame);ro.disconnect();io.disconnect();scene.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();const mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(m=>m.dispose())}});texture.dispose();backTex.dispose();shadowTex.dispose();env.dispose();renderer.dispose();canvas.remove()}
 }
}
