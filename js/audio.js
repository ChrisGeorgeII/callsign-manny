(function (global) {
  'use strict';

  var IH = global.IronHorizon = global.IronHorizon || {};

  function SoundEngine() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.engineGain = null;
    this.engineOsc = null;
    this.engineNoiseGain = null;
    this.engineFilter = null;
    this.noiseBuffer = null;
    this._lockBeepTimer = 0;
    this._warnBeepTimer = 0;
  }

  SoundEngine.prototype.init = function () {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      return;
    }
    var AudioCtx = global.AudioContext || global.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.42;
    this.master.connect(this.ctx.destination);

    // Pre-generate 1.5s white noise buffer for jet, cannon, missiles, explosions
    var sr = this.ctx.sampleRate;
    var len = Math.floor(sr * 1.5);
    this.noiseBuffer = this.ctx.createBuffer(1, len, sr);
    var data = this.noiseBuffer.getChannelData(0);
    for (var i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    // Continuous jet engine bed
    var noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    noise.loop = true;

    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'bandpass';
    this.engineFilter.frequency.value = 180;
    this.engineFilter.Q.value = 1.1;

    this.engineNoiseGain = this.ctx.createGain();
    this.engineNoiseGain.gain.value = 0.0;

    noise.connect(this.engineFilter);
    this.engineFilter.connect(this.engineNoiseGain);
    this.engineNoiseGain.connect(this.master);
    noise.start();

    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 65;

    var oscFilter = this.ctx.createBiquadFilter();
    oscFilter.type = 'lowpass';
    oscFilter.frequency.value = 160;

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0.0;

    this.engineOsc.connect(oscFilter);
    oscFilter.connect(this.engineGain);
    this.engineGain.connect(this.master);
    this.engineOsc.start();
  };

  SoundEngine.prototype.setMuted = function (muted) {
    this.muted = !!muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.42, this.ctx.currentTime, 0.03);
    }
  };

  SoundEngine.prototype.updateEngine = function (active, throttleNorm, boosting, dt, isSleigh) {
    if (!this.ctx || !this.engineGain) return;
    var t = this.ctx.currentTime;
    if (!active || this.muted) {
      this.engineGain.gain.setTargetAtTime(0, t, 0.08);
      this.engineNoiseGain.gain.setTargetAtTime(0, t, 0.08);
      return;
    }
    if (isSleigh) {
      // Soft wintry wind whoosh for Santa's sleigh
      var windFilter = 260 + throttleNorm * 320 + (boosting ? 420 : 0);
      this.engineFilter.frequency.setTargetAtTime(windFilter, t, 0.08);
      this.engineGain.gain.setTargetAtTime(0.0, t, 0.08);
      this.engineNoiseGain.gain.setTargetAtTime(boosting ? 0.14 : 0.06 + throttleNorm * 0.04, t, 0.08);
    } else {
      var targetFreq = 62 + throttleNorm * 45 + (boosting ? 35 : 0);
      var targetFilter = 160 + throttleNorm * 240 + (boosting ? 380 : 0);
      this.engineOsc.frequency.setTargetAtTime(targetFreq, t, 0.06);
      this.engineFilter.frequency.setTargetAtTime(targetFilter, t, 0.06);
      this.engineGain.gain.setTargetAtTime(0.08 + throttleNorm * 0.05, t, 0.08);
      this.engineNoiseGain.gain.setTargetAtTime(boosting ? 0.24 : 0.10 + throttleNorm * 0.05, t, 0.08);
    }

    if (this._lockBeepTimer > 0) this._lockBeepTimer -= dt;
    if (this._warnBeepTimer > 0) this._warnBeepTimer -= dt;
  };

  SoundEngine.prototype.playCannon = function (isHeavy) {
    if (!this.ctx || this.muted) return;
    var t = this.ctx.currentTime;

    var osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    var baseFreq = isHeavy ? 145 : 195;
    osc.frequency.setValueAtTime(baseFreq + Math.random() * 22, t);
    osc.frequency.exponentialRampToValueAtTime(isHeavy ? 40 : 55, t + (isHeavy ? 0.075 : 0.055));

    var g = this.ctx.createGain();
    g.gain.setValueAtTime(isHeavy ? 0.27 : 0.22, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + (isHeavy ? 0.08 : 0.06));

    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + (isHeavy ? 0.085 : 0.065));
  };

  SoundEngine.prototype.playBombDrop = function () {
    if (!this.ctx || this.muted) return;
    var t = this.ctx.currentTime;

    // Bomb bay release thump + falling whistle
    var osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(160, t + 0.42);

    var g = this.ctx.createGain();
    g.gain.setValueAtTime(0.24, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);

    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.48);
  };

  SoundEngine.prototype.playPresentDrop = function () {
    if (!this.ctx || this.muted) return;
    var t = this.ctx.currentTime;

    // Cheerful sleigh-bell chime triad + playful drop whistle
    var notes = [1318.5, 1568.0, 2093.0]; // E6, G6, C7 jingle sparkle
    for (var i = 0; i < notes.length; i++) {
      var bell = this.ctx.createOscillator();
      bell.type = 'triangle';
      var st = t + i * 0.032;
      bell.frequency.setValueAtTime(notes[i] + (Math.random() - 0.5) * 28, st);

      var bg = this.ctx.createGain();
      bg.gain.setValueAtTime(0.13, st);
      bg.gain.exponentialRampToValueAtTime(0.001, st + 0.24);

      bell.connect(bg);
      bg.connect(this.master);
      bell.start(st);
      bell.stop(st + 0.26);
    }

    var whistle = this.ctx.createOscillator();
    whistle.type = 'sine';
    whistle.frequency.setValueAtTime(620, t + 0.04);
    whistle.frequency.exponentialRampToValueAtTime(220, t + 0.34);

    var wg = this.ctx.createGain();
    wg.gain.setValueAtTime(0.12, t + 0.04);
    wg.gain.exponentialRampToValueAtTime(0.001, t + 0.36);

    whistle.connect(wg);
    wg.connect(this.master);
    whistle.start(t + 0.04);
    whistle.stop(t + 0.38);
  };

  SoundEngine.prototype.playSnowballCannon = function () {
    if (!this.ctx || this.muted) return;
    var t = this.ctx.currentTime;

    var osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420 + Math.random() * 45, t);
    osc.frequency.exponentialRampToValueAtTime(140, t + 0.065);

    var g = this.ctx.createGain();
    g.gain.setValueAtTime(0.19, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);

    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.075);
  };

  SoundEngine.prototype.playFestiveExplosion = function (scale) {
    this.playExplosion(scale);
    if (!this.ctx || this.muted) return;
    var t = this.ctx.currentTime;
    // Twinkling festive chime pop over the boom
    var chime = this.ctx.createOscillator();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(1046.5, t + 0.04);
    chime.frequency.setValueAtTime(1568.0, t + 0.11);
    var g = this.ctx.createGain();
    g.gain.setValueAtTime(0.11, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
    chime.connect(g);
    g.connect(this.master);
    chime.start(t + 0.04);
    chime.stop(t + 0.35);
  };

  SoundEngine.prototype.playMissileLaunch = function () {
    if (!this.ctx || this.muted) return;
    var t = this.ctx.currentTime;

    var src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    var filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(950, t);
    filter.frequency.exponentialRampToValueAtTime(240, t + 0.55);
    filter.Q.value = 1.6;

    var g = this.ctx.createGain();
    g.gain.setValueAtTime(0.35, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.58);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t);
    src.stop(t + 0.6);
  };

  SoundEngine.prototype.playFlare = function () {
    if (!this.ctx || this.muted) return;
    var t = this.ctx.currentTime;
    var osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620, t);
    osc.frequency.exponentialRampToValueAtTime(180, t + 0.14);

    var g = this.ctx.createGain();
    g.gain.setValueAtTime(0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);

    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.16);
  };

  SoundEngine.prototype.playExplosion = function (scale) {
    if (!this.ctx || this.muted) return;
    var t = this.ctx.currentTime;
    var dur = 0.45 + Math.min(scale || 1, 3) * 0.22;

    var src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    var filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, t);
    filter.frequency.exponentialRampToValueAtTime(55, t + dur);

    var g = this.ctx.createGain();
    g.gain.setValueAtTime(Math.min(0.55, 0.28 + (scale || 1) * 0.1), t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t);
    src.stop(t + dur + 0.05);
  };

  SoundEngine.prototype.playHit = function () {
    if (!this.ctx || this.muted) return;
    var t = this.ctx.currentTime;
    var osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(980, t);
    osc.frequency.setValueAtTime(1320, t + 0.025);

    var g = this.ctx.createGain();
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);

    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.065);
  };

  SoundEngine.prototype.playPlayerHit = function () {
    if (!this.ctx || this.muted) return;
    var t = this.ctx.currentTime;
    var osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.18);

    var g = this.ctx.createGain();
    g.gain.setValueAtTime(0.32, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);

    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.22);
  };

  SoundEngine.prototype.playLockTone = function (locked) {
    if (!this.ctx || this.muted || this._lockBeepTimer > 0) return;
    this._lockBeepTimer = locked ? 0.14 : 0.26;
    var t = this.ctx.currentTime;
    var osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(locked ? 1180 : 720, t);

    var g = this.ctx.createGain();
    g.gain.setValueAtTime(locked ? 0.09 : 0.05, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + (locked ? 0.11 : 0.08));

    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.12);
  };

  SoundEngine.prototype.playWarning = function () {
    if (!this.ctx || this.muted || this._warnBeepTimer > 0) return;
    this._warnBeepTimer = 0.42;
    var t = this.ctx.currentTime;
    var osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(840, t);
    osc.frequency.setValueAtTime(620, t + 0.11);

    var g = this.ctx.createGain();
    g.gain.setValueAtTime(0.11, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);

    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.24);
  };

  IH.SoundEngine = SoundEngine;
})(window);
