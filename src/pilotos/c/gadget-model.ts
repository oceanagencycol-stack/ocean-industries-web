import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { missions, type Mission, type Language } from './gadget-demo'
import { drawOceanScreen, screenHit, type ScreenState } from './gadget-screen'
const BRAND_PATHS = ["M0.00 50.00A55.65 52.62 0 1 0 111.29 50.00A55.65 52.62 0 1 0 0.00 50.00ZM25.63 50.00A30.01 26.99 0 1 0 85.66 50.00A30.01 26.99 0 1 0 25.63 50.00Z","M225.97 36.90A55.65 52.62 0 1 0 225.97 63.10L198.32 63.10A30.01 26.99 0 1 1 198.32 36.90ZM245.07 2.91A9.91 9.91 0 0 0 245.07 22.73H334.99A9.91 9.91 0 0 0 334.99 2.91ZM245.07 40.09A9.91 9.91 0 0 0 245.07 59.91H334.99A9.91 9.91 0 0 0 334.99 40.09ZM245.07 77.27A9.91 9.91 0 0 0 245.07 97.09H334.99A9.91 9.91 0 0 0 334.99 77.27ZM350.71 100.00L398.75 0.00L425.87 0.00L473.90 100.00L446.85 100.00L412.31 30.57L377.76 100.00ZM559.65 100.00L590.42 100.00L590.42 0.00L563.82 0.00L563.82 63.84L509.49 0.00L478.73 0.00L478.73 100.00L505.33 100.00L505.33 36.16Z"]
export interface DeviceView {
 update(state:ScreenState):void
 view(which:'front'|'back'|'reset'):void
 zoom(direction:number):void
 dispose():void
}
type Options={reduced:boolean;lang:Language;help:string;onSelect:(m:Mission)=>void;onAction:()=>void;onReject:()=>void;onDelivery:()=>void;onFailure:()=>void}
export function createDeviceView(host:HTMLElement,opts:Options):DeviceView{
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'})
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.7));renderer.outputColorSpace=THREE.SRGBColorSpace
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;renderer.setClearColor(0,0)
 const canvas=renderer.domElement;canvas.tabIndex=0;canvas.setAttribute('aria-label',opts.help);canvas.setAttribute('role','img');host.append(canvas)
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(36,1,.1,80)
 camera.position.set(0,.03,8.0);camera.lookAt(0,0,0)
 const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment(),env=pmrem.fromScene(room,.04);room.dispose();pmrem.dispose();scene.environment=env.texture
 scene.add(new THREE.HemisphereLight(0xffffff,0x8994a2,1.8))
 const light=new THREE.DirectionalLight(0xfff6e6,3.5);light.position.set(-4,5,6);scene.add(light)
 const rim=new THREE.DirectionalLight(0xd8e7ff,2.5);rim.position.set(5,3,-4);scene.add(rim)
 const body=new THREE.Group();scene.add(body)
 const metal=new THREE.MeshPhysicalMaterial({color:0x34383d,metalness:.92,roughness:.29,clearcoat:.28})
 const bevel=new THREE.MeshPhysicalMaterial({color:0xa1a5a9,metalness:.98,roughness:.24,clearcoat:.35})
 const black=new THREE.MeshPhysicalMaterial({color:0x080b10,metalness:.2,roughness:.27,clearcoat:.9})
 const rear=new THREE.MeshStandardMaterial({color:0x20262b,metalness:.65,roughness:.42})
 const keyMat=new THREE.MeshPhysicalMaterial({color:0x3c4148,metalness:.8,roughness:.35})
 const slot=new THREE.MeshBasicMaterial({color:0x07090c})
 // Reference form factor: outer 51 mm, active display 43.76 mm, total thickness 12.1 mm.
 const lathe=new THREE.LatheGeometry([[0,-.46],[1.81,-.46],[1.94,-.41],[2,-.31],[2,.29],[1.97,.39],[1.90,.46],[0,.46]].map(([x,y])=>new THREE.Vector2(x,y)),128)
 const shell=new THREE.Mesh(lathe,metal);shell.rotation.x=Math.PI/2;body.add(shell)
 function disk(r:number,depth:number,z:number,mat:THREE.Material){
  const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,depth,128),mat);m.rotation.x=Math.PI/2;m.position.z=z;body.add(m);return m
 }
 function ring(r:number,t:number,z:number,mat:THREE.Material){const m=new THREE.Mesh(new THREE.TorusGeometry(r,t,16,128),mat);m.position.z=z;body.add(m);return m}
 disk(1.93,.06,.43,black);ring(1.935,.028,.456,bevel);ring(1.79,.035,.477,black);disk(1.91,.045,-.465,rear);ring(1.92,.02,-.478,black)
 const screen=document.createElement('canvas');screen.width=screen.height=932
 const ctx=screen.getContext('2d')!,texture=new THREE.CanvasTexture(screen);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())
 const display=new THREE.Mesh(new THREE.CircleGeometry(2*43.76/51,128),new THREE.MeshBasicMaterial({map:texture,toneMapped:false}));display.position.z=.485;body.add(display)
 // Real-time screen reflections, subtle enough not to obscure content.
 const glareCanvas=document.createElement('canvas');glareCanvas.width=glareCanvas.height=256;const gc=glareCanvas.getContext('2d')!
 const gloss=gc.createLinearGradient(0,0,210,210);gloss.addColorStop(0,'rgba(255,255,255,.20)');gloss.addColorStop(.35,'rgba(255,255,255,.045)');gloss.addColorStop(.55,'rgba(255,255,255,0)');gloss.addColorStop(1,'rgba(255,255,255,0)');gc.fillStyle=gloss;gc.fillRect(0,0,256,256)
 const glareTex=new THREE.CanvasTexture(glareCanvas);glareTex.colorSpace=THREE.SRGBColorSpace
 const glass=new THREE.Mesh(new THREE.CircleGeometry(2*43.76/51,128),new THREE.MeshBasicMaterial({map:glareTex,transparent:true,depthWrite:false,toneMapped:false}));glass.position.z=.489;body.add(glass);glass.raycast=()=>{}
 const controls:THREE.Object3D[]=[]
 function sideButton(angle:number,action:'voice'|'home'){
  const key=new THREE.Mesh(new THREE.CylinderGeometry(.137,.137,.078,32),keyMat)
  const n=new THREE.Vector3(Math.cos(angle),Math.sin(angle),0);key.position.copy(n.clone().multiplyScalar(2.015));key.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),n);key.userData.mission=action;body.add(key);controls.push(key)
 }
 sideButton(.53,'voice');sideButton(-.53,'home')
 const port=new THREE.Mesh(new RoundedBoxGeometry(.08,.45,.22,4,.035),slot);port.position.set(2.002,0,0);body.add(port)
 const rearCanvas=document.createElement('canvas');rearCanvas.width=rearCanvas.height=512;const bc=rearCanvas.getContext('2d')!;bc.textAlign='center';bc.fillStyle='#9ca7af';bc.font='20px system-ui';bc.fillText('NFC',256,170);bc.strokeStyle='#69737c';bc.lineWidth=1.8;for(let i=0;i<3;i++){bc.beginPath();bc.arc(256,230,42+i*13,0,Math.PI*2);bc.stroke()}bc.save();bc.translate(123,337);bc.scale(.45,.45);for(const d of BRAND_PATHS)bc.fill(new Path2D(d),'evenodd');bc.restore();bc.font='12px system-ui';bc.fillText('OG-001  /  CONCEPT',256,413)
 const backTex=new THREE.CanvasTexture(rearCanvas);backTex.colorSpace=THREE.SRGBColorSpace
 const backLabel=new THREE.Mesh(new THREE.CircleGeometry(1.72,96),new THREE.MeshBasicMaterial({map:backTex,transparent:true,depthWrite:false,toneMapped:false}));backLabel.rotation.y=Math.PI;backLabel.position.z=-.491;backLabel.userData.mission='nfc';body.add(backLabel);controls.push(backLabel)
 for(let i=0;i<3;i++){const a= Math.PI/2+i*Math.PI*2/3;const screw=new THREE.Mesh(new THREE.CircleGeometry(.045,20),slot);screw.rotation.y=Math.PI;screw.position.set(Math.cos(a)*1.68,Math.sin(a)*1.68,-.493);body.add(screw)}
 const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128;const sc=shadowCanvas.getContext('2d')!;const gr=sc.createRadialGradient(64,64,2,64,64,64);gr.addColorStop(0,'rgba(26,29,34,.19)');gr.addColorStop(1,'rgba(26,29,34,0)');sc.fillStyle=gr;sc.fillRect(0,0,128,128)
 const shadowTex=new THREE.CanvasTexture(shadowCanvas),shadow=new THREE.Mesh(new THREE.PlaneGeometry(4.2,1.1),new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=-2.25;scene.add(shadow)
 let state:ScreenState|undefined,disposed=false,frame=0,visible=true,interacted=false
 let targetX=opts.reduced?0:.11,targetY=opts.reduced?0:-.46,targetZ=8.0
 body.rotation.set(targetX,targetY,0)
 function schedule(){if(disposed||!visible||document.hidden||frame)return;frame=requestAnimationFrame(tick)}
 function tick(t:number){frame=0;if(disposed||!visible||document.hidden)return
  const k=opts.reduced?1:.22;body.rotation.x+=(targetX-body.rotation.x)*k;body.rotation.y+=(targetY-body.rotation.y)*k;camera.position.z+=(targetZ-camera.position.z)*k
  body.position.y=!opts.reduced&&!interacted?Math.sin(t*.00115)*.065:0
  renderer.render(scene,camera)
  if((!opts.reduced&&!interacted)||Math.abs(targetX-body.rotation.x)+Math.abs(targetY-body.rotation.y)+Math.abs(targetZ-camera.position.z)>.002)schedule()
 }
 const resize=()=>{const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();schedule()}
 const ro=new ResizeObserver(resize);ro.observe(host);resize()
 const io=new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible)schedule();else if(frame){cancelAnimationFrame(frame);frame=0}});io.observe(host)
 const visibility=()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0}else schedule()};document.addEventListener('visibilitychange',visibility)
 const ray=new THREE.Raycaster(),point=new THREE.Vector2();let drag:{id:number;x:number;y:number;lx:number;ly:number;moved:boolean}|null=null
 function hitAt(x:number,y:number){const r=canvas.getBoundingClientRect();point.set((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1);ray.setFromCamera(point,camera);body.updateMatrixWorld(true);camera.updateMatrixWorld(true);return ray.intersectObjects(body.children,false)[0]}
 function touch(x:number,y:number){const hit=hitAt(x,y);if(!hit)return;if(hit.object===display&&hit.uv&&state){const action=screenHit(hit.uv.x*932,(1-hit.uv.y)*932,state);if(action?.kind==='mission')opts.onSelect(action.mission);else if(action?.kind==='advance')opts.onAction();else if(action?.kind==='reject')opts.onReject();else if(action?.kind==='delivery')opts.onDelivery();return}if(controls.includes(hit.object)&&missions.includes(hit.object.userData.mission))opts.onSelect(hit.object.userData.mission)}
 canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;interacted=true;drag={id:e.pointerId,x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,moved:false};canvas.setPointerCapture(e.pointerId);schedule()})
 canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.lx,dy=e.clientY-drag.ly;drag.lx=e.clientX;drag.ly=e.clientY;if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>7)drag.moved=true;if(!drag.moved)return;targetY+=dx*.008;targetX=THREE.MathUtils.clamp(targetX+dy*.006,-.85,.85);schedule()})
 canvas.addEventListener('pointerup',e=>{if(!drag||drag.id!==e.pointerId)return;const d=drag;drag=null;if(!d.moved)touch(e.clientX,e.clientY)})
 canvas.addEventListener('pointercancel',()=>{drag=null})
 canvas.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();interacted=true;if(e.key==='ArrowLeft')targetY-=.25;if(e.key==='ArrowRight')targetY+=.25;if(e.key==='ArrowUp')targetX=Math.max(-.85,targetX-.15);if(e.key==='ArrowDown')targetX=Math.min(.85,targetX+.15);schedule()})
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(!disposed)opts.onFailure()},{once:true})
 return {update(next){state=next;drawOceanScreen(ctx,next,opts.lang,BRAND_PATHS);texture.needsUpdate=true;schedule()},view(which){interacted=true;targetX=which==='reset'&&!opts.reduced?.11:0;targetY=which==='back'?Math.PI:which==='reset'&&!opts.reduced?-.46:0;if(which==='reset')targetZ=8.0;schedule()},zoom(direction){interacted=true;targetZ=THREE.MathUtils.clamp(targetZ-direction*.55,7.5,10.6);schedule()},dispose(){if(disposed)return;disposed=true;cancelAnimationFrame(frame);ro.disconnect();io.disconnect();document.removeEventListener('visibilitychange',visibility);const materials=new Set<THREE.Material>();scene.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>materials.add(m))}});materials.forEach(m=>m.dispose());[texture,backTex,glareTex,shadowTex].forEach(t=>t.dispose());env.dispose();renderer.dispose();canvas.remove()}}
}
