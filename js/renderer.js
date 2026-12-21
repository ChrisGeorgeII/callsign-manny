(function (global) {
  'use strict';

  var IH = global.IronHorizon = global.IronHorizon || {};

  var VS_SOURCE = [
    'attribute vec3 aPos;',
    'attribute vec3 aNorm;',
    'attribute vec3 aColor;',
    'uniform mat4 uModel;',
    'uniform mat4 uViewProj;',
    'varying vec3 vNorm;',
    'varying vec3 vColor;',
    'varying vec3 vWorldPos;',
    'void main() {',
    '  vec4 world = uModel * vec4(aPos, 1.0);',
    '  vWorldPos = world.xyz;',
    '  vNorm = normalize(mat3(uModel) * aNorm);',
    '  vColor = aColor;',
    '  gl_Position = uViewProj * world;',
    '}'
  ].join('\n');

  var FS_SOURCE = [
    'precision mediump float;',
    'varying vec3 vNorm;',
    'varying vec3 vColor;',
    'varying vec3 vWorldPos;',
    'uniform vec3 uCamPos;',
    'uniform vec3 uLightDir;',
    'uniform vec3 uFogColor;',
    'uniform float uFogStart;',
    'uniform float uFogEnd;',
    'uniform vec3 uTint;',
    'uniform float uUnlit;',
    'void main() {',
    '  vec3 base = vColor * uTint;',
    '  vec3 lit;',
    '  if (uUnlit > 0.5) {',
    '    lit = base;',
    '  } else {',
    '    float diff = max(dot(normalize(vNorm), uLightDir), 0.0);',
    '    float hemi = 0.42 + 0.14 * clamp(vNorm.y, -1.0, 1.0);',
    '    lit = base * (hemi + diff * 0.68);',
    '  }',
    '  float dist = length(vWorldPos - uCamPos);',
    '  float fog = clamp((dist - uFogStart) / (uFogEnd - uFogStart), 0.0, 1.0);',
    '  vec3 col = mix(lit, uFogColor, fog * fog);',
    '  gl_FragColor = vec4(col, 1.0);',
    '}'
  ].join('\n');

  function compileShader(gl, type, src) {
    var sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      throw new Error('Shader compile error: ' + gl.getShaderInfoLog(sh));
    }
    return sh;
  }

  function Renderer(canvas) {
    this.canvas = canvas;
    var gl = canvas.getContext('webgl', { antialias: true, alpha: false });
    if (!gl) {
      gl = canvas.getContext('experimental-webgl');
    }
    if (!gl) {
      throw new Error('WebGL not supported in this browser.');
    }
    this.gl = gl;
    this.meshes = {};

    // Compile shader program
    var vs = compileShader(gl, gl.VERTEX_SHADER, VS_SOURCE);
    var fs = compileShader(gl, gl.FRAGMENT_SHADER, FS_SOURCE);
    var prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error('Program link error: ' + gl.getProgramInfoLog(prog));
    }
    gl.useProgram(prog);
    this.prog = prog;

    this.loc = {
      aPos: gl.getAttribLocation(prog, 'aPos'),
      aNorm: gl.getAttribLocation(prog, 'aNorm'),
      aColor: gl.getAttribLocation(prog, 'aColor'),
      uModel: gl.getUniformLocation(prog, 'uModel'),
      uViewProj: gl.getUniformLocation(prog, 'uViewProj'),
      uCamPos: gl.getUniformLocation(prog, 'uCamPos'),
      uLightDir: gl.getUniformLocation(prog, 'uLightDir'),
      uFogColor: gl.getUniformLocation(prog, 'uFogColor'),
      uFogStart: gl.getUniformLocation(prog, 'uFogStart'),
      uFogEnd: gl.getUniformLocation(prog, 'uFogEnd'),
      uTint: gl.getUniformLocation(prog, 'uTint'),
      uUnlit: gl.getUniformLocation(prog, 'uUnlit')
    };

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);

    // Daylight ocean archipelago sky & fog color
    this.skyColor = [0.46, 0.74, 0.95];
    this.lightDir = [0.48, 0.78, 0.39];
    gl.clearColor(this.skyColor[0], this.skyColor[1], this.skyColor[2], 1.0);

    // Upload all procedural meshes
    var raw = IH.Meshes.createAll();
    var keys = Object.keys(raw);
    for (var i = 0; i < keys.length; i++) {
      this.meshes[keys[i]] = this._uploadMesh(raw[keys[i]]);
    }

    this.viewProj = IH.Math.Mat4.identity();
    this.camPos = [0, 80, 0];
    this.resize();
  }

  Renderer.prototype._uploadMesh = function (data) {
    var gl = this.gl;
    var posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, data.positions, gl.STATIC_DRAW);

    var normBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
    gl.bufferData(gl.ARRAY_BUFFER, data.normals, gl.STATIC_DRAW);

    var colBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, colBuf);
    gl.bufferData(gl.ARRAY_BUFFER, data.colors, gl.STATIC_DRAW);

    return {
      posBuf: posBuf,
      normBuf: normBuf,
      colBuf: colBuf,
      count: data.vertexCount
    };
  };

  Renderer.prototype.resize = function () {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cssW = this.canvas.clientWidth || window.innerWidth;
    var cssH = this.canvas.clientHeight || window.innerHeight;
    var w = Math.floor(cssW * dpr);
    var h = Math.floor(cssH * dpr);
    // Cap backing store at 4K (3840x2160) to keep 60fps smooth on high-DPR 4K displays
    var maxW = 3840;
    var maxH = 2160;
    if (w > maxW || h > maxH) {
      var fit = Math.min(maxW / w, maxH / h);
      w = Math.floor(w * fit);
      h = Math.floor(h * fit);
    }
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this.gl.viewport(0, 0, w, h);
    this.aspect = w / Math.max(h, 1);
  };

  Renderer.prototype.setAtmosphere = function (skyColor, lightDir) {
    if (skyColor) {
      this.skyColor = skyColor.slice();
      this.gl.clearColor(this.skyColor[0], this.skyColor[1], this.skyColor[2], 1.0);
    }
    if (lightDir) {
      this.lightDir = lightDir.slice();
    }
  };

  Renderer.prototype.beginFrame = function (camPos, camTarget, camUp, fovDeg) {
    var gl = this.gl;
    this.camPos = camPos;
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    var proj = IH.Math.Mat4.perspective((fovDeg || 64) * Math.PI / 180, this.aspect, 1.5, 4200);
    var view = IH.Math.Mat4.lookAt(camPos, camTarget, camUp);
    this.viewProj = IH.Math.Mat4.multiply(proj, view);

    gl.uniformMatrix4fv(this.loc.uViewProj, false, this.viewProj);
    gl.uniform3fv(this.loc.uCamPos, camPos);
    gl.uniform3f(this.loc.uLightDir, this.lightDir[0], this.lightDir[1], this.lightDir[2]);
    gl.uniform3fv(this.loc.uFogColor, this.skyColor);
    gl.uniform1f(this.loc.uFogStart, 650.0);
    gl.uniform1f(this.loc.uFogEnd, 2800.0);
  };

  Renderer.prototype.drawMesh = function (meshName, modelMat, tint, unlit) {
    var gl = this.gl;
    var m = this.meshes[meshName];
    if (!m) return;

    gl.uniformMatrix4fv(this.loc.uModel, false, modelMat);
    if (tint) {
      gl.uniform3f(this.loc.uTint, tint[0], tint[1], tint[2]);
    } else {
      gl.uniform3f(this.loc.uTint, 1.0, 1.0, 1.0);
    }
    gl.uniform1f(this.loc.uUnlit, unlit ? 1.0 : 0.0);

    gl.bindBuffer(gl.ARRAY_BUFFER, m.posBuf);
    gl.enableVertexAttribArray(this.loc.aPos);
    gl.vertexAttribPointer(this.loc.aPos, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, m.normBuf);
    gl.enableVertexAttribArray(this.loc.aNorm);
    gl.vertexAttribPointer(this.loc.aNorm, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, m.colBuf);
    gl.enableVertexAttribArray(this.loc.aColor);
    gl.vertexAttribPointer(this.loc.aColor, 3, gl.FLOAT, false, 0, 0);

    gl.drawArrays(gl.TRIANGLES, 0, m.count);
  };

  IH.Renderer = Renderer;
})(window);
