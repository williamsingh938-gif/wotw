import * as THREE from 'three';

const PI = Math.PI, BODY_H = .9, HIP_H = .95;
const J = ['hips', 'spine', 'head', 'shL', 'elL', 'shR', 'elR', 'hipL', 'kneeL', 'hipR', 'kneeR'];

function buildRig() {
  const skin = new THREE.MeshStandardMaterial({ color: 0xc69c7c, roughness: .65 });
  const cloth = new THREE.MeshStandardMaterial({ color: 0x4a5238, roughness: .9 });
  const boot = new THREE.MeshStandardMaterial({ color: 0x1c1814, roughness: .8 });
  const root = new THREE.Group(), feet = new THREE.Group(); feet.position.y = -BODY_H; root.add(feet);
  const j = {};
  const node = (n, p, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); j[n] = g; return g; };
  const cap = (len, r, mat, y, parent) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 8, 20), mat); m.position.y = y; m.castShadow = true; parent.add(m); return m; };
  const hips = node('hips', feet, 0, HIP_H, 0), spine = node('spine', hips, 0, .1, 0);
  cap(.12, .17, cloth, 0, hips); cap(.42, .18, cloth, .3, spine);
  const head = node('head', spine, 0, .68, 0);
  const hm = new THREE.Mesh(new THREE.SphereGeometry(.11, 24, 18), skin); hm.position.y = .08; hm.castShadow = true; head.add(hm);
  for (const [s, x] of [['L', -1], ['R', 1]]) {
    const sh = node('sh' + s, spine, x * .23, .5, 0), el = node('el' + s, sh, 0, -.28, 0);
    cap(.22, .055, cloth, -.14, sh); cap(.2, .045, skin, -.14, el);
    const hp = node('hip' + s, hips, x * .1, 0, 0), kn = node('knee' + s, hp, 0, -.44, 0);
    cap(.34, .08, cloth, -.22, hp); cap(.34, .065, boot, -.22, kn);
  }
  return { root, j };
}

const A = {}; const a = (n, d) => { A[n] = d; };
const CB = { spine: [.08], shR: [-1.1, 0, .15], elR: [-1.25], shL: [-1, 0, -.25], elL: [-1.35], hipL: [-.08], hipR: [-.08], kneeL: [.15], kneeR: [.15] };
const CR = { spine: [.35], hipL: [-1.2], kneeL: [1.45], hipR: [-1.2], kneeR: [1.45], y: -.42 };
const PR = { hips: [1.45], y: -.82, shL: [-2.6], shR: [-2.6], hipL: [.1], hipR: [.1] };
const LEGS = (amp, f, kb) => ({ hipL: [0, amp, f], hipR: [0, amp, f, PI], kneeL: [0, kb, f, 1.2], kneeR: [0, kb, f, 1.2 + PI] });
a('idle', { o: { spine: [0, .02, 1.3], shL: [0, .03, 1.3], shR: [0, .03, 1.3, 1] } });
a('combat_idle', { p: CB, o: { spine: [0, .015, 1.5] } });
a('crouch_idle', { p: CR, o: { spine: [0, .02, 1.5] } });
a('prone_idle', { p: PR, o: { spine: [0, .02, 1.2] } });
a('walk', { p: { spine: [.05], kneeL: [.35], kneeR: [.35] }, o: { ...LEGS(.55, 6, .35), shL: [0, .4, 6, PI], shR: [0, .4, 6] } });
a('sprint', { p: { spine: [.3], elL: [-1.5], elR: [-1.5], kneeL: [.6], kneeR: [.6] }, o: { ...LEGS(.95, 11, .5), shL: [0, .8, 11, PI], shR: [0, .8, 11] } });
a('crouch_walk', { p: CR, o: { hipL: [0, .3, 5], hipR: [0, .3, 5, PI], spine: [0, .03, 5] } });
a('prone_crawl', { p: PR, o: { shL: [0, .5, 4], shR: [0, .5, 4, PI], hipL: [0, .35, 4, PI], hipR: [0, .35, 4] } });
a('strafe_left', { p: { ...CB, hips: [0, .6, 0] }, o: { hipL: [0, .4, 6], hipR: [0, .4, 6, PI] } });
a('strafe_right', { p: { ...CB, hips: [0, -.6, 0] }, o: { hipL: [0, .4, 6], hipR: [0, .4, 6, PI] } });
a('jump', { p: { hipL: [-.9], kneeL: [1.1], hipR: [-.3], kneeR: [.4], shL: [-2.5], shR: [-2.5], y: .1 } });
a('fall', { p: { hipL: [-.3, 0, -.2], hipR: [-.1, 0, .2], kneeL: [.5], shL: [-1.2, 0, -.9], shR: [-1.2, 0, .9] }, o: { shL: [2, .15, 8] } });
a('land_roll', { p: { ...CR, spine: [.6] }, spin: [0, 2 * PI], dur: .7 });
a('vault', { p: { hipL: [-1.5], kneeL: [1.2], hipR: [-.4], kneeR: [.5], shL: [-1.9], shR: [-1.9], spine: [.4], y: .15 } });
a('climb', { p: { shL: [-2.6], shR: [-2.6], spine: [.1], kneeL: [.7], kneeR: [.7] }, o: { shL: [0, .4, 5], shR: [0, .4, 5, PI], hipL: [0, .7, 5, PI], hipR: [0, .7, 5], kneeL: [0, .5, 5, PI], kneeR: [0, .5, 5] } });
a('slide', { p: { y: -.6, hips: [-.9], hipL: [-1.3], kneeL: [.2], hipR: [-.4], kneeR: [1.4], spine: [.3], shL: [-.8], shR: [-1.2], elR: [-1.2] } });
a('lean_left', { p: { ...CB, spine: [.08, 0, .38] } });
a('lean_right', { p: { ...CB, spine: [.08, 0, -.38] } });
a('blind_fire', { p: { ...CR, shR: [-2.7], elR: [-.3], shL: [-2.3] }, o: { shR: [0, .06, 18] } });
a('sprint_skid', { p: { hips: [-.35], hipL: [-1.1], kneeL: [.4], hipR: [-.5], kneeR: [.9], spine: [.2], shL: [-.6, 0, -.6], shR: [-.6, 0, .6] } });
a('hip_fire', { p: CB, o: { shR: [0, .07, 16], shL: [0, .05, 16], spine: [0, .02, 16] } });
a('ads_aim', { p: { spine: [.05], shR: [-1.5, 0, .05], elR: [-.2], shL: [-1.45, 0, -.2], elL: [-.5], head: [.05], hipL: [-.1], hipR: [-.05], kneeL: [.1], kneeR: [.1] }, o: { shR: [0, .01, 1.3] } });
a('reload_tactical', { p: { ...CB, shL: [-.8, 0, -.3] }, o: { shL: [0, .5, 5], elL: [0, .4, 5, 1] } });
a('reload_empty', { p: { ...CB, shL: [-.8, 0, -.3], shR: [-1.3, 0, .3] }, o: { shL: [0, .5, 4], shR: [0, .25, 8] } });
a('draw_weapon', { p: CB, o: { shR: [0, .5, 3] } });
a('holster_weapon', { p: { shR: [-.3, 0, .3], elR: [-.5], spine: [.05] }, o: { shR: [0, .25, 3] } });
a('melee_strike', { p: { ...CB, spine: [.25] }, o: { shR: [0, .7, 9], spine: [1, .3, 9] } });
a('grenade_high', { p: { spine: [-.2], shR: [-2.8], elR: [-.4], shL: [-1.2, 0, -.4], hipL: [-.3] }, o: { shR: [0, .6, 7], spine: [0, .2, 7] } });
a('grenade_low', { p: { spine: [.35], shR: [.7], elR: [-.2], hipL: [-.5], kneeL: [.6], shL: [-.5] }, o: { shR: [0, .5, 6] } });
a('fire_mode', { p: CB, o: { elL: [0, .15, 10], shL: [0, .06, 10] } });
a('blast_brace', { p: { spine: [.4], shL: [-1.9, 0, -.3], shR: [-1.9, 0, .3], elL: [-2.2], elR: [-2.2], hipL: [-.3], kneeL: [.6], kneeR: [.6] } });
a('blast_launch', { p: { spine: [-.35], shL: [-.4, 0, -1.4], shR: [-.4, 0, 1.4], head: [-.3], hipL: [-.2], hipR: [.2], kneeL: [.4] } });
a('blast_airborne', { p: { spine: [-.1], kneeL: [.6], kneeR: [.6] }, o: { shL: [0, 1, 9], shR: [0, 1, 9, 2], hipL: [0, .7, 8], hipR: [0, .7, 8, PI], kneeL: [0, .4, 8], kneeR: [0, .4, 8, 2] } });
a('blast_impact', { p: { spine: [.7], shL: [-.5], shR: [-.5], hipL: [-.8], kneeL: [1], hipR: [-.5], kneeR: [1], head: [-.3] } });
a('tumble_roll', { p: { spine: [.9], hipL: [-1.4], kneeL: [1.6], hipR: [-1.4], kneeR: [1.6], shL: [-1.3], shR: [-1.3], elL: [-1.6], elR: [-1.6], head: [.3] } });
a('prone_dazed', { p: { ...PR, head: [-.5] }, o: { head: [1, .2, 2], spine: [0, .03, 3] } });
a('getup_push_hands', { p: { hips: [1.2], y: -.55, shL: [-1, 0, -.3], shR: [-1, 0, .3], elL: [-.2], elR: [-.2], hipL: [-1.1], kneeL: [1.5], hipR: [-.9], kneeR: [1.4], head: [-.5] }, o: { shL: [0, .04, 6] } });
a('getup_to_knees', { p: { y: -.55, spine: [.45], hipL: [-1.5], kneeL: [1.55], hipR: [-.2], kneeR: [1.7], shL: [-.6], shR: [-.6], elL: [-.4], elR: [-.4] }, o: { spine: [0, .03, 3] } });
a('getup_to_stand', { p: { ...CR, spine: [.55], shL: [-.4], shR: [-.4] } });
a('dust_off', { p: { spine: [.25], shL: [-.8], shR: [-.8], elL: [-1.4], elR: [-1.4], head: [.2] }, o: { shL: [0, .35, 14], shR: [0, .35, 14, PI], spine: [0, .02, 4] } });
a('flinch', { p: { spine: [.35], head: [-.25], shL: [-.9, 0, -.4], shR: [-.9, 0, .4], hipL: [-.2], kneeL: [.3], kneeR: [.3] }, o: { spine: [0, .06, 20] } });
a('limb_stagger', { p: { ...CB, hips: [0, 0, .2], spine: [.15, 0, -.2] }, o: { hipL: [0, .35, 5], hipR: [0, .2, 5, PI] } });
a('limp', { p: { spine: [.2, 0, .15], kneeL: [.4], kneeR: [.2], shR: [-.3], elR: [-.8] }, o: { hipL: [0, .35, 4.5], hipR: [0, .5, 4.5, PI], kneeL: [0, .25, 4.5, 1.2], y: [0, .03, 9] } });
a('revive_ally', { p: { ...CR, spine: [.6], shL: [-1.3], shR: [-1.3], elL: [-.2], elR: [-.2], hipR: [-.3], kneeR: [1.6], hipL: [-1.5], kneeL: [1.5] }, o: { spine: [0, .08, 6], shL: [0, .1, 6], shR: [0, .1, 6] } });
a('bandage_self', { p: { ...CR, spine: [.25], shL: [-1], elL: [-1.2], shR: [-.9], elR: [-1.4] }, o: { shR: [0, .25, 5] } });
a('enter_vehicle', { p: { ...CR, spine: [.3], y: -.2, shR: [-1.3], elR: [-.8] }, o: { y: [0, .08, 4] } });
a('exit_vehicle', { p: { spine: [.2], shL: [-.5], hipL: [-.6], kneeL: [.8] }, o: { spine: [0, .1, 4] } });
a('parachute_glide', { p: { shL: [-2.7, 0, -.3], shR: [-2.7, 0, .3], hipL: [-.15], hipR: [.1], kneeL: [.3], kneeR: [.3], spine: [-.05] }, o: { hips: [2, .05, 1.4] } });
a('tripod_cower', { p: { ...CR, spine: [.8], shL: [-2.4, 0, -.3], shR: [-2.4, 0, .3], elL: [-2], elR: [-2], head: [.4] }, o: { spine: [0, .04, 12] } });
a('ragdoll_death', { p: { spine: [.2, 0, .2], head: [.3, 0, .4], shL: [.2, 0, -.5], shR: [.4, 0, .6], hipL: [-.3], hipR: [.2], kneeL: [.3], kneeR: [.5] } });
export const ANIM_NAMES = Object.keys(A);
console.assert(ANIM_NAMES.length === 50, 'expected 50 animations, got', ANIM_NAMES.length);

function sample(d, t, prog) {
  const out = {}; let y = 0;
  for (const k of J) out[k] = [0, 0, 0];
  for (const k in d.p || {}) { if (k === 'y') y = d.p.y; else { const v = d.p[k]; out[k] = [v[0] || 0, v[1] || 0, v[2] || 0]; } }
  for (const k in d.o || {}) { const [ax, amp, f, ph = 0] = d.o[k]; const s = amp * Math.sin(t * f + ph); if (k === 'y') y += s; else out[k][ax] += s; }
  if (d.spin) out.hips[d.spin[0]] += d.spin[1] * prog;
  return { out, y };
}

const BLAST_RADIUS = 18, MAX_PUSH = 9, UP_BASE = 3;
const RECOVER = [['prone_dazed', .9], ['getup_push_hands', .8], ['getup_to_knees', .7], ['getup_to_stand', .7], ['dust_off', .9]];

export class HumanoidAnimator {
  constructor() {
    const r = buildRig(); this.root = r.root; this.j = r.j;
    this.pose = {}; for (const k of J) this.pose[k] = [0, 0, 0];
    this.yOff = 0; this.anim = 'idle'; this.t = 0; this.mode = 'free'; this.timer = 0; this.ri = 0; this.tt = 0;
    this.action = null; this.yaw = 0; this.body = null; this.groundY = () => 0;
    this.intent = { speed: 0, stance: 'stand', aiming: false, firing: false, grounded: true, vy: 0, strafe: 0, combat: false };
  }
  attach(body, groundY) { this.body = body; if (groundY) this.groundY = groundY; }
  get canControl() { return this.mode === 'free'; }
  get recovering() { return this.mode !== 'free'; }
  setIntent(i) { Object.assign(this.intent, i); if (i.yaw !== undefined) this.yaw = i.yaw; }
  triggerAction(name, dur) { if (this.mode === 'free' && A[name]) this.action = { name, dur, t: 0 }; }
  grounded() { const p = this.body.translation(); return p.y - this.groundY(p.x, p.z) <= BODY_H + .12 && this.body.linvel().y <= .5; }

  onBlast(origin, strength = 14, mult = 1) {
    if (!this.body || this.mode === 'dead') return false;
    const p = this.body.translation(), dx = p.x - origin.x, dz = p.z - origin.z, d = Math.hypot(dx, dz) || .001;
    const fall = 1 - d / BLAST_RADIUS; if (fall <= 0) return false;
    const k = Math.min(fall * strength * mult, MAX_PUSH);
    this.action = null;
    this.body.setEnabledRotations(true, true, true, true);
    this.body.setAngularDamping(1.6); this.body.setLinearDamping(.35);
    this.body.setLinvel({ x: dx / d * k, y: UP_BASE + k * .4, z: dz / d * k }, true);
    this.body.setAngvel({ x: (Math.random() - .5) * 9, y: (Math.random() - .5) * 4, z: (Math.random() - .5) * 9 }, true);
    this.mode = 'launch'; this.setAnim('blast_launch'); return true;
  }

  die() {
    if (!this.body) return;
    this.mode = 'dead'; this.body.setEnabledRotations(true, true, true, true); this.body.setAngularDamping(1.2); this.setAnim('ragdoll_death');
  }

  setAnim(n) { if (n !== this.anim) { this.anim = n; this.t = 0; } }

  _locomotion() {
    const i = this.intent, mv = i.speed > .15;
    if (!i.grounded) return i.vy > 1 ? 'jump' : 'fall';
    if (i.stance === 'prone') return mv ? 'prone_crawl' : 'prone_idle';
    if (i.stance === 'crouch') return mv ? 'crouch_walk' : 'crouch_idle';
    if (i.firing) return i.aiming ? 'ads_aim' : 'hip_fire';
    if (mv) return i.strafe < 0 ? 'strafe_left' : i.strafe > 0 ? 'strafe_right' : i.speed > 5 ? 'sprint' : 'walk';
    return i.aiming ? 'ads_aim' : i.combat ? 'combat_idle' : 'idle';
  }

  _stepMode(dt) {
    const b = this.body; if (!b) return;
    if (this.mode === 'launch') { if (this.t > .25) { this.mode = 'air'; this.setAnim('blast_airborne'); } }
    else if (this.mode === 'air') { if (this.grounded()) { this.mode = 'tumble'; this.tt = 0; this.setAnim('blast_impact'); } }
    else if (this.mode === 'tumble') {
      this.tt += dt; if (this.anim === 'blast_impact' && this.t > .18) this.setAnim('tumble_roll');
      const v = b.linvel(); if ((this.tt > .5 && Math.hypot(v.x, v.z) < 1.2) || this.tt > 2.2) this._startRecover();
    } else if (this.mode === 'recover') {
      this.timer -= dt;
      if (this.timer <= 0) {
        if (++this.ri >= RECOVER.length) { this.mode = 'free'; this.anim = 'idle'; this.t = 0; }
        else { this.setAnim(RECOVER[this.ri][0]); this.timer = RECOVER[this.ri][1]; }
      }
    }
  }

  _startRecover() {
    const b = this.body, h = this.yaw / 2;
    b.setRotation({ x: 0, y: Math.sin(h), z: 0, w: Math.cos(h) }, true);
    b.setAngvel({ x: 0, y: 0, z: 0 }, true); b.setLinvel({ x: 0, y: 0, z: 0 }, true);
    b.setEnabledRotations(false, false, false, true); b.setAngularDamping(0); b.setLinearDamping(.2);
    this.mode = 'recover'; this.ri = 0; this.setAnim(RECOVER[0][0]); this.timer = RECOVER[0][1];
  }

  update(dt) {
    this.t += dt;
    let prog = 0;
    if (this.mode === 'free') {
      let n;
      if (this.action) { this.action.t += dt; n = this.action.name; prog = Math.min(this.action.t / this.action.dur, 1); if (this.action.t >= this.action.dur) this.action = null; }
      else n = this._locomotion();
      this.setAnim(n);
    } else { this._stepMode(dt); if (this.mode === 'recover') prog = 1 - this.timer / RECOVER[this.ri][1]; }
    const d = A[this.anim], { out, y } = sample(d, this.t, d.dur ? Math.min(this.t / d.dur, 1) : prog);
    const k = 1 - Math.exp(-dt * (this.mode === 'free' ? 12 : 18));
    for (const n of J) {
      const c = this.pose[n], g = out[n];
      for (let i = 0; i < 3; i++) c[i] += (g[i] - c[i]) * k;
      this.j[n].rotation.set(c[0], c[1], c[2]);
    }
    this.yOff += (y - this.yOff) * k; this.j.hips.position.y = HIP_H + this.yOff;
    if (this.body) {
      const p = this.body.translation(); this.root.position.set(p.x, p.y, p.z);
      if (this.mode === 'launch' || this.mode === 'air' || this.mode === 'tumble' || this.mode === 'dead') { const q = this.body.rotation(); this.root.quaternion.set(q.x, q.y, q.z, q.w); }
      else this.root.rotation.set(0, this.yaw, 0);
    }
  }
}
