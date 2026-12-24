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

  // 4. B-1B LANCER (Supersonic variable-sweep heavy bomber, gunmetal charcoal, quad under-wing nacelles)
  function buildB1B() {
    var b = new MeshBuilder();
    var body = [0.28, 0.31, 0.34];
    var dark = [0.18, 0.20, 0.23];
    var trim = [0.42, 0.45, 0.49];
    var canopy = [0.14, 0.22, 0.30];
    var exhaust = [1.0, 0.56, 0.16];

    // Long needle nose + slender blended bomber fuselage
    b.prismZ(-8.4, 0.14, 0.14, -4.6, 1.35, 0.92, -0.06, 0.02, trim);
    b.prismZ(-4.6, 1.65, 1.05, 3.8, 1.85, 1.05, 0.02, 0.04, body);
    b.prismZ(3.8, 1.75, 0.96, 6.8, 0.65, 0.52, 0.04, 0.12, dark);
    // Nose chin stability vanes (B-1B signature)
    b.mirrorWing([0.45, -6.4], [0.45, -5.6], [1.25, -5.9], [1.2, -5.5], -0.18, -0.24, 0.08, dark);
    // Recessed flight-deck windows
    b.prismZ(-5.2, 0.72, 0.24, -3.5, 1.15, 0.38, 0.42, 0.54, canopy);
    // Swept variable-geometry wings (supersonic swept-back configuration)
    b.mirrorWing([0.9, -1.6], [0.9, 2.2], [8.8, 3.1], [8.4, 4.35], 0.05, -0.12, 0.20, body);
    // Wing root strakes
    b.mirrorWing([0.8, -3.2], [0.9, -1.2], [2.4, -0.5], [2.4, 1.2], 0.02, 0.02, 0.24, trim);
    // Twin under-wing paired engine nacelles (4 engines total)
    b.box(-2.25, -0.46, 1.35, 1.15, 0.62, 4.2, dark);
    b.box(2.25, -0.46, 1.35, 1.15, 0.62, 4.2, dark);
    // Quad afterburner nozzles
    b.box(-2.52, -0.46, 3.55, 0.38, 0.36, 0.45, exhaust);
    b.box(-1.98, -0.46, 3.55, 0.38, 0.36, 0.45, exhaust);
    b.box(1.98, -0.46, 3.55, 0.38, 0.36, 0.45, exhaust);
    b.box(2.52, -0.46, 3.55, 0.38, 0.36, 0.45, exhaust);
    // Tall swept vertical tail fin + mid-mounted cruciform horizontal stabilizers
    b.triDouble([0, 0.45, 3.6], [0, 0.45, 6.5], [0, 3.35, 6.95], dark);
    b.triDouble([0, 0.45, 3.6], [0, 3.35, 6.95], [0, 3.35, 5.45], dark);
    b.mirrorWing([0.12, 4.9], [0.12, 6.55], [3.6, 6.4], [3.4, 7.2], 1.55, 1.48, 0.14, trim);
    return b.build();
  }

  // 5. B-21 RAIDER (Next-gen stealth flying-wing bomber, pale ash-grey low-observable finish)
  function buildB21() {
    var b = new MeshBuilder();
    var body = [0.60, 0.63, 0.67];
    var light = [0.68, 0.71, 0.75];
    var dark = [0.34, 0.37, 0.41];
    var canopy = [0.12, 0.18, 0.24];
    var exhaust = [0.30, 0.68, 0.92]; // Shielded low-observable exhaust glow

    // Central blended lifting-body spine
    b.prismZ(-5.0, 0.25, 0.14, -1.8, 3.2, 0.95, -0.04, 0.16, light);
    b.prismZ(-1.8, 3.4, 0.98, 2.6, 2.8, 0.72, 0.16, 0.08, body);
    b.prismZ(2.6, 2.6, 0.66, 4.4, 0.4, 0.18, 0.08, 0.0, dark);
    // Flush angled stealth cockpit windows
    b.prismZ(-3.3, 0.95, 0.22, -1.6, 1.55, 0.34, 0.46, 0.60, canopy);
    // Recessed dorsal S-duct intakes
    b.box(-1.55, 0.44, -0.5, 0.72, 0.30, 2.4, dark);
    b.box(1.55, 0.44, -0.5, 0.72, 0.30, 2.4, dark);
    // Swept flying-wing inner section (W-shaped trailing edge)
    b.mirrorWing([1.2, -3.2], [1.2, 2.6], [5.2, 0.3], [4.6, 3.2], 0.08, 0.0, 0.38, body);
    // Outer flying-wing panels
    b.mirrorWing([4.8, 0.1], [4.4, 3.1], [9.8, 4.1], [9.2, 5.25], 0.0, -0.06, 0.20, light);
    // Flush dorsal exhaust troughs
    b.box(-1.35, 0.28, 2.2, 0.62, 0.14, 1.2, exhaust);
    b.box(1.35, 0.28, 2.2, 0.62, 0.14, 1.2, exhaust);
    return b.build();
  }

  // 6. F-16C FIGHTING FALCON (Sleek single-engine multirole, ventral chin intake, tall single tail)
  function buildF16C() {
    var b = new MeshBuilder();
    var body = [0.54, 0.58, 0.63];
    var dark = [0.30, 0.34, 0.39];
    var nose = [0.40, 0.44, 0.49];
    var canopy = [0.82, 0.66, 0.24];
    var accent = [0.22, 0.72, 0.92];
    var exhaust = [1.0, 0.54, 0.14];

    // Pointed radome + sleek blended fuselage
    b.prismZ(-5.2, 0.10, 0.10, -2.1, 1.05, 0.66, -0.06, 0.0, nose);
    b.prismZ(-2.1, 1.35, 0.78, 2.8, 1.45, 0.74, 0.0, 0.0, body);
    b.prismZ(2.8, 1.35, 0.70, 4.1, 0.92, 0.56, 0.0, 0.0, dark);
    // Signature ventral chin air intake
    b.box(0, -0.44, -0.6, 0.84, 0.42, 2.4, dark);
    // Frameless bubble canopy
    b.prismZ(-2.5, 0.40, 0.22, -0.8, 0.68, 0.54, 0.30, 0.56, canopy);
    b.prismZ(-0.8, 0.68, 0.54, 0.7, 0.40, 0.24, 0.56, 0.36, canopy);
    // LERX strakes + cropped-delta main wings + wingtip rails
    b.mirrorWing([0.55, -1.9], [0.75, 0.1], [1.45, -0.1], [1.45, 0.8], 0.02, 0.02, 0.14, dark);
    b.mirrorWing([0.75, -0.4], [0.75, 2.2], [4.9, 1.2], [4.8, 2.15], 0.02, -0.04, 0.14, body);
    b.box(-4.85, -0.04, 1.65, 0.14, 0.12, 1.4, accent);
    b.box(4.85, -0.04, 1.65, 0.14, 0.12, 1.4, accent);
    // Horizontal tailplanes
    b.mirrorWing([0.65, 2.5], [0.65, 3.85], [2.75, 3.35], [2.6, 3.95], -0.04, -0.08, 0.11, dark);
    // Single tall swept vertical tail fin
    b.triDouble([0, 0.36, 1.5], [0, 0.36, 3.85], [0, 2.45, 4.15], body);
    b.triDouble([0, 0.36, 1.5], [0, 2.45, 4.15], [0, 2.45, 3.1], body);
    // Ventral stability fins
    b.mirrorFin(0.38, 0.55, -0.32, -0.78, 2.1, 3.4, 2.5, 3.5, dark);
    // Single central afterburner nozzle
    b.box(0, 0.0, 4.25, 0.66, 0.62, 0.58, exhaust);
    return b.build();
  }

  // 7. A-10C WARTHOG (Straight broad CAS wings, protruding GAU-8 gun, high rear twin engines, H-tail)
  function buildA10C() {
    var b = new MeshBuilder();
    var body = [0.40, 0.44, 0.42];
    var dark = [0.24, 0.27, 0.26];
    var accent = [0.72, 0.74, 0.68];
    var gun = [0.16, 0.18, 0.20];
    var canopy = [0.14, 0.24, 0.34];
    var exhaust = [0.95, 0.58, 0.18];

    // Armored nose + rugged box fuselage + tail boom
    b.prismZ(-5.0, 0.36, 0.42, -2.4, 1.18, 0.92, -0.06, 0.0, body);
    b.prismZ(-2.4, 1.25, 0.98, 2.6, 1.20, 0.88, 0.0, 0.02, body);
    b.prismZ(2.6, 1.12, 0.82, 4.8, 0.68, 0.54, 0.02, 0.10, dark);
    // Signature protruding GAU-8 Avenger 30mm gatling cannon under nose
    b.box(0, -0.34, -5.25, 0.28, 0.28, 1.6, gun);
    // High-visibility armored canopy
    b.prismZ(-2.8, 0.46, 0.26, -1.1, 0.74, 0.54, 0.42, 0.68, canopy);
    b.prismZ(-1.1, 0.74, 0.54, 0.3, 0.50, 0.26, 0.68, 0.48, canopy);
    // Broad straight low-mounted CAS wings + underwing landing-gear fairings
    b.mirrorWing([0.62, -1.1], [0.62, 1.45], [7.2, -0.7], [7.2, 1.15], -0.18, -0.05, 0.20, body);
    b.box(-2.4, -0.34, 0.1, 0.52, 0.42, 1.9, dark);
    b.box(2.4, -0.34, 0.1, 0.52, 0.42, 1.9, dark);
    // Underwing Maverick/ordnance pylons
    b.box(-4.2, -0.32, 0.15, 0.26, 0.30, 1.5, accent);
    b.box(4.2, -0.32, 0.15, 0.26, 0.30, 1.5, accent);
    // Twin high-mounted rear turbofan engine nacelles (iconic A-10 silhouette)
    b.box(-1.22, 0.62, 1.85, 0.82, 0.80, 2.85, dark);
    b.box(1.22, 0.62, 1.85, 0.82, 0.80, 2.85, dark);
    b.box(-1.22, 0.62, 3.35, 0.52, 0.50, 0.38, exhaust);
    b.box(1.22, 0.62, 3.35, 0.52, 0.50, 0.38, exhaust);
    // Wide straight horizontal stabilizer + twin upright endplate H-tail fins
    b.mirrorWing([0.35, 3.7], [0.35, 4.9], [3.35, 3.8], [3.35, 4.85], 0.12, 0.12, 0.14, body);
    b.mirrorFin(3.32, 3.32, -0.18, 1.75, 3.75, 4.9, 4.05, 4.95, dark);
    return b.build();
  }

  // 8. F/A-18F SUPER HORNET (Naval ghost grey, long LERX, tandem canopy, twin canted tails, cruise pylons)
  function buildFA18F() {
    var b = new MeshBuilder();
    var body = [0.50, 0.56, 0.62];
    var dark = [0.28, 0.33, 0.39];
    var naval = [0.18, 0.46, 0.66];
    var canopy = [0.14, 0.24, 0.36];
    var exhaust = [1.0, 0.50, 0.14];

    // Slender naval radome + wide twin-engine fuselage
    b.prismZ(-5.5, 0.10, 0.10, -2.2, 1.12, 0.68, -0.05, 0.0, body);
    b.prismZ(-2.2, 1.88, 0.82, 3.0, 1.98, 0.78, 0.0, 0.0, body);
    b.prismZ(3.0, 1.85, 0.74, 4.2, 1.40, 0.54, 0.0, 0.0, dark);
    // Boxy side intakes
    b.box(-0.98, -0.10, -0.35, 0.56, 0.66, 2.8, dark);
    b.box(0.98, -0.10, -0.35, 0.56, 0.66, 2.8, dark);
    // Elongated tandem two-seat canopy
    b.prismZ(-3.0, 0.42, 0.22, -1.1, 0.70, 0.52, 0.32, 0.56, canopy);
    b.prismZ(-1.1, 0.70, 0.52, 1.1, 0.42, 0.24, 0.56, 0.36, canopy);
    // Long Super Hornet LERX strakes + moderately swept carrier wings
    b.mirrorWing([0.62, -2.5], [0.95, 0.0], [1.75, -0.3], [1.75, 0.8], 0.05, 0.03, 0.15, dark);
    b.mirrorWing([0.95, -0.4], [0.95, 2.1], [5.6, 0.95], [5.5, 2.05], 0.04, -0.04, 0.15, body);
    // Underwing naval cruise missiles (AGM-84 Harpoon pods)
    b.box(-2.8, -0.26, 0.85, 0.30, 0.28, 2.2, naval);
    b.box(2.8, -0.26, 0.85, 0.30, 0.28, 2.2, naval);
    // Wingtip missile rails
    b.box(-5.55, -0.04, 1.5, 0.14, 0.12, 1.35, naval);
    b.box(5.55, -0.04, 1.5, 0.14, 0.12, 1.35, naval);
    // Tailplanes
    b.mirrorWing([0.82, 2.6], [0.82, 4.0], [3.05, 3.6], [2.9, 4.25], -0.02, -0.04, 0.11, dark);
    // Outward-canted twin vertical tails with naval stripe
    b.mirrorFin(0.76, 1.48, 0.32, 1.98, 1.5, 3.55, 2.35, 3.75, naval);
    // Close-set twin afterburner nozzles
    b.box(-0.46, 0.0, 4.35, 0.46, 0.44, 0.52, exhaust);
    b.box(0.46, 0.0, 4.35, 0.46, 0.44, 0.52, exhaust);
    return b.build();
  }

  // 9. F-35 LIGHTNING II (Chiseled stealth charcoal, DSI intakes, gold canopy, single heavy stealth nozzle)
  function buildF35() {
    var b = new MeshBuilder();
    var body = [0.27, 0.30, 0.35];
    var trim = [0.44, 0.48, 0.54];
    var dark = [0.18, 0.20, 0.24];
    var canopy = [0.92, 0.72, 0.20];
    var exhaust = [0.42, 0.82, 1.0]; // High-energy blue-white stealth afterburner

    // Chiseled stealth nose + muscular single-engine stealth fuselage
    b.prismZ(-5.1, 0.12, 0.10, -2.0, 1.38, 0.78, -0.04, 0.02, trim);
    b.prismZ(-2.0, 1.98, 0.94, 2.7, 2.02, 0.86, 0.02, 0.02, body);
    b.prismZ(2.7, 1.82, 0.78, 4.0, 1.15, 0.62, 0.02, 0.02, dark);
    // Angular DSI side intakes
    b.box(-1.02, -0.02, -0.7, 0.46, 0.66, 2.2, trim);
    b.box(1.02, -0.02, -0.7, 0.46, 0.66, 2.2, trim);
    // Gold stealth canopy
    b.prismZ(-2.4, 0.46, 0.24, -0.7, 0.80, 0.52, 0.38, 0.60, canopy);
    b.prismZ(-0.7, 0.80, 0.52, 0.8, 0.46, 0.22, 0.60, 0.40, canopy);
    // Trapezoidal stealth wings with light RAM leading edges
    b.mirrorWing([0.92, -1.0], [0.92, 2.2], [5.15, 0.95], [5.0, 2.05], 0.04, -0.04, 0.16, body);
    b.mirrorWing([0.92, -1.05], [0.92, -0.65], [5.15, 0.90], [5.1, 1.15], 0.06, -0.02, 0.12, trim);
    // Stealth horizontal stabilizers
    b.mirrorWing([0.78, 2.55], [0.78, 3.95], [2.85, 3.5], [2.7, 4.15], 0.0, 0.0, 0.12, dark);
    // Outward-canted twin stealth vertical tails
    b.mirrorFin(0.70, 1.48, 0.34, 1.88, 1.65, 3.65, 2.5, 3.9, trim);
    // Single massive serrated stealth afterburner nozzle
    b.box(0, 0.0, 4.22, 0.86, 0.76, 0.62, exhaust);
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

  // =========================================================
  // LEVEL 2: LAND TERRAIN, MESAS, BOMBS & GROUND UNITS
  // =========================================================

  // LAND TERRAIN TILE (Subdivided arid steppe/desert grid)
  function buildLand() {
    var b = new MeshBuilder();
    var size = 5600;
    var step = 280;
    var half = size * 0.5;
    var cA = [0.58, 0.48, 0.32];
    var cB = [0.53, 0.44, 0.29];
    var cC = [0.48, 0.45, 0.28];
    for (var x = -half; x < half; x += step) {
      for (var z = -half; z < half; z += step) {
        var idx = Math.abs(Math.round(x / step) * 3 + Math.round(z / step) * 5) % 3;
        var col = idx === 0 ? cA : (idx === 1 ? cB : cC);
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

  // FLAT-TOPPED DESERT MESA / ROCKY PLATEAU
  function buildMesa(seed) {
    var b = new MeshBuilder();
    var baseCol = [0.64, 0.50, 0.33];
    var cliffCol = [0.54, 0.36, 0.24];
    var capCol = [0.68, 0.54, 0.36];

    var sides = 7;
    var rBase = 1.0;
    var rMid = 0.72;
    var rTop = 0.58;
    var hMid = 0.42;
    var hTop = 1.0;

    function ringPt(i, radius, y, jitter) {
      var ang = (i / sides) * Math.PI * 2;
      var j = 1.0 + Math.sin(ang * 3 + seed) * jitter;
      return [Math.cos(ang) * radius * j, y, Math.sin(ang) * radius * j];
    }

    var centerTop = [0, hTop, 0];
    for (var i = 0; i < sides; i++) {
      var next = (i + 1) % sides;
      var p0 = ringPt(i, rBase, 0.0, 0.14);
      var p1 = ringPt(next, rBase, 0.0, 0.14);
      var m0 = ringPt(i, rMid, hMid, 0.12);
      var m1 = ringPt(next, rMid, hMid, 0.12);
      var t0 = ringPt(i, rTop, hTop, 0.10);
      var t1 = ringPt(next, rTop, hTop, 0.10);

      b.quad(p0, m0, m1, p1, baseCol);
      b.quad(m0, t0, t1, m1, cliffCol);
      b.tri(t0, centerTop, t1, capCol);
    }
    return b.build();
  }

  // PRECISION GUIDED BOMB (JDAM / GBU-57)
  function buildBomb() {
    var b = new MeshBuilder();
    var olive = [0.28, 0.33, 0.24];
    var band = [0.96, 0.78, 0.16];
    var fin = [0.20, 0.22, 0.24];
    b.prismZ(-2.2, 0.12, 0.12, -1.2, 0.62, 0.62, 0, 0, band);
    b.prismZ(-1.2, 0.66, 0.66, 1.4, 0.62, 0.62, 0, 0, olive);
    b.prismZ(1.4, 0.60, 0.60, 2.2, 0.32, 0.32, 0, 0, fin);
    b.box(0, 0, 1.75, 1.5, 0.08, 0.85, fin);
    b.box(0, 0, 1.75, 0.08, 1.5, 0.85, fin);
    return b.build();
  }

  // GROUND UNIT 1: MAIN BATTLE TANK
  function buildTank() {
    var b = new MeshBuilder();
    var armor = [0.34, 0.36, 0.28];
    var tread = [0.16, 0.17, 0.16];
    var turret = [0.40, 0.42, 0.34];
    var red = [0.85, 0.20, 0.16];

    // Heavy treads
    b.box(-3.6, 1.2, 0, 1.6, 2.4, 12.2, tread);
    b.box(3.6, 1.2, 0, 1.6, 2.4, 12.2, tread);
    // Sloped armored hull
    b.prismZ(-6.4, 5.8, 1.8, -4.4, 6.2, 2.6, 1.6, 2.2, armor);
    b.prismZ(-4.4, 6.2, 2.6, 5.8, 6.0, 2.4, 2.2, 2.2, armor);
    // Turret + red tactical stripe
    b.box(0, 4.3, -0.2, 4.6, 2.1, 5.6, turret);
    b.box(0, 5.5, 0.4, 3.2, 0.5, 2.2, red);
    // Main cannon barrel
    b.box(0, 4.5, -6.2, 0.65, 0.65, 7.6, tread);
    return b.build();
  }

  // GROUND UNIT 2: MOBILE SAM BATTERY
  function buildSamSite() {
    var b = new MeshBuilder();
    var chassis = [0.30, 0.33, 0.28];
    var dark = [0.18, 0.19, 0.20];
    var tube = [0.76, 0.78, 0.72];
    var red = [0.92, 0.22, 0.18];

    // Heavy wheeled/tracked carrier
    b.box(0, 1.8, 0, 6.4, 2.8, 13.5, chassis);
    b.box(0, 3.8, -4.4, 5.6, 2.4, 3.8, dark);
    // Angled quad SAM launch tubes
    b.prismZ(-1.8, 5.0, 2.2, 5.2, 5.0, 2.2, 6.2, 3.6, tube);
    b.box(0, 6.8, -1.6, 5.2, 1.2, 0.8, red);
    // Tracking radar mast
    b.box(0, 6.2, 3.2, 1.0, 4.2, 1.0, dark);
    b.box(0, 8.6, 3.2, 4.6, 1.8, 0.6, red);
    return b.build();
  }

  // GROUND UNIT 3: AA FLAK EMPLACEMENT
  function buildAATurret() {
    var b = new MeshBuilder();
    var concrete = [0.50, 0.48, 0.44];
    var gun = [0.24, 0.26, 0.28];
    var red = [0.88, 0.22, 0.16];

    // Fortified bunker ring base
    b.box(0, 1.8, 0, 10.5, 3.6, 10.5, concrete);
    b.box(0, 4.4, 0, 5.6, 2.4, 5.6, gun);
    b.box(0, 5.8, 0, 3.6, 0.7, 3.6, red);
    // Twin elevated flak barrels
    b.prismZ(-6.0, 0.55, 0.55, -0.5, 0.7, 0.7, 7.6, 4.8, gun);
    b.box(-1.1, 6.2, -3.2, 0.55, 0.55, 6.2, gun);
    b.box(1.1, 6.2, -3.2, 0.55, 0.55, 6.2, gun);
    return b.build();
  }

  // GROUND UNIT 4: COMMAND BUNKER / DEPOT
  function buildBunker() {
    var b = new MeshBuilder();
    var concrete = [0.46, 0.45, 0.42];
    var steel = [0.26, 0.29, 0.33];
    var core = [0.96, 0.34, 0.14];

    // Massive reinforced concrete base
    b.prismZ(-13, 18, 5.5, 13, 18, 5.5, 2.75, 2.75, concrete);
    b.box(0, 7.0, 0, 13.5, 3.6, 15.0, steel);
    // Glowing command vents & radar dome
    b.box(0, 9.8, -3.5, 5.5, 2.8, 5.5, core);
    b.box(-7.5, 6.4, 4.0, 2.2, 2.2, 6.0, core);
    b.box(7.5, 6.4, 4.0, 2.2, 2.2, 6.0, core);
    // Comms tower
    b.box(0, 12.6, 4.2, 1.4, 6.4, 1.4, steel);
    b.box(0, 15.6, 4.2, 6.2, 0.9, 0.9, core);
    return b.build();
  }

  // LEVEL 2 BOSS: LAND DREADNOUGHT (Massive mobile armored fortress)
  function buildLandBoss() {
    var b = new MeshBuilder();
    var armor = [0.22, 0.24, 0.26];
    var plate = [0.36, 0.38, 0.40];
    var tread = [0.13, 0.14, 0.15];
    var core = [1.0, 0.24, 0.14];

    // Quad giant armored caterpillar treads
    b.box(-14.5, 3.0, -10, 5.2, 6.0, 18, tread);
    b.box(14.5, 3.0, -10, 5.2, 6.0, 18, tread);
    b.box(-14.5, 3.0, 11, 5.2, 6.0, 18, tread);
    b.box(14.5, 3.0, 11, 5.2, 6.0, 18, tread);
    // Central armored hull
    b.prismZ(-25, 16, 6.0, -14, 24, 9.0, 4.8, 6.4, plate);
    b.prismZ(-14, 25, 9.2, 21, 23, 8.6, 6.4, 6.2, armor);
    // Upper command citadel
    b.box(0, 13.0, -2, 14.0, 5.6, 18.0, plate);
    b.box(0, 17.5, 1, 8.0, 4.0, 8.5, armor);
    // Twin heavy AA/railgun turrets
    b.box(-8.5, 11.8, -14, 4.6, 3.0, 6.5, core);
    b.box(8.5, 11.8, -14, 4.6, 3.0, 6.5, core);
    b.box(-8.5, 12.6, -21, 1.1, 1.1, 10.5, tread);
    b.box(8.5, 12.6, -21, 1.1, 1.1, 10.5, tread);
    // Glowing reactor cores & SAM bays
    b.box(0, 20.6, 1, 5.0, 2.4, 5.0, core);
    b.box(-11.5, 11.2, 12, 4.2, 3.4, 7.2, core);
    b.box(11.5, 11.2, 12, 4.2, 3.4, 7.2, core);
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

  // CRUISE MISSILE / MAVERICK (AGM-84 Harpoon / AGM-65 / JASSM — heavier winged strike missile)
  function buildCruiseMissile() {
    var b = new MeshBuilder();
    var body = [0.88, 0.90, 0.94];
    var nose = [0.20, 0.82, 1.0];
    var fin = [1.0, 0.64, 0.14];
    b.prismZ(-2.8, 0.12, 0.12, -1.6, 0.42, 0.42, 0, 0, nose);
    b.prismZ(-1.6, 0.42, 0.42, 2.2, 0.38, 0.38, 0, 0, body);
    // Stub cruise wings + tail fins
    b.box(0, 0, 0.1, 2.2, 0.08, 0.85, fin);
    b.box(0, 0, 1.75, 1.25, 0.07, 0.6, nose);
    b.box(0, 0, 1.75, 0.07, 1.25, 0.6, nose);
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

  // =========================================================
  // LEVEL 3: CHRISTMAS THEME (SANTA'S SLEIGH, PRESENTS, HOUSES & HOLIDAY FOES)
  // =========================================================

  // SANTA'S SLEIGH + REINDEER TEAM (nose points -Z)
  function buildSantaSleigh() {
    var b = new MeshBuilder();
    var red = [0.88, 0.12, 0.14];
    var darkRed = [0.62, 0.08, 0.10];
    var gold = [0.98, 0.80, 0.22];
    var white = [0.96, 0.97, 1.0];
    var skin = [0.96, 0.78, 0.64];
    var sack = [0.46, 0.28, 0.15];
    var green = [0.14, 0.68, 0.26];
    var blue = [0.20, 0.56, 0.96];
    var deer = [0.52, 0.34, 0.20];
    var antler = [0.76, 0.64, 0.46];
    var rudolphNose = [1.0, 0.14, 0.12];

    // Twin curved gold runners underneath sleigh
    b.box(-1.35, -0.85, 1.2, 0.18, 0.18, 6.4, gold);
    b.box(1.35, -0.85, 1.2, 0.18, 0.18, 6.4, gold);
    // Upturned runner tips at front
    b.prismZ(-2.55, 0.18, 0.18, -1.9, 0.18, 0.18, -0.25, -0.85, gold);
    // Runner struts
    b.box(-1.35, -0.45, -0.6, 0.14, 0.7, 0.18, gold);
    b.box(1.35, -0.45, -0.6, 0.14, 0.7, 0.18, gold);
    b.box(-1.35, -0.45, 2.8, 0.14, 0.7, 0.18, gold);
    b.box(1.35, -0.45, 2.8, 0.14, 0.7, 0.18, gold);

    // Classic red sleigh hull + high curved back
    b.prismZ(-2.2, 2.2, 0.85, -0.8, 2.7, 1.1, 0.15, 0.1, red);
    b.box(0, 0.15, 1.3, 2.75, 1.05, 4.2, red);
    b.box(0, 0.85, 3.25, 2.75, 1.2, 0.45, darkRed);
    // Gold side rails
    b.box(-1.42, 0.72, 1.3, 0.16, 0.18, 4.4, gold);
    b.box(1.42, 0.72, 1.3, 0.16, 0.18, 4.4, gold);

    // Overflowing toy sack & colorful gift boxes in back
    b.box(0, 1.15, 2.25, 2.0, 1.35, 1.65, sack);
    b.box(-0.55, 1.95, 2.05, 0.65, 0.65, 0.65, green);
    b.box(0.45, 2.0, 2.35, 0.7, 0.7, 0.7, blue);
    b.box(0.0, 2.15, 1.75, 0.55, 0.55, 0.55, gold);

    // Santa Claus seated in the sleigh!
    b.box(0, 1.1, 0.45, 1.25, 1.2, 0.95, red);      // Jolly red torso
    b.box(0, 0.95, 0.45, 1.32, 0.22, 1.0, [0.12, 0.12, 0.14]); // Black belt
    b.box(0, 0.95, -0.06, 0.34, 0.28, 0.1, gold);  // Gold belt buckle
    b.box(0, 1.85, 0.4, 0.72, 0.68, 0.68, skin);   // Head
    b.box(0, 1.66, 0.02, 0.76, 0.52, 0.32, white); // Bushy white beard
    b.box(0, 2.22, 0.4, 0.84, 0.20, 0.82, white);  // Hat brim
    b.prismZ(0.15, 0.62, 0.55, 0.95, 0.18, 0.18, 2.52, 2.65, red); // Hat cone
    b.box(0, 2.68, 1.02, 0.28, 0.28, 0.28, white); // White pom-pom

    // Reins connecting sleigh to reindeer team
    b.box(-0.95, 0.45, -4.6, 0.06, 0.06, 5.4, gold);
    b.box(0.95, 0.45, -4.6, 0.06, 0.06, 5.4, gold);

    // Helper to stamp a low-poly flying reindeer at (rx, ry, rz)
    function addReindeer(rx, ry, rz, isRudolph) {
      b.box(rx, ry, rz, 0.62, 0.68, 1.55, deer);           // Body
      b.box(rx, ry + 0.52, rz - 0.62, 0.38, 0.58, 0.44, deer); // Neck
      b.box(rx, ry + 0.78, rz - 0.92, 0.42, 0.38, 0.68, deer); // Head
      // Antlers
      b.box(rx - 0.24, ry + 1.18, rz - 0.78, 0.08, 0.48, 0.08, antler);
      b.box(rx + 0.24, ry + 1.18, rz - 0.78, 0.08, 0.48, 0.08, antler);
      b.box(rx - 0.36, ry + 1.32, rz - 0.80, 0.26, 0.08, 0.08, antler);
      b.box(rx + 0.36, ry + 1.32, rz - 0.80, 0.26, 0.08, 0.08, antler);
      // Tucked flying legs
      b.box(rx - 0.2, ry - 0.45, rz - 0.45, 0.14, 0.45, 0.18, deer);
      b.box(rx + 0.2, ry - 0.45, rz - 0.45, 0.14, 0.45, 0.18, deer);
      b.box(rx - 0.2, ry - 0.45, rz + 0.48, 0.14, 0.45, 0.18, deer);
      b.box(rx + 0.2, ry - 0.45, rz + 0.48, 0.14, 0.45, 0.18, deer);
      // Red collar + Rudolph's glowing red nose!
      b.box(rx, ry + 0.28, rz - 0.58, 0.48, 0.14, 0.48, red);
      if (isRudolph) {
        b.box(rx, ry + 0.76, rz - 1.32, 0.28, 0.28, 0.28, rudolphNose);
      }
    }

    // 2 pairs of reindeer + Rudolph leading the wedge out front!
    addReindeer(-1.05, 0.15, -3.9, false);
    addReindeer(1.05, 0.15, -3.9, false);
    addReindeer(-1.05, 0.22, -6.3, false);
    addReindeer(1.05, 0.22, -6.3, false);
    addReindeer(0.0, 0.32, -8.5, true); // Rudolph!

    return b.build();
  }

  // WRAPPED PRESENT BOX BOMB (colorful box + cross ribbons + top bow)
  function buildPresent(boxCol, ribbonCol) {
    var b = new MeshBuilder();
    b.box(0, 0, 0, 1.9, 1.7, 1.9, boxCol);
    // Crossed wrapping ribbons
    b.box(0, 0, 0, 2.02, 1.78, 0.38, ribbonCol);
    b.box(0, 0, 0, 0.38, 1.78, 2.02, ribbonCol);
    // 3D festive bow loops on top
    b.box(-0.42, 1.05, 0, 0.65, 0.38, 0.36, ribbonCol);
    b.box(0.42, 1.05, 0, 0.65, 0.38, 0.36, ribbonCol);
    b.box(0, 1.05, -0.42, 0.36, 0.38, 0.65, ribbonCol);
    b.box(0, 1.05, 0.42, 0.36, 0.38, 0.65, ribbonCol);
    return b.build();
  }

  // LEVEL 3 SNOWY GROUND TILE (Moonlit winter snowfield)
  function buildSnowGround() {
    var b = new MeshBuilder();
    var size = 5600;
    var step = 280;
    var half = size * 0.5;
    var cA = [0.76, 0.84, 0.94];
    var cB = [0.70, 0.79, 0.90];
    var cC = [0.81, 0.88, 0.96];
    for (var x = -half; x < half; x += step) {
      for (var z = -half; z < half; z += step) {
        var idx = Math.abs(Math.round(x / step) * 3 + Math.round(z / step) * 5) % 3;
        var col = idx === 0 ? cA : (idx === 1 ? cB : cC);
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

  // SNOW-CAPPED PINE MOUNTAIN (Level 3 terrain obstacle)
  function buildSnowMountain(seed) {
    var b = new MeshBuilder();
    var pineCol = [0.10, 0.28, 0.22];
    var rockCol = [0.34, 0.40, 0.50];
    var snowCol = [0.90, 0.94, 0.99];

    var sides = 8;
    var rBase = 1.0;
    var rMid = 0.60;
    var rTop = 0.22;
    var hMid = 0.34;
    var hTop = 0.78;
    var hPeak = 1.0;

    function ringPt(i, radius, y, jitter) {
      var ang = (i / sides) * Math.PI * 2;
      var j = 1.0 + Math.sin(ang * 3 + seed) * jitter;
      return [Math.cos(ang) * radius * j, y, Math.sin(ang) * radius * j];
    }

    var peak = [0, hPeak, 0];
    for (var i = 0; i < sides; i++) {
      var next = (i + 1) % sides;
      var p0 = ringPt(i, rBase, 0.0, 0.16);
      var p1 = ringPt(next, rBase, 0.0, 0.16);
      var m0 = ringPt(i, rMid, hMid, 0.14);
      var m1 = ringPt(next, rMid, hMid, 0.14);
      var t0 = ringPt(i, rTop, hTop, 0.10);
      var t1 = ringPt(next, rTop, hTop, 0.10);

      b.quad(p0, m0, m1, p1, pineCol);
      b.quad(m0, t0, t1, m1, rockCol);
      b.tri(t0, peak, t1, snowCol);
    }
    return b.build();
  }

  // CHRISTMAS HOUSE TARGET (Snowy roof, chimney, warm glowing yellow windows, decorated pine)
  function buildXmasHouse() {
    var b = new MeshBuilder();
    var wall = [0.68, 0.32, 0.22];
    var trim = [0.92, 0.94, 0.98];
    var roof = [0.94, 0.96, 1.0];
    var roofRed = [0.76, 0.16, 0.16];
    var winGlow = [1.0, 0.88, 0.30];
    var door = [0.42, 0.22, 0.12];
    var brick = [0.56, 0.18, 0.14];
    var pine = [0.10, 0.46, 0.22];
    var gold = [1.0, 0.84, 0.20];

    // Main house walls
    b.box(0, 5.5, 0, 15.0, 11.0, 13.0, wall);
    // Warm glowing yellow windows (front, back, sides)
    b.box(-4.2, 6.2, -6.6, 2.8, 3.0, 0.3, winGlow);
    b.box(4.2, 6.2, -6.6, 2.8, 3.0, 0.3, winGlow);
    b.box(-4.2, 6.2, 6.6, 2.8, 3.0, 0.3, winGlow);
    b.box(4.2, 6.2, 6.6, 2.8, 3.0, 0.3, winGlow);
    b.box(-7.6, 6.2, 0, 0.3, 3.0, 3.8, winGlow);
    b.box(7.6, 6.2, 0, 0.3, 3.0, 3.8, winGlow);
    // Front door + festive red/green wreath
    b.box(0, 3.4, -6.6, 2.8, 5.6, 0.35, door);
    b.box(0, 4.4, -6.85, 1.3, 1.3, 0.25, pine);
    // Pitched snowy roof (prism tapering to ridge along Z)
    b.prismZ(-7.4, 17.4, 1.2, 7.4, 17.4, 1.2, 11.4, 11.4, roofRed);
    b.prismZ(-7.2, 16.4, 3.0, 7.2, 16.4, 3.0, 13.0, 13.0, roof);
    b.prismZ(-7.0, 9.6, 3.2, 7.0, 9.6, 3.2, 15.6, 15.6, roof);
    b.prismZ(-6.8, 3.0, 2.2, 6.8, 3.0, 2.2, 17.6, 17.6, trim);
    // Brick chimney with snow rim
    b.box(4.8, 16.4, 2.5, 2.6, 5.2, 2.6, brick);
    b.box(4.8, 19.1, 2.5, 3.0, 0.7, 3.0, roof);
    // Decorated Christmas tree in front yard
    b.box(-10.8, 2.2, -5.0, 1.2, 4.4, 1.2, door);
    b.box(-10.8, 5.2, -5.0, 5.2, 3.2, 5.2, pine);
    b.box(-10.8, 8.2, -5.0, 3.6, 2.8, 3.6, pine);
    b.box(-10.8, 10.6, -5.0, 2.0, 2.2, 2.0, pine);
    b.box(-10.8, 12.2, -5.0, 1.1, 1.1, 1.1, gold);
    return b.build();
  }

  // CHRISTMAS MANSION / TOWN HALL (Wave 3 heavy house target)
  function buildXmasMansion() {
    var b = new MeshBuilder();
    var wall = [0.76, 0.66, 0.54];
    var red = [0.82, 0.16, 0.18];
    var roof = [0.94, 0.96, 1.0];
    var winGlow = [1.0, 0.88, 0.30];
    var gold = [1.0, 0.82, 0.22];

    // Grand hall base + side wings
    b.box(0, 6.5, 0, 24.0, 13.0, 14.0, wall);
    b.box(-13.0, 5.0, 2.0, 8.0, 10.0, 12.0, wall);
    b.box(13.0, 5.0, 2.0, 8.0, 10.0, 12.0, wall);
    // Snow roofs + red festive eaves
    b.box(0, 13.8, 0, 25.4, 1.6, 15.4, red);
    b.box(0, 16.0, 0, 21.0, 3.0, 12.0, roof);
    b.box(-13.0, 11.2, 2.0, 9.0, 2.4, 13.0, roof);
    b.box(13.0, 11.2, 2.0, 9.0, 2.4, 13.0, roof);
    // Central clock / bell steeple
    b.box(0, 20.5, 0, 6.8, 6.8, 6.8, red);
    b.box(0, 24.8, 0, 4.4, 2.6, 4.4, roof);
    b.box(0, 27.0, 0, 1.8, 2.2, 1.8, gold);
    // Rows of glowing warm windows
    for (var wx = -8; wx <= 8; wx += 4) {
      b.box(wx, 5.2, -7.2, 2.2, 2.8, 0.3, winGlow);
      b.box(wx, 9.6, -7.2, 2.2, 2.8, 0.3, winGlow);
      b.box(wx, 5.2, 7.2, 2.2, 2.8, 0.3, winGlow);
      b.box(wx, 9.6, 7.2, 2.2, 2.8, 0.3, winGlow);
    }
    b.box(0, 20.5, -3.55, 2.8, 2.8, 0.3, winGlow);
    return b.build();
  }

  // GRINCH AA SNOWMAN (Flak turret enemy)
  function buildGrinchSnowman() {
    var b = new MeshBuilder();
    var snow = [0.92, 0.95, 1.0];
    var grinch = [0.22, 0.72, 0.20];
    var dark = [0.14, 0.15, 0.18];
    var red = [0.92, 0.18, 0.16];
    var carrot = [1.0, 0.48, 0.10];

    // Stacked snowman body
    b.box(0, 3.2, 0, 8.6, 6.4, 8.6, snow);
    b.box(0, 8.6, 0, 6.4, 4.8, 6.4, snow);
    b.box(0, 12.6, 0, 4.4, 3.8, 4.4, snow);
    // Grinch-green scarf
    b.box(0, 10.7, 0, 5.4, 1.1, 5.4, grinch);
    // Evil eyes + carrot nose
    b.box(-1.0, 13.2, -2.3, 0.7, 0.7, 0.3, red);
    b.box(1.0, 13.2, -2.3, 0.7, 0.7, 0.3, red);
    b.box(0, 12.2, -3.2, 0.75, 0.75, 2.2, carrot);
    // Top hat with red band
    b.box(0, 14.7, 0, 5.8, 0.6, 5.8, dark);
    b.box(0, 16.5, 0, 3.8, 3.2, 3.8, dark);
    b.box(0, 15.3, 0, 4.0, 0.7, 4.0, red);
    // Twin candy-cane AA flak cannons mounted on shoulders
    b.box(-4.2, 9.6, -2.5, 1.0, 1.0, 6.5, red);
    b.box(4.2, 9.6, -2.5, 1.0, 1.0, 6.5, red);
    b.box(-4.2, 9.6, -4.5, 1.1, 1.1, 1.4, snow);
    b.box(4.2, 9.6, -4.5, 1.1, 1.1, 1.4, snow);
    return b.build();
  }

  // NAUGHTY-LIST SAM BATTERY (Weaponized Christmas Tree Launcher)
  function buildNaughtySam() {
    var b = new MeshBuilder();
    var pine = [0.10, 0.44, 0.20];
    var base = [0.46, 0.14, 0.14];
    var red = [0.94, 0.18, 0.16];
    var white = [0.96, 0.96, 1.0];
    var gold = [1.0, 0.84, 0.22];

    // Armored sleigh base
    b.box(0, 1.6, 0, 9.2, 3.2, 11.0, base);
    // Tiered Christmas tree camo tower
    b.box(0, 5.2, 0.5, 8.2, 4.0, 8.2, pine);
    b.box(0, 8.8, 0.5, 6.0, 3.6, 6.0, pine);
    b.box(0, 11.8, 0.5, 3.8, 2.8, 3.8, pine);
    // Glowing star radar on top
    b.box(0, 14.2, 0.5, 2.2, 2.2, 0.8, gold);
    // Angled candy-cane SAM tubes sticking out front
    b.prismZ(-3.2, 4.2, 1.8, 1.8, 4.2, 1.8, 9.5, 5.5, white);
    b.box(0, 9.8, -3.2, 4.4, 1.2, 1.0, red);
    return b.build();
  }

  // GRINCH PATROL SLEIGH-FIGHTER (Aerial enemy in Level 3)
  function buildGrinchFighter() {
    var b = new MeshBuilder();
    var grinch = [0.22, 0.68, 0.18];
    var dark = [0.16, 0.24, 0.16];
    var red = [0.90, 0.16, 0.16];
    var glow = [1.0, 0.86, 0.18];

    b.prismZ(-5.2, 0.20, 0.20, -1.6, 1.6, 0.9, -0.05, 0.0, grinch);
    b.prismZ(-1.6, 1.7, 0.95, 3.4, 1.4, 0.7, 0.0, 0.0, dark);
    b.box(0, 0.55, -0.8, 0.9, 0.45, 1.8, glow);
    b.mirrorWing([0.8, -1.2], [0.8, 1.8], [5.2, -0.6], [4.9, 0.9], 0.0, -0.1, 0.16, grinch);
    b.mirrorWing([0.7, 2.0], [0.7, 3.4], [2.6, 2.9], [2.5, 3.5], 0.0, 0.0, 0.12, red);
    b.mirrorFin(0.7, 1.2, 0.35, 1.9, 1.6, 3.2, 2.3, 3.4, red);
    return b.build();
  }

  // LEVEL 3 BOSS: ABOMINABLE SNOWMAN FORTRESS (Giant mobile evil snowman citadel)
  function buildSnowmanBoss() {
    var b = new MeshBuilder();
    var snow = [0.90, 0.94, 0.99];
    var ice = [0.64, 0.84, 0.98];
    var grinch = [0.18, 0.62, 0.20];
    var dark = [0.12, 0.14, 0.18];
    var red = [0.96, 0.16, 0.16];
    var carrot = [1.0, 0.48, 0.10];

    // Giant sleigh-fortress treads
    b.box(-14.0, 2.8, 0, 5.0, 5.6, 34.0, grinch);
    b.box(14.0, 2.8, 0, 5.0, 5.6, 34.0, grinch);
    b.box(0, 4.2, 0, 26.0, 5.0, 28.0, ice);

    // Colossal snowman citadel tiers
    b.box(0, 12.0, 0, 20.0, 11.0, 20.0, snow);
    b.box(0, 21.5, 0, 14.5, 9.0, 14.5, snow);
    b.box(0, 29.0, 0, 10.5, 7.2, 10.5, snow);
    // Giant Grinch scarf
    b.box(0, 25.5, 0, 12.8, 2.0, 12.8, grinch);
    // Glowing angry red eyes + massive carrot cannon nose
    b.box(-2.4, 30.2, -5.5, 1.8, 1.6, 0.6, red);
    b.box(2.4, 30.2, -5.5, 1.8, 1.6, 0.6, red);
    b.prismZ(-12.2, 0.5, 0.5, -5.2, 2.2, 2.2, 28.2, 28.6, carrot);
    // Giant black top-hat command tower with glowing red band
    b.box(0, 33.2, 0, 14.5, 1.4, 14.5, dark);
    b.box(0, 37.8, 0, 9.6, 8.0, 9.6, dark);
    b.box(0, 35.0, 0, 10.2, 1.8, 10.2, red);
    // Twin heavy candy-cane shoulder flak turrets
    b.box(-12.5, 20.0, -4.0, 4.2, 3.8, 7.0, red);
    b.box(12.5, 20.0, -4.0, 4.2, 3.8, 7.0, red);
    b.box(-12.5, 20.4, -12.0, 1.4, 1.4, 11.0, snow);
    b.box(12.5, 20.4, -12.0, 1.4, 1.4, 11.0, snow);
    return b.build();
  }

  IH.Meshes = {
    createAll: function () {
      return {
        f22: buildF22(),
        f15ex: buildF15EX(),
        mig29: buildMiG29(),
        b1b: buildB1B(),
        b21: buildB21(),
        f16c: buildF16C(),
        a10c: buildA10C(),
        f18f: buildFA18F(),
        f35: buildF35(),
        santaSleigh: buildSantaSleigh(),
        enemyFighter: buildEnemyFighter(),
        bomber: buildBomber(),
        destroyer: buildDestroyer(),
        boss: buildBossFortress(),
        tank: buildTank(),
        samSite: buildSamSite(),
        aaTurret: buildAATurret(),
        bunker: buildBunker(),
        landBoss: buildLandBoss(),
        xmasHouse: buildXmasHouse(),
        xmasMansion: buildXmasMansion(),
        grinchSnowman: buildGrinchSnowman(),
        naughtySam: buildNaughtySam(),
        grinchFighter: buildGrinchFighter(),
        snowmanBoss: buildSnowmanBoss(),
        islandA: buildIsland(1.3),
        islandB: buildIsland(4.7),
        mesaA: buildMesa(2.1),
        mesaB: buildMesa(5.4),
        snowMountainA: buildSnowMountain(1.9),
        snowMountainB: buildSnowMountain(5.1),
        cloud: buildCloud(),
        ocean: buildOcean(),
        land: buildLand(),
        snowGround: buildSnowGround(),
        missile: buildMissile(),
        cruiseMissile: buildCruiseMissile(),
        bomb: buildBomb(),
        presentRed: buildPresent([0.92, 0.14, 0.16], [1.0, 0.84, 0.22]),
        presentGreen: buildPresent([0.14, 0.72, 0.26], [0.96, 0.16, 0.18]),
        presentBlue: buildPresent([0.18, 0.56, 0.96], [1.0, 0.92, 0.28]),
        tracer: buildTracer(),
        particle: buildOctahedron()
      };
    }
  };
})(window);
