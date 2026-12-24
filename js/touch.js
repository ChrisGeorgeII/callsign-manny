(function (global) {
  'use strict';

  var IH = global.IronHorizon = global.IronHorizon || {};
  var M = IH.Math;

  function TouchControls(game) {
    this.game = game;
    this.root = document.getElementById('touch-controls');
    this.stickZone = document.getElementById('touch-stick-zone');
    this.stickBase = document.getElementById('touch-stick-base');
    this.stickKnob = document.getElementById('touch-stick-knob');

    this.btnFire = document.getElementById('touch-btn-fire');
    this.btnMissile = document.getElementById('touch-btn-missile');
    this.btnFlare = document.getElementById('touch-btn-flare');
    this.btnAb = document.getElementById('touch-btn-ab');
    this.btnBrk = document.getElementById('touch-btn-brk');
    this.btnPause = document.getElementById('touch-btn-pause');
    this.btnCam = document.getElementById('touch-btn-cam');
    this.btnFs = document.getElementById('touch-btn-fs');

    this.mslMain = this.btnMissile ? this.btnMissile.querySelector('.t-main') : null;
    this.mslSub = document.getElementById('touch-msl-sub');
    this.fireMain = this.btnFire ? this.btnFire.querySelector('.t-main') : null;
    this.fireSub = this.btnFire ? this.btnFire.querySelector('.t-sub') : null;
    this.flareSub = document.getElementById('touch-flare-sub');

    this.enabled = false;
    this.visible = false;

    this.stickPointerId = null;
    this.stickOriginX = 0;
    this.stickOriginY = 0;
    this.stickMaxR = 52;

    this.holdState = {
      fireGun: new Set(),
      fireSecondary: new Set(),
      boost: new Set(),
      brake: new Set()
    };

    this._bindEvents();
  }

  TouchControls.prototype._bindEvents = function () {
    var self = this;
    if (!this.root) return;

    // Prevent default browser gestures inside the touch overlay
    this.root.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });

    // --- Left Virtual Flight Stick ---
    if (this.stickZone) {
      this.stickZone.addEventListener('pointerdown', function (ev) {
        if (!self.visible || self.stickPointerId !== null) return;
        ev.preventDefault();
        self.game.sound.init();
        self.stickPointerId = ev.pointerId;
        if (self.stickZone.setPointerCapture) {
          try { self.stickZone.setPointerCapture(ev.pointerId); } catch (e) {}
        }

        var rect = self.stickBase.getBoundingClientRect();
        self.stickOriginX = rect.left + rect.width * 0.5;
        self.stickOriginY = rect.top + rect.height * 0.5;
        self.stickMaxR = Math.max(36, rect.width * 0.42);
        self.stickBase.classList.add('active');
        self._updateStick(ev.clientX, ev.clientY);
      });

      this.stickZone.addEventListener('pointermove', function (ev) {
        if (ev.pointerId !== self.stickPointerId) return;
        ev.preventDefault();
        self._updateStick(ev.clientX, ev.clientY);
      });

      var endStick = function (ev) {
        if (ev.pointerId !== self.stickPointerId) return;
        ev.preventDefault();
        self._resetStick();
      };
      this.stickZone.addEventListener('pointerup', endStick);
      this.stickZone.addEventListener('pointercancel', endStick);
      this.stickZone.addEventListener('lostpointercapture', endStick);
    }

    // --- Hold Action Buttons (Fire, Afterburner, Airbrake) ---
    function bindHold(el, prop) {
      if (!el) return;
      el.addEventListener('pointerdown', function (ev) {
        if (!self.visible) return;
        ev.preventDefault();
        self.game.sound.init();
        self.holdState[prop].add(ev.pointerId);
        el.classList.add('pressed');
        if (el.setPointerCapture) {
          try { el.setPointerCapture(ev.pointerId); } catch (e) {}
        }
        self._syncInput();
      });

      var release = function (ev) {
        if (!self.holdState[prop].has(ev.pointerId)) return;
        ev.preventDefault();
        self.holdState[prop].delete(ev.pointerId);
        if (self.holdState[prop].size === 0) {
          el.classList.remove('pressed');
        }
        self._syncInput();
      };
      el.addEventListener('pointerup', release);
      el.addEventListener('pointercancel', release);
      el.addEventListener('lostpointercapture', release);
    }

    bindHold(this.btnFire, 'fireGun');
    bindHold(this.btnAb, 'boost');
    bindHold(this.btnBrk, 'brake');

    // Secondary button acts as tap-to-fire Missile/Bomb on jets, or hold-to-fire Snowball Cannon on Santa's Sleigh
    if (this.btnMissile) {
      this.btnMissile.addEventListener('pointerdown', function (ev) {
        if (!self.visible) return;
        ev.preventDefault();
        self.game.sound.init();
        self.btnMissile.classList.add('pressed');
        if (self.game.mode === 'PLAYING') {
          if (self.game.player && self.game.player.spec.primaryBomb) {
            self.holdState.fireSecondary.add(ev.pointerId);
            if (self.btnMissile.setPointerCapture) {
              try { self.btnMissile.setPointerCapture(ev.pointerId); } catch (e) {}
            }
            self._syncInput();
          } else {
            self.game.firePlayerMissile();
          }
        }
      });
      var clearMsl = function (ev) {
        if (self.holdState.fireSecondary.has(ev.pointerId)) {
          self.holdState.fireSecondary.delete(ev.pointerId);
          self._syncInput();
        }
        if (self.holdState.fireSecondary.size === 0) {
          self.btnMissile.classList.remove('pressed');
        }
      };
      this.btnMissile.addEventListener('pointerup', clearMsl);
      this.btnMissile.addEventListener('pointercancel', clearMsl);
      this.btnMissile.addEventListener('lostpointercapture', clearMsl);
    }

    // --- Tap Action Buttons (Flares, Pause, Camera) ---
    function bindTap(el, action) {
      if (!el) return;
      el.addEventListener('pointerdown', function (ev) {
        if (!self.visible) return;
        ev.preventDefault();
        self.game.sound.init();
        el.classList.add('pressed');
        action();
      });
      var clear = function () { el.classList.remove('pressed'); };
      el.addEventListener('pointerup', clear);
      el.addEventListener('pointercancel', clear);
      el.addEventListener('pointerleave', clear);
    }

    bindTap(this.btnFlare, function () {
      if (self.game.mode === 'PLAYING') self.game.deployFlares();
    });
    bindTap(this.btnPause, function () {
      if (self.game.mode === 'PLAYING') self.game.setPaused(true);
    });
    bindTap(this.btnCam, function () {
      if (self.game.mode === 'PLAYING') self.game.toggleCamera();
    });

    // Fullscreen toggle must run inside touchend/click user activation for mobile browsers
    if (this.btnFs) {
      var lastFsTrigger = 0;
      var triggerFs = function (ev) {
        if (!self.visible) return;
        var now = Date.now();
        if (now - lastFsTrigger < 320) return;
        lastFsTrigger = now;
        if (ev && ev.cancelable) ev.preventDefault();
        self.game.toggleFullscreen();
      };
      this.btnFs.addEventListener('pointerdown', function (ev) {
        if (!self.visible) return;
        ev.preventDefault();
        self.btnFs.classList.add('pressed');
      });
      var clearFs = function () { self.btnFs.classList.remove('pressed'); };
      this.btnFs.addEventListener('pointerup', clearFs);
      this.btnFs.addEventListener('pointercancel', clearFs);
      this.btnFs.addEventListener('pointerleave', clearFs);
      this.btnFs.addEventListener('touchend', triggerFs, { passive: false });
      this.btnFs.addEventListener('click', triggerFs);
    }
  };

  TouchControls.prototype._updateStick = function (clientX, clientY) {
    var dx = clientX - this.stickOriginX;
    var dy = clientY - this.stickOriginY;
    var dist = Math.hypot(dx, dy);
    var maxR = this.stickMaxR;
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }

    if (this.stickKnob) {
      this.stickKnob.style.transform = 'translate3d(' + dx.toFixed(1) + 'px, ' + dy.toFixed(1) + 'px, 0)';
    }

    var nx = dx / maxR;
    var ny = -dy / maxR; // Up on stick = positive pitch (respects Invert Y in Game._readInput)
    if (Math.abs(nx) < 0.08) nx = 0;
    if (Math.abs(ny) < 0.08) ny = 0;

    this.game.setTouchInput({
      active: true,
      turn: M.clamp(nx * 1.15, -1, 1),
      pitch: M.clamp(ny * 1.15, -1, 1)
    });
  };

  TouchControls.prototype._resetStick = function () {
    this.stickPointerId = null;
    if (this.stickBase) this.stickBase.classList.remove('active');
    if (this.stickKnob) this.stickKnob.style.transform = 'translate3d(0px, 0px, 0px)';
    this.game.setTouchInput({
      turn: 0,
      pitch: 0
    });
  };

  TouchControls.prototype._syncInput = function () {
    this.game.setTouchInput({
      active: this.visible,
      fireGun: this.holdState.fireGun.size > 0,
      fireSecondary: this.holdState.fireSecondary.size > 0,
      boost: this.holdState.boost.size > 0,
      brake: this.holdState.brake.size > 0
    });
  };

  TouchControls.prototype.resetAll = function () {
    this._resetStick();
    this.holdState.fireGun.clear();
    this.holdState.fireSecondary.clear();
    this.holdState.boost.clear();
    this.holdState.brake.clear();
    if (this.btnFire) this.btnFire.classList.remove('pressed');
    if (this.btnMissile) this.btnMissile.classList.remove('pressed');
    if (this.btnAb) this.btnAb.classList.remove('pressed');
    if (this.btnBrk) this.btnBrk.classList.remove('pressed');
    this.game.setTouchInput({
      active: false,
      pitch: 0,
      turn: 0,
      boost: false,
      brake: false,
      fireGun: false,
      fireSecondary: false
    });
  };

  TouchControls.prototype.setEnabled = function (enabled) {
    this.enabled = !!enabled;
    this.setVisible(this.enabled && this.game.mode === 'PLAYING');
  };

  TouchControls.prototype.setVisible = function (visible) {
    var next = !!(visible && this.enabled);
    if (this.visible === next) return;
    this.visible = next;
    if (this.root) {
      this.root.classList.toggle('active', next);
    }
    if (!next) {
      this.resetAll();
    } else {
      this.game.setTouchInput({ active: true });
    }
  };

  TouchControls.prototype.updateUI = function (player) {
    if (!this.visible || !player) return;

    var isSleigh = !!player.spec.primaryBomb;
    var isBomber = player.spec.secondaryType === 'bomb';
    var isCruise = player.spec.secondaryType === 'cruise';
    var isReadyGlow = isBomber
      ? !!this.game.ccipOnTarget
      : !!(player.lockTarget && player.lockProgress >= 1.0);
    if (this.btnMissile) {
      this.btnMissile.classList.toggle('locked', !isSleigh && isReadyGlow && player.missiles > 0);
      this.btnMissile.classList.toggle('empty', !isSleigh && player.missiles <= 0);
    }
    if (this.mslMain) {
      this.mslMain.textContent = isSleigh ? 'SNOW' : (isBomber ? 'BMB' : (isCruise ? (player.spec.missileLabel === 'AGM-65' ? 'MAV' : 'CRS') : 'MSL'));
    }
    if (this.mslSub) {
      this.mslSub.textContent = isSleigh
        ? (player.gunOverheated ? 'HOT' : 'CANNON')
        : (isReadyGlow && player.missiles > 0 ? (isBomber ? 'DROP' : 'LOCK') : (player.missiles + 'x'));
    }
    if (this.fireMain) {
      this.fireMain.textContent = isSleigh ? 'GIFT' : 'FIRE';
    }
    if (this.fireSub) {
      this.fireSub.textContent = isSleigh
        ? (isReadyGlow ? 'DROP!' : 'PRESENTS')
        : (player.spec.cannonLabel || 'VULCAN');
    }

    if (this.btnFlare) {
      this.btnFlare.classList.toggle('cooling', player.flareTimer > 0);
    }
    if (this.flareSub) {
      this.flareSub.textContent = player.flareTimer > 0 ? (player.flareTimer.toFixed(1) + 's') : 'RDY';
    }

    if (this.btnFire) {
      this.btnFire.classList.toggle('overheat', !!player.gunOverheated);
    }

    if (this.btnCam) {
      this.btnCam.textContent = this.game.options.firstPerson ? '3RD' : '1ST';
    }
  };

  IH.TouchControls = TouchControls;
})(window);
