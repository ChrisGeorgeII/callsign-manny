(function (global) {
  'use strict';

  var IH = global.IronHorizon = global.IronHorizon || {};

  var Vec3 = {
    create: function (x, y, z) {
      return [x || 0, y || 0, z || 0];
    },
    add: function (a, b) {
      return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
    },
    sub: function (a, b) {
      return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    },
    scale: function (a, s) {
      return [a[0] * s, a[1] * s, a[2] * s];
    },
    dot: function (a, b) {
      return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    },
    cross: function (a, b) {
      return [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0]
      ];
    },
    len: function (a) {
      return Math.hypot(a[0], a[1], a[2]);
    },
    dist: function (a, b) {
      return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    },
    normalize: function (a) {
      var l = Math.hypot(a[0], a[1], a[2]);
      if (l < 1e-6) return [0, 0, -1];
      return [a[0] / l, a[1] / l, a[2] / l];
    },
    lerp: function (a, b, t) {
      return [
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t,
        a[2] + (b[2] - a[2]) * t
      ];
    }
  };

  // Compute right-handed basis from compass yaw (0 = -Z, +PI/2 = +X),
  // pitch (+ = nose up), and roll (+ = bank right).
  function basisFromEuler(yaw, pitch, roll) {
    var sy = Math.sin(yaw), cy = Math.cos(yaw);
    var sp = Math.sin(pitch), cp = Math.cos(pitch);
    var sr = Math.sin(roll), cr = Math.cos(roll);

    var fwd = [sy * cp, sp, -cy * cp];
    var rightYaw = [cy, 0, sy];
    var upNoRoll = [-sy * sp, cp, cy * sp];

    var right = [
      rightYaw[0] * cr - upNoRoll[0] * sr,
      rightYaw[1] * cr - upNoRoll[1] * sr,
      rightYaw[2] * cr - upNoRoll[2] * sr
    ];
    var up = [
      rightYaw[0] * sr + upNoRoll[0] * cr,
      rightYaw[1] * sr + upNoRoll[1] * cr,
      rightYaw[2] * sr + upNoRoll[2] * cr
    ];

    return { forward: fwd, right: right, up: up };
  }

  var Mat4 = {
    identity: function () {
      var m = new Float32Array(16);
      m[0] = m[5] = m[10] = m[15] = 1;
      return m;
    },

    perspective: function (fovRad, aspect, near, far) {
      var f = 1.0 / Math.tan(fovRad * 0.5);
      var nf = 1.0 / (near - far);
      var m = new Float32Array(16);
      m[0] = f / aspect;
      m[5] = f;
      m[10] = (far + near) * nf;
      m[11] = -1;
      m[14] = (2 * far * near) * nf;
      return m;
    },

    lookAt: function (eye, target, up) {
      var z = Vec3.normalize(Vec3.sub(eye, target));
      var x = Vec3.normalize(Vec3.cross(up, z));
      var y = Vec3.cross(z, x);

      var m = new Float32Array(16);
      m[0] = x[0]; m[1] = y[0]; m[2] = z[0]; m[3] = 0;
      m[4] = x[1]; m[5] = y[1]; m[6] = z[1]; m[7] = 0;
      m[8] = x[2]; m[9] = y[2]; m[10] = z[2]; m[11] = 0;
      m[12] = -Vec3.dot(x, eye);
      m[13] = -Vec3.dot(y, eye);
      m[14] = -Vec3.dot(z, eye);
      m[15] = 1;
      return m;
    },

    multiply: function (a, b) {
      var out = new Float32Array(16);
      for (var col = 0; col < 4; col++) {
        var b0 = b[col * 4], b1 = b[col * 4 + 1], b2 = b[col * 4 + 2], b3 = b[col * 4 + 3];
        out[col * 4 + 0] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
        out[col * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
        out[col * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
        out[col * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
      }
      return out;
    },

    // Model matrix aligning local -Z with forward, +X with right, +Y with up.
    fromPose: function (pos, yaw, pitch, roll, scale) {
      var s = typeof scale === 'number' ? [scale, scale, scale] : (scale || [1, 1, 1]);
      var b = basisFromEuler(yaw, pitch, roll);
      var m = new Float32Array(16);
      m[0] = b.right[0] * s[0];
      m[1] = b.right[1] * s[0];
      m[2] = b.right[2] * s[0];
      m[3] = 0;

      m[4] = b.up[0] * s[1];
      m[5] = b.up[1] * s[1];
      m[6] = b.up[2] * s[1];
      m[7] = 0;

      m[8] = -b.forward[0] * s[2];
      m[9] = -b.forward[1] * s[2];
      m[10] = -b.forward[2] * s[2];
      m[11] = 0;

      m[12] = pos[0];
      m[13] = pos[1];
      m[14] = pos[2];
      m[15] = 1;
      return m;
    },

    translationScale: function (pos, scale) {
      var s = typeof scale === 'number' ? [scale, scale, scale] : (scale || [1, 1, 1]);
      var m = new Float32Array(16);
      m[0] = s[0];
      m[5] = s[1];
      m[10] = s[2];
      m[12] = pos[0];
      m[13] = pos[1];
      m[14] = pos[2];
      m[15] = 1;
      return m;
    }
  };

  function worldToScreen(worldPos, viewProj, width, height) {
    var x = worldPos[0], y = worldPos[1], z = worldPos[2];
    var cx = viewProj[0] * x + viewProj[4] * y + viewProj[8] * z + viewProj[12];
    var cy = viewProj[1] * x + viewProj[5] * y + viewProj[9] * z + viewProj[13];
    var cz = viewProj[2] * x + viewProj[6] * y + viewProj[10] * z + viewProj[14];
    var cw = viewProj[3] * x + viewProj[7] * y + viewProj[11] * z + viewProj[15];

    if (cw <= 0.01) {
      return { x: (cx / Math.max(Math.abs(cw), 0.01)) * -width, y: (cy / Math.max(Math.abs(cw), 0.01)) * height, visible: false, behind: true };
    }
    var ndcX = cx / cw;
    var ndcY = cy / cw;
    var ndcZ = cz / cw;
    var sx = (ndcX * 0.5 + 0.5) * width;
    var sy = (0.5 - ndcY * 0.5) * height;
    var inBounds = ndcX >= -1.02 && ndcX <= 1.02 && ndcY >= -1.02 && ndcY <= 1.02 && ndcZ >= -1 && ndcZ <= 1;
    return { x: sx, y: sy, ndcX: ndcX, ndcY: ndcY, visible: inBounds, behind: false };
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function wrapAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  IH.Math = {
    Vec3: Vec3,
    Mat4: Mat4,
    basisFromEuler: basisFromEuler,
    worldToScreen: worldToScreen,
    clamp: clamp,
    wrapAngle: wrapAngle,
    lerp: lerp
  };
})(window);
