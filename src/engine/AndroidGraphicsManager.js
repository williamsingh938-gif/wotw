import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { FXAAShader } from 'three/examples/jsm/shaders/FXAAShader.js';

export const PRESET_DATA = {
  potato:    { resScale: .45, shadowQuality: 0,    viewDistance: 120,  fog: 'off',   aa: false, bloom: 0,   grain: 0,   maxBots: 18,  fpsCap: 30, pbr: false, heat: false },
  mid:       { resScale: .75, shadowQuality: 1024, viewDistance: 320,  fog: 'light', aa: false, bloom: 0,   grain: 0,   maxBots: 40,  fpsCap: 60, pbr: true,  heat: false },
  better:    { resScale: .9,  shadowQuality: 2048, viewDistance: 650,  fog: 'light', aa: true,  bloom: .35, grain: 0,   maxBots: 65,  fpsCap: 60, pbr: true,  heat: false },
  realistic: { resScale: 1,   shadowQuality: 4096, viewDistance: 1200, fog: 'exp',   aa: true,  bloom: .6,  grain: .05, maxBots: 100, fpsCap: 0,  pbr: true,  heat: true  }
};
const LINKED = ['resScale', 'shadowQuality', 'viewDistance', 'fog', 'aa', 'bloom', 'maxBots'];
export const presetSettings = (name) => Object.fromEntries(LINKED.map(k => [k, PRESET_DATA[name][k]]));

const GrainShader = {
  uniforms: { tDiffuse: { value: null }, amount: { value: 0 }, time: { value: 0 } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform sampler2D tDiffuse;uniform float amount,time;varying vec2 vUv;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+time)*43758.5453);}void main(){vec4 c=texture2D(tDiffuse,vUv);c.rgb+=(h(vUv)-.5)*amount;gl_FragColor=c;}'
};

export class AndroidGraphicsManager {
  constructor(renderer, scene, camera, sun) {
    Object.assign(this, { renderer, scene, camera, sun });
    this.fogColor = new THREE.Color(0x3a2f28);
    this.last = 0; this.dt = 16; this.ema = 16; this.fps = 60; this.hot = 0; this.cool = 0;
    this.onThrottle = null; this.batt = null;
    navigator.getBattery?.().then(b => { this.batt = b; }).catch(() => {});
    addEventListener('resize', () => this.resize());
  }

  applyConfig(s) {
    this.s = s;
    const P = PRESET_DATA[s.preset];
    this.cfg = { pbr: P.pbr, grain: P.grain, heat: P.heat, fpsCap: P.fpsCap,
      resScale: s.resScale, shadowQuality: +s.shadowQuality, viewDistance: +s.viewDistance,
      fog: s.fog, aa: s.aa, bloom: s.bloom };
    this.hot = 0;
    this._apply();
  }

  _apply() {
    const c = this.cfg, r = this.renderer, sun = this.sun;
    r.shadowMap.enabled = c.shadowQuality > 0;
    r.shadowMap.type = c.shadowQuality >= 2048 ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    const q = c.shadowQuality || 512;
    if (sun.shadow.mapSize.x !== q) { sun.shadow.map?.dispose(); sun.shadow.map = null; sun.shadow.mapSize.set(q, q); }
    sun.castShadow = c.shadowQuality > 0;
    this.camera.far = c.viewDistance;
    const fc = this.fogColor, d = c.viewDistance;
    this.scene.fog = c.fog === 'off' ? null : c.fog === 'light' ? new THREE.Fog(fc, d * .4, d) : new THREE.FogExp2(fc, 2.6 / d);
    r.toneMapping = c.pbr ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
    this.setPBR(c.pbr);
    this._build();
    this.resize();
  }

  _build() {
    const c = this.cfg;
    this.composer?.dispose(); this.composer = this.grain = this.fxaa = null;
    if (!(c.bloom > 0 || c.grain > 0 || c.aa)) return;
    const comp = new EffectComposer(this.renderer);
    comp.addPass(new RenderPass(this.scene, this.camera));
    if (c.bloom > 0) comp.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), c.bloom, .6, .85));
    comp.addPass(new OutputPass());
    if (c.grain > 0) { this.grain = new ShaderPass(GrainShader); this.grain.uniforms.amount.value = c.grain; comp.addPass(this.grain); }
    if (c.aa) { this.fxaa = new ShaderPass(FXAAShader); comp.addPass(this.fxaa); }
    this.composer = comp;
  }

  resize() {
    const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio * this.cfg.resScale, 3);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(pr); this.renderer.setSize(w, h, false);
    if (this.composer) {
      this.composer.setPixelRatio(pr); this.composer.setSize(w, h);
      this.fxaa?.uniforms.resolution.value.set(1 / (w * pr), 1 / (h * pr));
    }
  }

  frame(now) {
    const cap = this._cap(), gap = cap ? 1000 / cap : 0;
    if (this.last && now - this.last < gap - 1.5) return false;
    this.dt = this.last ? now - this.last : 16; this.last = now;
    this.ema = this.ema * .95 + this.dt * .05; this.fps = 1000 / this.ema;
    if (this.s.thermalGuard) this._guard(now, cap);
    return true;
  }

  _cap() {
    let cap = this.cfg.fpsCap; const b = this.batt;
    if (this.s.batterySaver > 0 && b && !b.charging && b.level * 100 <= this.s.batterySaver) cap = 30;
    return cap;
  }

  _guard(now, cap) {
    const budget = cap ? 1000 / cap : 1000 / 50;
    this.hot = this.ema > budget * 1.3 ? this.hot + this.dt : Math.max(0, this.hot - this.dt * 2);
    if (this.hot > 3000 && now > this.cool) { this.stepDown(); this.hot = 0; this.cool = now + 6000; }
  }

  stepDown() {
    const c = this.cfg; let m;
    if (c.grain) { c.grain = 0; m = 'film grain off'; }
    else if (c.bloom) { c.bloom = 0; m = 'bloom off'; }
    else if (c.shadowQuality > 1024) { c.shadowQuality /= 2; m = 'shadow resolution reduced'; }
    else if (c.shadowQuality > 0) { c.shadowQuality = 0; m = 'shadows off'; }
    else if (c.resScale > .45) { c.resScale = Math.max(.45, c.resScale - .1); m = 'resolution lowered'; }
    else if (c.viewDistance > 120) { c.viewDistance = Math.max(120, (c.viewDistance * .8) | 0); m = 'view distance reduced'; }
    else return;
    this._apply();
    this.onThrottle?.('Thermal guard: ' + m);
  }

  render(dt) {
    if (this.composer) {
      if (this.grain) this.grain.uniforms.time.value = (performance.now() * .001) % 10;
      this.composer.render(dt / 1000);
    } else this.renderer.render(this.scene, this.camera);
  }

  get heatGlow() { return !!this.cfg?.heat; }
  get maxBots() { return Math.min(this.s.maxBots, PRESET_DATA[this.s.preset].maxBots); }

  _mat(on, p) {
    const m = on ? new THREE.MeshStandardMaterial(p) : new THREE.MeshLambertMaterial({ color: p.color, map: p.map });
    m.userData.params = p; return m;
  }
  makeMaterial(p) { return this._mat(this.cfg ? this.cfg.pbr : true, p); }
  setPBR(on) {
    this.scene.traverse(o => {
      const m = o.isMesh && o.material, p = m?.userData?.params;
      if (!p || on === !!m.isMeshStandardMaterial) return;
      o.material = this._mat(on, p); m.dispose();
    });
  }
}
