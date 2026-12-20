(function (global) {
  'use strict';

  var IH = global.IronHorizon = global.IronHorizon || {};

  // Helper to build flat-shaded triangle meshes (positions, normals, colors)
  function MeshBuilder() {
    this.positions = [];
    this.normals = [];
    this.colors = [];
  }

  MeshBuilder.prototype.tri = function (a, b, c, color) {
    var ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    var ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    var nx = ab[1] * ac[2] - ab[2] * ac[1];
    var ny = ab[2] * ac[0] - ab[0] * ac[2];
    var nz = ab[0] * ac[1] - ab[1] * ac[0];
    var len = Math.hypot(nx, ny, nz) || 1;
    nx /= len; ny /= len; nz /= len;

    this.positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    this.normals.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
    this.colors.push(
      color[0], color[1], color[2],
      color[0], color[1], color[2],
      color[0], color[1], color[2]
    );
  };

  // Double-sided triangle (for thin wings / tail fins)
  MeshBuilder.prototype.triDouble = function (a, b, c, color) {
    this.tri(a, b, c, color);
    this.tri(a, c, b, color);
  };

  MeshBuilder.prototype.quad = function (a, b, c, d, color) {
    this.tri(a, b, c, color);
    this.tri(a, c, d, color);
  };

  MeshBuilder.prototype.box = function (cx, cy, cz, sx, sy, sz, color) {
    var x0 = cx - sx * 0.5, x1 = cx + sx * 0.5;
    var y0 = cy - sy * 0.5, y1 = cy + sy * 0.5;
    var z0 = cz - sz * 0.5, z1 = cz + sz * 0.5;
    // Front (-Z)
    this.quad([x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0], color);
    // Back (+Z)
    this.quad([x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [x0, y0, z1], color);
    // Top (+Y)
    this.quad([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], color);
    // Bottom (-Y)
    this.quad([x0, y0, z1], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], color);
    // Right (+X)
    this.quad([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], color);
    // Left (-X)
    this.quad([x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [x0, y0, z0], color);
  };

  // Tapered fuselage prism along Z (zFront < zBack; nose points -Z)
  MeshBuilder.prototype.prismZ = function (zFront, wF, hF, zBack, wB, hB, yOffF, yOffB, color) {
    var yf0 = yOffF - hF * 0.5, yf1 = yOffF + hF * 0.5;
    var yb0 = yOffB - hB * 0.5, yb1 = yOffB + hB * 0.5;
    var xf = wF * 0.5, xb = wB * 0.5;

    var flt = [-xf, yf1, zFront], frt = [xf, yf1, zFront];
    var flb = [-xf, yf0, zFront], frb = [xf, yf0, zFront];
    var blt = [-xb, yb1, zBack],  brt = [xb, yb1, zBack];
    var blb = [-xb, yb0, zBack],  brb = [xb, yb0, zBack];

    this.quad(flt, blt, brt, frt, color); // Top
    this.quad(flb, frb, brb, blb, color); // Bottom
    this.quad(frt, brt, brb, frb, color); // Right
    this.quad(blt, flt, flb, blb, color); // Left
    this.quad(flb, flt, frt, frb, color); // Front cap
    this.quad(brb, brt, blt, blb, color); // Back cap
  };

  // Wing slab mirrored on both +X and -X
  MeshBuilder.prototype.mirrorWing = function (rootF, rootB, tipF, tipB, yRoot, yTip, thickness, color) {
    var t = thickness * 0.5;
    for (var side = -1; side <= 1; side += 2) {
      var rf = [rootF[0] * side, yRoot + t, rootF[1]];
      var rb = [rootB[0] * side, yRoot + t, rootB[1]];
      var tf = [tipF[0] * side,  yTip + t,  tipF[1]];
      var tb = [tipB[0] * side,  yTip + t,  tipB[1]];

      var rfb = [rootF[0] * side, yRoot - t, rootF[1]];
      var rbb = [rootB[0] * side, yRoot - t, rootB[1]];
      var tfb = [tipF[0] * side,  yTip - t,  tipF[1]];
      var tbb = [tipB[0] * side,  yTip - t,  tipB[1]];

      if (side > 0) {
        this.quad(rf, rb, tb, tf, color);
        this.quad(rfb, tfb, tbb, rbb, color);
        this.quad(rf, tf, tfb, rfb, color);
        this.quad(rb, rbb, tbb, tb, color);
        this.quad(tf, tb, tbb, tfb, color);
      } else {
        this.quad(rf, tf, tb, rb, color);
        this.quad(rfb, rbb, tbb, tfb, color);
        this.quad(rf, rfb, tfb, tf, color);
        this.quad(rb, tb, tbb, rbb, color);
        this.quad(tf, tfb, tbb, tb, color);
      }
    }
  };

  // Mirrored vertical or canted tail fin
  MeshBuilder.prototype.mirrorFin = function (xBase, xTop, yBase, yTop, zFrontBase, zBackBase, zFrontTop, zBackTop, color) {
    for (var side = -1; side <= 1; side += 2) {
      var fb = [xBase * side, yBase, zFrontBase];
      var bb = [xBase * side, yBase, zBackBase];
      var ft = [xTop * side,  yTop,  zFrontTop];
      var bt = [xTop * side,  yTop,  zBackTop];
      this.triDouble(fb, bb, bt, color);
      this.triDouble(fb, bt, ft, color);
    }
  };

  MeshBuilder.prototype.build = function () {
    return {
      positions: new Float32Array(this.positions),
      normals: new Float32Array(this.normals),
      colors: new Float32Array(this.colors),
      vertexCount: this.positions.length / 3
    };
  };

  // 1. F-22 RAPTOR (Stealth charcoal, diamond wings, outward-canted twin tails)
  function buildF22() {
    var b = new MeshBuilder();
    var body = [0.38, 0.42, 0.47];
    var dark = [0.24, 0.27, 0.32];
    var trim = [0.52, 0.57, 0.63];
    var canopy = [0.85, 0.68, 0.22]; // Gold-tinted stealth canopy
    var exhaust = [0.95, 0.55, 0.15];

    // Chiseled nose + fuselage
    b.prismZ(-5.2, 0.12, 0.10, -2.2, 1.35, 0.72, -0.05, 0.0, trim);
    b.prismZ(-2.2, 1.85, 0.85, 2.8, 1.95, 0.78, 0.0, 0.0, body);
    b.prismZ(2.8, 1.85, 0.72, 4.2, 1.35, 0.48, 0.0, 0.02, dark);
    // Stealth canopy
    b.prismZ(-2.5, 0.45, 0.22, -0.7, 0.78, 0.48, 0.32, 0.52, canopy);
    b.prismZ(-0.7, 0.78, 0.48, 0.9, 0.42, 0.20, 0.52, 0.36, canopy);
    // Diamond stealth main wings
    b.mirrorWing([0.85, -1.2], [0.9, 2.3], [5.4, 1.1], [5.2, 2.1], 0.0, -0.08, 0.16, body);
    // Horizontal stabilizers
    b.mirrorWing([0.85, 2.5], [0.85, 4.1], [2.9, 3.6], [2.7, 4.3], 0.0, 0.0, 0.12, dark);
    // Canted twin tail fins
    b.mirrorFin(0.75, 1.55, 0.3, 1.85, 1.6, 3.7, 2.5, 3.95, dark);
    // Twin thrust-vectoring afterburner nozzles
    b.box(-0.52, 0.0, 4.35, 0.45, 0.32, 0.5, exhaust);
    b.box(0.52, 0.0, 4.35, 0.45, 0.32, 0.5, exhaust);
    return b.build();
  }

  // 2. F-15EX EAGLE II (Air superiority grey, twin intakes, broad wings, tall upright twin tails)
  function buildF15EX() {
    var b = new MeshBuilder();
    var body = [0.56, 0.60, 0.65];
    var dark = [0.34, 0.38, 0.43];
    var accent = [0.82, 0.62, 0.18];
    var canopy = [0.16, 0.28, 0.42];
    var exhaust = [1.0, 0.48, 0.12];

    // Long slender nose & wide twin-engine fuselage
    b.prismZ(-5.6, 0.10, 0.10, -2.0, 1.15, 0.72, -0.04, 0.0, body);
    b.prismZ(-2.0, 2.25, 0.92, 3.3, 2.15, 0.84, 0.02, 0.02, body);
    b.prismZ(3.3, 1.95, 0.78, 4.4, 1.55, 0.58, 0.0, 0.0, dark);
    // Square side air intakes
    b.box(-1.05, 0.0, -0.4, 0.65, 0.76, 3.2, dark);
    b.box(1.05, 0.0, -0.4, 0.65, 0.76, 3.2, dark);
    // High-visibility bubble canopy
    b.prismZ(-2.8, 0.44, 0.24, -0.8, 0.72, 0.56, 0.34, 0.58, canopy);
    b.prismZ(-0.8, 0.72, 0.56, 0.8, 0.44, 0.26, 0.58, 0.42, canopy);
    // Broad cropped-delta wings + wingtip missile rails
    b.mirrorWing([1.1, -0.8], [1.1, 2.6], [5.8, 1.35], [5.7, 2.45], 0.12, 0.04, 0.16, body);
    b.box(-5.75, 0.04, 1.85, 0.16, 0.14, 1.5, accent);
    b.box(5.75, 0.04, 1.85, 0.16, 0.14, 1.5, accent);
    // Tailplanes
    b.mirrorWing([0.95, 2.8], [0.95, 4.2], [3.1, 3.8], [2.95, 4.45], 0.0, 0.0, 0.12, dark);
    // Tall upright twin vertical stabilizers
    b.mirrorFin(0.95, 1.05, 0.38, 2.25, 2.1, 4.0, 2.75, 4.15, body);
    // Dual circular-style afterburners
    b.box(-0.56, 0.0, 4.55, 0.50, 0.48, 0.55, exhaust);
    b.box(0.56, 0.0, 4.55, 0.50, 0.48, 0.55, exhaust);
    return b.build();
  }

  // 3. MiG-29 FULCRUM (Compact blended wing-body, aggressive LERX strakes, slate-blue camo)
  function buildMiG29() {
    var b = new MeshBuilder();
    var body = [0.44, 0.52, 0.58];
    var camo = [0.28, 0.36, 0.44];
    var redStar = [0.85, 0.20, 0.18];
    var canopy = [0.14, 0.22, 0.32];
    var exhaust = [0.95, 0.42, 0.12];

    // Sharp drooping nose + compact blended fuselage
    b.prismZ(-5.0, 0.10, 0.10, -1.9, 1.10, 0.66, -0.10, 0.0, camo);
    b.prismZ(-1.9, 1.95, 0.78, 2.9, 2.05, 0.76, 0.0, 0.0, body);
    b.prismZ(2.9, 1.90, 0.70, 4.0, 1.45, 0.52, 0.0, 0.0, camo);
    // Bubble canopy
    b.prismZ(-2.3, 0.40, 0.20, -0.6, 0.68, 0.50, 0.30, 0.54, canopy);
    b.prismZ(-0.6, 0.68, 0.50, 0.8, 0.42, 0.22, 0.54, 0.36, canopy);
    // Aggressive LERX strakes + swept wings
    b.mirrorWing([0.65, -2.0], [0.95, 0.2], [1.9, -0.2], [1.9, 0.8], 0.04, 0.02, 0.16, camo);
    b.mirrorWing([1.1, -0.2], [1.1, 2.4], [5.1, 1.45], [5.0, 2.3], 0.02, -0.05, 0.15, body);
    // Wingtip red tactical stripes
    b.box(-4.95, 0.0, 1.85, 0.4, 0.17, 0.85, redStar);
    b.box(4.95, 0.0, 1.85, 0.4, 0.17, 0.85, redStar);
    // Tailplanes
    b.mirrorWing([0.9, 2.6], [0.9, 3.9], [2.95, 3.5], [2.8, 4.1], 0.0, 0.0, 0.11, camo);
    // Wide-set slightly canted twin fins
    b.mirrorFin(0.95, 1.25, 0.30, 1.95, 1.8, 3.7, 2.65, 3.9, camo);
    // Wide-set twin engine nozzles
    b.box(-0.62, -0.05, 4.2, 0.48, 0.44, 0.5, exhaust);
    b.box(0.62, -0.05, 4.2, 0.48, 0.44, 0.5, exhaust);
    return b.build();
  }

  // ENEMY INTERCEPTOR (Dark crimson & charcoal bandit)
  function buildEnemyFighter() {
    var b = new MeshBuilder();
    var body = [0.24, 0.26, 0.30];
    var red = [0.85, 0.18, 0.16];
    var canopy = [0.95, 0.35, 0.15];

    b.prismZ(-4.8, 0.12, 0.12, -1.6, 1.15, 0.68, 0, 0, red);
    b.prismZ(-1.6, 1.7, 0.78, 3.1, 1.5, 0.68, 0, 0, body);
    b.prismZ(-2.0, 0.4, 0.2, 0.4, 0.6, 0.45, 0.3, 0.45, canopy);
    b.mirrorWing([0.8, -0.6], [0.8, 2.3], [4.9, 1.6], [4.7, 2.4], 0, -0.05, 0.16, body);
    b.mirrorWing([0.7, 2.4], [0.7, 3.7], [2.4, 3.2], [2.3, 3.8], 0, 0, 0.12, red);
    b.mirrorFin(0.55, 0.95, 0.3, 1.7, 1.8, 3.4, 2.5, 3.6, red);
    return b.build();
  }

  // ENEMY HEAVY BOMBER (Wide twin-engine military bomber)
  function buildBomber() {
    var b = new MeshBuilder();
    var body = [0.30, 0.34, 0.30];
    var wing = [0.24, 0.28, 0.26];
    var accent = [0.82, 0.22, 0.16];
    var cockpit = [0.92, 0.55, 0.18];

    b.prismZ(-7.5, 0.7, 0.7, -4.5, 2.0, 1.8, -0.1, 0.0, body);
    b.prismZ(-4.5, 2.2, 2.0, 5.5, 1.9, 1.7, 0.0, 0.0, body);
    b.prismZ(5.5, 1.8, 1.6, 8.2, 0.5, 0.7, 0.0, 0.2, wing);
    b.box(0, 0.85, -4.6, 1.4, 0.65, 2.2, cockpit);
    // Broad bomber wings
    b.mirrorWing([1.0, -2.0], [1.0, 2.4], [11.5, 0.8], [11.2, 2.8], 0.3, 0.1, 0.35, wing);
    // Engine pods under wings
    b.box(-4.2, -0.3, -0.5, 1.1, 1.0, 3.4, accent);
    b.box(4.2, -0.3, -0.5, 1.1, 1.0, 3.4, accent);
    // Tall single tail fin + tailplane
    b.mirrorWing([0.6, 5.8], [0.6, 8.0], [4.5, 7.0], [4.3, 8.1], 0.3, 0.3, 0.22, wing);
    b.box(0, 2.2, 7.0, 0.35, 3.4, 2.4, accent);
    return b.build();
  }

  // ENEMY NAVAL DESTROYER (Guided-missile warship)
  function buildDestroyer() {
    var b = new MeshBuilder();
    var hull = [0.36, 0.40, 0.44];
    var deck = [0.24, 0.27, 0.30];
    var superS = [0.46, 0.50, 0.54];
    var red = [0.82, 0.20, 0.18];

    // Pointed bow + main hull
    b.prismZ(-24, 0.8, 2.6, -14, 6.2, 3.8, 1.2, 1.6, hull);
    b.prismZ(-14, 6.4, 3.8, 18, 6.0, 3.5, 1.6, 1.5, hull);
    b.prismZ(18, 6.0, 3.4, 23, 4.2, 3.0, 1.5, 1.4, deck);
    // Bridge & superstructure
    b.box(0, 5.2, -3, 4.2, 3.8, 8.5, superS);
    b.box(0, 8.5, -2.5, 2.2, 3.0, 3.0, deck);
    // Radar mast
    b.box(0, 11.5, -2.5, 0.6, 3.5, 0.6, red);
    b.box(0, 13.0, -2.5, 3.6, 0.5, 0.5, red);
    // Fore & aft AA / SAM turrets
    b.box(0, 4.2, -12, 2.2, 1.6, 2.8, red);
    b.box(0, 4.2, 12, 2.6, 1.8, 3.4, red);
    return b.build();
  }

  // BOSS — AIRBORNE COMMAND FORTRESS (Massive flying-wing gunship)
  function buildBossFortress() {
    var b = new MeshBuilder();
    var armor = [0.20, 0.22, 0.26];
    var plate = [0.32, 0.35, 0.40];
    var core = [1.0, 0.22, 0.14];

    // Central armored command hull
    b.prismZ(-12, 3.0, 2.0, -4, 7.5, 4.2, 0, 0, plate);
    b.prismZ(-4, 8.0, 4.4, 10, 7.0, 3.8, 0, 0, armor);
    // Massive swept flying wings
    b.mirrorWing([3.5, -6.0], [3.5, 8.0], [28.0, 3.0], [27.0, 10.5], 0.2, -0.4, 1.4, armor);
    b.mirrorWing([6.0, -3.5], [6.0, 5.0], [20.0, 2.5], [19.5, 7.0], 1.1, 0.5, 0.5, plate);
    // Twin vertical command fins
    b.mirrorFin(5.5, 6.5, 1.5, 6.2, 3.0, 9.5, 5.5, 10.2, plate);
    // Glowing red weak-point cores / engines
    b.box(0, 2.4, -2.0, 3.4, 1.6, 4.2, core);
    b.box(-10.5, 0.5, 6.5, 2.8, 2.0, 3.2, core);
    b.box(10.5, 0.5, 6.5, 2.8, 2.0, 3.2, core);
    b.box(-18.0, 0.2, 8.2, 2.2, 1.6, 2.6, core);
    b.box(18.0, 0.2, 8.2, 2.2, 1.6, 2.6, core);
    return b.build();
  }

  // LOW-POLY VOLCANIC / ROCKY ISLAND
  function buildIsland(seed) {
    var b = new MeshBuilder();
    var sand = [0.78, 0.72, 0.52];
    var grass = [0.24, 0.48, 0.26];
    var rock = [0.38, 0.37, 0.35];
    var peak = [0.56, 0.55, 0.54];

    var sides = 7;
    var rBase = 1.0;
    var rMid = 0.62;
    var rTop = 0.24;
    var hMid = 0.26;
    var hTop = 0.78;

    function ringPt(i, radius, y, jitter) {
      var ang = (i / sides) * Math.PI * 2;
      var j = 1.0 + Math.sin(ang * 3 + seed) * jitter;
      return [Math.cos(ang) * radius * j, y, Math.sin(ang) * radius * j];
    }

    var apex = [Math.sin(seed) * 0.08, 1.0, Math.cos(seed) * 0.08];
    for (var i = 0; i < sides; i++) {
      var next = (i + 1) % sides;
      var p0 = ringPt(i, rBase, 0.0, 0.16);
      var p1 = ringPt(next, rBase, 0.0, 0.16);
      var m0 = ringPt(i, rMid, hMid, 0.14);
      var m1 = ringPt(next, rMid, hMid, 0.14);
      var t0 = ringPt(i, rTop, hTop, 0.12);
      var t1 = ringPt(next, rTop, hTop, 0.12);

      b.quad(p0, m0, m1, p1, i % 2 === 0 ? sand : grass);
      b.quad(m0, t0, t1, m1, i % 2 === 0 ? grass : rock);
      b.tri(t0, apex, t1, peak);
    }
    return b.build();
  }

  // FLAT-SHADED CLOUD CLUSTER
  function buildCloud() {
    var b = new MeshBuilder();
    var c1 = [0.95, 0.97, 1.0];
    var c2 = [0.87, 0.91, 0.96];
    b.box(0, 0, 0, 26, 7, 18, c1);
    b.box(-11, -1.5, 3, 16, 5.5, 13, c2);
    b.box(12, -1.2, -2, 17, 5.8, 14, c2);
    b.box(2, 3.8, -1, 14, 4.5, 11, c1);
    return b.build();
  }

  // OCEAN TILE (Large subdivided grid for crisp wave shimmer / horizon)
  function buildOcean() {
    var b = new MeshBuilder();
    var size = 5600;
    var step = 280;
    var half = size * 0.5;
    var cA = [0.06, 0.30, 0.54];
    var cB = [0.07, 0.33, 0.58];
    for (var x = -half; x < half; x += step) {
      for (var z = -half; z < half; z += step) {
        var col = (((x / step) + (z / step)) & 1) === 0 ? cA : cB;
        b.quad(
          [x, 0, z],
          [x, 0, z + step],
          [x + step, 0, z + step],
          [x + step, 0, z],
          col
        );
      }
    }
    return b.build();
  }

  // AIM-9 / R-73 MISSILE
  function buildMissile() {
    var b = new MeshBuilder();
    var white = [0.95, 0.95, 0.96];
    var tip = [0.95, 0.25, 0.15];
    b.prismZ(-2.2, 0.08, 0.08, -1.4, 0.26, 0.26, 0, 0, tip);
    b.prismZ(-1.4, 0.26, 0.26, 1.8, 0.26, 0.26, 0, 0, white);
    b.box(0, 0, 1.3, 1.1, 0.06, 0.65, tip);
    b.box(0, 0, 1.3, 0.06, 1.1, 0.65, tip);
    return b.build();
  }

  // TRACER BOLT & OCTAHEDRON PARTICLE
  function buildTracer() {
    var b = new MeshBuilder();
    b.box(0, 0, 0, 0.22, 0.22, 4.6, [1.0, 0.92, 0.45]);
    return b.build();
  }

  function buildOctahedron() {
    var b = new MeshBuilder();
    var c = [1.0, 1.0, 1.0];
    var top = [0, 1, 0], bot = [0, -1, 0];
    var p0 = [1, 0, 0], p1 = [0, 0, 1], p2 = [-1, 0, 0], p3 = [0, 0, -1];
    b.tri(top, p1, p0, c); b.tri(top, p2, p1, c); b.tri(top, p3, p2, c); b.tri(top, p0, p3, c);
    b.tri(bot, p0, p1, c); b.tri(bot, p1, p2, c); b.tri(bot, p2, p3, c); b.tri(bot, p3, p0, c);
    return b.build();
  }

  IH.Meshes = {
    createAll: function () {
      return {
        f22: buildF22(),
        f15ex: buildF15EX(),
        mig29: buildMiG29(),
        enemyFighter: buildEnemyFighter(),
        bomber: buildBomber(),
        destroyer: buildDestroyer(),
        boss: buildBossFortress(),
        islandA: buildIsland(1.3),
        islandB: buildIsland(4.7),
        cloud: buildCloud(),
        ocean: buildOcean(),
        missile: buildMissile(),
        tracer: buildTracer(),
        particle: buildOctahedron()
      };
    }
  };
})(window);
