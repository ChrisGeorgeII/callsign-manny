(function (global) {
  'use strict';

  var IH = global.IronHorizon = global.IronHorizon || {};
  var M = IH.Math;
  var Vec3 = M.Vec3;
  var Mat4 = M.Mat4;
  var E = IH.Entities;

  var HIGHSCORE_KEY = 'iron_horizon_highscore_v1';
  var BOMB_GRAVITY = 58;

  var LEVELS = {
    1: {
      id: 1,
      name: 'ARCHIPELAGO',
      subtitle: 'AIR / SEA COMBAT',
      groundMesh: 'ocean',
      skyColor: [0.46, 0.74, 0.95],
      lightDir: [0.48, 0.78, 0.39],
      waveTitles: [
        'AIR SUPERIORITY',
        'BOMBER INTERCEPT',
        'NAVAL FLEET STRIKE',
        'COMMAND FORTRESS'
      ]
    },
    2: {
      id: 2,
      name: 'IRON FRONTIER',
      subtitle: 'LAND ASSAULT',
      groundMesh: 'land',
      skyColor: [0.78, 0.65, 0.50],
      lightDir: [0.62, 0.66, 0.42],
      waveTitles: [
        'ARMORED ADVANCE',
        'SAM NETWORK',
        'FORTIFIED BASE',
        'IRON DREADNOUGHT'
      ]
    },
    3: {
      id: 3,
      name: 'SILENT NIGHT',
      subtitle: 'CHRISTMAS SPECIAL',
      groundMesh: 'snowGround',
      skyColor: [0.05, 0.09, 0.20],
      lightDir: [0.35, 0.85, 0.35],
      waveTitles: [
        'SUBURBAN DELIVERY',
        'NAUGHTY LIST AIRSPACE',
        'WINTER STRONGHOLD',
        'ABOMINABLE FORTRESS'
      ]
    }
  };

  function Game() {
    this.glCanvas = document.getElementById('gl-canvas');
    this.hudCanvas = document.getElementById('hud-canvas');
    this.renderer = new IH.Renderer(this.glCanvas);
    this.hud = new IH.HUD(this.hudCanvas);
    this.sound = new IH.SoundEngine();

    var isTouchDevice = ('ontouchstart' in window) ||
      (navigator.maxTouchPoints > 0) ||
      (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);

    this.mode = 'MENU'; // MENU | PLAYING | PAUSED | GAME_OVER
    this.selectedJet = 'f22';
    this.selectedLoadout = 'aa';
    this.selectedDiff = 'veteran';
    this.selectedLevel = 1;
    this.level = 1;
    this.options = {
      invertY: false,
      mouseAim: !isTouchDevice,
      sound: true,
      touchControls: !!isTouchDevice,
      firstPerson: false,
      autoFire: false
    };

    this.highScore = this._loadHighScore();
    this.score = 0;
    this.kills = 0;
    this.wave = 1;
    this.waveTitle = LEVELS[1].waveTitles[0];
    this.waveClearTimer = 0;

    this.player = E.createPlayer(this.selectedJet, this.selectedLoadout);
    this.enemies = [];
    this.bullets = [];
    this.missiles = [];
    this.bombs = [];
    this.flares = [];
    this.particles = [];
    this.ccipPos = null;
    this.ccipTrail = null;
    this.ccipOnTarget = false;

    // Static archipelago islands (Level 1), desert mesas (Level 2) & snow peaks (Level 3)
    this.islands = this._generateIslands();
    this.mesas = this._generateMesas();
    this.snowMountains = this._generateSnowMountains();
    this.clouds = this._generateClouds();
    this._presentCounter = 0;
    this._applyLevel(this.selectedLevel);

    // Camera state
    this.camPos = [0, 152, 445];
    this.camTarget = [0, 140, 380];
    this.camShake = 0;
    this.menuOrbit = 0;

    // Input state
    this.keys = {};
    this.mouseNormX = 0;
    this.mouseNormY = 0;
    this.mouseActive = false;
    this.mouseLeft = false;
    this.mouseRight = false;
    this.mouseBoost = false;
    this.mouseBrake = false;
    // Touch & Gamepad controller hooks
    this.touchInput = {
      active: false,
      pitch: 0,
      turn: 0,
      boost: false,
      brake: false,
      fireGun: false,
      fireSecondary: false
    };
    this.gamepadInput = {
      active: false,
      pitch: 0,
      turn: 0,
      boost: false,
      brake: false,
      fireGun: false,
      fireSecondary: false
    };

    this.touch = new IH.TouchControls(this);
    this.gamepad = IH.GamepadControls ? new IH.GamepadControls(this) : null;
    this._bindUI();
    this._bindInput();
    this.hud.setTouchMode(this.options.touchControls);
    this.touch.setEnabled(this.options.touchControls);
    this._updateHighScoreUI();

    this.lastTime = performance.now();
    var self = this;
    function frame(now) {
      var dt = Math.min((now - self.lastTime) / 1000, 0.05);
      self.lastTime = now;
      self.update(dt);
      self.render(dt);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  Game.prototype._loadHighScore = function () {
    try {
      return parseInt(localStorage.getItem(HIGHSCORE_KEY) || '0', 10) || 0;
    } catch (e) {
      return 0;
    }
  };

  Game.prototype._saveHighScore = function (val) {
    try {
      localStorage.setItem(HIGHSCORE_KEY, String(val));
    } catch (e) {
      // Ignore storage errors in restricted environments
    }
  };

  Game.prototype._updateHighScoreUI = function () {
    var el = document.getElementById('menu-highscore');
    if (el) el.textContent = String(this.highScore).padStart(6, '0');
  };

  Game.prototype._generateIslands = function () {
    var list = [];
    var presets = [
      { x: -480, z: -520, r: 190, h: 120, mesh: 'islandA' },
      { x: 560,  z: -380, r: 230, h: 145, mesh: 'islandB' },
      { x: -120, z: -1150, r: 260, h: 170, mesh: 'islandA' },
      { x: 880,  z: 420,  r: 210, h: 115, mesh: 'islandB' },
      { x: -820, z: 360,  r: 240, h: 140, mesh: 'islandA' },
      { x: 180,  z: 960,  r: 185, h: 105, mesh: 'islandB' },
      { x: -1180, z: -680, r: 290, h: 185, mesh: 'islandB' },
      { x: 1220, z: -980, r: 250, h: 160, mesh: 'islandA' }
    ];
    for (var i = 0; i < presets.length; i++) {
      list.push(presets[i]);
    }
    return list;
  };

  Game.prototype._generateMesas = function () {
    var list = [];
    var presets = [
      { x: -960,  z: -860,  r: 230, h: 115, mesh: 'mesaA', isMesa: true },
      { x: 980,   z: -780,  r: 250, h: 130, mesh: 'mesaB', isMesa: true },
      { x: -1150, z: 240,   r: 240, h: 120, mesh: 'mesaB', isMesa: true },
      { x: 1120,  z: 480,   r: 220, h: 110, mesh: 'mesaA', isMesa: true },
      { x: -580,  z: 1080,  r: 210, h: 105, mesh: 'mesaA', isMesa: true },
      { x: 540,   z: 1120,  r: 235, h: 125, mesh: 'mesaB', isMesa: true },
      { x: 0,     z: -1280, r: 270, h: 145, mesh: 'mesaA', isMesa: true }
    ];
    for (var i = 0; i < presets.length; i++) {
      list.push(presets[i]);
    }
    return list;
  };

  Game.prototype._generateSnowMountains = function () {
    var list = [];
    var presets = [
      { x: -1020, z: -920,  r: 250, h: 165, mesh: 'snowMountainA' },
      { x: 1040,  z: -840,  r: 265, h: 185, mesh: 'snowMountainB' },
      { x: -1220, z: 260,   r: 255, h: 170, mesh: 'snowMountainB' },
      { x: 1180,  z: 520,   r: 240, h: 155, mesh: 'snowMountainA' },
      { x: -640,  z: 1150,  r: 230, h: 145, mesh: 'snowMountainA' },
      { x: 600,   z: 1180,  r: 250, h: 175, mesh: 'snowMountainB' },
      { x: 0,     z: -1340, r: 290, h: 205, mesh: 'snowMountainA' }
    ];
    for (var i = 0; i < presets.length; i++) {
      list.push(presets[i]);
    }
    return list;
  };

  Game.prototype._getActiveJetId = function () {
    return this.selectedLevel === 3 ? 'santaSleigh' : this.selectedJet;
  };

  Game.prototype._applyLevel = function (levelNum) {
    var lvl = LEVELS[levelNum] || LEVELS[1];
    this.level = lvl.id;
    this.renderer.setAtmosphere(lvl.skyColor, lvl.lightDir);
  };

  Game.prototype._generateClouds = function () {
    var list = [];
    for (var i = 0; i < 28; i++) {
      var ang = (i / 28) * Math.PI * 2 + (i % 3) * 0.4;
      var rad = 260 + (i * 173) % 1650;
      list.push({
        pos: [Math.cos(ang) * rad, 320 + (i * 59) % 240, Math.sin(ang) * rad],
        scale: 1.4 + (i % 4) * 0.45,
        speed: 4 + (i % 3) * 2
      });
    }
    return list;
  };

  Game.prototype._bindUI = function () {
    var self = this;

    // Aircraft selection
    var jetCards = document.querySelectorAll('.jet-card');
    for (var i = 0; i < jetCards.length; i++) {
      (function (card) {
        card.addEventListener('click', function () {
          for (var j = 0; j < jetCards.length; j++) jetCards[j].classList.remove('selected');
          card.classList.add('selected');
          self.selectedJet = card.getAttribute('data-jet');
          self.player = E.createPlayer(self._getActiveJetId(), self.selectedLoadout);
          self._updateLoadoutUI();
        });
      })(jetCards[i]);
    }

    // Multirole Loadout selection (F-16C / F-35)
    var loadoutBtns = document.querySelectorAll('#loadout-group .pill-btn');
    for (var ld = 0; ld < loadoutBtns.length; ld++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          for (var k = 0; k < loadoutBtns.length; k++) loadoutBtns[k].classList.remove('selected');
          btn.classList.add('selected');
          self.selectedLoadout = btn.getAttribute('data-loadout') || 'aa';
          self.player = E.createPlayer(self.selectedJet, self.selectedLoadout);
          self._updateLoadoutUI();
        });
      })(loadoutBtns[ld]);
    }

    // Level selection
    var levelBtns = document.querySelectorAll('#level-group .pill-btn');
    for (var l = 0; l < levelBtns.length; l++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          for (var k = 0; k < levelBtns.length; k++) levelBtns[k].classList.remove('selected');
          btn.classList.add('selected');
          self.selectedLevel = parseInt(btn.getAttribute('data-level'), 10) || 1;
          self._applyLevel(self.selectedLevel);
          self.player = E.createPlayer(self._getActiveJetId(), self.selectedLoadout);
          self._updateLoadoutUI();
        });
      })(levelBtns[l]);
    }

    // Difficulty selection
    var diffBtns = document.querySelectorAll('#difficulty-group .pill-btn');
    for (var d = 0; d < diffBtns.length; d++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          for (var k = 0; k < diffBtns.length; k++) diffBtns[k].classList.remove('selected');
          btn.classList.add('selected');
          var prevDiff = self.selectedDiff;
          self.selectedDiff = btn.getAttribute('data-diff');
          if (self.selectedDiff === 'easy') {
            self._setAutoFire(true);
          } else if (prevDiff === 'easy') {
            self._setAutoFire(false);
          }
        });
      })(diffBtns[d]);
    }

    // Synced option checkboxes (Menu + Pause)
    function bindToggle(menuId, pauseId, prop, onChange) {
      var mEl = document.getElementById(menuId);
      var pEl = document.getElementById(pauseId);
      function apply(val) {
        self.options[prop] = val;
        if (mEl) mEl.checked = val;
        if (pEl) pEl.checked = val;
        if (onChange) onChange(val);
      }
      if (mEl) {
        mEl.checked = !!self.options[prop];
        mEl.addEventListener('change', function () { apply(mEl.checked); });
      }
      if (pEl) {
        pEl.checked = !!self.options[prop];
        pEl.addEventListener('change', function () { apply(pEl.checked); });
      }
    }

    bindToggle('opt-invert-y', 'pause-invert-y', 'invertY');
    bindToggle('opt-mouse-aim', 'pause-mouse-aim', 'mouseAim');
    bindToggle('opt-sound', 'pause-sound', 'sound', function (v) {
      self.sound.setMuted(!v);
    });
    bindToggle('opt-touch', 'pause-touch', 'touchControls', function (v) {
      self.hud.setTouchMode(v);
      self.touch.setEnabled(v);
    });
    bindToggle('opt-first-person', 'pause-first-person', 'firstPerson');
    bindToggle('opt-auto-fire', 'pause-auto-fire', 'autoFire');
    this._updateLoadoutUI();

    document.getElementById('btn-launch').addEventListener('click', function () {
      self.startSortie();
    });
    document.getElementById('btn-resume').addEventListener('click', function () {
      self.setPaused(false);
    });
    document.getElementById('btn-hangar').addEventListener('click', function () {
      self.returnToMenu();
    });
    document.getElementById('btn-retry').addEventListener('click', function () {
      self.startSortie();
    });
    document.getElementById('btn-change-jet').addEventListener('click', function () {
      self.returnToMenu();
    });

    var bindFsBtn = function (id) {
      var el = document.getElementById(id);
      if (el) {
        el.addEventListener('click', function () {
          self.toggleFullscreen();
        });
      }
    };
    bindFsBtn('btn-fullscreen');
    bindFsBtn('btn-pause-fullscreen');
    this._updateFullscreenUI();
  };

  Game.prototype._bindInput = function () {
    var self = this;

    var handleViewportResize = function () {
      self.renderer.resize();
      self.hud.resize();
    };

    var handleFullscreenChange = function () {
      self._updateFullscreenUI();
      window.scrollTo(0, 0);
      handleViewportResize();
    };

    window.addEventListener('resize', handleViewportResize);
    window.addEventListener('orientationchange', function () {
      window.scrollTo(0, 0);
      handleViewportResize();
    });
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', handleViewportResize);
    }
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('mozfullscreenchange', handleFullscreenChange);
    document.addEventListener('MSFullscreenChange', handleFullscreenChange);

    this._bindTouchZoomGuards();

    window.addEventListener('keydown', function (ev) {
      var code = ev.code;
      self.keys[code] = true;

      if (code === 'Space' || code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' || code === 'ArrowRight') {
        if (self.mode === 'PLAYING') ev.preventDefault();
      }
      if ((code === 'Escape' || code === 'KeyP') && (self.mode === 'PLAYING' || self.mode === 'PAUSED')) {
        self.setPaused(self.mode === 'PLAYING');
      }
      if (code === 'KeyE' && self.mode === 'PLAYING') {
        if (!self.player.spec.primaryBomb) {
          self.firePlayerMissile();
        }
      }
      if (code === 'KeyF' && self.mode === 'PLAYING') {
        self.deployFlares();
      }
      if (code === 'KeyV' && self.mode === 'PLAYING') {
        self.toggleCamera();
      }
    });

    window.addEventListener('keyup', function (ev) {
      self.keys[ev.code] = false;
    });

    window.addEventListener('mousemove', function (ev) {
      if (self.mode !== 'PLAYING') return;
      var nx = (ev.clientX / window.innerWidth) * 2 - 1;
      var ny = (ev.clientY / window.innerHeight) * 2 - 1;
      self.mouseNormX = M.clamp(nx, -1, 1);
      self.mouseNormY = M.clamp(ny, -1, 1);
      self.mouseActive = true;
    });

    this.glCanvas.addEventListener('mousedown', function (ev) {
      if (self.mode !== 'PLAYING') return;
      self.sound.init();
      if (ev.button === 0) self.mouseLeft = true;
      if (ev.button === 1) {
        ev.preventDefault();
        self.deployFlares();
      }
      if (ev.button === 2) {
        self.mouseRight = true;
        if (!self.player.spec.primaryBomb) {
          self.firePlayerMissile();
        }
      }
      if (ev.button === 3) {
        ev.preventDefault();
        self.mouseBrake = true;
      }
      if (ev.button === 4) {
        ev.preventDefault();
        self.mouseBoost = true;
      }
    });

    window.addEventListener('mouseup', function (ev) {
      if (ev.button === 0) self.mouseLeft = false;
      if (ev.button === 2) self.mouseRight = false;
      if (ev.button === 3) {
        if (self.mode === 'PLAYING') ev.preventDefault();
        self.mouseBrake = false;
      }
      if (ev.button === 4) {
        if (self.mode === 'PLAYING') ev.preventDefault();
        self.mouseBoost = false;
      }
    });

    window.addEventListener('auxclick', function (ev) {
      if (self.mode === 'PLAYING' && (ev.button === 1 || ev.button === 3 || ev.button === 4)) {
        ev.preventDefault();
      }
    });

    this.glCanvas.addEventListener('contextmenu', function (ev) {
      ev.preventDefault();
    });
  };

  Game.prototype._bindTouchZoomGuards = function () {
    var lastTouchStart = 0;
    var lastTouchEnd = 0;
    var lastOverlayStartEl = null;
    var lastOverlayTapEl = null;
    var opts = { passive: false, capture: true };

    var preventIfCancelable = function (ev) {
      if (ev.cancelable) ev.preventDefault();
    };

    var getTargetElement = function (target) {
      if (!target) return null;
      return target.nodeType === 1 ? target : target.parentElement;
    };

    var isInsideActiveOverlay = function (target) {
      var el = getTargetElement(target);
      return !!(el && el.closest && el.closest('.overlay.active'));
    };

    // Block Safari/WebKit pinch-zoom gestures and double-click zoom everywhere
    window.addEventListener('gesturestart', preventIfCancelable, opts);
    window.addEventListener('gesturechange', preventIfCancelable, opts);
    window.addEventListener('gestureend', preventIfCancelable, opts);
    window.addEventListener('dblclick', preventIfCancelable, opts);

    // Intercept at capture phase on window so Safari's double-tap recognizer
    // (which evaluates at touchstart) is cancelled before it can zoom the page.
    window.addEventListener('touchstart', function (ev) {
      var now = Date.now();
      if (!isInsideActiveOverlay(ev.target)) {
        if (ev.cancelable) ev.preventDefault();
        lastTouchStart = now;
        lastOverlayStartEl = null;
        return;
      }
      if (ev.touches && ev.touches.length > 1) {
        if (ev.cancelable) ev.preventDefault();
        lastTouchStart = now;
        return;
      }

      var targetEl = getTargetElement(ev.target);
      var interactive = (targetEl && targetEl.closest)
        ? targetEl.closest('button, input, label')
        : null;
      var isSameButton = !!(interactive && interactive.tagName === 'BUTTON' && interactive === lastOverlayStartEl);
      if (now - lastTouchStart <= 350 && (!interactive || isSameButton)) {
        if (ev.cancelable) ev.preventDefault();
      }
      lastTouchStart = now;
      lastOverlayStartEl = interactive;
    }, opts);

    window.addEventListener('touchmove', function (ev) {
      if (!isInsideActiveOverlay(ev.target)) {
        if (ev.cancelable) ev.preventDefault();
        return;
      }
      if (ev.touches && ev.touches.length > 1 && ev.cancelable) {
        ev.preventDefault();
      }
    }, opts);

    window.addEventListener('touchend', function (ev) {
      var now = Date.now();
      if (!isInsideActiveOverlay(ev.target)) {
        var targetEl0 = getTargetElement(ev.target);
        var isFsTouchBtn = !!(targetEl0 && targetEl0.closest && targetEl0.closest('#touch-btn-fs'));
        if (!isFsTouchBtn && ev.cancelable) ev.preventDefault();
        lastTouchEnd = now;
        lastOverlayTapEl = null;
        return;
      }

      var targetEl = getTargetElement(ev.target);
      var interactive = (targetEl && targetEl.closest)
        ? targetEl.closest('button, input, label')
        : null;
      var isSameButton = !!(interactive && interactive.tagName === 'BUTTON' && interactive === lastOverlayTapEl);
      if (now - lastTouchEnd <= 350 && (!interactive || isSameButton)) {
        if (ev.cancelable) ev.preventDefault();
      }
      lastTouchEnd = now;
      lastOverlayTapEl = interactive;
    }, opts);
  };

  Game.prototype.isFullscreen = function () {
    return !!(
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.mozFullScreenElement ||
      document.msFullscreenElement
    );
  };

  Game.prototype.isStandaloneApp = function () {
    return !!(
      window.navigator.standalone ||
      (window.matchMedia && window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches)
    );
  };

  Game.prototype.showToast = function (msg, durationMs) {
    var el = document.getElementById('fs-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('visible');
    if (this._toastTimer) clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(function () {
      el.classList.remove('visible');
    }, durationMs || 3800);
  };

  Game.prototype._updateFullscreenUI = function () {
    var active = this.isFullscreen() || this.isStandaloneApp();
    var menuBtn = document.getElementById('btn-fullscreen');
    var pauseBtn = document.getElementById('btn-pause-fullscreen');
    var touchBtn = document.getElementById('touch-btn-fs');
    var label = this.isFullscreen() ? '⛶ EXIT FS' : (this.isStandaloneApp() ? '⛶ FULLSCREEN ON' : '⛶ FULLSCREEN');

    if (menuBtn) {
      menuBtn.textContent = label;
      menuBtn.classList.toggle('active', active);
    }
    if (pauseBtn) {
      pauseBtn.textContent = label;
    }
    if (touchBtn) {
      touchBtn.textContent = this.isFullscreen() ? 'EXIT' : 'FS';
      touchBtn.classList.toggle('active', active);
    }
  };

  Game.prototype.toggleFullscreen = function () {
    var self = this;
    var doc = document;
    var root = doc.documentElement;
    var req = root.requestFullscreen || root.webkitRequestFullscreen || root.mozRequestFullScreen || root.msRequestFullscreen;
    var exit = doc.exitFullscreen || doc.webkitExitFullscreen || doc.mozCancelFullScreen || doc.msExitFullscreen;

    if (this.isFullscreen()) {
      if (exit) {
        try {
          var pExit = exit.call(doc);
          if (pExit && typeof pExit.catch === 'function') pExit.catch(function () {});
        } catch (e) {}
      }
      if (screen.orientation && screen.orientation.unlock) {
        try { screen.orientation.unlock(); } catch (e) {}
      }
      return;
    }

    if (this.isStandaloneApp()) {
      this.showToast('ALREADY RUNNING IN FULLSCREEN APP MODE', 2600);
      return;
    }

    if (req) {
      try {
        var res;
        try {
          res = req.call(root, { navigationUI: 'hide' });
        } catch (optErr) {
          res = req.call(root);
        }
        if (res && typeof res.then === 'function') {
          res.then(function () {
            if (self.options.touchControls && screen.orientation && screen.orientation.lock) {
              try {
                var lockP = screen.orientation.lock('landscape');
                if (lockP && typeof lockP.catch === 'function') lockP.catch(function () {});
              } catch (e) {}
            }
          }).catch(function () {
            self.showToast('FULLSCREEN BLOCKED — TAP SHARE → ADD TO HOME SCREEN FOR FULLSCREEN', 4200);
          });
        }
      } catch (e) {
        this.showToast('FULLSCREEN BLOCKED — TAP SHARE → ADD TO HOME SCREEN FOR FULLSCREEN', 4200);
      }
      return;
    }

    // iPhone Safari / iOS WebKit does not support Element.requestFullscreen() on non-video elements
    window.scrollTo(0, 1);
    this.showToast('IPHONE SAFARI BLOCKS BROWSER FULLSCREEN — TAP SHARE → ADD TO HOME SCREEN FOR TRUE FULLSCREEN', 4800);
  };

  Game.prototype._showOverlay = function (id) {
    var all = ['menu-overlay', 'pause-overlay', 'gameover-overlay'];
    for (var i = 0; i < all.length; i++) {
      var el = document.getElementById(all[i]);
      if (el) el.classList.toggle('active', all[i] === id);
    }
  };

  Game.prototype._setAutoFire = function (enabled) {
    this.options.autoFire = !!enabled;
    var mEl = document.getElementById('opt-auto-fire');
    var pEl = document.getElementById('pause-auto-fire');
    if (mEl) mEl.checked = this.options.autoFire;
    if (pEl) pEl.checked = this.options.autoFire;
  };

  Game.prototype._updateLoadoutUI = function () {
    var isXmas = this.selectedLevel === 3;
    var grid = document.getElementById('aircraft-grid');
    var xmasBanner = document.getElementById('xmas-sleigh-banner');
    if (grid) grid.classList.toggle('xmas-locked', isXmas);
    if (xmasBanner) xmasBanner.classList.toggle('hidden', !isXmas);

    var base = E.AIRCRAFT_SPECS[this.selectedJet] || E.AIRCRAFT_SPECS.f22;
    var block = document.getElementById('loadout-block');
    var hint = document.getElementById('loadout-hint');
    if (block) {
      block.classList.toggle('hidden', isXmas || !base.multirole);
    }
    if (hint && base.multirole) {
      hint.textContent = base.id === 'f35'
        ? 'INTERNAL STEALTH BAY — MINIMAL MOBILITY PENALTY'
        : 'HEAVY ORDNANCE REDUCES SPEED & AGILITY';
    }
    // Live-update multirole jet card stats (F-16C & F-35) to reflect active loadout
    var multiIds = ['f16c', 'f35'];
    for (var i = 0; i < multiIds.length; i++) {
      var jid = multiIds[i];
      var card = document.querySelector('.jet-card[data-jet="' + jid + '"]');
      if (!card) continue;
      var spec = E.resolveAircraftSpec(jid, this.selectedLoadout);
      var spdPct = Math.round(M.clamp((spec.boostSpeed / 240) * 100, 35, 100));
      var agiPct = Math.round(M.clamp((spec.turnRate / 2.85) * 100, 35, 100));
      var spdBar = card.querySelector('[data-stat="speed"]');
      var agiBar = card.querySelector('[data-stat="agility"]');
      var payVal = card.querySelector('[data-stat="payload"]');
      if (spdBar) spdBar.style.width = spdPct + '%';
      if (agiBar) agiBar.style.width = agiPct + '%';
      if (payVal) {
        payVal.textContent = spec.maxMissiles + 'x ' + spec.missileLabel;
        payVal.classList.toggle('stat-bomb', spec.secondaryType === 'bomb');
        payVal.classList.toggle('stat-cruise', spec.secondaryType === 'cruise');
      }
    }
  };

  Game.prototype.cycleLoadout = function () {
    var base = E.AIRCRAFT_SPECS[this.selectedJet];
    if (!base || !base.multirole) return;
    var btns = document.querySelectorAll('#loadout-group .pill-btn');
    if (!btns.length) return;
    var cur = 0;
    for (var i = 0; i < btns.length; i++) {
      if (btns[i].getAttribute('data-loadout') === this.selectedLoadout) {
        cur = i;
        break;
      }
    }
    btns[(cur + 1) % btns.length].click();
  };

  Game.prototype.startSortie = function () {
    this.sound.init();
    this.sound.setMuted(!this.options.sound);

    this.player = E.createPlayer(this._getActiveJetId(), this.selectedLoadout);
    this.enemies = [];
    this.bullets = [];
    this.missiles = [];
    this.bombs = [];
    this.flares = [];
    this.particles = [];
    this.ccipPos = null;
    this.ccipTrail = null;
    this.ccipOnTarget = false;
    this.score = 0;
    this.kills = 0;
    this.wave = 1;
    this.waveClearTimer = 0;
    this._applyLevel(this.selectedLevel);
    this.mouseActive = false;
    this.mouseLeft = false;
    this.mouseRight = false;
    this.mouseBoost = false;
    this.mouseBrake = false;

    this.mode = 'PLAYING';
    this._showOverlay(null);
    this.touch.setVisible(true);
    this._spawnWave(1);
  };

  Game.prototype.setPaused = function (paused) {
    this.mode = paused ? 'PAUSED' : 'PLAYING';
    this._showOverlay(paused ? 'pause-overlay' : null);
    this.touch.setVisible(!paused);
    if (paused) {
      this.sound.updateEngine(false, 0, false, 0);
    }
  };

  Game.prototype.selectJetByOffset = function (delta) {
    var jetCards = document.querySelectorAll('.jet-card');
    if (!jetCards.length) return;
    var cur = 0;
    for (var i = 0; i < jetCards.length; i++) {
      if (jetCards[i].getAttribute('data-jet') === this.selectedJet) {
        cur = i;
        break;
      }
    }
    var next = (cur + delta + jetCards.length) % jetCards.length;
    jetCards[next].click();
  };

  Game.prototype.toggleLevel = function () {
    var levelBtns = document.querySelectorAll('#level-group .pill-btn');
    if (!levelBtns.length) return;
    var cur = 0;
    for (var i = 0; i < levelBtns.length; i++) {
      if (parseInt(levelBtns[i].getAttribute('data-level'), 10) === this.selectedLevel) {
        cur = i;
        break;
      }
    }
    levelBtns[(cur + 1) % levelBtns.length].click();
  };

  Game.prototype.cycleDifficulty = function () {
    var diffBtns = document.querySelectorAll('#difficulty-group .pill-btn');
    if (!diffBtns.length) return;
    var cur = 0;
    for (var i = 0; i < diffBtns.length; i++) {
      if (diffBtns[i].getAttribute('data-diff') === this.selectedDiff) {
        cur = i;
        break;
      }
    }
    diffBtns[(cur + 1) % diffBtns.length].click();
  };

  Game.prototype.toggleCamera = function () {
    this.options.firstPerson = !this.options.firstPerson;
    var mEl = document.getElementById('opt-first-person');
    var pEl = document.getElementById('pause-first-person');
    if (mEl) mEl.checked = this.options.firstPerson;
    if (pEl) pEl.checked = this.options.firstPerson;
    this.hud.showRadio(
      this.options.firstPerson ? 'VIEW: FIRST-PERSON COCKPIT' : 'VIEW: THIRD-PERSON CHASE',
      1.6
    );
  };

  Game.prototype.returnToMenu = function () {
    this.mode = 'MENU';
    this.touch.setVisible(false);
    this.player = E.createPlayer(this._getActiveJetId(), this.selectedLoadout);
    this.enemies = [];
    this.bullets = [];
    this.missiles = [];
    this.bombs = [];
    this.flares = [];
    this.ccipPos = null;
    this._applyLevel(this.selectedLevel);
    this._updateLoadoutUI();
    this.sound.updateEngine(false, 0, false, 0, false);
    this._updateHighScoreUI();
    this._showOverlay('menu-overlay');
  };

  Game.prototype._triggerGameOver = function () {
    this.mode = 'GAME_OVER';
    this.touch.setVisible(false);
    this.sound.updateEngine(false, 0, false, 0);

    var isRecord = false;
    if (this.score > this.highScore) {
      this.highScore = this.score;
      this._saveHighScore(this.highScore);
      isRecord = true;
    }

    var lvl = LEVELS[this.level] || LEVELS[1];
    var eyebrowEl = document.querySelector('#gameover-overlay .eyebrow');
    var titleEl = document.querySelector('#gameover-overlay h2');
    var killsLblEl = document.querySelector('#debrief-kills') && document.querySelector('#debrief-kills').previousElementSibling;
    if (eyebrowEl) {
      eyebrowEl.textContent = this.level === 3
        ? 'SLEIGH DOWN // REINDEER EMERGENCY LANDING'
        : 'AIRCRAFT LOST // EJECTION CONFIRMED';
    }
    if (titleEl) {
      titleEl.textContent = this.level === 3 ? 'NORTH POLE DEBRIEF' : 'AFTER-ACTION DEBRIEF';
    }
    if (killsLblEl) {
      killsLblEl.textContent = this.level === 3 ? 'DELIVERIES & SPLASHES' : 'BANDITS SPLASHED';
    }
    document.getElementById('debrief-jet').textContent = this.player.spec.name;
    document.getElementById('debrief-wave').textContent = 'LVL ' + lvl.id + ' · W' + this.wave;
    document.getElementById('debrief-kills').textContent = String(this.kills);
    document.getElementById('debrief-score').textContent = String(this.score);
    document.getElementById('new-record-banner').classList.toggle('hidden', !isRecord);

    this._showOverlay('gameover-overlay');
  };

  Game.prototype._spawnWave = function (waveNum) {
    var diff = E.DIFFICULTY_SPECS[this.selectedDiff] || E.DIFFICULTY_SPECS.veteran;
    var lvl = LEVELS[this.level] || LEVELS[1];
    this.wave = waveNum;
    var cycle = (waveNum - 1) % 4;
    this.waveTitle = lvl.waveTitles[cycle];
    var extra = Math.floor((waveNum - 1) / 4);

    function ringPos(idx, total, radius, alt) {
      var a = (idx / total) * Math.PI * 2 + waveNum * 0.7;
      return [Math.cos(a) * radius, alt, Math.sin(a) * radius];
    }

    if (this.level === 3) {
      // LEVEL 3: SILENT NIGHT — Festive houses on land + silly holiday threats
      if (cycle === 0) {
        var houses = 5 + extra * 2;
        var snowmen = 2 + extra;
        for (var h1 = 0; h1 < houses; h1++) {
          this.enemies.push(E.createEnemy('xmasHouse', ringPos(h1, houses, 520, 0), diff, waveNum));
        }
        for (var sn1 = 0; sn1 < snowmen; sn1++) {
          this.enemies.push(E.createEnemy('grinchSnowman', ringPos(sn1, snowmen, 310, 0), diff, waveNum));
        }
        this.hud.showRadio('NORTH POLE AWACS: WAVE ' + waveNum + ' — DROP PRESENTS (LMB) ON HOUSES! WATCH FOR AA SNOWMEN!', 4.2);
      } else if (cycle === 1) {
        var h2Count = 4 + extra;
        var nSams = 3 + extra;
        var sn2 = 2 + extra;
        for (var h2 = 0; h2 < h2Count; h2++) {
          this.enemies.push(E.createEnemy('xmasHouse', ringPos(h2, h2Count, 440, 0), diff, waveNum));
        }
        for (var ns = 0; ns < nSams; ns++) {
          this.enemies.push(E.createEnemy('naughtySam', ringPos(ns, nSams, 610, 0), diff, waveNum));
        }
        for (var s2 = 0; s2 < sn2; s2++) {
          this.enemies.push(E.createEnemy('grinchSnowman', ringPos(s2, sn2, 270, 0), diff, waveNum));
        }
        this.enemies.push(E.createEnemy('grinchFighter', ringPos(0, 2, 840, 185), diff, waveNum));
        this.enemies.push(E.createEnemy('grinchFighter', ringPos(1, 2, 840, 205), diff, waveNum));
        this.hud.showRadio('NORTH POLE AWACS: NAUGHTY-LIST SAMS & GRINCH SLEIGHS INBOUND — USE RMB SNOWBALL CANNON!', 4.2);
      } else if (cycle === 2) {
        var manors = 3 + extra;
        var h3Count = 3 + extra;
        var s3 = 3 + extra;
        var sn3 = 3 + extra;
        for (var mn = 0; mn < manors; mn++) {
          this.enemies.push(E.createEnemy('xmasMansion', ringPos(mn, manors, 370, 0), diff, waveNum));
        }
        for (var h3 = 0; h3 < h3Count; h3++) {
          this.enemies.push(E.createEnemy('xmasHouse', ringPos(h3, h3Count, 680, 0), diff, waveNum));
        }
        for (var ns3 = 0; ns3 < s3; ns3++) {
          this.enemies.push(E.createEnemy('naughtySam', ringPos(ns3, s3, 620, 0), diff, waveNum));
        }
        for (var g3 = 0; g3 < sn3; g3++) {
          this.enemies.push(E.createEnemy('grinchSnowman', ringPos(g3, sn3, 500, 0), diff, waveNum));
        }
        this.hud.showRadio('NORTH POLE AWACS: WINTER STRONGHOLD — CARPET-BOMB THOSE MANORS WITH PRESENTS!', 4.2);
      } else {
        this.enemies.push(E.createEnemy('snowmanBoss', [0, 0, -520], diff, waveNum));
        var bh = 3 + extra;
        var bns = 2 + extra;
        for (var h4 = 0; h4 < bh; h4++) {
          this.enemies.push(E.createEnemy('xmasHouse', ringPos(h4, bh, 460, 0), diff, waveNum));
        }
        for (var ns4 = 0; ns4 < bns; ns4++) {
          this.enemies.push(E.createEnemy('naughtySam', ringPos(ns4, bns, 630, 0), diff, waveNum));
        }
        this.enemies.push(E.createEnemy('grinchFighter', [620, 210, -480], diff, waveNum));
        this.enemies.push(E.createEnemy('grinchFighter', [-620, 210, -480], diff, waveNum));
        this.hud.showRadio('NORTH POLE AWACS: HO HO WHOA! ABOMINABLE SNOWMAN FORTRESS ON THE SNOWFIELD!', 4.6);
      }
      return;
    }

    if (this.level === 2) {
      // LEVEL 2: IRON FRONTIER — Mainly ground units on land
      if (cycle === 0) {
        var tanks = 5 + extra * 2;
        var aas = 2 + extra;
        for (var t = 0; t < tanks; t++) {
          this.enemies.push(E.createEnemy('tank', ringPos(t, tanks, 540, 0), diff, waveNum));
        }
        for (var aa = 0; aa < aas; aa++) {
          this.enemies.push(E.createEnemy('aaTurret', ringPos(aa, aas, 320, 0), diff, waveNum));
        }
        this.hud.showRadio('AWACS: LVL 2 WAVE ' + waveNum + ' — ARMORED TANK COLUMN & AA FLAK ON LAND!', 3.8);
      } else if (cycle === 1) {
        var sams = 3 + extra;
        var tks = 4 + extra;
        var flaks = 2 + extra;
        for (var sm = 0; sm < sams; sm++) {
          this.enemies.push(E.createEnemy('samSite', ringPos(sm, sams, 600, 0), diff, waveNum));
        }
        for (var tk = 0; tk < tks; tk++) {
          this.enemies.push(E.createEnemy('tank', ringPos(tk, tks, 430, 0), diff, waveNum));
        }
        for (var fl = 0; fl < flaks; fl++) {
          this.enemies.push(E.createEnemy('aaTurret', ringPos(fl, flaks, 260, 0), diff, waveNum));
        }
        // Light air patrol
        this.enemies.push(E.createEnemy('fighter', ringPos(0, 2, 860, 190), diff, waveNum));
        this.enemies.push(E.createEnemy('fighter', ringPos(1, 2, 860, 210), diff, waveNum));
        this.hud.showRadio('AWACS: MOBILE SAM NETWORK DEPLOYED — SUPPRESS AIR DEFENSES!', 3.8);
      } else if (cycle === 2) {
        var bunkers = 3 + extra;
        var bSams = 3 + extra;
        var bFlaks = 3 + extra;
        var bTanks = 3 + extra;
        for (var bk = 0; bk < bunkers; bk++) {
          this.enemies.push(E.createEnemy('bunker', ringPos(bk, bunkers, 380, 0), diff, waveNum));
        }
        for (var bs = 0; bs < bSams; bs++) {
          this.enemies.push(E.createEnemy('samSite', ringPos(bs, bSams, 650, 0), diff, waveNum));
        }
        for (var bf = 0; bf < bFlaks; bf++) {
          this.enemies.push(E.createEnemy('aaTurret', ringPos(bf, bFlaks, 520, 0), diff, waveNum));
        }
        for (var bt = 0; bt < bTanks; bt++) {
          this.enemies.push(E.createEnemy('tank', ringPos(bt, bTanks, 720, 0), diff, waveNum));
        }
        this.hud.showRadio('AWACS: FORTIFIED COMMAND BASE DETECTED — BOMBS RECOMMENDED!', 4.0);
      } else {
        this.enemies.push(E.createEnemy('landBoss', [0, 0, -520], diff, waveNum));
        var dSams = 2 + extra;
        var dTanks = 3 + extra;
        for (var ds = 0; ds < dSams; ds++) {
          this.enemies.push(E.createEnemy('samSite', ringPos(ds, dSams, 620, 0), diff, waveNum));
        }
        for (var dt2 = 0; dt2 < dTanks; dt2++) {
          this.enemies.push(E.createEnemy('tank', ringPos(dt2, dTanks, 480, 0), diff, waveNum));
        }
        this.enemies.push(E.createEnemy('fighter', [640, 220, -480], diff, waveNum));
        this.enemies.push(E.createEnemy('fighter', [-640, 220, -480], diff, waveNum));
        this.hud.showRadio('AWACS: WARNING! IRON DREADNOUGHT MOBILE FORTRESS ON THE GROUND!', 4.4);
      }
      return;
    }

    // LEVEL 1: ARCHIPELAGO — Classic air-to-air dogfighting & naval fleet
    if (cycle === 0) {
      var count = 4 + extra * 2;
      for (var i = 0; i < count; i++) {
        this.enemies.push(E.createEnemy('fighter', ringPos(i, count, 780, 150 + (i % 3) * 45), diff, waveNum));
      }
      this.hud.showRadio('AWACS: WAVE ' + waveNum + ' — HOSTILE INTERCEPTORS INBOUND! ENGAGE!', 3.6);
    } else if (cycle === 1) {
      var bombers = 2 + extra;
      var escorts = 3 + extra;
      for (var b = 0; b < bombers; b++) {
        this.enemies.push(E.createEnemy('bomber', ringPos(b, bombers, 740, 210 + b * 25), diff, waveNum));
      }
      for (var f = 0; f < escorts; f++) {
        this.enemies.push(E.createEnemy('fighter', ringPos(f, escorts, 860, 170), diff, waveNum));
      }
      this.hud.showRadio('AWACS: HEAVY BOMBER FORMATION DETECTED — INTERCEPT!', 3.6);
    } else if (cycle === 2) {
      var ships = 3 + extra;
      var aces = 3 + extra;
      for (var s = 0; s < ships; s++) {
        this.enemies.push(E.createEnemy('destroyer', ringPos(s, ships, 650, 0), diff, waveNum));
      }
      for (var a = 0; a < aces; a++) {
        this.enemies.push(E.createEnemy('fighter', ringPos(a, aces, 880, 180), diff, waveNum));
      }
      this.hud.showRadio('AWACS: ENEMY NAVAL DESTROYERS IN SECTOR — WATCH FOR SAMS!', 3.8);
    } else {
      this.enemies.push(E.createEnemy('boss', [0, 250, -680], diff, waveNum));
      var guards = 3 + extra;
      for (var g = 0; g < guards; g++) {
        this.enemies.push(E.createEnemy('fighter', ringPos(g, guards, 820, 220), diff, waveNum));
      }
      this.hud.showRadio('AWACS: WARNING! AIRBORNE COMMAND FORTRESS ENTERING AIRSPACE!', 4.2);
    }
  };

  // World spawning callbacks passed to entities
  Game.prototype.spawnParticle = function (pos, vel, color, size, life) {
    if (this.particles.length > 260) return;
    this.particles.push({
      pos: pos.slice(),
      vel: vel.slice(),
      color: color,
      size: size,
      life: life,
      maxLife: life
    });
  };

  Game.prototype.spawnExplosion = function (pos, scale) {
    var count = Math.min(28, Math.round(12 * (scale || 1)));
    for (var i = 0; i < count; i++) {
      var dir = Vec3.normalize([Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1]);
      var spd = (24 + Math.random() * 68) * (scale || 1);
      var col = i % 3 === 0 ? [1.0, 0.92, 0.35] : (i % 3 === 1 ? [1.0, 0.42, 0.1] : [0.35, 0.35, 0.38]);
      this.spawnParticle(pos, Vec3.scale(dir, spd), col, (2.4 + Math.random() * 3.0) * (scale || 1), 0.45 + Math.random() * 0.45);
    }
    this.sound.playExplosion(scale || 1);
    var dist = Vec3.dist(this.player.pos, pos);
    if (dist < 420) {
      this.camShake = Math.max(this.camShake, (1 - dist / 420) * 3.5 * (scale || 1));
    }
  };

  Game.prototype.spawnBullet = function (pos, dir, speed, damage, fromPlayer) {
    this.bullets.push({
      pos: pos.slice(),
      dir: Vec3.normalize(dir),
      speed: speed,
      damage: damage,
      fromPlayer: fromPlayer,
      life: fromPlayer ? 1.8 : 2.6
    });
  };

  Game.prototype.spawnEnemyMissile = function (pos, dir, damage, isSam) {
    this.missiles.push({
      pos: pos.slice(),
      dir: Vec3.normalize(dir),
      speed: 205,
      damage: damage,
      fromPlayer: false,
      target: this.player,
      fuel: 10.0,
      coastLife: 1.5,
      turnRate: 2.35
    });
    this.hud.showRadio(
      this.level === 3
        ? (isSam ? 'WARNING: NAUGHTY-LIST CANDY SAM LAUNCH!' : 'WARNING: GRINCH MISSILE INBOUND — DEPLOY TINSEL FLARES!')
        : (isSam ? 'WARNING: SURFACE-TO-AIR MISSILE LAUNCH!' : 'WARNING: BANDIT MISSILE INBOUND — DEPLOY FLARES!'),
      2.5
    );
  };

  Game.prototype.firePlayerMissile = function () {
    var p = this.player;
    if (!p.alive || p.missiles <= 0) return;

    if (p.spec.secondaryType === 'bomb') {
      this.dropPlayerBomb();
      return;
    }

    var basis = M.basisFromEuler(p.yaw, p.pitch, p.roll);
    var target = (p.lockTarget && p.lockTarget.alive && p.lockProgress >= 0.75) ? p.lockTarget : null;
    p.missiles--;

    var isCruise = p.spec.secondaryType === 'cruise';
    var side = (p.missiles % 2 === 0) ? -2.2 : 2.2;
    var spawnPos = Vec3.add(p.pos, Vec3.scale(basis.right, side));
    spawnPos = Vec3.add(spawnPos, Vec3.scale(basis.forward, 2.0));
    if (isCruise) {
      spawnPos = Vec3.sub(spawnPos, Vec3.scale(basis.up, 1.2));
    }

    this.missiles.push({
      pos: spawnPos,
      dir: basis.forward.slice(),
      speed: isCruise ? (p.spec.missileSpeed || 255) : 315,
      damage: p.spec.missileDamage || (isCruise ? 115 : 78),
      fromPlayer: true,
      isCruise: isCruise,
      splashRadius: isCruise ? (p.spec.missileSplash || 50) : 0,
      navalDmgMult: isCruise ? (p.spec.navalDmgMult || 2.0) : 1.0,
      groundDmgMult: isCruise ? (p.spec.groundDmgMult || 1.5) : 1.0,
      target: target,
      fuel: isCruise ? 14.0 : 10.0,
      coastLife: isCruise ? 2.0 : 1.5,
      turnRate: isCruise ? (p.spec.missileTurnRate || 2.65) : 4.4
    });

    this.sound.playMissileLaunch();
    if (this.gamepad) this.gamepad.rumble(isCruise ? 160 : 120, isCruise ? 0.45 : 0.35, isCruise ? 0.7 : 0.55);
    this.camShake = Math.max(this.camShake, isCruise ? 1.1 : 0.8);
    if (target) {
      if (isCruise) {
        var call = p.spec.missileLabel === 'AGM-65' ? 'RIFLE! MAVERICK AWAY!' : ('BRUISER! ' + p.spec.missileLabel + ' CRUISE AWAY!');
        this.hud.showRadio(p.spec.callsign + ': ' + call, 1.8);
      } else {
        this.hud.showRadio(p.spec.callsign + ': FOX TWO! MISSILE AWAY!', 1.8);
      }
    }
  };

  Game.prototype.dropPlayerBomb = function () {
    var p = this.player;
    var isSleigh = !!p.spec.isSleigh;
    if (!p.alive) return;
    if (isSleigh) {
      if (p.presentCooldown > 0) return;
      p.presentCooldown = p.spec.presentCooldown || 0.26;
    } else {
      if (p.missiles <= 0) return;
      p.missiles--;
    }

    var basis = M.basisFromEuler(p.yaw, p.pitch, p.roll);
    this._presentCounter = (this._presentCounter || 0) + 1;
    var bayOff = (this._presentCounter % 2 === 0) ? -1.4 : 1.4;
    var spawnPos = Vec3.add(p.pos, Vec3.scale(basis.right, bayOff));
    spawnPos = Vec3.sub(spawnPos, Vec3.scale(basis.up, 2.4));

    var vel = [
      basis.forward[0] * p.speed * 0.92,
      basis.forward[1] * p.speed * 0.92 - 12,
      basis.forward[2] * p.speed * 0.92
    ];

    var presentMeshes = ['presentRed', 'presentGreen', 'presentBlue'];
    this.bombs.push({
      pos: spawnPos,
      vel: vel,
      damage: p.spec.bombDamage || 150,
      radius: p.spec.bombRadius || 60,
      life: 14.0,
      isPresent: isSleigh,
      mesh: isSleigh ? presentMeshes[this._presentCounter % presentMeshes.length] : 'bomb',
      rotY: Math.random() * Math.PI * 2,
      rotP: Math.random() * Math.PI * 2,
      spinY: (Math.random() - 0.5) * 5.0,
      spinP: (Math.random() - 0.5) * 5.0
    });

    if (isSleigh) {
      this.sound.playPresentDrop();
      if (this.gamepad) this.gamepad.rumble(90, 0.2, 0.35);
      this.camShake = Math.max(this.camShake, 0.45);
      if (this._presentCounter % 3 === 1) {
        var calls = [
          'CLAUS 1-1: HO HO HO — PRESENT AWAY!',
          'CLAUS 1-1: SPECIAL DELIVERY INBOUND!',
          'CLAUS 1-1: MERRY CHRISTMAS FROM 2,000 FEET!'
        ];
        this.hud.showRadio(calls[this._presentCounter % calls.length], 1.6);
      }
    } else {
      this.sound.playBombDrop();
      if (this.gamepad) this.gamepad.rumble(110, 0.25, 0.45);
      this.camShake = Math.max(this.camShake, 0.65);
      this.hud.showRadio(p.spec.callsign + ': BOMBS AWAY! ' + p.spec.missileLabel + ' RELEASED!', 1.5);
    }
  };

  Game.prototype._computeCCIP = function () {
    var p = this.player;
    this.ccipTrail = null;
    this.ccipOnTarget = false;
    if (!p.alive || p.spec.secondaryType !== 'bomb') return null;

    var basis = M.basisFromEuler(p.yaw, p.pitch, p.roll);
    var startPos = Vec3.sub(p.pos, Vec3.scale(basis.up, 2.4));
    var vx = basis.forward[0] * p.speed * 0.92;
    var vy = basis.forward[1] * p.speed * 0.92 - 12;
    var vz = basis.forward[2] * p.speed * 0.92;
    var y0 = Math.max(2, startPos[1]);
    var disc = vy * vy + 2 * BOMB_GRAVITY * y0;
    var tTotal = (vy + Math.sqrt(Math.max(0, disc))) / BOMB_GRAVITY;
    if (tTotal <= 0 || tTotal > 14) return null;

    // Sample curved ballistic drop trajectory points in 3D world space
    var steps = 12;
    var trail = [];
    var impact = null;
    for (var i = 1; i <= steps; i++) {
      var frac = i / steps;
      var t = tTotal * frac;
      var px = startPos[0] + vx * t;
      var py = startPos[1] + vy * t - 0.5 * BOMB_GRAVITY * t * t;
      var pz = startPos[2] + vz * t;
      var terr = this._getTerrainInfo(px, pz);
      if (py <= terr.height + 1.5 || i === steps) {
        impact = [px, Math.max(py, terr.height + 1.5), pz];
        trail.push(impact);
        break;
      }
      trail.push([px, py, pz]);
    }
    if (!impact) return null;

    this.ccipTrail = trail;
    var blastR = p.spec.bombRadius || 60;
    for (var e = 0; e < this.enemies.length; e++) {
      var en = this.enemies[e];
      if (en.alive && Vec3.dist(impact, en.pos) < blastR + en.radius) {
        this.ccipOnTarget = true;
        break;
      }
    }
    return impact;
  };

  Game.prototype._detonateBomb = function (bomb) {
    var hitCount = 0;
    for (var i = 0; i < this.enemies.length; i++) {
      var en = this.enemies[i];
      if (!en.alive) continue;
      var d = Vec3.dist(bomb.pos, en.pos);
      var effR = bomb.radius + en.radius;
      if (d < effR) {
        var falloff = 1.0 - Math.max(0, (d - en.radius) / Math.max(1, bomb.radius)) * 0.6;
        this._damageEnemy(en, Math.round(bomb.damage * falloff));
        hitCount++;
      }
    }

    // Large fireball + expanding ground shockwave ring (or festive confetti blast for presents!)
    if (bomb.isPresent) {
      this.spawnExplosion(bomb.pos, 2.1);
      this.sound.playFestiveExplosion(2.2);
      var confettiCols = [
        [1.0, 0.16, 0.18], // Festive Red
        [0.16, 0.90, 0.34], // Holly Green
        [1.0, 0.86, 0.22], // Gold Ribbon
        [0.32, 0.88, 1.0], // Ice Blue
        [1.0, 0.98, 1.0]   // Snow White
      ];
      for (var cf = 0; cf < 22; cf++) {
        var cAng = (cf / 22) * Math.PI * 2 + Math.random() * 0.3;
        var cSpd = 32 + Math.random() * 58;
        this.spawnParticle(
          [bomb.pos[0], bomb.pos[1] + 2.5, bomb.pos[2]],
          [Math.cos(cAng) * cSpd, 18 + Math.random() * 42, Math.sin(cAng) * cSpd],
          confettiCols[cf % confettiCols.length],
          3.2 + Math.random() * 2.2,
          0.75 + Math.random() * 0.45
        );
      }
      if (hitCount >= 2) {
        this.hud.showRadio('CLAUS 1-1: HO HO HO! ' + hitCount + ' HOUSES DELIVERED AT ONCE!', 2.2);
      }
      return;
    }

    this.spawnExplosion(bomb.pos, 2.3);
    for (var r = 0; r < 14; r++) {
      var ang = (r / 14) * Math.PI * 2;
      var spd = 48 + Math.random() * 24;
      this.spawnParticle(
        [bomb.pos[0], bomb.pos[1] + 2, bomb.pos[2]],
        [Math.cos(ang) * spd, 8 + Math.random() * 14, Math.sin(ang) * spd],
        r % 2 === 0 ? [1.0, 0.72, 0.22] : [0.82, 0.62, 0.36],
        3.6,
        0.55
      );
    }
    if (hitCount >= 2) {
      this.hud.showRadio(this.player.spec.callsign + ': DIRECT HIT! ' + hitCount + ' TARGETS STRUCK!', 2.0);
    }
  };

  Game.prototype._detonateCruiseMissile = function (ms, directTarget) {
    var splashR = ms.splashRadius || 48;
    var hitCount = 0;
    var navalHit = false;
    for (var i = 0; i < this.enemies.length; i++) {
      var en = this.enemies[i];
      if (!en.alive) continue;
      var isDirect = (en === directTarget);
      var d = Vec3.dist(ms.pos, en.pos);
      var effR = splashR + en.radius;
      if (isDirect || d < effR) {
        var falloff = isDirect ? 1.0 : (1.0 - Math.max(0, (d - en.radius) / Math.max(1, splashR)) * 0.58);
        var mult = 1.0;
        if (en.type === 'destroyer') {
          mult = ms.navalDmgMult || 2.0;
          navalHit = true;
        } else if (en.isGround) {
          mult = ms.groundDmgMult || 1.5;
        }
        this._damageEnemy(en, Math.round(ms.damage * falloff * mult));
        hitCount++;
      }
    }
    this.spawnExplosion(ms.pos, 1.9);
    for (var r = 0; r < 10; r++) {
      var ang = (r / 10) * Math.PI * 2;
      var spd = 38 + Math.random() * 20;
      this.spawnParticle(
        [ms.pos[0], ms.pos[1] + 1.5, ms.pos[2]],
        [Math.cos(ang) * spd, 8 + Math.random() * 12, Math.sin(ang) * spd],
        r % 2 === 0 ? [0.28, 0.90, 1.0] : [1.0, 0.72, 0.22],
        3.0,
        0.48
      );
    }
    if (navalHit) {
      this.hud.showRadio(this.player.spec.callsign + ': DIRECT NAVAL HIT — HEAVY HULL DAMAGE!', 1.9);
    } else if (hitCount >= 2) {
      this.hud.showRadio(this.player.spec.callsign + ': CRUISE IMPACT — ' + hitCount + ' TARGETS HIT!', 1.9);
    }
  };

  Game.prototype._shouldAutoFireGun = function (p) {
    var enabled = !!(p.spec.autoFireBuiltIn || this.options.autoFire);
    if (!enabled || !p.alive || p.gunOverheated) {
      p.autoFiring = false;
      return false;
    }
    // Smart heat guard: pause before overheating, resume once cooled below 65%
    if (p.autoFireCooling) {
      if (p.gunHeat <= 64) {
        p.autoFireCooling = false;
      } else {
        p.autoFiring = false;
        return false;
      }
    } else if (p.gunHeat >= 86) {
      p.autoFireCooling = true;
      p.autoFiring = false;
      return false;
    }

    var basis = M.basisFromEuler(p.yaw, p.pitch, p.roll);
    var bulletSpd = p.speed + (p.spec.cannonSpeedAdd || 460);
    var coneAngle = p.spec.autoFireBuiltIn ? 0.145 : 0.115; // ~8.3 deg for A-10C, ~6.6 deg general
    var maxRange = 980;

    for (var i = 0; i < this.enemies.length; i++) {
      var e = this.enemies[i];
      if (!e.alive) continue;
      var toE = Vec3.sub(e.pos, p.pos);
      var dist = Vec3.len(toE);
      if (dist > maxRange || dist < 12) continue;

      var angTol = coneAngle + Math.atan2(e.radius + 4, dist);
      var minDot = Math.cos(Math.min(0.45, angTol));
      var directDot = Vec3.dot(basis.forward, Vec3.scale(toE, 1 / dist));
      if (directDot >= minDot) {
        p.autoFiring = true;
        return true;
      }

      // Also check predicted gun-lead point for moving targets
      if (e.speed > 5) {
        var eBasis = M.basisFromEuler(e.yaw || 0, e.pitch || 0, e.roll || 0);
        var tti = M.clamp(dist / bulletSpd, 0.04, 1.8);
        var leadVec = [
          e.pos[0] + eBasis.forward[0] * e.speed * tti - p.pos[0],
          e.pos[1] + eBasis.forward[1] * e.speed * tti - p.pos[1],
          e.pos[2] + eBasis.forward[2] * e.speed * tti - p.pos[2]
        ];
        var leadLen = Vec3.len(leadVec);
        if (leadLen > 1 && Vec3.dot(basis.forward, Vec3.scale(leadVec, 1 / leadLen)) >= minDot) {
          p.autoFiring = true;
          return true;
        }
      }
    }
    p.autoFiring = false;
    return false;
  };

  Game.prototype.deployFlares = function () {
    var p = this.player;
    if (!p.alive || p.flareTimer > 0) return;
    p.flareTimer = p.spec.flareCooldown;

    var basis = M.basisFromEuler(p.yaw, p.pitch, p.roll);
    for (var i = 0; i < 6; i++) {
      var side = (i % 2 === 0 ? -1 : 1) * (12 + Math.random() * 14);
      var vel = Vec3.add(Vec3.scale(basis.forward, -35), Vec3.scale(basis.right, side));
      vel[1] -= 10 + Math.random() * 8;
      this.flares.push({
        pos: p.pos.slice(),
        vel: vel,
        life: 2.2
      });
    }

    // Spoof all currently homing enemy missiles
    var spoofed = 0;
    for (var m = 0; m < this.missiles.length; m++) {
      if (!this.missiles[m].fromPlayer && this.missiles[m].target === p) {
        this.missiles[m].target = null;
        spoofed++;
      }
    }
    this.sound.playFlare();
    this.hud.showRadio(
      this.level === 3
        ? (spoofed > 0 ? 'TINSEL FLARES DEPLOYED — NAUGHTY LOCK BROKEN!' : 'TINSEL & COOKIE FLARES DEPLOYED!')
        : (spoofed > 0 ? 'FLARES DEPLOYED — MISSILE LOCK BROKEN!' : 'CHAFF & FLARES DEPLOYED!'),
      2.0
    );
  };

  Game.prototype._readInput = function () {
    var k = this.keys;
    var pitch = 0;
    var turn = 0;

    // Keyboard pitch (W = pitch up by default unless Invert Y is checked)
    var ySign = this.options.invertY ? -1 : 1;
    if (k['KeyW'] || k['ArrowUp']) pitch += 1 * ySign;
    if (k['KeyS'] || k['ArrowDown']) pitch -= 1 * ySign;

    if (k['KeyD'] || k['ArrowRight']) turn += 1;
    if (k['KeyA'] || k['ArrowLeft']) turn -= 1;

    // Blend USB / Bluetooth Gamepad controller input if active
    var gi = this.gamepadInput;
    if (gi && gi.active) {
      if (Math.abs(turn) < 0.01) turn = M.clamp(gi.turn, -1, 1);
      if (Math.abs(pitch) < 0.01) pitch = M.clamp(gi.pitch * ySign, -1, 1);
    }

    // Blend Mouse Aim smoothly if enabled and neither keyboard, gamepad, nor touch pad is active
    if (this.options.mouseAim && this.mouseActive && !(this.touchInput && this.touchInput.active) && !(gi && gi.active)) {
      if (Math.abs(turn) < 0.01 && Math.abs(this.mouseNormX) > 0.06) {
        turn = M.clamp(this.mouseNormX * 1.35, -1, 1);
      }
      if (Math.abs(pitch) < 0.01 && Math.abs(this.mouseNormY) > 0.06) {
        pitch = M.clamp(-this.mouseNormY * 1.35 * ySign, -1, 1);
      }
    }

    // Blend on-screen touch controller input if active
    var ti = this.touchInput;
    if (ti && ti.active) {
      if (Math.abs(turn) < 0.01) turn = M.clamp(ti.turn, -1, 1);
      if (Math.abs(pitch) < 0.01) pitch = M.clamp(ti.pitch * ySign, -1, 1);
    }

    return {
      pitch: pitch,
      turn: turn,
      boost: !!(k['ShiftLeft'] || k['ShiftRight'] || this.mouseBoost || (ti && ti.boost) || (gi && gi.boost)),
      brake: !!(k['KeyC'] || k['ControlLeft'] || k['ControlRight'] || this.mouseBrake || (ti && ti.brake) || (gi && gi.brake)),
      fireGun: !!(k['Space'] || this.mouseLeft || (ti && ti.fireGun) || (gi && gi.fireGun)),
      fireSecondaryGun: !!(k['KeyE'] || this.mouseRight || (ti && ti.fireSecondary) || (gi && gi.fireSecondary))
    };
  };

  Game.prototype.setTouchInput = function (patch) {
    if (!patch) return;
    var keys = Object.keys(patch);
    for (var i = 0; i < keys.length; i++) {
      this.touchInput[keys[i]] = patch[keys[i]];
    }
  };

  Game.prototype.setGamepadInput = function (patch) {
    if (!patch) return;
    var keys = Object.keys(patch);
    for (var i = 0; i < keys.length; i++) {
      this.gamepadInput[keys[i]] = patch[keys[i]];
    }
  };

  // Solid terrain height at (x, z) matching active level's islands, mesas, or snow peaks
  Game.prototype._getTerrainInfo = function (x, z) {
    var bestH = 0;
    var hitIsland = null;
    var list = this.level === 2 ? this.mesas : (this.level === 3 ? this.snowMountains : this.islands);
    for (var i = 0; i < list.length; i++) {
      var isl = list[i];
      var dx = x - isl.x;
      var dz = z - isl.z;
      var d = Math.hypot(dx, dz);
      var maxR = isl.r * 1.12;
      if (d < maxR) {
        var u = d / maxR;
        var hNorm;
        if (isl.isMesa) {
          if (u < 0.58) {
            hNorm = 1.0;
          } else if (u < 0.72) {
            hNorm = 1.0 - ((u - 0.58) / 0.14) * 0.58;
          } else {
            hNorm = 0.42 * (1.0 - (u - 0.72) / 0.28);
          }
        } else {
          if (u < 0.24) {
            hNorm = 1.0 - (u / 0.24) * 0.22;
          } else if (u < 0.62) {
            hNorm = 0.78 - ((u - 0.24) / 0.38) * 0.52;
          } else {
            hNorm = 0.26 * (1.0 - (u - 0.62) / 0.38);
          }
        }
        var h = Math.max(0, hNorm * isl.h);
        if (h > bestH) {
          bestH = h;
          hitIsland = isl;
        }
      }
    }
    return { height: bestH, island: hitIsland };
  };

  Game.prototype.update = function (dt) {
    // Poll connected USB/Bluetooth gamepads in all modes (menu, pause, flight, debrief)
    if (this.gamepad) this.gamepad.update();

    // Drift clouds in all modes
    for (var c = 0; c < this.clouds.length; c++) {
      this.clouds[c].pos[0] += this.clouds[c].speed * dt;
      if (this.clouds[c].pos[0] > 2000) this.clouds[c].pos[0] = -2000;
    }

    if (this.mode === 'MENU') {
      this.menuOrbit += dt * 0.28;
      this.player.pos = [Math.cos(this.menuOrbit) * 260, 155, Math.sin(this.menuOrbit) * 260];
      this.player.yaw = M.wrapAngle(-this.menuOrbit);
      this.player.pitch = 0.04 * Math.sin(this.menuOrbit * 2);
      this.player.roll = -0.26;
      if (this.level === 3) {
        this._spawnSnowfall(dt);
        for (var mp = this.particles.length - 1; mp >= 0; mp--) {
          var mpart = this.particles[mp];
          mpart.life -= dt;
          mpart.pos[0] += mpart.vel[0] * dt;
          mpart.pos[1] += mpart.vel[1] * dt;
          mpart.pos[2] += mpart.vel[2] * dt;
          if (mpart.life <= 0) this.particles.splice(mp, 1);
        }
      }
      return;
    }

    if (this.mode !== 'PLAYING') return;

    var p = this.player;
    var input = this._readInput();
    var diff = E.DIFFICULTY_SPECS[this.selectedDiff] || E.DIFFICULTY_SPECS.veteran;

    // 1. Update player flight & solid mountain/terrain collision
    E.updatePlayer(p, input, dt, this);
    if (p.alive) {
      var terr = this._getTerrainInfo(p.pos[0], p.pos[2]);
      if (terr.island && p.pos[1] < terr.height + 5.5) {
        // Push jet solidly outside/above mountain slope
        var outX = p.pos[0] - terr.island.x;
        var outZ = p.pos[2] - terr.island.z;
        var outLen = Math.hypot(outX, outZ) || 1;
        p.pos[0] += (outX / outLen) * 14;
        p.pos[2] += (outZ / outLen) * 14;
        p.pos[1] = Math.max(p.pos[1] + 8, terr.height + 7.5);
        p.pitch = Math.max(p.pitch, 0.28);
        if (p.invulnTimer <= 0) {
          this.spawnExplosion(p.pos, 0.9);
          this._damagePlayer(32);
          p.invulnTimer = 0.7;
          this.hud.showRadio('WARNING: TERRAIN IMPACT — HULL DAMAGED!', 2.2);
        }
      }
    }
    var throttleNorm = (p.speed - p.spec.brakeSpeed) / Math.max(1, p.spec.boostSpeed - p.spec.brakeSpeed);
    this.sound.updateEngine(p.alive, M.clamp(throttleNorm, 0, 1), p.boosting, dt, !!p.spec.isSleigh);

    if (this.level === 3) {
      this._spawnSnowfall(dt);
    }

    // 2. Primary / Secondary Weapons
    // On Santa's Sleigh (primaryBomb), Left Click / Space drops Present Bombs & Right Click / E fires Snowball Cannon!
    if (p.spec.primaryBomb && input.fireGun && p.alive && p.presentCooldown <= 0) {
      this.dropPlayerBomb();
    }

    var autoFireActive = this._shouldAutoFireGun(p);
    var wantsGun = (p.spec.primaryBomb ? input.fireSecondaryGun : input.fireGun) || autoFireActive;
    var isHeavyGun = !!(p.spec.isBomber || p.spec.heavyCannon);
    if (wantsGun && p.alive && !p.gunOverheated && p.gunCooldown <= 0) {
      p.gunCooldown = p.spec.cannonCooldown || 0.085;
      p.gunHeat = Math.min(100, p.gunHeat + (p.spec.cannonHeatPerShot || 4.8));
      if (p.gunHeat >= 100) p.gunOverheated = true;

      var basis = M.basisFromEuler(p.yaw, p.pitch, p.roll);
      var spread = p.spec.cannonSpread || 0.012;
      var fireDir = Vec3.normalize([
        basis.forward[0] + (Math.random() - 0.5) * spread,
        basis.forward[1] + (Math.random() - 0.5) * spread,
        basis.forward[2] + (Math.random() - 0.5) * spread
      ]);
      var gunPos = Vec3.add(p.pos, Vec3.scale(basis.forward, isHeavyGun ? 6.2 : 4.5));
      var bulletSpd = p.speed + (p.spec.cannonSpeedAdd || 460);
      this.spawnBullet(gunPos, fireDir, bulletSpd, p.spec.cannonDmg, true);
      if (p.spec.isSleigh) {
        this.sound.playSnowballCannon();
      } else {
        this.sound.playCannon(isHeavyGun);
      }
      this.camShake = Math.max(this.camShake, isHeavyGun ? 0.28 : 0.22);
    }

    // 3. CCIP Bomb Impact Sight & Target Lock-On Scanner
    this.ccipPos = this._computeCCIP();
    this._updateMissileLock(dt);

    // 4. Update Enemies & Air-to-Air / Air-to-Ground Collisions
    for (var i = this.enemies.length - 1; i >= 0; i--) {
      var e = this.enemies[i];
      E.updateEnemy(e, p, diff, dt, this);
      if (e.alive) {
        var eTerr = this._getTerrainInfo(e.pos[0], e.pos[2]);
        if (e.isGround) {
          // Keep ground units on valley floor and clear of mesa cliffs
          if (eTerr.island && eTerr.height > 4) {
            var gOutX = e.pos[0] - eTerr.island.x;
            var gOutZ = e.pos[2] - eTerr.island.z;
            var gOutLen = Math.hypot(gOutX, gOutZ) || 1;
            e.pos[0] += (gOutX / gOutLen) * 18 * dt;
            e.pos[2] += (gOutZ / gOutLen) * 18 * dt;
            e.yaw = Math.atan2(gOutX, -gOutZ);
          }
          e.pos[1] = 0;
        } else if (eTerr.island && e.pos[1] < eTerr.height + 16) {
          e.pos[1] = eTerr.height + 16;
        }
      }
      if (e.alive && p.alive && Vec3.dist(p.pos, e.pos) < e.radius + 6.0) {
        var push = Vec3.normalize(Vec3.sub(p.pos, e.pos));
        p.pos[0] += push[0] * 18;
        p.pos[1] = Math.max(18, p.pos[1] + Math.max(push[1], 0.35) * 14);
        p.pos[2] += push[2] * 18;
        if (p.invulnTimer <= 0) {
          var crashDmg = e.type === 'fighter' ? 28 : 42;
          this.spawnExplosion(Vec3.lerp(p.pos, e.pos, 0.5), 1.2);
          this._damagePlayer(crashDmg);
          p.invulnTimer = 0.65;
          this._damageEnemy(e, 55);
          this.hud.showRadio('WARNING: COLLISION — HULL IMPACT!', 2.0);
        }
      }
      if (!e.alive) this.enemies.splice(i, 1);
    }

    // 5. Update Bullets & Collisions
    for (var b = this.bullets.length - 1; b >= 0; b--) {
      var bul = this.bullets[b];
      bul.life -= dt;
      bul.pos[0] += bul.dir[0] * bul.speed * dt;
      bul.pos[1] += bul.dir[1] * bul.speed * dt;
      bul.pos[2] += bul.dir[2] * bul.speed * dt;

      var hit = false;
      if (bul.fromPlayer) {
        for (var ei = 0; ei < this.enemies.length; ei++) {
          var en = this.enemies[ei];
          if (en.alive && Vec3.dist(bul.pos, en.pos) < en.radius + 3.5) {
            this._damageEnemy(en, bul.damage);
            hit = true;
            break;
          }
        }
      } else if (p.alive && p.invulnTimer <= 0 && Vec3.dist(bul.pos, p.pos) < 8.5) {
        this._damagePlayer(bul.damage);
        hit = true;
      }

      var bulTerr = this._getTerrainInfo(bul.pos[0], bul.pos[2]);
      if (bulTerr.island && bul.pos[1] < bulTerr.height) {
        this.spawnParticle(bul.pos, [0, 12, 0], [0.85, 0.72, 0.52], 1.6, 0.25);
        hit = true;
      }

      if (hit || bul.life <= 0 || bul.pos[1] < -2) {
        this.bullets.splice(b, 1);
      }
    }

    // 6. Update Homing Missiles (10s rocket fuel, then burnout & drop)
    var incomingThreat = false;
    for (var m = this.missiles.length - 1; m >= 0; m--) {
      var ms = this.missiles[m];
      if (ms.fuel > 0) {
        ms.fuel = Math.max(0, ms.fuel - dt);
        if (ms.target && ms.target.alive) {
          var desired = Vec3.normalize(Vec3.sub(ms.target.pos, ms.pos));
          ms.dir = Vec3.normalize(Vec3.lerp(ms.dir, desired, Math.min(1, ms.turnRate * dt)));
          if (!ms.fromPlayer && ms.target === p) {
            incomingThreat = true;
          }
        }
        // Powered rocket smoke trail
        if (Math.random() < 0.75) {
          this.spawnParticle(ms.pos, [0, 2, 0], ms.fromPlayer ? [0.92, 0.94, 0.96] : [1.0, 0.5, 0.3], 1.3, 0.4);
        }
      } else {
        // Fuel exhausted: engine cuts out, missile slows and arcs downward
        ms.target = null;
        ms.coastLife -= dt;
        ms.speed = Math.max(90, ms.speed - 95 * dt);
        ms.dir = Vec3.normalize([ms.dir[0], ms.dir[1] - 0.85 * dt, ms.dir[2]]);
      }

      ms.pos[0] += ms.dir[0] * ms.speed * dt;
      ms.pos[1] += ms.dir[1] * ms.speed * dt;
      ms.pos[2] += ms.dir[2] * ms.speed * dt;

      var mHit = false;
      if (ms.fromPlayer) {
        for (var k = 0; k < this.enemies.length; k++) {
          var tgt = this.enemies[k];
          if (tgt.alive && Vec3.dist(ms.pos, tgt.pos) < tgt.radius + (ms.isCruise ? 8.5 : 6.5)) {
            if (ms.isCruise) {
              this._detonateCruiseMissile(ms, tgt);
            } else {
              this._damageEnemy(tgt, ms.damage);
              this.spawnExplosion(ms.pos, 1.1);
            }
            mHit = true;
            break;
          }
        }
      } else if (p.alive && p.invulnTimer <= 0 && Vec3.dist(ms.pos, p.pos) < 10.5) {
        this._damagePlayer(ms.damage);
        this.spawnExplosion(ms.pos, 1.0);
        mHit = true;
      }

      // Solid mountain / surface impact for missiles
      if (!mHit) {
        var msTerr = this._getTerrainInfo(ms.pos[0], ms.pos[2]);
        if (msTerr.island && ms.pos[1] < msTerr.height) {
          if (ms.fromPlayer && ms.isCruise) {
            this._detonateCruiseMissile(ms, null);
          } else {
            this.spawnExplosion(ms.pos, 0.9);
          }
          mHit = true;
        } else if (ms.fromPlayer && ms.isCruise && ms.pos[1] <= 1.5) {
          this._detonateCruiseMissile(ms, null);
          mHit = true;
        }
      }

      if (mHit || ms.coastLife <= 0 || ms.pos[1] < -2) {
        this.missiles.splice(m, 1);
      }
    }

    // 6b. Update Free-Fall Ballistic Gravity Bombs & Present Boxes
    for (var bm = this.bombs.length - 1; bm >= 0; bm--) {
      var bomb = this.bombs[bm];
      bomb.life -= dt;
      bomb.vel[1] -= BOMB_GRAVITY * dt;

      bomb.pos[0] += bomb.vel[0] * dt;
      bomb.pos[1] += bomb.vel[1] * dt;
      bomb.pos[2] += bomb.vel[2] * dt;

      if (bomb.isPresent) {
        bomb.rotY += (bomb.spinY || 2.0) * dt;
        bomb.rotP += (bomb.spinP || 2.0) * dt;
        if (Math.random() < 0.55) {
          this.spawnParticle(bomb.pos, [0, 4, 0], Math.random() < 0.5 ? [1.0, 0.88, 0.28] : [1.0, 0.96, 1.0], 0.85, 0.3);
        }
      } else if (Math.random() < 0.45) {
        this.spawnParticle(bomb.pos, [0, 3, 0], [0.85, 0.85, 0.88], 0.9, 0.28);
      }

      var bHit = false;
      for (var bi = 0; bi < this.enemies.length; bi++) {
        var bEn = this.enemies[bi];
        if (bEn.alive && Vec3.dist(bomb.pos, bEn.pos) < bEn.radius + 7.5) {
          bHit = true;
          break;
        }
      }
      var bTerr = this._getTerrainInfo(bomb.pos[0], bomb.pos[2]);
      if (!bHit && bomb.pos[1] <= bTerr.height + 2.5) {
        bomb.pos[1] = bTerr.height + 1.5;
        bHit = true;
      }

      if (bHit) {
        this._detonateBomb(bomb);
        this.bombs.splice(bm, 1);
      } else if (bomb.life <= 0) {
        this.bombs.splice(bm, 1);
      }
    }

    this.incomingMissile = incomingThreat;
    if (incomingThreat || p.pullUpWarn) {
      this.sound.playWarning();
    }

    // 7. Update Flares & Particles
    for (var fl = this.flares.length - 1; fl >= 0; fl--) {
      var flare = this.flares[fl];
      flare.life -= dt;
      flare.pos[0] += flare.vel[0] * dt;
      flare.pos[1] += flare.vel[1] * dt;
      flare.pos[2] += flare.vel[2] * dt;
      flare.vel[1] -= 18 * dt;
      if (flare.life <= 0) this.flares.splice(fl, 1);
    }

    for (var pt = this.particles.length - 1; pt >= 0; pt--) {
      var part = this.particles[pt];
      part.life -= dt;
      part.pos[0] += part.vel[0] * dt;
      part.pos[1] += part.vel[1] * dt;
      part.pos[2] += part.vel[2] * dt;
      if (part.life <= 0) this.particles.splice(pt, 1);
    }

    // 8. Wave Clear Progression (Level 1 Wave 4 advances automatically to Level 2!)
    if (this.enemies.length === 0 && p.alive) {
      if (this.waveClearTimer <= 0) {
        if (this.level === 1 && this.wave >= 4) {
          this.waveClearTimer = 4.2;
          var healLvl = Math.round(p.maxHull * 0.5);
          p.hull = Math.min(p.maxHull, p.hull + healLvl);
          p.missiles = p.spec.maxMissiles;
          this.hud.showRadio('AWACS: LEVEL 1 SECURED! +50% HULL — ADVANCING TO LEVEL 2: IRON FRONTIER!', 4.0);
        } else {
          this.waveClearTimer = 3.2;
          var heal = Math.round(p.maxHull * 0.3);
          p.hull = Math.min(p.maxHull, p.hull + heal);
          this.hud.showRadio(
            this.level === 3
              ? ('NORTH POLE AWACS: WAVE ' + this.wave + ' DELIVERED! +30% SLEIGH REPAIRED — NEXT NEIGHBORHOOD!')
              : ('AWACS: WAVE ' + this.wave + ' CLEARED! +30% HULL REPAIRED — NEXT WAVE INCOMING'),
            3.0
          );
        }
      } else {
        this.waveClearTimer -= dt;
        if (this.waveClearTimer <= 0) {
          if (this.level === 1 && this.wave >= 4) {
            this._applyLevel(2);
            this._spawnWave(1);
          } else {
            this._spawnWave(this.wave + 1);
          }
        }
      }
    }

    if (this.camShake > 0) this.camShake = Math.max(0, this.camShake - dt * 5.5);
  };

  Game.prototype._updateMissileLock = function (dt) {
    var p = this.player;
    // Bombers use ballistic CCIP trajectory aiming — no missile lock-on
    if (p.spec.secondaryType === 'bomb') {
      p.lockTarget = null;
      p.lockProgress = 0;
      return;
    }

    var basis = M.basisFromEuler(p.yaw, p.pitch, p.roll);
    var isCruise = p.spec.secondaryType === 'cruise';
    var lockRange = p.spec.missileLockRange || 1450;
    var best = null;
    var bestScore = 0.84; // ~32 deg cone

    for (var i = 0; i < this.enemies.length; i++) {
      var e = this.enemies[i];
      if (!e.alive) continue;
      var toE = Vec3.sub(e.pos, p.pos);
      var dist = Vec3.len(toE);
      if (dist > lockRange) continue;
      var dot = Vec3.dot(basis.forward, Vec3.scale(toE, 1 / dist));
      if (dot < 0.84) continue;
      // Cruise missiles / Mavericks strongly prioritize destroyers & ground targets
      var score = dot;
      if (isCruise) {
        if (e.type === 'destroyer') score += 0.14;
        else if (e.isGround) score += 0.11;
      }
      if (score > bestScore) {
        bestScore = score;
        best = e;
      }
    }

    if (best && best === p.lockTarget) {
      p.lockProgress = Math.min(1.0, p.lockProgress + dt * 1.15);
      if (p.missiles > 0) {
        this.sound.playLockTone(p.lockProgress >= 1.0);
      }
    } else {
      p.lockTarget = best;
      p.lockProgress = best ? 0.1 : 0;
    }
  };

  Game.prototype._spawnSnowfall = function (dt) {
    var count = Math.min(4, Math.ceil(dt * 95));
    var p = this.player;
    for (var i = 0; i < count; i++) {
      if (this.particles.length > 240) break;
      var sx = p.pos[0] + (Math.random() - 0.5) * 220;
      var sy = p.pos[1] + 20 + Math.random() * 85;
      var sz = p.pos[2] + (Math.random() - 0.5) * 220;
      this.spawnParticle(
        [sx, sy, sz],
        [(Math.random() - 0.5) * 8, -22 - Math.random() * 14, (Math.random() - 0.5) * 8],
        [0.92, 0.96, 1.0],
        0.55 + Math.random() * 0.45,
        2.2 + Math.random() * 1.4
      );
    }
  };

  Game.prototype._damageEnemy = function (enemy, dmg) {
    enemy.hp -= dmg;
    this.hud.triggerHitMarker();
    this.sound.playHit();

    if (enemy.hp <= 0 && enemy.alive) {
      enemy.alive = false;
      this.score += enemy.score;
      this.kills++;
      var expScale = enemy.isBoss ? 3.2 : (enemy.type === 'fighter' || enemy.type === 'grinchFighter' ? 1.1 : 1.9);
      this.spawnExplosion(enemy.pos, expScale);
      var msg;
      if (enemy.type === 'snowmanBoss') {
        msg = 'NORTH POLE AWACS: ABOMINABLE FORTRESS MELTED! CHRISTMAS IS SAVED!';
      } else if (enemy.isHouse) {
        msg = 'CLAUS 1-1: HO HO HO — ' + enemy.label + ' DELIVERED! (BOOM!)';
      } else if (enemy.type === 'landBoss') {
        msg = 'AWACS: IRON DREADNOUGHT DESTROYED! OUTSTANDING STRIKE!';
      } else if (enemy.type === 'boss') {
        msg = 'AWACS: COMMAND FORTRESS DESTROYED! OUTSTANDING FLYING!';
      } else {
        msg = this.player.spec.callsign + ': ' + (enemy.isGround ? 'TARGET DESTROYED — ' : 'SPLASH ONE ') + enemy.label + '!';
      }
      this.hud.showRadio(msg, 2.2);
    }
  };

  Game.prototype._damagePlayer = function (dmg) {
    var p = this.player;
    p.hull -= dmg;
    p.invulnTimer = 0.25;
    this.camShake = Math.max(this.camShake, 2.6);
    this.hud.triggerDamageFlash();
    this.sound.playPlayerHit();
    if (this.gamepad) this.gamepad.rumble(220, 0.55, 0.9);

    if (p.hull <= 0 && p.alive) {
      p.hull = 0;
      p.alive = false;
      this.spawnExplosion(p.pos, 2.0);
      var self = this;
      setTimeout(function () {
        if (self.mode === 'PLAYING') self._triggerGameOver();
      }, 900);
    }
  };

  Game.prototype.render = function (dt) {
    var r = this.renderer;
    var p = this.player;
    var basis = M.basisFromEuler(p.yaw, p.pitch, p.roll);

    // Third-person chase camera behind the jet
    var desiredPos, desiredTarget, camUp, fov;
    if (this.mode === 'MENU') {
      desiredPos = Vec3.add(
        Vec3.sub(p.pos, Vec3.scale(basis.forward, 22)),
        Vec3.add(Vec3.scale(basis.right, 11), [0, 6.5, 0])
      );
      desiredTarget = Vec3.add(p.pos, Vec3.scale(basis.forward, 10));
      camUp = [0, 1, 0];
      fov = 58;
      this.camPos = desiredPos;
      this.camTarget = desiredTarget;
    } else if (this.options.firstPerson) {
      // First-person cockpit camera locked cleanly to jet nose
      desiredPos = Vec3.add(
        p.pos,
        Vec3.add(Vec3.scale(basis.forward, 2.4), Vec3.scale(basis.up, 1.15))
      );
      desiredTarget = Vec3.add(desiredPos, Vec3.scale(basis.forward, 120));
      this.camPos = desiredPos;
      this.camTarget = desiredTarget;
      if (this.camPos[1] < 4) this.camPos[1] = 4;
      camUp = Vec3.normalize(Vec3.lerp([0, 1, 0], basis.up, 0.85));
      fov = p.boosting ? 80 : (p.braking ? 64 : 70);
    } else {
      var camDist = p.boosting ? 25.5 : 22.0;
      desiredPos = Vec3.add(
        Vec3.sub(p.pos, Vec3.scale(basis.forward, camDist)),
        Vec3.scale(basis.up, 6.2)
      );
      desiredTarget = Vec3.add(p.pos, Vec3.scale(basis.forward, 55));

      var smooth = Math.min(1, dt * 8.5);
      this.camPos = Vec3.lerp(this.camPos, desiredPos, smooth);
      this.camTarget = Vec3.lerp(this.camTarget, desiredTarget, Math.min(1, dt * 12));

      // Keep camera above ocean surface
      if (this.camPos[1] < 5) this.camPos[1] = 5;

      // Apply subtle roll banking to camera up vector + impact shake
      camUp = Vec3.normalize(Vec3.lerp([0, 1, 0], basis.up, 0.35));
      fov = p.boosting ? 74 : (p.braking ? 58 : 64);
    }

    var shakeOff = [0, 0, 0];
    if (this.camShake > 0.02) {
      shakeOff = [
        (Math.random() - 0.5) * this.camShake,
        (Math.random() - 0.5) * this.camShake,
        (Math.random() - 0.5) * this.camShake
      ];
    }

    r.beginFrame(Vec3.add(this.camPos, shakeOff), Vec3.add(this.camTarget, shakeOff), camUp, fov);

    // 1. Ocean (Level 1) or Land (Level 2) centered near player grid (step 280)
    var lvl = LEVELS[this.level] || LEVELS[1];
    var snapX = Math.round(p.pos[0] / 280) * 280;
    var snapZ = Math.round(p.pos[2] / 280) * 280;
    r.drawMesh(lvl.groundMesh, Mat4.translationScale([snapX, 0, snapZ], 1));

    // 2. Low-Poly Islands (Level 1), Desert Mesas (Level 2), or Snow Peaks (Level 3)
    var terrainList = this.level === 2 ? this.mesas : (this.level === 3 ? this.snowMountains : this.islands);
    for (var isl = 0; isl < terrainList.length; isl++) {
      var is = terrainList[isl];
      r.drawMesh(is.mesh, Mat4.translationScale([is.x, -1, is.z], [is.r, is.h, is.r]));
    }

    // 3. Drifting Clouds
    for (var cl = 0; cl < this.clouds.length; cl++) {
      var c = this.clouds[cl];
      r.drawMesh('cloud', Mat4.translationScale(c.pos, c.scale));
    }

    // 4. Player Aircraft (hidden in first-person cockpit view)
    if (p.alive && !(this.options.firstPerson && this.mode !== 'MENU')) {
      r.drawMesh(p.spec.id, Mat4.fromPose(p.pos, p.yaw, p.pitch, p.roll, 1.0));
    }

    // 5. Enemies
    for (var e = 0; e < this.enemies.length; e++) {
      var en = this.enemies[e];
      if (!en.alive) continue;
      r.drawMesh(en.mesh, Mat4.fromPose(en.pos, en.yaw, en.pitch, en.roll, 1.0));
    }

    // 6. Bullets / Tracers
    var isHeavyTracer = !!(p.spec.isBomber || p.spec.heavyCannon);
    for (var b = 0; b < this.bullets.length; b++) {
      var bul = this.bullets[b];
      var bYaw = Math.atan2(bul.dir[0], -bul.dir[2]);
      var bPitch = Math.asin(M.clamp(bul.dir[1], -1, 1));
      var tint = bul.fromPlayer
        ? (p.spec.isSleigh ? [0.92, 0.98, 1.0] : (isHeavyTracer ? [0.45, 0.96, 1.0] : [1.0, 0.94, 0.45]))
        : [1.0, 0.25, 0.2];
      var bScale = bul.fromPlayer ? (isHeavyTracer ? 1.4 : 1.0) : 1.35;
      r.drawMesh('tracer', Mat4.fromPose(bul.pos, bYaw, bPitch, 0, bScale), tint, true);
    }

    // 7. Homing & Cruise Missiles
    for (var m = 0; m < this.missiles.length; m++) {
      var ms = this.missiles[m];
      var mYaw = Math.atan2(ms.dir[0], -ms.dir[2]);
      var mPitch = Math.asin(M.clamp(ms.dir[1], -1, 1));
      r.drawMesh(ms.isCruise ? 'cruiseMissile' : 'missile', Mat4.fromPose(ms.pos, mYaw, mPitch, 0, ms.isCruise ? 1.55 : 1.4));
    }

    // 7b. Guided Bombs (B-1B / B-21) & Tumbling Present Boxes (Santa's Sleigh)
    for (var bm = 0; bm < this.bombs.length; bm++) {
      var bomb = this.bombs[bm];
      if (bomb.isPresent) {
        r.drawMesh(bomb.mesh || 'presentRed', Mat4.fromPose(bomb.pos, bomb.rotY || 0, bomb.rotP || 0, 0, 1.65));
      } else {
        var bDir = Vec3.normalize(bomb.vel);
        var bmYaw = Math.atan2(bDir[0], -bDir[2]);
        var bmPitch = Math.asin(M.clamp(bDir[1], -1, 1));
        r.drawMesh('bomb', Mat4.fromPose(bomb.pos, bmYaw, bmPitch, 0, 1.65));
      }
    }

    // 8. Decoy Flares
    for (var fl = 0; fl < this.flares.length; fl++) {
      r.drawMesh('particle', Mat4.translationScale(this.flares[fl].pos, 1.8), [1.0, 0.95, 0.72], true);
    }

    // 9. Explosions & Trails
    for (var pt = 0; pt < this.particles.length; pt++) {
      var part = this.particles[pt];
      var t = part.life / part.maxLife;
      r.drawMesh('particle', Mat4.translationScale(part.pos, part.size * (0.4 + 0.8 * t)), part.color, true);
    }

    // 10. 2D Tactical HUD Overlay
    this.hud.render({
      mode: this.mode,
      player: this.player,
      enemies: this.enemies,
      missiles: this.missiles,
      bombs: this.bombs,
      ccipPos: this.ccipPos,
      ccipTrail: this.ccipTrail,
      ccipOnTarget: this.ccipOnTarget,
      viewProj: r.viewProj,
      level: this.level,
      levelName: lvl.name,
      wave: this.wave,
      waveTitle: this.waveTitle,
      score: this.score,
      kills: this.kills,
      difficulty: E.DIFFICULTY_SPECS[this.selectedDiff] || E.DIFFICULTY_SPECS.veteran,
      incomingMissile: this.incomingMissile,
      options: this.options,
      mouseNormX: this.mouseNormX,
      mouseNormY: this.mouseNormY,
      mouseActive: this.mouseActive
    }, dt);

    if (this.touch) {
      this.touch.updateUI(this.player);
    }
  };

  window.addEventListener('DOMContentLoaded', function () {
    global.IronHorizon.game = new Game();
  });
})(window);
