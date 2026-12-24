(function (global) {
  'use strict';

  var IH = global.IronHorizon = global.IronHorizon || {};
  var M = IH.Math;

  var STICK_DEADZONE = 0.15;
  var TRIGGER_THRESHOLD = 0.25;

  function GamepadControls(game) {
    this.game = game;
    this.connectedIndex = null;
    this.connectedId = '';
    this.prevButtons = {};
    this._suppressA = false;
    this.statusEl = document.getElementById('gamepad-status');

    this._bindEvents();
    this._syncStatusUI();
  }

  GamepadControls.prototype._bindEvents = function () {
    var self = this;

    window.addEventListener('gamepadconnected', function (ev) {
      var gp = ev.gamepad;
      if (!gp) return;
      self.connectedIndex = gp.index;
      self.connectedId = self._shortName(gp.id);
      self.prevButtons = {};
      self._syncStatusUI();
      if (self.game && self.game.hud) {
        self.game.hud.showRadio('CONTROLLER CONNECTED: ' + self.connectedId, 2.6);
      }
    });

    window.addEventListener('gamepaddisconnected', function (ev) {
      var gp = ev.gamepad;
      if (gp && gp.index === self.connectedIndex) {
        self.connectedIndex = null;
        self.connectedId = '';
        self.prevButtons = {};
        self._resetInput();
        self._syncStatusUI();
        if (self.game && self.game.hud) {
          self.game.hud.showRadio('CONTROLLER DISCONNECTED', 2.4);
        }
      }
    });
  };

  GamepadControls.prototype._shortName = function (id) {
    if (!id) return 'GAMEPAD';
    var upper = id.toUpperCase();
    if (upper.indexOf('STEAM') !== -1 || upper.indexOf('VALVE') !== -1 || upper.indexOf('28DE') !== -1) {
      return 'STEAM GAMEPAD';
    }
    if (upper.indexOf('XBOX') !== -1 || upper.indexOf('XINPUT') !== -1 || upper.indexOf('045E') !== -1) {
      return 'XBOX CONTROLLER';
    }
    if (upper.indexOf('DUALSENSE') !== -1 || upper.indexOf('DUALSHOCK') !== -1 || upper.indexOf('PLAYSTATION') !== -1 || upper.indexOf('054C') !== -1) {
      return 'PLAYSTATION CONTROLLER';
    }
    if (upper.indexOf('PRO CONTROLLER') !== -1 || upper.indexOf('NINTENDO') !== -1) {
      return 'NINTENDO CONTROLLER';
    }
    var clean = id.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
    return (clean.length > 24 ? clean.slice(0, 24) : clean).toUpperCase() || 'GAMEPAD';
  };

  GamepadControls.prototype._syncStatusUI = function () {
    if (!this.statusEl) return;
    if (this.connectedIndex !== null) {
      this.statusEl.textContent = 'GAMEPAD READY: ' + this.connectedId;
      this.statusEl.classList.add('connected');
    } else {
      this.statusEl.textContent = 'GAMEPAD: PLUG IN & PRESS ANY BUTTON';
      this.statusEl.classList.remove('connected');
    }
  };

  GamepadControls.prototype._hasActivity = function (gp) {
    if (!gp || !gp.connected) return false;
    if (gp.buttons) {
      for (var b = 0; b < gp.buttons.length; b++) {
        if (this._btnPressed(gp, b, 0.35)) return true;
      }
    }
    if (gp.axes && gp.axes.length >= 2) {
      if (Math.hypot(gp.axes[0] || 0, gp.axes[1] || 0) > 0.35) return true;
    }
    return false;
  };

  GamepadControls.prototype._getActiveGamepad = function () {
    if (!navigator || typeof navigator.getGamepads !== 'function') return null;
    var list;
    try {
      list = navigator.getGamepads();
    } catch (e) {
      return null;
    }
    if (!list) return null;

    var current = (this.connectedIndex !== null && list[this.connectedIndex] && list[this.connectedIndex].connected)
      ? list[this.connectedIndex]
      : null;

    // Keep current slot if it is actively sending input
    if (current && this._hasActivity(current)) {
      return current;
    }

    // Auto-switch to whichever connected slot is sending input (fixes SteamOS / Linux
    // where Steam Virtual Gamepad and a silent physical device both appear in getGamepads)
    var firstStd = null;
    var firstAny = null;
    for (var i = 0; i < list.length; i++) {
      var gp = list[i];
      if (!gp || !gp.connected) continue;
      if (this._hasActivity(gp)) {
        if (gp.index !== this.connectedIndex) {
          this.connectedIndex = gp.index;
          this.connectedId = this._shortName(gp.id);
          this.prevButtons = {};
          this._syncStatusUI();
        }
        return gp;
      }
      if (!firstStd && gp.mapping === 'standard') firstStd = gp;
      if (!firstAny) firstAny = gp;
    }

    if (current) return current;

    var chosen = firstStd || firstAny;
    if (chosen) {
      this.connectedIndex = chosen.index;
      this.connectedId = this._shortName(chosen.id);
      this._syncStatusUI();
      return chosen;
    }

    if (this.connectedIndex !== null) {
      this.connectedIndex = null;
      this.connectedId = '';
      this._syncStatusUI();
    }
    return null;
  };

  GamepadControls.prototype._btnPressed = function (gp, idx, threshold) {
    if (!gp.buttons || idx >= gp.buttons.length) return false;
    var b = gp.buttons[idx];
    if (!b) return false;
    if (typeof b === 'number') return b > (threshold || 0.5);
    return !!(b.pressed || (typeof b.value === 'number' && b.value > (threshold || 0.5)));
  };

  GamepadControls.prototype._wasJustPressed = function (name, isPressed) {
    var prev = !!this.prevButtons[name];
    this.prevButtons[name] = !!isPressed;
    return !!isPressed && !prev;
  };

  GamepadControls.prototype._resetInput = function () {
    this.game.setGamepadInput({
      active: false,
      pitch: 0,
      turn: 0,
      boost: false,
      brake: false,
      fireGun: false,
      fireSecondary: false
    });
  };

  GamepadControls.prototype.rumble = function (durationMs, weakMag, strongMag) {
    var gp = this._getActiveGamepad();
    if (!gp) return;
    var act = gp.vibrationActuator;
    if (act && typeof act.playEffect === 'function') {
      try {
        act.playEffect('dual-rumble', {
          startDelay: 0,
          duration: durationMs || 120,
          weakMagnitude: M.clamp(weakMag || 0.25, 0, 1),
          strongMagnitude: M.clamp(strongMag || 0.4, 0, 1)
        });
      } catch (e) {
        // Ignore unsupported haptics errors
      }
    }
  };

  GamepadControls.prototype.update = function () {
    var gp = this._getActiveGamepad();
    if (!gp) {
      this._resetInput();
      return;
    }

    // Standard Xbox / W3C Gamepad button indices:
    // 0: A, 1: B, 2: X, 3: Y
    // 4: LB, 5: RB, 6: LT, 7: RT
    // 8: Back/View, 9: Start/Menu
    // 12: D-Pad Up, 13: D-Pad Down, 14: D-Pad Left, 15: D-Pad Right
    // Linux raw evdev fallback (non-standard xpad / Steam Virtual Gamepad with <= 12 buttons):
    // triggers on axes[2] / axes[5] (-1..+1), Start on buttons[7], D-Pad on axes[6] / axes[7]
    var isLinuxRaw = gp.mapping !== 'standard' && gp.buttons && gp.buttons.length <= 12 && gp.axes && gp.axes.length >= 6;
    var btnA = this._btnPressed(gp, 0);
    var btnB = this._btnPressed(gp, 1);
    var btnX = this._btnPressed(gp, 2);
    var btnY = this._btnPressed(gp, 3);
    var btnLB = this._btnPressed(gp, 4);
    var btnRB = this._btnPressed(gp, 5);
    var btnLT = isLinuxRaw
      ? (((gp.axes[2] + 1) * 0.5) > TRIGGER_THRESHOLD)
      : this._btnPressed(gp, 6, TRIGGER_THRESHOLD);
    var btnRT = isLinuxRaw
      ? (((gp.axes[5] + 1) * 0.5) > TRIGGER_THRESHOLD)
      : this._btnPressed(gp, 7, TRIGGER_THRESHOLD);
    var btnStart = isLinuxRaw ? this._btnPressed(gp, 7) : this._btnPressed(gp, 9);
    var dUp = isLinuxRaw && gp.axes.length >= 8 ? (gp.axes[7] < -0.5) : this._btnPressed(gp, 12);
    var dDown = isLinuxRaw && gp.axes.length >= 8 ? (gp.axes[7] > 0.5) : this._btnPressed(gp, 13);
    var dLeft = isLinuxRaw && gp.axes.length >= 7 ? (gp.axes[6] < -0.5) : this._btnPressed(gp, 14);
    var dRight = isLinuxRaw && gp.axes.length >= 7 ? (gp.axes[6] > 0.5) : this._btnPressed(gp, 15);

    var rawX = (gp.axes && gp.axes.length > 0) ? gp.axes[0] : 0;
    var rawY = (gp.axes && gp.axes.length > 1) ? gp.axes[1] : 0;

    var justA = this._wasJustPressed('A', btnA);
    var justB = this._wasJustPressed('B', btnB);
    var justX = this._wasJustPressed('X', btnX);
    var justY = this._wasJustPressed('Y', btnY);
    var justLB = this._wasJustPressed('LB', btnLB);
    var justRB = this._wasJustPressed('RB', btnRB);
    var justStart = this._wasJustPressed('Start', btnStart);
    var justDLeft = this._wasJustPressed('DLeft', dLeft || rawX < -0.6);
    var justDRight = this._wasJustPressed('DRight', dRight || rawX > 0.6);

    // Handle non-playing modes (Menu, Pause, Game Over)
    if (this.game.mode === 'MENU') {
      this._resetInput();
      if (justLB || justDLeft) this.game.selectJetByOffset(-1);
      if (justRB || justDRight) this.game.selectJetByOffset(1);
      if (justB && this.game.cycleLoadout) this.game.cycleLoadout();
      if (justY) this.game.toggleLevel();
      if (justX) this.game.cycleDifficulty();
      if (justStart || justA) {
        if (btnA) this._suppressA = true;
        this.game.startSortie();
      }
      return;
    }

    if (this.game.mode === 'PAUSED') {
      this._resetInput();
      if (justStart || justA) {
        if (btnA) this._suppressA = true;
        this.game.setPaused(false);
      } else if (justB) {
        this.game.returnToMenu();
      }
      return;
    }

    if (this.game.mode === 'GAME_OVER') {
      this._resetInput();
      if (justStart || justA) {
        if (btnA) this._suppressA = true;
        this.game.startSortie();
      } else if (justB) {
        this.game.returnToMenu();
      }
      return;
    }

    if (this.game.mode !== 'PLAYING') {
      this._resetInput();
      return;
    }

    // Pause toggle during flight
    if (justStart) {
      this._resetInput();
      this.game.setPaused(true);
      return;
    }

    // Left stick with radial deadzone + smooth response curve
    var mag = Math.hypot(rawX, rawY);
    var turn = 0;
    var pitch = 0;

    if (mag > STICK_DEADZONE) {
      var clampedMag = Math.min(1, mag);
      var scaled = (clampedMag - STICK_DEADZONE) / (1 - STICK_DEADZONE);
      var curved = Math.pow(scaled, 1.3);
      turn = M.clamp((rawX / mag) * curved, -1, 1);
      // Stick up = rawY negative -> positive pitch (respects Invert Y in Game._readInput)
      pitch = M.clamp((-rawY / mag) * curved, -1, 1);
    }

    // D-Pad digital fallback when stick is neutral
    if (Math.abs(turn) < 0.01) {
      if (dRight) turn = 1;
      else if (dLeft) turn = -1;
    }
    if (Math.abs(pitch) < 0.01) {
      if (dUp) pitch = 1;
      else if (dDown) pitch = -1;
    }

    if (!btnA) this._suppressA = false;
    var fireGun = !!((btnA && !this._suppressA) || btnRB);
    var isSleigh = !!(this.game.player && this.game.player.spec.primaryBomb);
    var fireSecondary = !!(isSleigh && btnB);
    var boost = !!btnRT;
    var brake = !!btnLT;

    // Edge-triggered tactical actions
    if (justB && !isSleigh) {
      this.game.firePlayerMissile();
    }
    if (justX || justLB) {
      this.game.deployFlares();
    }
    if (justY) {
      this.game.toggleCamera();
    }

    var anyInput = Math.abs(turn) > 0.01 || Math.abs(pitch) > 0.01 ||
      fireGun || fireSecondary || boost || brake || justB || justX || justLB || justY;

    if (anyInput) {
      // Prevent mouse cursor position from overriding controller steering
      this.game.mouseActive = false;
      if (this.game.sound) {
        try { this.game.sound.init(); } catch (e) {}
      }
    }

    this.game.setGamepadInput({
      active: anyInput,
      turn: turn,
      pitch: pitch,
      boost: boost,
      brake: brake,
      fireGun: fireGun,
      fireSecondary: fireSecondary
    });
  };

  IH.GamepadControls = GamepadControls;
})(window);
