import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { AndroidGraphicsManager, presetSettings } from './engine/AndroidGraphicsManager.js';
import { HumanoidAnimator } from './animation/HumanoidAnimator.js';
import { Settings, MenuAndHUD } from './ui/AndroidMenuAndHUD.js';

await RAPIER.init();

const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x3a2f28);
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, .1, 1200);
scene.add(new THREE.HemisphereLight(0xffd9a8, 0x2a211c, .7));
const sun = new THREE.DirectionalLight(0xffc48a, 2.4);
Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 300 });
sun.shadow.bias = -.0005; scene.add(sun, sun.target);

const settings = new Settings();
let mode = 'menu', paused = false, yaw = 0, pitch = .25, shake = 0, orbit = 0;
const ui = new MenuAndHUD(document.getElementById('ui'), settings, {
  onPlay: () => { mode = 'play'; ui.showMenu(false); ui.showHud(true); },
  onSheet: open => { paused = open && mode === 'play'; },
  onImmersive: on => { try { on ? document.documentElement.requestFullscreen?.().catch(() => {}) : document.exitFullscreen?.(); } catch { /* WebView may block; native immersive handled in MainActivity */ } }
});
const gfx = new AndroidGraphicsManager(renderer, scene, camera, sun);
gfx.onThrottle = m => ui.toast(m);
gfx.applyConfig(settings.all);
settings.on((k, v, all) => {
  if (k === 'preset') { settings.setMany(presetSettings(v)); return; }
  gfx.applyConfig(all); camera.fov = all.fov; camera.updateProjectionMatrix();
});

const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
world.createCollider(RAPIER.ColliderDesc.cuboid(1000, .5, 1000).setTranslation(0, -.5, 0));
function noiseTex(base) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  for (let i = 0; i < 256 * 256; i++) { const v = base + (Math.random() - .5) * 60; g.fillStyle = `rgb(${v},${v * .92},${v * .8})`; g.fillRect(i % 256, (i / 256) | 0, 1, 1); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
const groundMap = noiseTex(90); groundMap.repeat.set(400, 400);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000), gfx.makeMaterial({ color: 0xffffff, map: groundMap, roughness: .95, metalness: 0, bumpMap: groundMap, bumpScale: 1.5 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
const concrete = noiseTex(130); concrete.repeat.set(2, 2);
for (let i = 0; i < 60; i++) {
  const w = 2 + Math.random() * 6, hh = 1 + Math.random() * 7, d = 2 + Math.random() * 6, x = (Math.random() - .5) * 300, z = (Math.random() - .5) * 300;
  if (Math.hypot(x, z) < 8) continue;
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), gfx.makeMaterial({ color: 0xffffff, map: concrete, roughness: .9 }));
  m.position.set(x, hh / 2, z); m.rotation.y = Math.random() * 3; m.castShadow = m.receiveShadow = true; scene.add(m);
  world.createCollider(RAPIER.ColliderDesc.cuboid(w / 2, hh / 2, d / 2).setTranslation(x, hh / 2, z).setRotation({ x: 0, y: Math.sin(m.rotation.y / 2), z: 0, w: Math.cos(m.rotation.y / 2) }));
}

const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(0, 1.2, 0).lockRotations().setCanSleep(false).setLinearDamping(.2));
world.createCollider(RAPIER.ColliderDesc.capsule(.5, .4).setFriction(.8), body);
const hero = new HumanoidAnimator(); scene.add(hero.root); hero.attach(body, () => 0);

const craters = [];
function explode(origin, strength = 14) {
  const s = settings.all;
  hero.onBlast(origin, strength, s.shockwaveForce);
  const m = new THREE.Mesh(new THREE.CircleGeometry(3 + Math.random() * 2, 32), new THREE.MeshBasicMaterial({ color: 0x0b0907, transparent: true, opacity: .8 }));
  m.rotation.x = -Math.PI / 2; m.position.set(origin.x, .02, origin.z); scene.add(m); craters.push({ m, t: s.debrisTime });
  shake = s.screenShake;
}

function play(dt, s) {
  const i = ui.input, { dx, dy } = ui.consumeLook(), sens = i.ads ? s.adsSens : 1;
  yaw -= dx * .0035 * s.lookX * sens; pitch = THREE.MathUtils.clamp(pitch + dy * .0035 * s.lookY * sens, -.5, 1.1);
  const stance = i.prone ? 'prone' : i.crouch ? 'crouch' : 'stand', mag = Math.hypot(i.mx, i.my);
  const sprint = stance === 'stand' && !i.ads && (s.sprintMode === 'auto' ? mag > .92 : i.sprint);
  const sp = (stance === 'stand' ? (sprint ? 6 : 3.2) : stance === 'crouch' ? 1.7 : .8) * (i.ads ? .6 : 1);
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
  const vx = (fx * -i.my + rx * i.mx) * sp, vz = (fz * -i.my + rz * i.mx) * sp, v = body.linvel(), g = hero.grounded();
  if (hero.canControl) {
    body.setLinvel({ x: vx, y: v.y, z: vz }, true);
    if (ui.takePress('jump') && g && stance === 'stand') body.setLinvel({ x: vx, y: 5, z: vz }, true);
    if (ui.takePress('reload')) hero.triggerAction('reload_tactical', 2.2);
  }
  if (ui.takePress('interact')) { const p = body.translation(); explode({ x: p.x + fx * 3, z: p.z + fz * 3 }); }
  hero.setIntent({ speed: Math.hypot(vx, vz), stance, aiming: i.ads, firing: i.fire, grounded: g, vy: v.y, yaw: yaw + Math.PI, strafe: Math.abs(i.mx) > .6 && Math.abs(i.my) < .4 ? Math.sign(i.mx) : 0, combat: mag > 0 || i.fire });
  const p = body.translation(), tgt = new THREE.Vector3(p.x, p.y + .7, p.z), dist = i.ads ? 2.2 : 4.2;
  camera.position.set(tgt.x + Math.sin(yaw) * Math.cos(pitch) * dist, tgt.y + Math.sin(pitch) * dist, tgt.z + Math.cos(yaw) * Math.cos(pitch) * dist);
  if (shake > .01) { camera.position.x += (Math.random() - .5) * shake * .4; camera.position.y += (Math.random() - .5) * shake * .4; shake *= .9; }
  camera.lookAt(tgt);
}
function menuCam(dt) {
  orbit += dt * .12; const p = body.translation();
  camera.position.set(Math.sin(orbit) * 14, 6, Math.cos(orbit) * 14); camera.lookAt(p.x, p.y + 1, p.z);
}

function loop(now) {
  requestAnimationFrame(loop);
  if (!gfx.frame(now)) return;
  const dt = Math.min(gfx.dt / 1000, .05), s = settings.all;
  if (!paused) { world.timestep = dt; world.step(); mode === 'play' ? play(dt, s) : menuCam(dt); hero.update(dt); }
  const p = body.translation(); sun.target.position.set(p.x, 0, p.z); sun.position.set(p.x + 80, 120, p.z + 40);
  for (let k = craters.length - 1; k >= 0; k--) if ((craters[k].t -= dt) <= 0) { scene.remove(craters[k].m); craters.splice(k, 1); }
  gfx.render(gfx.dt); ui.updateFps(gfx.fps);
}
camera.fov = settings.all.fov; camera.updateProjectionMatrix();
requestAnimationFrame(loop);
