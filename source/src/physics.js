// ============================================================================
// the bike: a rigid body on two sprung wheels, stepped at 240 Hz. No allocations.
// Axes: x right, y up, z forward (at yaw 0). yaw+ turns right, pitch+ lifts the nose, lean+ tips to the right.
// ============================================================================
const BK = {
  m: 195, Ip: 62, Iy: 46,          // mass (bike + rider), pitch and yaw inertia
  a: 0.72, b: 0.76,                // CoM to front / rear axle along the bike
  L: 0.40, travel: 0.30,           // CoM to axle (suspension fully out), suspension travel
  Rf: 0.35, Rr: 0.33,              // wheel radii
  k: 11500, k2: 90000, c: 850,    // spring, bottom-out spring, damper
  Fmax: 1500, P: 27000,            // peak drive force (N) and power (W)
  rocket: 2000, ram: 30, rocketMax: 4000, burn: 3, recharge: 15, // booster: thrust at rest (N), extra per m/s of airspeed, ceiling, seconds of burn in a full tank, seconds to refill it on the ground (three times as long in the air)
  gmax: 2.7, hard: 26, softK: 1,   // what the upgrades change: g the wing tips take before folding, landing speed the bike survives (m/s), how much loose sand slows it
  reb: 3.4,                        // the dampers resist coming back out this much harder than going in, so a landing stays down
  wingS: 5.5,                      // wing area (m2) when the wings are out
  mu: 0.95, muLat: 0.85, cLat: 2100, crr: 0.055, drag: 0.36, brake: 1100,
};
// state
const B = {
  x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: PI / 2, pitch: 0, q: 0, r: 0,
  lean: 0, steer: 0, cF: 0, cR: 0, spinF: 0, spinR: 0, wR: 0,
  gF: 0, gR: 0, slip: 0, speed: 0, vlong: 0, air: 0, crash: 0, land: 0, thr: 0, cut: 0, hard: 0, wing: 0, wingOn: 0, alpha: 0, fuel: 1, bst: 0, armed: 1, wp: 0, wr: 0, trim: 0, wdep: 0, tk: 0, sf: 0,
  ps: 0, pre: 0, soft: 0, stl: 0, ovl: 0, folded: 0, fold: 0, ft: 0, turb: 0, ge: 0, // power slide, jump preload, softness of the sand under the wheels, stall (signed: which wing dropped), overload timer, wing tips folded (flag, eased, recovery timer), rough air, ground effect
  ct: 0, lift: 0, flap: 0, flapOn: 0, // time since the crash began, rising air under the wings (m/s), lower wings out 0..1 and asked for
  lq: 0, lrel: 0, bury: 0, hi: 0, pl: 0, eh: 0, ab: 0, sb: 0, sv: 0, // (pl: throttle let go once while gliding, so it is now the elevator; eh: how long the elevator has been held; ab: air brake)
  // how the last landing went (0 none, 1 heavy, 2 clean, 3 perfect), nose above the slope when it touched (rad), how deep the wheels are buried, how far into the rough high air
  roll: 0, rd: 0, rolls: 0, lrot: 0, loops: 0, sp: 0, spins: 0, sm: 0, // tricks: barrel roll angle and direction, rolls done, pitch turned through on the wings, loops done, spin left to turn, spins done, superman 0..1
  jet: 0, jetOn: 0, // jet form: asked for, and how far the fuselage has closed and the plane wings have run out (0 to 1)
  zR: 0, zF: 0, sink: 0, sw: 0, // how deep each tyre has sunk into the sand (m), the deeper of the two, how far the wings are swept back by hand (0 to 0.72)
  lk: 0, lkT: 9, ls: 0, lks: 0, // the rider's heave on the bars: torque still to come, time since the last one, where his weight was, which way the last one went
  wy: 0, yh: 0, rot: 0, flips: 0, free: 0, imp: 0, bog: 0, // rudder, heading hold, pitch turned through this airtime, flips landed, flip armed, impact speed, landing bog
};
// input: throttle 0..1, brake 0..1, steer -1..1
const IN = { thr: 0, brk: 0, steer: 0, boost: 0, yaw: 0, lean: 0, tuck: 0, trick: 0, grab: 0, sweep: 0 }; // sweep: how far the wings are swept back by hand, 0 spread to 1 swept; // trick: a double tap left or right (-1, 1), taken once; grab: both fin keys held // tuck: wings pulled in for a dive (F held); // lean: rider's weight, +1 forward, -1 back

function resetBike(x, z, yaw) {
  B.x = x; B.z = z; B.y = heightAt(x, z) + BK.L + BK.Rr + 0.05; B.vx = B.vy = B.vz = 0; B.yaw = yaw; B.pitch = 0; B.q = B.r = 0;
  B.lean = B.steer = 0; B.cF = B.cR = 0; B.wR = 0; B.crash = 0; B.air = 0; B.land = 0; B.cut = 0; B.hard = 0; B.wing = 0; B.wingOn = 0; B.fuel = 1; B.bst = 0; B.armed = 1; B.wp = 0; B.wr = 0; B.wdep = 0; B.tk = 0; B.sf = 0;
  B.ct = 0; B.lift = 0; B.flap = 0; B.flapOn = 0; B.ps = 0; B.pre = 0; B.soft = 0; B.stl = 0; B.ovl = 0; B.folded = 0; B.fold = 0; B.ft = 0; B.turb = 0; B.ge = 0;
  B.wy = 0; B.yh = 0; B.rot = 0; B.flips = 0; B.free = 0; B.imp = 0; B.bog = 0; B.lq = 0; B.lrel = 0; B.bury = 0; B.hi = 0; B.pl = 0; B.eh = 0; B.ab = 0; B.sb = 0; B.sv = 0;
  B.roll = 0; B.rd = 0; B.rolls = 0; B.lrot = 0; B.loops = 0; B.sp = 0; B.spins = 0; B.sm = 0; IN.trick = 0;
  B.lk = 0; B.lkT = 9; B.ls = 0; B.lks = 0; B.zR = 0; B.zF = 0; B.sink = 0; B.sw = 0; B.jet = 0; B.jetOn = 0;
}

// ---- the air itself. A steady wind blows toward +x: it is pushed up the windward faces of the dunes (ridge lift) and
// tumbles down behind them (sink). By day the sun heats the sand and columns of warm air rise from it (thermals):
// one in about half of the 256 m squares of the field, 70 to 120 m in radius (wide enough to circle in), leaning downwind as they climb, topping out
// about 600 m up. Only the wings feel any of this.
const THN = 8, THC = TILE / THN, THERM = new Float32Array(THN * THN * 4), WIND = 13; // per square: x, z, radius, strength in m/s (0 = none)
{
  let s = 977 + WS; const r = () => { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  for (let i = 0; i < THN * THN; i++) { const on = r() < 0.7; THERM[i * 4] = ((i % THN) + 0.2 + 0.6 * r()) * THC; THERM[i * 4 + 1] = (floor(i / THN) + 0.2 + 0.6 * r()) * THC; THERM[i * 4 + 2] = 90 + 60 * r(); THERM[i * 4 + 3] = on ? 5 + 4 * r() : 0; }
}
let STILL = 0; // the simulations set this for still air, so their numbers are about the bike and not the weather
let _hag = 0, _gst = 0, _turb = 0, _T = 0, _hi = 0; // height above the ground, sideways gust, how rough the air is, the clock the gusts run on
function airUp(x, y, z) {
  const hag = max(y - heightAt(x, z), 0); _hag = hag; _gst = 0; _turb = 0; _hi = 0;
  if (STILL) return 0;
  const rl = clamp(1.25 * WIND * (heightAt(x + 40, z) - heightAt(x - 40, z)) / 80, -3, 9) * exp(-hag / 110);
  let w = rl, edge = 0;
  const day = sstep(0.05, 0.5, SUN[1]);
  if (day > 0) {
    const ci = floor(x / THC), cj = floor(z / THC), top = sstep(2, 20, hag) * (1 - sstep(500, 700, hag)) * day;
    for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) {
      const k = ((i & 7) + (j & 7) * THN) * 4, S = THERM[k + 3]; if (!S) continue;
      const dx = x - THERM[k] - (i - (i & 7)) * THC - hag * 0.12, dz = z - THERM[k + 1] - (j - (j & 7)) * THC, d2 = (dx * dx + dz * dz) / (THERM[k + 2] * THERM[k + 2]);
      if (d2 < 6) { const e = S * exp(-d2) * top; w += e; edge += e * d2; } // (the edge of a thermal, where rising air shears against still air, is the rough part)
    }
  }
  // gusts: the air is never quite steady, and it is rough in the tumbling air behind a crest and at the edge of a thermal
  // high up the air is another thing altogether: above about 150 m it gets rougher with every metre, and by 500 m it throws the bike about
  const hi = sstep(150, 500, hag); _hi = hi;
  const T = (0.25 + max(-rl, 0) * 0.6 + edge * 0.35) * (1 + 5 * hi) + 1.2 * hi;
  _turb = T; _gst = sin(_T * 1.7 + z * 0.06 + 1.3) * sin(_T * 3.1 + x * 0.03) * T;
  return w + (sin(_T * 2.3 + x * 0.05) * sin(_T * 1.3 + z * 0.04) + 0.5 * sin(_T * 5.9 + x * 0.11 + z * 0.07)) * T * 1.2;
}

// ---- a crash. The rider is thrown clear and tumbles; the bike slides and spins on its side. Both are single bodies
// that bounce, slide and plough through the sand until they stop, or roll on down a slope steep enough to carry them.
const RD = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, a: 0, w: 0, yaw: 0, bones: 0, dist: 0, hit: 0, still: 0 };
// returns -1 in the air, otherwise how hard the body hit the ground this step (m/s)
function slideBody(o, dt, rad, mu) {
  o.vy -= 9.81 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt;
  const h = heightAt(o.x, o.z) + rad;
  if (o.y >= h) return -1;
  o.y = h; groundNormal(o.x, o.z);
  const nx = _gn[0], ny = _gn[1], nz = _gn[2], vn = o.vx * nx + o.vy * ny + o.vz * nz; let hit = 0;
  if (vn < 0) { hit = -vn; const j = vn * (vn < -2.5 ? 1.3 : 1); o.vx -= nx * j; o.vy -= ny * j; o.vz -= nz * j; }
  const sp = hypot(o.vx, o.vy, o.vz);
  if (sp > 1e-3) { const f = max(0, 1 - (mu * 9.81 + 0.5 * sp) * dt / sp); o.vx *= f; o.vy *= f; o.vz *= f; }
  return hit;
}
function startCrash() {
  const sy = sin(B.yaw), cy = cos(B.yaw);
  B.hard = 0; B.wingOn = 0; B.flapOn = 0; B.jetOn = 0; B.crash = 1; B.ct = 0;
  RD.x = B.x; RD.y = B.y + 0.6; RD.z = B.z; RD.vx = B.vx + sy * 2; RD.vy = 2.5 + B.speed * 0.06; RD.vz = B.vz + cy * 2;
  RD.a = 0; RD.w = 3 + B.speed * 0.25; RD.yaw = B.yaw; RD.bones = max(1, round(B.speed / 9)); RD.dist = 0; RD.hit = min(1.5, 0.4 + B.speed / 20); RD.still = 0;
  B.vx *= 0.7; B.vz *= 0.7; B.vy = 1.5; B.r = (B.lean < 0 ? -1 : 1) * (1 + B.speed * 0.08); B.q = 0;
}
function stepCrash(dt) {
  B.ct += dt;
  let h = slideBody(RD, dt, 0.28, 0.55);
  const sp = hypot(RD.vx, RD.vy, RD.vz);
  if (h >= 0) {
    if (h > 3) { RD.bones += floor(h / 3); RD.hit = max(RD.hit, min(1.5, h / 9)); }
    RD.w += (sp / 0.45 - RD.w) * min(1, dt * 8);
    // coming to rest, he ends up flat on his front or his back rather than balanced on his head
    if (sp < 2.5) { RD.w = 0; RD.a += (round(RD.a / PI) * PI - RD.a) * min(1, dt * 5); }
  }
  RD.a += RD.w * dt; RD.dist += hypot(RD.vx, RD.vz) * dt;
  if (hypot(RD.vx, RD.vz) > 1.5) RD.yaw = Math.atan2(RD.vx, RD.vz);
  h = slideBody(B, dt, 0.36, 0.7); B.yaw += B.r * dt; B.r *= exp(-dt * (h >= 0 ? 1.8 : 0.2));
  if (h >= 0) {
    groundNormal(B.x, B.z);
    B.pitch += (Math.asin(clamp(-(_gn[0] * sin(B.yaw) + _gn[2] * cos(B.yaw)), -1, 1)) - B.pitch) * min(1, dt * 6);
    if (h > 3) RD.hit = max(RD.hit, min(1, h / 12));
  }
  B.speed = hypot(B.vx, B.vy, B.vz); B.gF = B.gR = 0; B.bst *= exp(-dt * 14); B.wing = max(0, B.wing - dt * 2.5); B.wdep = max(0, B.wdep - dt * 2); B.flap = max(0, B.flap - dt * 2);
  RD.still = sp < 1.2 ? RD.still + dt : 0;
  if ((B.ct > 1.6 && RD.still > 0.6 && B.speed < 1.5) || B.ct > 7) { B.crash = 0; resetBike(B.x, B.z, B.yaw); }
}

// accumulators for one step
let _fx, _fy, _fz, _tp, _ty;
// one wheel: zw = position along the bike, R = radius, st = steering angle, drive = requested drive force along the wheel, brk = brake force
// returns suspension compression; sets _wg (normal load) and _ws (fraction of the requested drive that the sand could not take)
let _wg = 0, _ws = 0, _lat = 1, _soft = 0, _z = 0; // _lat: sideways grip scale for the wheel about to be stepped; _soft: softest sand under either wheel this step
function wheel(zw, R, st, drive, brk, fX, fY, fZ, uX, uY, uZ, rX, rZ) {
  const k = BK, ax = B.x + fX * zw - uX * k.L, ay = B.y + fY * zw - uY * k.L, az = B.z + fZ * zw - uZ * k.L;
  const pen = heightAt(ax, az) + R - ay;
  _wg = 0; _ws = 0;
  if (pen <= 0) return 0;
  groundNormal(ax, az);
  const nx = _gn[0], ny = _gn[1], nz = _gn[2];
  const comp = min(pen / max(uY, 0.35), k.travel + 0.12);
  // velocity of the axle: body velocity + pitch and yaw rotation
  const pvx = B.vx + B.q * (zw * uX + k.L * fX) + B.r * zw * rX, pvy = B.vy + B.q * (zw * uY + k.L * fY), pvz = B.vz + B.q * (zw * uZ + k.L * fZ) + B.r * zw * rZ;
  const vn = pvx * nx + pvy * ny + pvz * nz;
  // the sand is not all the same: lee faces are loose avalanche sand that swallows the wheel and gives little to push
  // against, windward faces are a wind-packed crust that rolls easy and grips, pans and ramps are hardpack
  const pack = RMK[(round(ax * 0.5) & HM) + (round(az * 0.5) & HM) * HN], lee = nx / max(ny, 0.3), soft = sstep(0.2, 0.5, lee) * (1 - pack) * k.softK, firm = lee < -0.05 ? 1 - pack : 0, grip = (1 - 0.22 * soft) * (1 + 0.1 * firm);
  if (soft > _soft) _soft = soft;
  // Loose sand lying on a slope is already part of the way to sliding (it lets go altogether at about 32 degrees), so it
  // has less left to give a tyre that pushes against the hill: climbing, braking on the way down, or holding a line across.
  const slopeK = 1 - 0.42 * soft * min(hypot(nx, nz) / max(ny, 0.3) / 0.62, 1);
  if (vn < -k.hard * (1 + 0.35 * soft) && B.air > 0.3) B.hard = 1; // (loose sand forgives a harder hit) // came down flat from too high
  if (B.air > 0.2 && -vn > B.imp) B.imp = -vn; // how hard this landing hit
  let Fs = k.k * comp + (comp > k.travel ? k.k2 * (comp - k.travel) : 0) - k.c * (vn > 0 ? k.reb : 1) * vn;
  if (Fs < 0) Fs = 0; else if (Fs > 30000) Fs = 30000;
  // ground tangents: along the bike and to its right
  let d = fX * nx + fY * ny + fZ * nz, tx = fX - nx * d, ty = fY - ny * d, tz = fZ - nz * d, l = 1 / (hypot(tx, ty, tz) || 1); tx *= l; ty *= l; tz *= l;
  d = rX * nx + rZ * nz; let sx = rX - nx * d, sy = -ny * d, sz = rZ - nz * d; l = 1 / (hypot(sx, sy, sz) || 1); sx *= l; sy *= l; sz *= l;
  // wheel heading and its sideways axis (front wheel is steered)
  const cs = cos(st), sn = sin(st), hx = tx * cs + sx * sn, hy = ty * cs + sy * sn, hz = tz * cs + sz * sn, lx = sx * cs - tx * sn, ly = sy * cs - ty * sn, lz = sz * cs - tz * sn;
  const vl = pvx * hx + pvy * hy + pvz * hz, vs = pvx * lx + pvy * ly + pvz * lz;
  // along the wheel: drive, brake, rolling resistance of soft sand; limited by grip
  // packed sand (ramps and pans) drags far less than soft sand
  const roll = clamp(vl * 2, -1, 1);
  const lim = k.mu * Fs * grip * (drive * hy > 0 || brk * roll * hy < 0 ? slopeK : 1);
  // How deep the tyre sits (Bekker's pressure and sinkage law for dry sand, a 10 cm tyre): deeper with more load, deeper
  // still as it spins (a spinning tyre digs), and shallower at speed, when it planes over the top. It is what the sand's
  // drag comes from, so a heavy, slow, spinning wheel bogs and a light fast one skims.
  const u = min(abs(drive) / max(lim, 1), 0.98), sl = -Math.log(1 - u) * 0.12;
  _z += (soft * 0.065 * Math.pow(min(Fs, 6000) / 1000, 0.625) * (1 + 1.4 * sl) * (1 - 0.45 * sstep(8, 25, abs(vl))) - _z) * 0.04;
  const sr = _z / 0.065;
  let Fl = drive - (brk + min(0.62, (k.crr * (1 - 0.6 * pack) * (1 - 0.3 * firm) + 0.17 * sr * sr * 1000 / max(Fs, 500)) * (1 + 3 * B.bog) * (1 + 2.5 * B.bury)) * Fs) * roll; // (a wheel that has just landed is dug in)
  if (drive > lim) _ws = (drive - lim) / drive;
  Fl = clamp(Fl, -lim, lim);
  // sideways: the tyre resists sliding until it lets go. Grip spent driving or braking is not there for cornering,
  // loose sand gives under a side load before it grips, and on a soft slope it shears away downhill.
  const gq = k.muLat * Fs * grip * _lat * sqrt(max(0.3, 1 - (Fl / max(lim, 1)) * (Fl / max(lim, 1)))), gs = gq * slopeK;
  let Fq = clamp(-vs * k.cLat * (1 - 0.45 * soft), -gq, gq); if (Fq * ly > gs) Fq = gs; else if (Fq * ly < -gs && ly < 0) Fq = -gs;
  const Fx = nx * Fs + hx * Fl + lx * Fq, Fy = ny * Fs + hy * Fl + ly * Fq, Fz = nz * Fs + hz * Fl + lz * Fq;
  _fx += Fx; _fy += Fy; _fz += Fz;
  // torque about the CoM from this contact point
  const h = k.L - comp + R, cx = fX * zw - uX * h, cy = fY * zw - uY * h, cz = fZ * zw - uZ * h;
  const qx = cy * Fz - cz * Fy, qy = cz * Fx - cx * Fz, qz = cx * Fy - cy * Fx;
  _tp -= qx * rX + qz * rZ; _ty += qy;
  _wg = Fs;
  return min(comp, k.travel);
}

function stepBike(dt) {
  const k = BK;
  if (B.crash > 0) { stepCrash(dt); return; }
  const sy = sin(B.yaw), cy = cos(B.yaw), sp = sin(B.pitch), cp = cos(B.pitch);
  const fX = sy * cp, fY = sp, fZ = cy * cp, uX = -sy * sp, uY = cp, uZ = -cy * sp, rX = cy, rZ = -sy;
  const vlong = B.vx * fX + B.vy * fY + B.vz * fZ, spd = hypot(B.vx, B.vy, B.vz);
  // steering: full input asks for the tightest turn the tyres can hold at this speed rather than a fixed angle,
  // and the rider steers against any turning he did not ask for, which is what catches a slide.
  // It returns to centre faster than it goes on.
  const av = max(abs(vlong), 2), lock = min(0.52, 10.5 / (av * av) + 0.004), wasDown = B.gF > 0 || B.gR > 0;
  // power slide: throttle and brake together in a turn. The rider stops easing the throttle and stops catching the
  // slide, the rear tyre gives up most of its sideways grip to the spinning wheel, and the back steps out and steers the bike.
  B.ps += clamp((IN.thr > 0.5 && IN.brk > 0.5 && abs(IN.steer) > 0.3 && vlong > 5 && wasDown ? 1 : 0) - B.ps, -dt * 4, dt * 5);
  const rWant = IN.steer * min(av * lock / (k.a + k.b), 8.3 / av) * (1 + 0.7 * B.ps), rErr = rWant - B.r;
  const catchS = wasDown && vlong > 3 && (abs(B.r) > abs(rWant) || B.r * rWant < 0) ? clamp(rErr * 0.15, -0.2, 0.2) * (1 - 0.7 * B.ps) : 0;
  const stT = clamp(IN.steer * lock + catchS, -0.52, 0.52);
  B.steer += (stT - B.steer) * min(1, dt * (abs(stT) < abs(B.steer) ? 16 : 10));
  B.sf += (abs(IN.steer) - B.sf) * min(1, dt * 6);
  // gliding (wings out, wheels off the ground) the throttle is not the engine: forward on it pushes the nose down.
  // The engine stays shut, and the push only counts once the throttle has been let go since leaving the ground,
  // so the open throttle of a take-off run does not turn into a dive.
  const glide = B.wdep > 0.5 && !wasDown;
  if (!glide) B.pl = 0; else if (IN.thr < 0.1) B.pl = 1;
  const push = glide ? IN.thr * B.pl : 0;
  B.thr += ((glide ? 0 : IN.thr) - B.thr) * min(1, dt * 12);
  _fx = 0; _fy = -k.m * 9.81; _fz = 0; _tp = 0; _ty = 0;
  // the rider rolls off the throttle as the front comes up, and eases it in a turn so the front tyre keeps its bite
  const drive = B.thr * (1 - B.cut) * (1 - 0.6 * B.bog) * (1 - 0.45 * B.bury) * (1 - 0.4 * B.sf * sstep(4, 9, vlong) * (1 - B.ps)) * min(k.Fmax, k.P / max(vlong, 1));
  _soft = 0; _lat = 1 - 0.72 * B.ps; _T += dt;
  _z = B.zR; B.cR = wheel(-k.b, k.Rr, 0, drive, IN.brk * k.brake * 0.45 * (1 - B.ps), fX, fY, fZ, uX, uY, uZ, rX, rZ); B.gR = _wg; B.slip = max(_ws, B.ps * 0.7); B.zR = _wg > 0 ? _z : 0;
  _lat = 1; _z = B.zF;
  B.cF = wheel(k.a, k.Rf, B.steer, 0, IN.brk * k.brake * (1 - B.ps), fX, fY, fZ, uX, uY, uZ, rX, rZ); B.gF = _wg; B.zF = _wg > 0 ? _z : 0; B.sink = max(B.zR, B.zF);
  B.soft += (_soft - B.soft) * min(1, dt * 8);
  const grounded = B.gR > 0 || B.gF > 0;
  // air drag
  // (the rider tucks in behind the bars when gliding)
  const kd = k.drag * (1 - 0.4 * B.wdep) * (1 - 0.5 * B.jet) * (1 - max(0.96 * B.tk, 0.99 * min(1, B.sb * 1.6))); // (and in a stoop, and the zoom out of it, he lies flat along the tank, as slippery as a falling falcon)
  _fx -= kd * spd * B.vx; _fy -= kd * spd * B.vy; _fz -= kd * spd * B.vz;
  if (!grounded) {
    // in the air the rear wheel is a reaction wheel: throttle lifts the nose, brake drops it
    // and the rider's body english eases the bike toward its flight path for the landing
    const want = clamp(Math.atan2(B.vy, hypot(B.vx, B.vz) + 3) * 0.6, -0.5, 0.5);
    let dp = want - B.pitch; dp -= round(dp / TAU) * TAU;
    // flips. High enough off the ground, with the throttle and brake let go once since take-off, they stop being a
    // nudge and become a rotation: throttle throws the bike over backward, brake forward, about one turn in 1.2 s.
    // Hands off, the rider pulls it level the short way round. Once the bike is well over it keeps this authority
    // whatever the height, so a flip started high can be finished low.
    if (!IN.thr && !IN.brk) B.free = 1;
    const inp = IN.thr - IN.brk, fl = B.free * (1 - B.wdep) * max(sstep(4, 7, B.y - heightAt(B.x, B.z)), sstep(0.8, 1.2, abs(dp)));
    // weight forward as the bike leaves the ground soaks up the lip: less height, nose held down
    if (B.air === 0 && IN.lean > 0 && B.vy > 1) B.vy *= 1 - 0.28 * IN.lean;
    B.pre = 0;
    // The rider's weight is the main control in the air: held, it turns the bike over at up to about 160 degrees a second,
    // and the more of it he uses the less the bike levels itself. Hands off, it still eases toward its flight path.
    const al = abs(IN.lean);
    _tp += mix(B.thr * 1.0 - IN.brk * 1.8 - IN.lean * 4.5 + dp * 2.0 * (1 - al) - B.q * 1.5, inp ? (inp * 5.5 - B.q) * 7 : (dp * 9 - B.q * 4.5) * (1 - al) - (IN.lean * 3.2 + B.q * al) * 5, fl) * k.Ip * (1 - B.wing);
    B.rot += B.q * dt * (1 - B.wing); // (turning over on the wings is a loop, counted further down, not a flip)
    // steering whips the bike round in the air; hands off, it swings back to face the way it is travelling, ready to land.
    // The tail fin (Q and E) turns it flat and slowly, like a helicopter's pedals, and the heading it is left on is held for a moment.
    let ya = Math.atan2(B.vx, B.vz) - B.yaw; ya -= round(ya / TAU) * TAU;
    if (abs(B.wy) > 0.05) B.yh = 1; else B.yh = max(0, B.yh - dt * 0.7);
    // A double tap left or right with the wings away throws the bike round one whole flat turn, about a second of it.
    if (B.sp) { const d = B.sp > 0 ? 1 : -1; _ty += (d * 6.5 - B.r) * 9 * k.Iy * (1 - B.wing); B.sp -= B.r * dt; if (B.sp * d <= 0.35) { B.sp = 0; B.spins++; } if (B.wdep > 0.5) B.sp = 0; }
    else _ty += (IN.steer * 1.5 + B.wy * 1.1 - B.r * 1.2 + (hypot(B.vx, B.vz) > 4 ? clamp(ya, -0.6, 0.6) * 3 * (1 - abs(IN.steer)) * (1 - B.yh) : 0)) * k.Iy * (1 - B.wing);
    // tricks are asked for with a double tap: a barrel roll on the wings, a flat spin without them
    if (IN.trick && B.air > 0.3) { if (B.wdep > 0.5) { if (!B.rd) B.rd = IN.trick; } else if (!B.sp && B.y - heightAt(B.x, B.z) > 2.5) B.sp = IN.trick * TAU; }
    IN.trick = 0;
    // the barrel roll: once round in a little under a second, and for that second the wings lift whichever way they point
    if (B.rd) { B.roll += B.rd * TAU / 0.85 * dt * (0.55 + 0.9 * sin(min(abs(B.roll), TAU) / 2)); if (abs(B.roll) >= TAU) { B.roll = 0; B.rd = 0; B.rolls++; } if (B.wdep < 0.5) { B.roll = 0; B.rd = 0; } }
    // superman: both fin keys held with the wings away, he lets go of the pegs and trails out flat behind the bars. Land like that and it is a crash.
    B.sm += clamp((IN.grab && B.wdep < 0.5 && B.air > 0.25 ? 1 : 0) - B.sm, -dt * 3.5, dt * 4);
    B.air += dt; B.cut = 0;
  } else {
    // touchdown: how hard it hit sets the thump, the dust and the bog. The sand takes a bite out of the speed,
    // the engine labours for a moment and the dug-in tyres drag, so the bike arrives rather than skips.
    if (B.air > 0.35) {
      // How it lands is graded. Come down a slope that falls away at the angle the bike is falling, with the wheels
      // lined up to it and pointing the way it is going, and the ground takes almost nothing: the speed is kept.
      // Land flat, nose-high or crabbed and the sand takes its bite. Loose sand swallows the wheels to the axles.
      groundNormal(B.x, B.z);
      const lr = B.pitch - Math.asin(clamp(-(_gn[0] * sy + _gn[2] * cy), -1, 1)); let yv = hypot(B.vx, B.vz) > 3 ? Math.atan2(B.vx, B.vz) - B.yaw : 0; yv -= round(yv / TAU) * TAU;
      const bad = max(B.imp / 7, max(abs(lr) / 0.16, abs(yv) / 0.22));
      B.lrel = lr; B.lq = B.air < 0.8 ? 0 : bad < 1 ? 3 : bad < 2 ? 2 : 1;
      B.land = clamp(B.imp / 9, 0.2, 1.5) * (B.lq === 3 ? 0.5 : 1); B.bog = min(1, B.land) * (B.lq === 3 ? 0.15 : B.lq === 2 ? 0.6 : 1);
      B.bury = max(B.bury, _soft * clamp(B.imp / 7, 0.3, 1) * (B.lq === 3 ? 0.4 : 1));
      const sc = 1 - 0.06 * B.bog - 0.22 * B.bury; B.vx *= sc; B.vz *= sc;
      B.flips = floor(abs(B.rot) / TAU + 0.2) * (B.rot > 0 ? 1 : -1);
    }
    if (B.sm > 0.45 && B.air > 0.35) B.hard = 1; // (still off the pegs)
    B.air = 0; B.imp = 0; B.rot = 0; B.free = 0; B.yh = 0; B.roll = 0; B.rd = 0; B.sp = 0; B.sm = 0; B.lrot = 0; IN.trick = 0;
    // the rider keeps a looping wheelie from going all the way over
    groundNormal(B.x, B.z);
    // (with his weight held back he has asked for the wheelie, so he lets it come up much further before he saves it: past about sixty degrees it is his to hold or lose)
    const wb = 0.45 * max(-IN.lean, 0), rel = B.pitch - Math.asin(clamp(_gn[0] * -sy + _gn[2] * -cy, -1, 1)), over = rel - 0.6 - wb;
    B.cut = B.gF === 0 ? clamp((rel - 0.3 - wb) / 0.3, 0, 1) : 0;
    if (over > 0 && B.gF === 0) _tp -= (over * 2400 + max(B.q, 0) * 320) * (1 - 0.5 * max(-IN.lean, 0));
    // at walking pace the rider can foot-pivot the bike round
    // rider weight: forward loads the front tyre, back unloads it and loads the rear. Held back, he also crouches and
    // winds up the suspension; letting go springs the bike off the ground, which on a lip is extra height.
    // Throwing his weight is also a heave on the bars: a short hard kick the moment he moves, then the steady shift.
    _tp -= IN.lean * (IN.lean < 0 ? 480 : 420);
    const ls = IN.lean > 0.5 ? 1 : IN.lean < -0.5 ? -1 : 0;
    if (ls && ls !== B.ls && (B.lkT > 0.5 || ls === -B.lks)) { B.lk = -ls * 2000; B.lkT = 0; B.lks = ls; }
    B.ls = ls; _tp += B.lk;
    // Held back he crouches and loads the springs; letting go springs the bike up, nose first. Throwing the weight forward as he lets go brings the back up after it: a level hop.
    if (IN.lean < -0.3) B.pre = min(1, B.pre + dt * 3.5); else { if (B.pre > 0.15) { if (IN.lean > 0.3) { B.vy += 3.6 * B.pre; B.q -= 0.4 * B.pre; } else { B.vy += 3.2 * B.pre; B.q += 0.9 * B.pre; } } B.pre = 0; }
    // in a power slide he kicks the tail out and holds it about twenty-five degrees off the direction of travel
    if (B.ps > 0) _ty += B.ps * (IN.steer * 3.2 - Math.atan2(B.vx * rX + B.vz * rZ, max(vlong, 1)) * -8 - B.r * 1.5) * k.Iy;
    if (abs(vlong) < 2.5) _ty += IN.steer * 2.2 * k.Iy * (1 - abs(vlong) / 2.5);
    // turning, he slides forward on the seat to load the front wheel
    _tp -= 200 * B.sf;
  }
  // ---- rocket boosters: thrust straight along the bike
  // A tank holds three seconds of burn and takes fifteen to refill, on the ground or in the air. Hold the button
  // to burn, let go to save the rest. Run it dry and it will not relight until the button has been let go.
  const burning = IN.boost && B.armed && B.fuel > 0 && B.crash <= 0 ? 1 : 0;
  if (burning) { B.fuel -= dt / (k.burn * (1 + 0.6 * B.jet)); if (B.fuel <= 0) { B.fuel = 0; B.armed = 0; } }
  else { B.fuel = min(1, B.fuel + dt / k.recharge * (grounded ? 1 : 0.33 + 0.9 * B.jet)); if (!IN.boost || B.fuel >= 1) B.armed = 1; }
  B.bst += (burning - B.bst) * min(1, dt * 14);
  // the boosters breathe rammed air: the faster the bike is moving when they are lit, the harder they push.
  // So speed built on a flat, or in a stoop with the wings pulled in, is what makes a burn worth having.
  // (in jet form two more burn under the wings: seven tenths as much thrust again, a tank that lasts longer and refills in the air)
  const thrust = min(k.rocket + k.ram * spd, k.rocketMax) * B.bst * (1 + 0.7 * B.jet);
  _fx += fX * thrust; _fy += fY * thrust; _fz += fZ * thrust;
  B.lk *= exp(-dt * 33); B.lkT += dt;
  B.bog *= exp(-dt * 3.5); B.bury *= exp(-dt * (0.5 + 1.6 * B.thr)); // (buried wheels are dug out with the throttle)
  B.wy += clamp((grounded ? 0 : IN.yaw) - B.wy, -dt * 4, dt * 4);
  // ---- wings: they take about half a second to fold out or away
  // Like a falcon: with the wings out, holding F (IN.tuck) pulls them most of the way in (a stoop: little lift,
  // little drag, the nose drops and speed builds); letting go spreads them and the speed turns back into lift.
  // B.wdep is whether the wings are unfolded at all, B.tk how far they are tucked, B.wing how much wing is in the air.
  B.wdep += clamp((B.wingOn ? 1 : 0) - B.wdep, -dt * 2, dt * 2);
  // Jet form: the folding wings give way to one clean swept wing a side with a rocket under each, and a shell closes
  // round the bike. Less drag, stiffer wings, a later and gentler stall, steadier in rough air, and controls that answer about twice as fast.
  if (!B.wingOn) B.jetOn = 0;
  B.jet += clamp((B.jetOn ? 1 : 0) - B.jet, -dt * 1.6, dt * 1.6);
  const j = B.jet;
  B.tk += clamp((B.wingOn && B.air > 0.7 ? IN.tuck : 0) - B.tk, -dt * 6, dt * 6); // (not in the first moment off a ramp or a runway, when the throttle is still open from the ground)
  // Between spread and tucked the wings can be swept back by hand, a little at a time, the way a swift or a falcon
  // trades span for speed: less area, a shallower lift curve, more drag for the lift made, a later stall, and the nose
  // trims down. Spread is the slow floating glide; swept is fast and flat.
  B.sw += clamp((B.wingOn ? 0.72 * IN.sweep : 0) - B.sw, -dt * 1.6, dt * 1.6);
  const fo = max(B.tk, B.sw);
  B.wing += clamp(B.wdep * (1 - 0.88 * fo) - B.wing, -dt * (B.tk > 0.5 ? 6 : 2.5), dt * (2.5 + 4.5 * B.sb)); // (they snap shut for a stoop, and snap open out of a fast one)
  // The stoop. Pulled in, the bike tips over and falls like a peregrine: nose about seventy degrees down (brake holds
  // it shallower, steering swings the dive round), almost no drag, so the speed goes on building for as long as there
  // is height to spend. The speed it reaches charges B.sb. Spread the wings and that charge is what the pull-out is
  // made of: for a few seconds the wings take five g without folding and waste very little, so the dive comes
  // back as a zoom climb.
  if (B.tk > 0.1 && !grounded) {
    B.sv = max(B.sv, spd); B.sb = max(B.sb, sstep(30, 70, spd));
    // (and he drives it down, the way a falcon beats its wings into the top of a stoop: a quarter of a g more along the nose, rising to six tenths as the speed comes)
    const pump = (0.25 + 0.35 * sstep(40, 90, spd) + 0.2 * push) * 9.81 * k.m * B.tk * sstep(0.3, 0.8, -B.pitch); _fx += fX * pump; _fy += fY * pump; _fz += fZ * pump;
    // (the dive answers at once: over in a third of a second, brake holds it shallow at about 35 degrees, forward steepens it to nearly straight down, and steering swings it round at up to 70 degrees a second)
    let ds = -1.2 + 0.6 * IN.brk - 0.3 * push - B.pitch; ds -= round(ds / TAU) * TAU;
    _tp += (ds * 42 - B.q * 11) * k.Ip * B.tk * B.wdep;
    _ty += (IN.steer * 6 * (1 - 0.45 * sstep(40, 90, spd)) - B.r * 4) * k.Iy * B.tk * B.wdep;
  } else { B.sb = max(0, B.sb - dt * (grounded ? 2 : B.wing > 0.8 ? 0.06 + 0.4 * (1 - sstep(30, 50, spd)) : 0)); if (B.sb === 0) B.sv = 0; } // (the charge lasts for as long as the speed does)
  B.flap += clamp((B.flapOn ? B.wdep * (1 - fo) : 0) - B.flap, -dt * (B.tk > 0.5 ? 4 : 2), dt * (2 + 2 * B.sb)); // the lower pair of wings: they come in for a stoop with the upper pair
  B.lift = 0; B.turb = 0; B.ge = 0;
  if (B.wing <= 0.02) { B.folded = 0; B.ovl = 0; B.stl = 0; }
  B.fold += clamp(B.folded - B.fold, -dt * 2, dt * 4);
  if (B.wing > 0.02 && spd > 3) {
    // the wings fly through the air, not over the ground: rising air comes at them from below
    B.lift = airUp(B.x, B.y, B.z);
    const avy = B.vy - B.lift, as = hypot(B.vx, avy, B.vz);
    // the controls ease toward what is asked rather than snapping, so a tap is a nudge and a hold is full deflection
    // The elevator: back (brake) lifts the nose, forward (throttle) lowers it, and it moves slowly at first and then
    // faster the longer it is held: a tap is a few degrees, half a second is all of it. Both together cancel and
    // open the air brake instead: much more drag and a little less lift, for coming down steeply without gaining speed.
    const elT = clamp(IN.brk - push * 0.5 - IN.tuck * 0.9, -1, 1), both = min(IN.brk, push);
    B.eh = abs(elT) > 0.05 && elT * B.wp >= 0 ? B.eh + dt : 0;
    const er = (abs(elT) < abs(B.wp) ? 3 : 0.9 + 5 * min(B.eh, 0.5)) * (1 + 0.8 * j);
    B.wp += clamp(elT - B.wp, -dt * er, dt * er); B.wr += clamp(IN.steer - B.wr, -dt * 2.6 * (1 + 1.2 * j), dt * 2.6 * (1 + 1.2 * j));
    B.ab += clamp((both > 0.5 ? 1 : 0) - B.ab, -dt * 3, dt * 3);
    // the lower wings add six tenths as much area again, and their own drag
    const w = B.wing, qd = 0.6 * as * as, ivx = B.vx / as, ivy = avy / as, ivz = B.vz / as, S = k.wingS * w * (1 + 0.6 * B.flap) * (1 - 0.4 * B.fold), cd0 = (0.035 + 0.03 * B.flap * (1 - 0.7 * j)) * (1 - 0.3 * j) * (1 - max(0.9 * B.tk, 0.98 * min(1, B.sb * 1.6))) + 0.13 * B.ab;
    // ground effect: within a wingspan of the sand the air is squeezed under the wings, so they lift more and drag less for it
    const ge = clamp(1 - max(_hag - 0.4, 0) / 5.5, 0, 1), ge2 = ge * ge, ki = 0.05 * (1 - 0.3 * j) * (1 + 1.22 * fo) * (1 - 0.5 * ge2) * (1 - 0.65 * B.sb);
    B.ge = ge2; B.turb = _turb;
    // angle of attack: how far the nose points above the flight path (the wings sit at a slight angle on the bike)
    const vf = ivx * fX + ivy * fY + ivz * fZ, vu = ivx * uX + ivy * uY + ivz * uZ, alpha = Math.atan2(-vu, max(vf, 0.05)) + 0.06 + _gst * 0.03 * (1 - 0.6 * j), aS = 0.32 + 0.14 * fo + 0.08 * j - 0.12 * _hi * (1 - 0.6 * j); // (high up the wings let go sooner, and the gusts tip them past it)
    B.hi = _hi;
    // lift rises with the angle until the wing stalls; drag is the wing's own plus what making lift costs
    let cl = clamp(4.4 * (1 - 0.52 * fo) * alpha, -0.5, 1.35 * (1 - 0.25 * fo)) * (1 + 0.22 * ge2) * (1 - 0.2 * B.ab), cd = cd0 + cl * cl * ki;
    if (alpha > aS) { cl *= max(0.45, 1 - (alpha - aS) * 3); cd += (alpha - aS) * 1.5; }
    // stall: past that angle the wings let go, and never both at once. One drops, the bike rolls and yaws toward it and
    // the nose falls. It flies again once the angle is back under control, which means letting the nose go down.
    if (alpha > aS && !grounded) { if (!B.stl) B.stl = B.lean < 0 || (B.lean === 0 && B.r < 0) ? -0.05 : 0.05; B.stl = clamp(B.stl + (B.stl > 0 ? 1 : -1) * dt * 1.4 * (1 + 1.5 * _hi), -1, 1); }
    else if (B.stl) { const n = abs(B.stl) - dt * 1.5; B.stl = n > 0 ? (B.stl > 0 ? n : -n) : 0; }
    // wing loading: ask the wings for more than about 2.7 g for half a second and the tip sections fold back.
    // They stay folded, with four tenths of the wing gone, until the bike has been slow and gentle for a second.
    const nRaw = qd * S * cl / (k.m * 9.81);
    B.ovl = nRaw > k.gmax * (1 + 0.6 * j) && B.sb < 0.15 ? B.ovl + dt : max(0, B.ovl - dt * 2); if (B.ovl > 0.5) B.folded = 1;
    if (B.folded && as < 33 && nRaw < 2) { B.ft += dt; if (B.ft > 1) { B.folded = 0; B.ft = 0; B.ovl = 0; } } else B.ft = 0;
    // the wings give rather than pull more than about three g, so a fast pull-out is a long clean arc, not a wall of drag
    const clG = (3.2 + 2.8 * B.sb + 1.5 * j) * k.m * 9.81 / (qd * S); if (cl > clG) { cl = clG; cd = cd0 + cl * cl * ki; }
    const Lf = qd * S * cl, Df = qd * S * cd;
    // lift acts square to the flight path, tilted with the bank
    const cb = cos(B.lean + B.roll), sb = sin(B.lean + B.roll); let lx = uX * cb + rX * sb, ly = uY * cb, lz = uZ * cb + rZ * sb;
    const dd = lx * ivx + ly * ivy + lz * ivz; lx -= ivx * dd; ly -= ivy * dd; lz -= ivz * dd; const ll = 1 / (hypot(lx, ly, lz) || 1);
    _fx += lx * ll * Lf - ivx * Df; _fy += ly * ll * Lf - ivy * Df; _fz += lz * ll * Lf - ivz * Df;
    // flying a little sideways, the fin and the bike's flank push back across the airflow: that is what turns a rudder input into a flat turn
    const vr = ivx * rX + ivz * rZ, Sf = -qd * 3 * vr * B.wdep; _fx += rX * Sf; _fz += rZ * Sf;
    B.alpha = alpha;
    if (!grounded) {
      // the tail holds the nose near the flight path: brake pulls up (flare), tucking pushes over (dive)
      const auth = min(1, qd / 220) * w;
      // Held right back, the elevator stops just short of the stall, so the stick alone flies the slowest the wings
      // can. The rider's weight is the fine adjustment on top: forward a few degrees down, back a few degrees up,
      // and back with the stick held is what takes it past the edge (a flare, or a stall on purpose).
      const aT = min(0.2 + B.trim + 0.18 * B.wp, max(aS - 0.05, 0.2 + B.trim)) - 0.045 * IN.lean - 0.08 * B.sw;
      _tp += ((aT - alpha) * 10 * (1 + 2 * B.sb + 0.8 * j) - B.q * 4.5 * (1 + 0.4 * j)) * k.Ip * auth - abs(B.stl) * 1.6 * k.Ip * w;
      // and the bike weathervanes to face where it is going
      // (over the top of a loop the bike is on its back and flying the other way, and with the nose straight up or down there is no heading to hold)
      const inv = cos(B.pitch) < 0 ? -1 : 1; let dy = Math.atan2(B.vx * inv, B.vz * inv) - B.yaw; dy -= round(dy / TAU) * TAU; dy *= sstep(0.1, 0.4, hypot(ivx, ivz));
      // a loop: a whole turn in pitch on the wings
      B.lrot += B.q * dt * (w > 0.5 ? 1 : 0); if (abs(B.lrot) >= TAU) { B.lrot -= (B.lrot > 0 ? 1 : -1) * TAU; B.loops++; }
      _ty += ((dy + B.wy * 0.45) * 7 - B.r * 3.5 + _gst * 0.9 * (1 - 0.6 * j)) * k.Iy * auth + B.stl * 1.2 * k.Iy * w; // (the rudder holds the nose off to one side; gusts shove it about)
    } else _tp += ((0.2 + B.trim - alpha) * 60 - B.q * 8) * k.Ip * min(1, qd / 220) * w * sstep(18, 24, spd) * B.bst; // on the ground, under rocket power, the tail lifts the nose once there is speed enough to fly: a flat is a runway
  }
  B.vx += _fx / k.m * dt; B.vy += _fy / k.m * dt; B.vz += _fz / k.m * dt;
  B.q += _tp / k.Ip * dt; B.r += _ty / k.Iy * dt;
  const damp = exp(-dt * (grounded ? 1.2 : 0.25)); B.q *= damp; B.r *= exp(-dt * (grounded ? 2.5 : 0.8));
  B.x += B.vx * dt; B.y += B.vy * dt; B.z += B.vz * dt;
  B.pitch += B.q * dt; B.yaw += B.r * dt;
  if (B.pitch > PI) B.pitch -= TAU; else if (B.pitch < -PI) B.pitch += TAU;
  // lean into turns (visual)
  // on the ground the bike leans into its turns; gliding, steering banks it
  const leanT = grounded ? clamp(Math.atan(vlong * B.r / 9.81), -0.8, 0.8) : B.wdep > 0.5 ? B.wr * (0.75 + 0.45 * B.tk + 0.3 * B.jet) * (1 - 0.6 * abs(B.stl)) + B.stl * 0.9 + _gst * 0.12 * B.wing * (1 - 0.6 * B.jet) : B.lean * 0.9;
  B.lean += (leanT - B.lean) * min(1, dt * 4.5 * (1 + 0.8 * B.jet));
  // wheels turning; the rear spins up when it breaks traction
  B.spinF += vlong / k.Rf * dt;
  const wT = B.gR > 0 ? vlong / k.Rr * (1 + B.slip * 1.5) : B.wR + (B.thr * 60 - IN.brk * 200) * dt;
  B.wR += (max(wT, 0) - B.wR) * min(1, dt * 20); B.spinR += B.wR * dt;
  B.speed = spd; B.vlong = vlong;
  // crash: upside down on the ground, or the frame / rider's head digs into the sand
  const hb = heightAt(B.x, B.z), hx = B.x + uX * 0.95, hz = B.z + uZ * 0.95, hy = B.y + uY * 0.95;
  if (hy < heightAt(hx, hz) + 0.1 || (grounded && uY < 0.15) || B.hard) { startCrash(); return; }
  if (B.y < hb + 0.22) { B.y = hb + 0.22; if (B.vy < 0) B.vy = 0; }
}
