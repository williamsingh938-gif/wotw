const T = (tab, key, label, def) => ({ tab, key, label, type: 'toggle', def });
const R = (tab, key, label, def, min, max, step, unit = '') => ({ tab, key, label, type: 'range', def, min, max, step, unit });
const L = (tab, key, label, def, opts) => ({ tab, key, label, type: 'select', def, opts });

export const TABS = [['graphics', 'Graphics'], ['audio', 'Audio'], ['gameplay', 'Gameplay'], ['touch', 'Touch'], ['android', 'Android & HUD']];
export const SCHEMA = [
  L('graphics', 'preset', 'Graphics preset', 'mid', ['potato', 'mid', 'better', 'realistic']),
  R('graphics', 'resScale', 'Resolution scale', .75, .4, 1, .05, 'x'),
  L('graphics', 'shadowQuality', 'Shadow quality', 1024, [0, 512, 1024, 2048, 4096]),
  R('graphics', 'viewDistance', 'View distance', 320, 100, 1500, 10, ' m'),
  L('graphics', 'fog', 'Fog', 'light', ['off', 'light', 'exp']),
  T('graphics', 'aa', 'Anti-aliasing (FXAA)', false),
  R('graphics', 'bloom', 'Bloom', 0, 0, 1, .05),
  T('graphics', 'motionBlur', 'Motion blur', false),
  R('graphics', 'ragdollCap', 'Ragdoll limit', 12, 2, 40, 1),
  R('graphics', 'debrisTime', 'Debris lifetime', 30, 5, 120, 5, ' s'),
  R('audio', 'master', 'Master volume', .8, 0, 1, .05), R('audio', 'sfx', 'SFX volume', .9, 0, 1, .05),
  R('audio', 'hornBass', 'Tripod horn bass', .6, 0, 1, .05), R('audio', 'explosionReverb', 'Explosion reverb', .5, 0, 1, .05),
  R('audio', 'radio', 'Radio and voices', .6, 0, 1, .05), R('audio', 'foley', 'Gun foley', .7, 0, 1, .05),
  R('audio', 'engine', 'Engine volume', .7, 0, 1, .05), R('audio', 'music', 'Ambient and music', .5, 0, 1, .05),
  T('audio', 'limiter', 'Audio limiter', true), T('audio', 'spatial', '3D spatial audio', true),
  L('gameplay', 'botDifficulty', 'Bot difficulty', 'normal', ['easy', 'normal', 'hard', 'brutal']),
  R('gameplay', 'maxBots', 'Active bots', 40, 10, 100, 1),
  T('gameplay', 'friendlyFire', 'Friendly fire', false),
  R('gameplay', 'shieldStrength', 'Tripod shield strength', 1, .25, 2, .05, 'x'),
  R('gameplay', 'dayCycle', 'Time-of-day speed', 1, 0, 5, .25, 'x'),
  L('gameplay', 'weather', 'Weather', 'clear', ['clear', 'rain', 'ash']),
  R('gameplay', 'shockwaveForce', 'Shockwave push force', 1, .25, 2, .05, 'x'),
  T('gameplay', 'limbDamage', 'Limb damage', true),
  R('gameplay', 'hudOpacity', 'HUD transparency', .85, .2, 1, .05),
  L('gameplay', 'hitmarker', 'Hitmarkers', 'cross', ['off', 'dot', 'cross', 'ring']),
  R('touch', 'lookX', 'Look sensitivity X', 1, .2, 3, .05), R('touch', 'lookY', 'Look sensitivity Y', 1, .2, 3, .05),
  R('touch', 'adsSens', 'ADS sensitivity', .6, .2, 1.5, .05), T('touch', 'pitchInvert', 'Aircraft pitch invert', false),
  R('touch', 'vehicleSteer', 'Vehicle steering', 1, .3, 2, .05), R('touch', 'stickSize', 'Joystick size', 140, 80, 220, 5, ' px'),
  R('touch', 'deadzone', 'Joystick deadzone', .1, 0, .4, .02), R('touch', 'btnScale', 'Button layout scale', 1, .7, 1.5, .05, 'x'),
  L('touch', 'crouchMode', 'Crouch', 'toggle', ['toggle', 'hold']), L('touch', 'sprintMode', 'Sprint', 'auto', ['auto', 'toggle', 'hold']),
  R('android', 'fov', 'Field of view', 70, 60, 110, 1, '°'), R('android', 'screenShake', 'Screen shake', .6, 0, 1, .05),
  L('android', 'crosshairStyle', 'Crosshair', 'cross', ['dot', 'cross', 'circle', 'none']),
  R('android', 'crosshairSize', 'Crosshair size', 24, 8, 48, 2, ' px'), T('android', 'subtitles', 'Subtitles', true),
  L('android', 'colorblind', 'Colorblind filter', 'off', ['off', 'protan', 'deutan', 'tritan']),
  T('android', 'fpsCounter', 'FPS counter', false), T('android', 'thermalGuard', 'Thermal guard', true),
  R('android', 'batterySaver', 'Battery saver cap (below)', 20, 0, 50, 5, ' %'), T('android', 'immersive', 'Immersive fullscreen', true)
];

export class Settings {
  constructor() {
    this.v = {}; this.ls = [];
    for (const o of SCHEMA) this.v[o.key] = o.def;
    try { Object.assign(this.v, JSON.parse(localStorage.getItem('wotw.settings') || '{}')); } catch { /* corrupt store: use defaults */ }
  }
  get all() { return this.v; }
  on(fn) { this.ls.push(fn); }
  set(k, val) { this.v[k] = val; this.save(); this.ls.forEach(f => f(k, val, this.v)); }
  setMany(o) { Object.assign(this.v, o); this.save(); this.ls.forEach(f => f('*', null, this.v)); }
  save() { try { localStorage.setItem('wotw.settings', JSON.stringify(this.v)); } catch { /* storage full or blocked */ } }
}

const BTN = [['reload', 'Reload', 0, 0], ['fire', 'Fire', 0, 1], ['jump', 'Jump', 0, 2], ['crouch', 'Crouch', 1, 0], ['ads', 'ADS', 1, 1], ['prone', 'Prone', 1, 2],
  ['interact', 'Use', 2, 0], ['vehicle', 'Vehicle', 2, 1], ['wheel', 'Arms', 2, 2], ['sprint', 'Run', 3, 0]];
const WHEEL = ['Rifle', 'SMG', 'Sidearm', 'Launcher', 'Grenade', 'Gear'];
const FACTIONS = [['survivors', 'Survivors'], ['military', 'Military'], ['tripods', 'Tripods']];
const ZONES = ['Downtown ruins', 'Suburbs', 'FOB Alpha', 'Highway overpass', 'Dense forest', 'Red weed field'];
const h = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };

export class MenuAndHUD {
  constructor(root, settings, hooks = {}) {
    this.root = root; this.s = settings; this.hk = hooks;
    this.input = { mx: 0, my: 0, fire: false, ads: false, jump: false, crouch: false, prone: false, reload: false, interact: false, vehicle: false, sprint: false, slot: 0 };
    this.edge = new Set(); this.lk = { x: 0, y: 0 }; this.tab = 'graphics'; this.fpsT = 0; this.btns = {};
    this.sel = { faction: 'survivors', bots: 30, zone: ZONES[0], loadout: (hooks.loadouts || ['Assault rifle kit', 'Marksman kit', 'Anti-armor kit'])[0] };
    this.loadouts = hooks.loadouts || ['Assault rifle kit', 'Marksman kit', 'Anti-armor kit'];
    this._hud(); this._menu(); this._sheet();
    settings.on(() => { this.applyUi(); if (this.sheet.style.display === 'flex') this._renderTab(); });
    addEventListener('resize', () => this.layout());
    this.applyUi();
  }

  consumeLook() { const l = { dx: this.lk.x, dy: this.lk.y }; this.lk.x = this.lk.y = 0; return l; }
  takePress(n) { return this.edge.delete(n); }
  toast(msg, ms = 2600) { const t = this.toastEl; t.textContent = msg; t.style.display = 'block'; clearTimeout(this._tt); this._tt = setTimeout(() => { t.style.display = 'none'; }, ms); }
  updateFps(fps) { const n = performance.now(); if (n - this.fpsT > 500 && this.s.all.fpsCounter) { this.fpsT = n; this.fpsEl.textContent = Math.round(fps) + ' fps'; } }
  showMenu(on) { this.menu.style.display = on ? 'flex' : 'none'; }
  showHud(on) { this.hud.style.display = on ? 'block' : 'none'; }

  _hud() {
    const hud = this.hud = h('div', 'hud'), zl = h('div', 'zone'), zr = h('div', 'zone');
    zl.id = 'zl'; zr.id = 'zr';
    const ring = this.ring = h('div', 'stick'), knob = h('div', 'knob'); ring.append(knob);
    let sid = null, o = null, lid = null, lp = null;
    const reset = () => { this.input.mx = this.input.my = 0; ring.style.display = 'none'; sid = null; };
    zl.addEventListener('pointerdown', e => {
      if (sid !== null) return; sid = e.pointerId; zl.setPointerCapture(sid); o = { x: e.clientX, y: e.clientY };
      const S = this.s.all.stickSize; Object.assign(ring.style, { display: 'block', width: S + 'px', height: S + 'px', left: o.x + 'px', top: o.y + 'px' });
      knob.style.transform = 'translate(-50%,-50%)';
    });
    zl.addEventListener('pointermove', e => {
      if (e.pointerId !== sid) return;
      const R = this.s.all.stickSize / 2, dx = e.clientX - o.x, dy = e.clientY - o.y, d = Math.hypot(dx, dy) || 1, k = Math.min(d, R) / R, dz = this.s.all.deadzone;
      const m = k < dz ? 0 : (k - dz) / (1 - dz);
      this.input.mx = dx / d * m; this.input.my = dy / d * m;
      knob.style.transform = `translate(calc(-50% + ${dx / d * k * R}px),calc(-50% + ${dy / d * k * R}px))`;
    });
    for (const ev of ['pointerup', 'pointercancel']) zl.addEventListener(ev, e => { if (e.pointerId === sid) reset(); });
    zr.addEventListener('pointerdown', e => { if (lid !== null) return; lid = e.pointerId; zr.setPointerCapture(lid); lp = { x: e.clientX, y: e.clientY }; });
    zr.addEventListener('pointermove', e => { if (e.pointerId !== lid) return; this.lk.x += e.clientX - lp.x; this.lk.y += e.clientY - lp.y; lp = { x: e.clientX, y: e.clientY }; });
    for (const ev of ['pointerup', 'pointercancel']) zr.addEventListener(ev, e => { if (e.pointerId === lid) lid = null; });
    hud.append(zl, zr, ring);

    for (const [id, label] of BTN) {
      const b = h('button', 'btn', label); this.btns[id] = b;
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.setPointerCapture(e.pointerId); this._press(id, true); });
      for (const ev of ['pointerup', 'pointercancel']) b.addEventListener(ev, e => { e.stopPropagation(); this._press(id, false); });
      hud.append(b);
    }
    this.xh = h('div', 'xh'); this.fpsEl = h('div', 'fps'); this.toastEl = h('div', 'toast');
    const gear = h('button', 'btn gear', '⚙'); gear.style.fontSize = '22px';
    gear.addEventListener('pointerdown', e => { e.stopPropagation(); this.openSettings(true); });
    const wheel = this.wheel = h('div', 'wheel');
    WHEEL.forEach((n, i) => { const b = h('button', i === 0 ? 'on' : '', n); b.addEventListener('pointerdown', e => { e.stopPropagation(); this.input.slot = i; this.edge.add('slot'); [...wheel.children].forEach((c, j) => c.classList.toggle('on', j === i)); wheel.style.display = 'none'; }); wheel.append(b); });
    hud.append(this.xh, this.fpsEl, gear, wheel);
    this.root.append(hud, this.toastEl);
  }

  _press(id, down) {
    const s = this.s.all, i = this.input;
    if (id === 'wheel') { if (down) this.wheel.style.display = this.wheel.style.display === 'grid' ? 'none' : 'grid'; return; }
    const toggle = id === 'prone' || (id === 'crouch' && s.crouchMode === 'toggle') || (id === 'sprint' && s.sprintMode === 'toggle');
    if (toggle) { if (down) i[id] = !i[id]; } else i[id] = down;
    if (down) this.edge.add(id);
    this.btns[id].classList.toggle('on', !!i[id]);
  }

  layout() {
    const a = this.s.all, s = 64 * a.btnScale, gap = 10, lift = innerHeight > innerWidth ? 90 : 0;
    for (const [id, , c, r] of BTN) {
      const st = this.btns[id].style;
      st.right = `calc(env(safe-area-inset-right) + ${16 + c * (s + gap)}px)`;
      st.bottom = `calc(env(safe-area-inset-bottom) + ${16 + lift + r * (s + gap)}px)`;
    }
    this.btns.sprint.style.display = a.sprintMode === 'auto' ? 'none' : 'block';
  }

  applyUi() {
    const a = this.s.all, st = this.root.style;
    st.setProperty('--bs', a.btnScale); st.setProperty('--hudo', a.hudOpacity);
    this.xh.className = 'xh ' + a.crosshairStyle; this.xh.style.width = this.xh.style.height = a.crosshairSize + 'px';
    this.fpsEl.style.display = a.fpsCounter ? 'block' : 'none';
    document.getElementById('gl').style.filter = a.colorblind === 'off' ? '' : `url(#cb-${a.colorblind})`;
    this.layout(); this.hk.onImmersive?.(a.immersive);
  }

  _menu() {
    const m = this.menu = h('div'); m.id = 'menu';
    const left = h('div', 'panel'), right = h('div', 'panel');
    left.append(h('h1', '', 'War of the Worlds'), h('p', '', 'Pick a side. The Tripods are already walking.'));
    const seg = h('div', 'seg');
    FACTIONS.forEach(([id, name], i) => { const b = h('button', i === 0 ? 'on' : '', name); b.addEventListener('click', () => { this.sel.faction = id; [...seg.children].forEach(c => c.classList.toggle('on', c === b)); }); seg.append(b); });
    left.append(seg);
    const row = (label, ctl) => { const r = h('div', 'row'); r.append(h('span', '', label), ctl); return r; };
    const bots = h('input'); Object.assign(bots, { type: 'range', min: 10, max: 100, step: 1, value: this.sel.bots });
    const bv = h('span', '', this.sel.bots); bots.addEventListener('input', () => { this.sel.bots = +bots.value; bv.textContent = bots.value; });
    const br = row('Bots', bots); br.append(bv);
    const sel = (opts, key) => { const s = h('select'); opts.forEach(o => s.append(new Option(o, o))); s.addEventListener('change', () => { this.sel[key] = s.value; }); return s; };
    right.append(br, row('Spawn zone', sel(ZONES, 'zone')), row('Loadout', sel(this.loadouts, 'loadout')));
    const play = h('button', 'go', 'Deploy'); play.addEventListener('click', () => this.hk.onPlay?.({ ...this.sel }));
    const set = h('button', 'ghost', 'Settings'); set.addEventListener('click', () => this.openSettings(true));
    right.append(play, set); m.append(left, right); this.root.append(m);
  }

  _sheet() {
    const s = this.sheet = h('div'); s.id = 'sheet';
    this.tabsEl = h('div'); this.tabsEl.id = 'tabs'; this.list = h('div', 'scroll'); this.list.id = 'list';
    const close = h('button', 'go', 'Done'); close.style.margin = '10px 16px'; close.addEventListener('click', () => this.openSettings(false));
    s.append(this.tabsEl, this.list, close); this.root.append(s);
  }
  openSettings(on) { this.sheet.style.display = on ? 'flex' : 'none'; if (on) this._renderTab(); this.hk.onSheet?.(on); }
  _renderTab() {
    this.tabsEl.replaceChildren(...TABS.map(([id, name]) => { const b = h('button', id === this.tab ? 'on' : '', name); b.addEventListener('click', () => { this.tab = id; this._renderTab(); }); return b; }));
    this.list.replaceChildren(...SCHEMA.filter(o => o.tab === this.tab).map(o => this._control(o)));
  }
  _control(o) {
    const r = h('div', 'row'), v = this.s.all[o.key]; r.append(h('span', '', o.label));
    if (o.type === 'toggle') {
      const b = h('button', 'tog' + (v ? ' on' : ''), v ? 'On' : 'Off');
      b.addEventListener('click', () => this.s.set(o.key, !this.s.all[o.key])); r.append(b);
    } else if (o.type === 'select') {
      const sl = h('select'); o.opts.forEach(x => sl.append(new Option(String(x), x))); sl.value = v;
      sl.addEventListener('change', () => this.s.set(o.key, typeof o.def === 'number' ? Number(sl.value) : sl.value)); r.append(sl);
    } else {
      const i = h('input'); Object.assign(i, { type: 'range', min: o.min, max: o.max, step: o.step, value: v });
      const out = h('span', '', v + o.unit); out.style.minWidth = '64px'; out.style.textAlign = 'right';
      i.addEventListener('input', () => { out.textContent = i.value + o.unit; });
      i.addEventListener('change', () => this.s.set(o.key, Number(i.value))); r.append(i, out);
    }
    return r;
  }
}
