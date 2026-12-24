(function (global) {
  'use strict';

  var IH = global.IronHorizon = global.IronHorizon || {};
  var M = IH.Math;

  function HUD(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.radioText = '';
    this.radioTimer = 0;
    this.hitMarkerTimer = 0;
    this.damageFlash = 0;
    this.scale = 1;
    this.touchMode = false;
    this.touchSafeBottom = 0;
    this.resize();
  }

  HUD.prototype.setTouchMode = function (enabled) {
    this.touchMode = !!enabled;
    this.resize();
  };

  HUD.prototype.resize = function () {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cssW = this.canvas.clientWidth || window.innerWidth;
    var cssH = this.canvas.clientHeight || window.innerHeight;
    var w = Math.floor(cssW * dpr);
    var h = Math.floor(cssH * dpr);
    // Keep 2D HUD crisp up to native 4K (3840x2160) without overscaling to 8K
    var maxW = 3840;
    var maxH = 2160;
    if (w > maxW || h > maxH) {
      var fit = Math.min(maxW / w, maxH / h);
      w = Math.floor(w * fit);
      h = Math.floor(h * fit);
      dpr = w / Math.max(cssW, 1);
    }
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this.dpr = dpr;
    this.w = cssW;
    this.h = cssH;
    // Scale HUD proportionally for phones, 1080p, 1440p, and 4K (3840x2160)
    var minScale = this.touchMode ? 0.54 : 0.72;
    this.scale = M.clamp(Math.min(this.h / 860, this.w / 1400), minScale, 2.65);
  };

  HUD.prototype.showRadio = function (text, duration) {
    this.radioText = text;
    this.radioTimer = duration || 3.2;
  };

  HUD.prototype.triggerHitMarker = function () {
    this.hitMarkerTimer = 0.16;
  };

  HUD.prototype.triggerDamageFlash = function () {
    this.damageFlash = 0.45;
  };

  HUD.prototype._font = function (px, bold) {
    var sz = Math.max(9, Math.round(px * this.scale));
    return (bold ? 'bold ' : '') + sz + 'px Consolas, "Courier New", monospace';
  };

  // Helper: stroke current path twice (dark halo underneath, bright color on top)
  HUD.prototype._strokeOutlined = function (ctx, color, width, haloColor) {
    var s = this.scale;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = haloColor || 'rgba(4, 10, 16, 0.82)';
    ctx.lineWidth = width + 2.6 * s;
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
    ctx.restore();
  };

  HUD.prototype.render = function (state, dt) {
    var ctx = this.ctx;
    var w = this.w;
    var h = this.h;

    if (this.radioTimer > 0) this.radioTimer = Math.max(0, this.radioTimer - dt);
    if (this.hitMarkerTimer > 0) this.hitMarkerTimer = Math.max(0, this.hitMarkerTimer - dt);
    if (this.damageFlash > 0) this.damageFlash = Math.max(0, this.damageFlash - dt * 1.6);

    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.clearRect(0, 0, w, h);

    if (state.mode !== 'PLAYING' && state.mode !== 'PAUSED') {
      ctx.restore();
      return;
    }

    var player = state.player;
    var cx = w * 0.5;
    var cy = h * 0.5;

    // Damage red vignette
    if (this.damageFlash > 0) {
      ctx.fillStyle = 'rgba(255, 35, 25, ' + (this.damageFlash * 0.45).toFixed(3) + ')';
      ctx.fillRect(0, 0, w, h);
    }

    // Incoming missile visual edge strobe (playable with sound muted)
    if (state.incomingMissile) {
      var mPulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.018);
      var edge = 10 * this.scale;
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 40, 32, ' + (0.28 + mPulse * 0.52).toFixed(3) + ')';
      ctx.lineWidth = edge;
      ctx.strokeRect(edge * 0.5, edge * 0.5, w - edge, h - edge);
      ctx.restore();
    }

    // First-person fighter cockpit frame silhouette
    if (state.options && state.options.firstPerson) {
      this._drawCockpitFrame(ctx, w, h);
    }

    ctx.font = this._font(12, false);
    ctx.textBaseline = 'middle';

    // 1. Artificial Horizon & Pitch Ladder
    this._drawHorizon(ctx, cx, cy, player);

    // 2. 3D-Projected Target Brackets, Gun Lead Pip & Off-Screen Chevrons
    this._drawTargets(ctx, w, h, state);

    // 2b. CCIP Bomb Sight for Bombers (B-1B Lancer / B-21 Raider)
    if (state.ccipPos && player && player.spec.secondaryType === 'bomb') {
      this._drawCCIPSight(ctx, w, h, cx, cy, state);
    }

    // 3. Center Boresight + Mouse Aim Reticle + Hit Marker
    this._drawCrosshair(ctx, cx, cy, state);

    // 4. Top Compass Tape & Wave/Score Header
    this._drawCompassAndHeader(ctx, w, player, state);

    // 5. Speed (left) & Altitude (right) Tapes
    this._drawFlightTapes(ctx, w, h, player);

    // 6. Boss Health Bar (if boss alive)
    this._drawBossBar(ctx, w, state.enemies);

    // 7. Circular Tactical Radar (bottom-left)
    this._drawRadar(ctx, h, player, state.enemies, state.missiles);

    // 8. Weapons & Airframe Panel (bottom-right)
    this._drawWeaponsPanel(ctx, w, h, player, state.options);

    // 9. Radio Comms & Cockpit Warnings
    this._drawWarningsAndRadio(ctx, w, h, state);

    ctx.restore();
  };

  HUD.prototype._drawCockpitFrame = function (ctx, w, h) {
    var s = this.scale;
    var cx = w * 0.5;
    ctx.save();

    // Subtle upper canopy arch + side struts
    ctx.strokeStyle = 'rgba(10, 16, 22, 0.72)';
    ctx.lineWidth = 10 * s;
    ctx.beginPath();
    ctx.moveTo(w * 0.08, h);
    ctx.quadraticCurveTo(w * 0.14, h * 0.06, cx, h * 0.015);
    ctx.quadraticCurveTo(w * 0.86, h * 0.06, w * 0.92, h);
    ctx.stroke();

    // Inner metallic rim highlight on canopy bow
    ctx.strokeStyle = 'rgba(85, 115, 125, 0.25)';
    ctx.lineWidth = 2 * s;
    ctx.stroke();

    // HUD combiner glass subtle green side brackets
    var gx = Math.min(w * 0.24, 210 * s);
    ctx.strokeStyle = 'rgba(57, 255, 20, 0.16)';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.moveTo(cx - gx, h * 0.26);
    ctx.lineTo(cx - gx - 12 * s, h * 0.30);
    ctx.lineTo(cx - gx - 12 * s, h * 0.70);
    ctx.lineTo(cx - gx, h * 0.74);
    ctx.moveTo(cx + gx, h * 0.26);
    ctx.lineTo(cx + gx + 12 * s, h * 0.30);
    ctx.lineTo(cx + gx + 12 * s, h * 0.70);
    ctx.lineTo(cx + gx, h * 0.74);
    ctx.stroke();

    // Sleek dark glare-shield along very bottom edge
    ctx.fillStyle = 'rgba(7, 12, 17, 0.72)';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(w * 0.18, h - 18 * s);
    ctx.lineTo(w * 0.82, h - 18 * s);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  };

  HUD.prototype._drawHorizon = function (ctx, cx, cy, player) {
    var s = this.scale;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-player.roll * 0.65);
    var pitchPx = player.pitch * 155 * s;

    // Horizon bars
    ctx.beginPath();
    ctx.moveTo(-120 * s, pitchPx);
    ctx.lineTo(-48 * s, pitchPx);
    ctx.moveTo(48 * s, pitchPx);
    ctx.lineTo(120 * s, pitchPx);
    this._strokeOutlined(ctx, 'rgba(57, 255, 20, 0.52)', 1.7 * s, 'rgba(4, 10, 16, 0.45)');

    // Pitch rungs (+/- 15 deg)
    ctx.beginPath();
    ctx.moveTo(-64 * s, pitchPx - 46 * s);
    ctx.lineTo(-28 * s, pitchPx - 46 * s);
    ctx.moveTo(28 * s, pitchPx - 46 * s);
    ctx.lineTo(64 * s, pitchPx - 46 * s);
    ctx.moveTo(-64 * s, pitchPx + 46 * s);
    ctx.lineTo(-28 * s, pitchPx + 46 * s);
    ctx.moveTo(28 * s, pitchPx + 46 * s);
    ctx.lineTo(64 * s, pitchPx + 46 * s);
    this._strokeOutlined(ctx, 'rgba(57, 255, 20, 0.30)', 1.3 * s, 'rgba(4, 10, 16, 0.35)');

    ctx.restore();
  };

  HUD.prototype._drawCrosshair = function (ctx, cx, cy, state) {
    var s = this.scale;
    var r = 20 * s;
    var outer = 32 * s;
    var inner = 12 * s;

    // Center gun boresight reticle (high-contrast outlined neon green)
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.moveTo(cx - outer, cy); ctx.lineTo(cx - inner, cy);
    ctx.moveTo(cx + inner, cy); ctx.lineTo(cx + outer, cy);
    ctx.moveTo(cx, cy - outer); ctx.lineTo(cx, cy - inner);
    ctx.moveTo(cx, cy + inner); ctx.lineTo(cx, cy + outer);
    this._strokeOutlined(ctx, 'rgba(57, 255, 20, 0.96)', 2.4 * s);

    // Crisp center dot
    ctx.fillStyle = 'rgba(4, 10, 16, 0.85)';
    ctx.beginPath();
    ctx.arc(cx, cy, 4.2 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#39ff14';
    ctx.beginPath();
    ctx.arc(cx, cy, 2.4 * s, 0, Math.PI * 2);
    ctx.fill();

    // Mouse steering indicator (clearer cyan reticle + subtle guide tether)
    if (state.options.mouseAim && state.mouseActive && !state.options.touchControls) {
      var mx = cx + state.mouseNormX * (this.w * 0.35);
      var my = cy + state.mouseNormY * (this.h * 0.35);
      var distFromCenter = Math.hypot(mx - cx, my - cy);

      if (distFromCenter > 26 * s) {
        ctx.save();
        ctx.setLineDash([5 * s, 6 * s]);
        ctx.beginPath();
        ctx.moveTo(cx + ((mx - cx) / distFromCenter) * (r + 6 * s), cy + ((my - cy) / distFromCenter) * (r + 6 * s));
        ctx.lineTo(mx - ((mx - cx) / distFromCenter) * (12 * s), my - ((my - cy) / distFromCenter) * (12 * s));
        this._strokeOutlined(ctx, 'rgba(56, 232, 255, 0.45)', 1.4 * s, 'rgba(4, 10, 16, 0.35)');
        ctx.restore();
      }

      var mr = 10.5 * s;
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.moveTo(mx - mr - 5 * s, my); ctx.lineTo(mx - mr + 3 * s, my);
      ctx.moveTo(mx + mr - 3 * s, my); ctx.lineTo(mx + mr + 5 * s, my);
      ctx.moveTo(mx, my - mr - 5 * s); ctx.lineTo(mx, my - mr + 3 * s);
      ctx.moveTo(mx, my + mr - 3 * s); ctx.lineTo(mx, my + mr + 5 * s);
      this._strokeOutlined(ctx, 'rgba(56, 232, 255, 0.92)', 2.0 * s);
    }

    // Hit marker X
    if (this.hitMarkerTimer > 0) {
      var hmOut = 18 * s;
      var hmIn = 7 * s;
      ctx.beginPath();
      ctx.moveTo(cx - hmOut, cy - hmOut); ctx.lineTo(cx - hmIn, cy - hmIn);
      ctx.moveTo(cx + hmOut, cy - hmOut); ctx.lineTo(cx + hmIn, cy - hmIn);
      ctx.moveTo(cx - hmOut, cy + hmOut); ctx.lineTo(cx - hmIn, cy + hmIn);
      ctx.moveTo(cx + hmOut, cy + hmOut); ctx.lineTo(cx + hmIn, cy + hmIn);
      this._strokeOutlined(ctx, '#ffbe2e', 3.0 * s);
    }

    // Visual Missile Lock-On Indicator around center boresight (no audio needed!)
    var player = state.player;
    if (player && player.lockTarget && player.lockProgress > 0.05) {
      var prog = Math.min(1, player.lockProgress);
      var isLocked = prog >= 1.0;
      var hasMsl = player.missiles > 0;
      var pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.016);
      var ringR = (30 + (isLocked ? pulse * 3 : 0)) * s;

      // Radial lock progress arc around reticle
      ctx.beginPath();
      ctx.arc(cx, cy, ringR, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * prog);
      this._strokeOutlined(
        ctx,
        isLocked ? (hasMsl ? '#ff2d20' : '#ffb000') : '#ffb800',
        (isLocked ? 3.2 : 2.6) * s
      );

      // Clear status badge directly under the boresight
      var isBomber = player.spec.secondaryType === 'bomb';
      var isCruise = player.spec.secondaryType === 'cruise';
      var cruiseName = player.spec.missileLabel === 'AGM-65' ? 'MAVERICK' : 'CRUISE';
      var lockMsg = isLocked
        ? (hasMsl
          ? (isBomber ? '● BOMB LOCKED — DROP! ●' : (isCruise ? ('● ' + cruiseName + ' LOCKED — FIRE! ●') : '● MISSILE LOCKED — FIRE! ●'))
          : (isBomber ? 'LOCKED — RELOADING BMB' : 'LOCKED — RELOADING MSL'))
        : ('LOCKING ' + Math.round(prog * 100) + '%');
      ctx.font = this._font(isLocked ? 12 : 10, true);
      var lw = ctx.measureText(lockMsg).width + 16 * s;
      var lh = (isLocked ? 22 : 17) * s;
      var ly = cy + ringR + 20 * s;

      ctx.fillStyle = isLocked
        ? (hasMsl ? ('rgba(175, 16, 16, ' + (0.72 + pulse * 0.22).toFixed(3) + ')') : 'rgba(55, 36, 4, 0.84)')
        : 'rgba(6, 14, 22, 0.80)';
      ctx.fillRect(cx - lw * 0.5, ly - lh * 0.5, lw, lh);
      ctx.strokeStyle = isLocked ? (hasMsl ? '#ff5042' : '#ffb000') : '#ffb800';
      ctx.lineWidth = (isLocked ? 1.8 : 1.2) * s;
      ctx.strokeRect(cx - lw * 0.5, ly - lh * 0.5, lw, lh);

      ctx.textAlign = 'center';
      ctx.fillStyle = isLocked ? '#ffffff' : '#ffd147';
      ctx.fillText(lockMsg, cx, ly);
    }

    // Auto-Fire indicator pill above boresight (when Easy Mode / toggle / A-10C built-in)
    if (player && (player.spec.autoFireBuiltIn || (state.options && state.options.autoFire))) {
      var firing = !!player.autoFiring;
      var afText = firing ? '● AUTO-FIRE ENGAGED ●' : (player.spec.autoFireBuiltIn ? 'GAU-8 AUTO-FIRE RDY' : 'AUTO-FIRE RDY');
      ctx.font = this._font(firing ? 11 : 9.5, true);
      var afW = ctx.measureText(afText).width + 14 * s;
      var afH = (firing ? 19 : 16) * s;
      var afY = cy - outer - 18 * s;
      ctx.fillStyle = firing ? 'rgba(12, 48, 64, 0.86)' : 'rgba(6, 14, 22, 0.68)';
      ctx.fillRect(cx - afW * 0.5, afY - afH * 0.5, afW, afH);
      ctx.strokeStyle = firing ? '#38e8ff' : 'rgba(56, 232, 255, 0.45)';
      ctx.lineWidth = (firing ? 1.6 : 1.0) * s;
      ctx.strokeRect(cx - afW * 0.5, afY - afH * 0.5, afW, afH);
      ctx.textAlign = 'center';
      ctx.fillStyle = firing ? '#ffffff' : '#7ae8ff';
      ctx.fillText(afText, cx, afY);
    }
  };

  HUD.prototype._drawCCIPSight = function (ctx, w, h, cx, cy, state) {
    var s = this.scale;
    var p = M.worldToScreen(state.ccipPos, state.viewProj, w, h);
    if (!p.visible) return;

    var onTarget = !!state.ccipOnTarget;
    var hasBombs = state.player && state.player.missiles > 0;
    var sightCol = (onTarget && hasBombs) ? '#ff4030' : '#ffb800';
    var lineCol = (onTarget && hasBombs) ? 'rgba(255, 64, 48, 0.82)' : 'rgba(255, 184, 0, 0.72)';

    // Curved 3D-projected ballistic drop trajectory arc
    ctx.save();
    ctx.setLineDash([6 * s, 5 * s]);
    ctx.beginPath();
    var started = false;
    var trail = state.ccipTrail;
    if (trail && trail.length > 1) {
      for (var i = 0; i < trail.length; i++) {
        var sp = M.worldToScreen(trail[i], state.viewProj, w, h);
        if (sp.behind) continue;
        if (!started) {
          ctx.moveTo(sp.x, sp.y);
          started = true;
        } else {
          ctx.lineTo(sp.x, sp.y);
        }
      }
    }
    if (!started) {
      ctx.moveTo(cx, cy + 24 * s);
      ctx.lineTo(p.x, p.y - 16 * s);
    }
    this._strokeOutlined(ctx, lineCol, 2.0 * s, 'rgba(4, 10, 16, 0.45)');
    ctx.restore();

    // CCIP ground impact reticle ring + cross
    var r = (onTarget && hasBombs ? 20 : 16) * s;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.moveTo(p.x - r - 6 * s, p.y); ctx.lineTo(p.x - r + 4 * s, p.y);
    ctx.moveTo(p.x + r - 4 * s, p.y); ctx.lineTo(p.x + r + 6 * s, p.y);
    ctx.moveTo(p.x, p.y - r - 6 * s); ctx.lineTo(p.x, p.y - r + 4 * s);
    ctx.moveTo(p.x, p.y + r - 4 * s); ctx.lineTo(p.x, p.y + r + 6 * s);
    this._strokeOutlined(ctx, sightCol, (onTarget && hasBombs ? 2.8 : 2.2) * s);

    // Center impact dot
    ctx.fillStyle = onTarget ? '#ffffff' : '#ff5042';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.8 * s, 0, Math.PI * 2);
    ctx.fill();

    // CCIP label
    var isSleigh = !!(state.player && state.player.spec.isSleigh);
    ctx.font = this._font(onTarget && hasBombs ? 11 : 10, true);
    ctx.textAlign = 'center';
    ctx.fillStyle = (onTarget && hasBombs) ? (isSleigh ? '#39ff14' : '#ff5548') : '#ffd147';
    var ccipLabel = isSleigh
      ? (onTarget ? 'DROP PRESENT [LMB]!' : 'PRESENT DROP ZONE')
      : ((onTarget && hasBombs) ? 'DROP — IN BLAST ZONE' : ('CCIP ' + state.player.spec.missileLabel));
    ctx.fillText(ccipLabel, p.x, p.y + r + 14 * s);
  };

  HUD.prototype._drawCompassAndHeader = function (ctx, w, player, state) {
    var s = this.scale;
    var cx = w * 0.5;
    var deg = Math.round(((player.yaw * 180 / Math.PI) % 360 + 360) % 360);
    var m = 16 * s;

    // Compass box
    var cw = 250 * s;
    var ch = 30 * s;
    ctx.fillStyle = 'rgba(6, 14, 22, 0.70)';
    ctx.fillRect(cx - cw * 0.5, m, cw, ch);
    ctx.strokeStyle = 'rgba(57, 255, 20, 0.55)';
    ctx.lineWidth = 1.4 * s;
    ctx.strokeRect(cx - cw * 0.5, m, cw, ch);

    ctx.font = this._font(13, true);
    ctx.fillStyle = '#39ff14';
    ctx.textAlign = 'center';
    ctx.fillText('HDG ' + String(deg).padStart(3, '0') + '°', cx, m + ch * 0.5);

    // Top-left Level, Wave & Targets
    var lw = 258 * s;
    var lh = 52 * s;
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(6, 14, 22, 0.70)';
    ctx.fillRect(m, m, lw, lh);
    ctx.strokeStyle = 'rgba(57, 255, 20, 0.45)';
    ctx.strokeRect(m, m, lw, lh);
    ctx.font = this._font(12, true);
    ctx.fillStyle = '#38e8ff';
    ctx.fillText('L' + (state.level || 1) + ' W' + state.wave + ' // ' + state.waveTitle, m + 10 * s, m + 17 * s);
    ctx.fillStyle = '#eef8f3';
    var leftLbl = state.level === 3 ? 'DELIVERIES LEFT: ' : (state.level === 2 ? 'TARGETS LEFT: ' : 'BANDITS LEFT: ');
    ctx.fillText(leftLbl + state.enemies.length, m + 10 * s, m + 37 * s);

    // Top-right Score & Difficulty
    var rw = 215 * s;
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(6, 14, 22, 0.70)';
    ctx.fillRect(w - m - rw, m, rw, lh);
    ctx.strokeStyle = 'rgba(57, 255, 20, 0.45)';
    ctx.strokeRect(w - m - rw, m, rw, lh);
    ctx.fillStyle = '#ffb000';
    ctx.fillText('SCORE ' + String(state.score).padStart(6, '0'), w - m - 10 * s, m + 17 * s);
    ctx.fillStyle = '#a6c0b4';
    ctx.fillText(state.difficulty.label + (state.level === 3 ? '  |  GIFTS: ' : '  |  SPLASHES: ') + state.kills, w - m - 10 * s, m + 37 * s);
  };

  HUD.prototype._drawFlightTapes = function (ctx, w, h, player) {
    var s = this.scale;
    var cy = this.touchMode ? h * 0.44 : h * 0.5;
    var m = 18 * s;
    var kts = Math.round(player.speed * 4.2);
    var altFt = Math.round(player.pos[1] * 18);

    // Left: Airspeed & Boost
    var sw = 104 * s;
    var sh = 78 * s;
    ctx.fillStyle = 'rgba(6, 14, 22, 0.68)';
    ctx.fillRect(m, cy - sh * 0.5, sw, sh);
    ctx.strokeStyle = 'rgba(57, 255, 20, 0.52)';
    ctx.lineWidth = 1.4 * s;
    ctx.strokeRect(m, cy - sh * 0.5, sw, sh);

    ctx.textAlign = 'left';
    ctx.font = this._font(11, true);
    ctx.fillStyle = '#9db8ac';
    ctx.fillText('SPD KTS', m + 9 * s, cy - 24 * s);
    ctx.fillStyle = player.boosting ? '#ffb000' : '#39ff14';
    ctx.font = this._font(19, true);
    ctx.fillText(String(kts), m + 9 * s, cy - 2 * s);
    ctx.font = this._font(11, true);
    ctx.fillStyle = '#9db8ac';
    ctx.fillText(player.boosting ? 'AB ENGAGED' : 'BOOST', m + 9 * s, cy + 17 * s);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(m + 9 * s, cy + 26 * s, sw - 18 * s, 7 * s);
    ctx.fillStyle = player.boosting ? '#ffb000' : '#38e8ff';
    ctx.fillRect(m + 9 * s, cy + 26 * s, (sw - 18 * s) * (player.boost / 100), 7 * s);

    // Right: Altitude
    var aw = 104 * s;
    var ah = 62 * s;
    ctx.fillStyle = 'rgba(6, 14, 22, 0.68)';
    ctx.fillRect(w - m - aw, cy - ah * 0.5, aw, ah);
    ctx.strokeStyle = 'rgba(57, 255, 20, 0.52)';
    ctx.strokeRect(w - m - aw, cy - ah * 0.5, aw, ah);

    ctx.textAlign = 'right';
    ctx.font = this._font(11, true);
    ctx.fillStyle = '#9db8ac';
    ctx.fillText('ALT FT', w - m - 9 * s, cy - 15 * s);
    ctx.fillStyle = player.pullUpWarn ? '#ff3b30' : '#39ff14';
    ctx.font = this._font(19, true);
    ctx.fillText(String(altFt), w - m - 9 * s, cy + 11 * s);
  };

  HUD.prototype._drawTargets = function (ctx, w, h, state) {
    var s = this.scale;
    var vp = state.viewProj;
    var player = state.player;
    var enemies = state.enemies;
    var pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.012);

    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (!e.alive) continue;
      var p = M.worldToScreen(e.pos, vp, w, h);
      var dist = Math.round(M.Vec3.dist(player.pos, e.pos));
      var isLockTarget = (player.lockTarget === e);
      var isLocked = isLockTarget && player.lockProgress >= 1.0;

      if (p.visible) {
        var r = (e.isBoss ? 34 : (e.type === 'fighter' ? 20 : 25)) * s;
        var arm = Math.max(7 * s, r * 0.36);
        var col = isLocked ? '#ff2d20' : (isLockTarget ? '#ffb800' : (e.isBoss ? '#ff3b7a' : (e.isHouse ? '#ffd147' : (e.isGround ? '#ffb800' : '#39ff14'))));
        var lw = (isLocked ? 3.4 : (isLockTarget ? 2.8 : 2.5)) * s;

        // Subtle target interior highlight when acquiring/locked
        if (isLockTarget) {
          ctx.fillStyle = isLocked
            ? 'rgba(255, 45, 32, ' + (0.14 + pulse * 0.12).toFixed(3) + ')'
            : 'rgba(255, 184, 0, 0.10)';
          ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
        }

        // Bold high-contrast corner target bracket
        ctx.beginPath();
        ctx.moveTo(p.x - r, p.y - r + arm); ctx.lineTo(p.x - r, p.y - r); ctx.lineTo(p.x - r + arm, p.y - r);
        ctx.moveTo(p.x + r - arm, p.y - r); ctx.lineTo(p.x + r, p.y - r); ctx.lineTo(p.x + r, p.y - r + arm);
        ctx.moveTo(p.x - r, p.y + r - arm); ctx.lineTo(p.x - r, p.y + r); ctx.lineTo(p.x - r + arm, p.y + r);
        ctx.moveTo(p.x + r - arm, p.y + r); ctx.lineTo(p.x + r, p.y + r); ctx.lineTo(p.x + r, p.y + r - arm);
        this._strokeOutlined(ctx, col, lw);

        // Contracting missile lock ring / locked diamond
        if (isLockTarget && player.lockProgress > 0.05) {
          var lockR = r + (1 - Math.min(player.lockProgress, 1)) * 38 * s;
          ctx.beginPath();
          if (isLocked) {
            var dr = r + (5 + pulse * 4) * s;
            ctx.moveTo(p.x, p.y - dr);
            ctx.lineTo(p.x + dr, p.y);
            ctx.lineTo(p.x, p.y + dr);
            ctx.lineTo(p.x - dr, p.y);
            ctx.closePath();
          } else {
            ctx.arc(p.x, p.y, lockR, 0, Math.PI * 2);
          }
          this._strokeOutlined(ctx, col, (isLocked ? 2.6 : 2.2) * s);
        }

        // Gun Lead Indicator Pip for active target within cannon range
        if (isLockTarget && dist < 950 && e.speed > 5) {
          var eBasis = M.basisFromEuler(e.yaw || 0, e.pitch || 0, e.roll || 0);
          var bulletSpeed = player.speed + 460;
          var tti = M.clamp(dist / bulletSpeed, 0.04, 1.8);
          var leadWorld = [
            e.pos[0] + eBasis.forward[0] * e.speed * tti,
            e.pos[1] + eBasis.forward[1] * e.speed * tti,
            e.pos[2] + eBasis.forward[2] * e.speed * tti
          ];
          var lp = M.worldToScreen(leadWorld, vp, w, h);
          if (lp.visible) {
            ctx.save();
            ctx.setLineDash([4 * s, 4 * s]);
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(lp.x, lp.y);
            this._strokeOutlined(ctx, 'rgba(255, 196, 46, 0.72)', 1.5 * s, 'rgba(4, 10, 16, 0.45)');
            ctx.restore();

            ctx.beginPath();
            ctx.arc(lp.x, lp.y, 9 * s, 0, Math.PI * 2);
            this._strokeOutlined(ctx, '#ffcf33', 2.2 * s);
            ctx.fillStyle = '#ffcf33';
            ctx.beginPath();
            ctx.arc(lp.x, lp.y, 2.2 * s, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // High-contrast dark pill label + distance
        var tagMap = {
          boss: 'BOSS',
          landBoss: 'BOSS',
          bomber: 'BMB',
          destroyer: 'DDG',
          tank: 'TNK',
          samSite: 'SAM',
          aaTurret: 'AAA',
          bunker: 'BNK',
          fighter: 'FTR'
        };
        var tag = tagMap[e.type] || 'TGT';
        var labelText = isLocked ? 'LOCK [' + dist + 'm]' : (tag + ' ' + dist + 'm');
        ctx.font = this._font(11, true);
        var tw = ctx.measureText(labelText).width + 10 * s;
        var th = 16 * s;
        var ly = p.y + r + 13 * s;
        ctx.fillStyle = isLocked ? 'rgba(48, 6, 8, 0.85)' : 'rgba(5, 12, 18, 0.76)';
        ctx.fillRect(p.x - tw * 0.5, ly - th * 0.5, tw, th);
        ctx.strokeStyle = isLocked ? '#ff2d20' : (e.isGround ? 'rgba(255, 184, 0, 0.55)' : 'rgba(57, 255, 20, 0.45)');
        ctx.lineWidth = 1.1 * s;
        ctx.strokeRect(p.x - tw * 0.5, ly - th * 0.5, tw, th);

        ctx.textAlign = 'center';
        ctx.fillStyle = isLocked ? '#ff5548' : (isLockTarget || e.isGround ? '#ffd147' : '#6bff50');
        ctx.fillText(labelText, p.x, ly);

        // Enemy HP bar (clearer & wider)
        if (e.hp < e.maxHp || e.type !== 'fighter') {
          var bw = (e.isBoss ? 62 : 44) * s;
          var bh = 6 * s;
          var by = p.y - r - 12 * s;
          ctx.fillStyle = 'rgba(4, 8, 12, 0.84)';
          ctx.fillRect(p.x - bw * 0.5 - 1 * s, by - 1 * s, bw + 2 * s, bh + 2 * s);
          ctx.fillStyle = e.isBoss ? '#ff2d20' : '#ffb000';
          ctx.fillRect(p.x - bw * 0.5, by, bw * Math.max(0, e.hp / e.maxHp), bh);
        }
      } else {
        // Bold off-screen edge indicator chevron + distance
        var dx = p.x - w * 0.5;
        var dy = p.y - h * 0.5;
        if (p.behind) {
          dx = -dx;
          dy = -dy;
        }
        var ang = Math.atan2(dy, dx);
        var pad = 42 * s;
        var rx = (w * 0.5) - pad;
        var ry = (h * 0.5) - pad;
        var cosA = Math.cos(ang);
        var sinA = Math.sin(ang);
        var scaleEdge = Math.min(
          Math.abs(cosA) > 0.001 ? rx / Math.abs(cosA) : 1e9,
          Math.abs(sinA) > 0.001 ? ry / Math.abs(sinA) : 1e9
        );
        var ex = M.clamp(w * 0.5 + cosA * scaleEdge, pad, w - pad);
        var ey = M.clamp(h * 0.5 + sinA * scaleEdge, pad, h - pad);

        var closeThreat = dist < 450;
        var arrowCol = (e.type === 'boss' || closeThreat)
          ? (pulse > 0.5 ? '#ff2d20' : '#ff6b52')
          : (e.type === 'fighter' ? '#ff4d38' : '#ffb800');

        ctx.save();
        ctx.translate(ex, ey);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(15 * s, 0);
        ctx.lineTo(-10 * s, -10 * s);
        ctx.lineTo(-5 * s, 0);
        ctx.lineTo(-10 * s, 10 * s);
        ctx.closePath();
        ctx.fillStyle = arrowCol;
        ctx.fill();
        ctx.strokeStyle = 'rgba(4, 10, 16, 0.92)';
        ctx.lineWidth = 2.2 * s;
        ctx.stroke();
        ctx.restore();

        // Distance label tucked just inside the chevron
        var tx = ex - cosA * 26 * s;
        var ty = ey - sinA * 22 * s;
        ctx.font = this._font(10, true);
        var dTxt = dist + 'm';
        var dW = ctx.measureText(dTxt).width + 8 * s;
        var dH = 14 * s;
        ctx.fillStyle = 'rgba(5, 12, 18, 0.78)';
        ctx.fillRect(tx - dW * 0.5, ty - dH * 0.5, dW, dH);
        ctx.textAlign = 'center';
        ctx.fillStyle = arrowCol;
        ctx.fillText(dTxt, tx, ty);
      }
    }
  };

  HUD.prototype._drawBossBar = function (ctx, w, enemies) {
    var boss = null;
    for (var i = 0; i < enemies.length; i++) {
      if (enemies[i].isBoss && enemies[i].alive) {
        boss = enemies[i];
        break;
      }
    }
    if (!boss) return;

    var s = this.scale;
    var bw = Math.min(440 * s, w * 0.48);
    var bh = 26 * s;
    var x = (w - bw) * 0.5;
    var y = 56 * s;
    ctx.fillStyle = 'rgba(10, 12, 18, 0.82)';
    ctx.fillRect(x, y, bw, bh);
    ctx.strokeStyle = '#ff3b30';
    ctx.lineWidth = 1.6 * s;
    ctx.strokeRect(x, y, bw, bh);
    ctx.fillStyle = 'rgba(255, 59, 48, 0.9)';
    ctx.fillRect(x + 2 * s, y + 2 * s, (bw - 4 * s) * Math.max(0, boss.hp / boss.maxHp), bh - 4 * s);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = this._font(12, true);
    var bossTitle = boss.type === 'snowmanBoss'
      ? 'ABOMINABLE SNOWMAN FORTRESS'
      : (boss.type === 'landBoss' ? 'IRON DREADNOUGHT' : 'AIRBORNE COMMAND FORTRESS');
    ctx.fillText(bossTitle + '  ' + Math.ceil((boss.hp / boss.maxHp) * 100) + '%', w * 0.5, y + bh * 0.5);
  };

  HUD.prototype._drawRadar = function (ctx, h, player, enemies, missiles) {
    var s = this.scale;
    var rad = (this.touchMode ? 68 : 96) * s; // Compact upper-left in touch mode, large bottom-left on desktop
    var margin = 20 * s;
    var rx = margin + rad;
    var ry = this.touchMode
      ? (16 * s + 52 * s + 12 * s + rad)
      : (h - margin - this.touchSafeBottom - rad);
    var range = 1450;

    ctx.save();
    ctx.translate(rx, ry);

    // Radar disc
    ctx.fillStyle = 'rgba(4, 15, 18, 0.84)';
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.fill();

    // Subtle forward sensor cone (shows what is ahead of your nose)
    ctx.fillStyle = 'rgba(57, 255, 20, 0.08)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, rad - 2 * s, -Math.PI * 0.5 - 0.52, -Math.PI * 0.5 + 0.52);
    ctx.closePath();
    ctx.fill();

    // Inner range rings + crosshairs
    ctx.strokeStyle = 'rgba(57, 255, 20, 0.24)';
    ctx.lineWidth = 1.2 * s;
    ctx.beginPath();
    ctx.arc(0, 0, rad * 0.34, 0, Math.PI * 2);
    ctx.moveTo(rad * 0.67, 0);
    ctx.arc(0, 0, rad * 0.67, 0, Math.PI * 2);
    ctx.moveTo(-rad, 0); ctx.lineTo(rad, 0);
    ctx.moveTo(0, -rad); ctx.lineTo(0, rad);
    ctx.stroke();

    // Outer bezel
    ctx.strokeStyle = 'rgba(57, 255, 20, 0.72)';
    ctx.lineWidth = 2.2 * s;
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.stroke();

    // Rotating North ("N") indicator on rim
    var cy = Math.cos(player.yaw);
    var sy = Math.sin(player.yaw);
    var nRight = -sy;
    var nFwd = cy;
    var nx = nRight * (rad - 10 * s);
    var ny = -nFwd * (rad - 10 * s);
    ctx.font = this._font(10, true);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#38e8ff';
    ctx.fillText('N', nx, ny);

    // Enemy blips (larger, high-contrast outlined)
    var pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.01);
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (!e.alive) continue;
      var dx = e.pos[0] - player.pos[0];
      var dz = e.pos[2] - player.pos[2];
      var fwd = dx * sy - dz * cy;
      var right = dx * cy + dz * sy;
      var px = (right / range) * (rad - 10 * s);
      var py = (-fwd / range) * (rad - 10 * s);
      var d = Math.hypot(px, py);
      if (d > rad - 8 * s) {
        px = (px / d) * (rad - 8 * s);
        py = (py / d) * (rad - 8 * s);
      }

      var isLocked = (player.lockTarget === e);
      var col = e.isBoss ? '#ff2a85' : (e.isGround ? '#ffb800' : '#ff3b30');
      var sz = (e.isBoss ? 6.5 : (e.type === 'fighter' ? 4.4 : 5.2)) * s;

      if (e.isBoss || isLocked) {
        ctx.strokeStyle = isLocked ? '#ffffff' : '#ff2a85';
        ctx.lineWidth = 1.6 * s;
        ctx.beginPath();
        ctx.arc(px, py, sz + (2.5 + pulse * 2.5) * s, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = col;
      ctx.strokeStyle = 'rgba(4, 10, 16, 0.9)';
      ctx.lineWidth = 1.4 * s;
      ctx.beginPath();
      if (e.type === 'fighter') {
        ctx.arc(px, py, sz, 0, Math.PI * 2);
      } else {
        ctx.moveTo(px, py - sz);
        ctx.lineTo(px + sz, py);
        ctx.lineTo(px, py + sz);
        ctx.lineTo(px - sz, py);
        ctx.closePath();
      }
      ctx.fill();
      ctx.stroke();
    }

    // Incoming enemy missiles on radar (flashing bright pips)
    for (var m = 0; m < missiles.length; m++) {
      var ms = missiles[m];
      if (ms.fromPlayer) continue;
      var mdx = ms.pos[0] - player.pos[0];
      var mdz = ms.pos[2] - player.pos[2];
      var mfwd = mdx * sy - mdz * cy;
      var mright = mdx * cy + mdz * sy;
      var mpx = (mright / range) * (rad - 10 * s);
      var mpy = (-mfwd / range) * (rad - 10 * s);
      if (Math.hypot(mpx, mpy) <= rad - 6 * s) {
        ctx.fillStyle = pulse > 0.5 ? '#ffffff' : '#ff3b30';
        ctx.beginPath();
        ctx.arc(mpx, mpy, 3.6 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Player jet triangle at center
    ctx.fillStyle = '#39ff14';
    ctx.strokeStyle = 'rgba(4, 10, 16, 0.9)';
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath();
    ctx.moveTo(0, -9 * s);
    ctx.lineTo(-6.5 * s, 7 * s);
    ctx.lineTo(0, 4 * s);
    ctx.lineTo(6.5 * s, 7 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  };

  HUD.prototype._drawWeaponsPanel = function (ctx, w, h, player, options) {
    var s = this.scale;
    var pw = (this.touchMode ? 215 : 248) * s;
    var ph = (this.touchMode ? 114 : 122) * s;
    var margin = (this.touchMode ? 16 : 20) * s;
    var x = w - pw - margin;
    var y = this.touchMode
      ? (16 * s + 52 * s + 10 * s)
      : (h - ph - margin - this.touchSafeBottom);

    ctx.fillStyle = 'rgba(6, 14, 22, 0.76)';
    ctx.fillRect(x, y, pw, ph);
    ctx.strokeStyle = 'rgba(57, 255, 20, 0.52)';
    ctx.lineWidth = 1.5 * s;
    ctx.strokeRect(x, y, pw, ph);

    ctx.textAlign = 'left';
    ctx.font = this._font(12, true);
    ctx.fillStyle = '#38e8ff';
    ctx.fillText(player.spec.name + ' // ' + player.spec.callsign, x + 12 * s, y + 18 * s);

    var barX = x + 94 * s;
    var barW = pw - 108 * s;

    // Hull / Sleigh bar
    var isSleigh = !!player.spec.isSleigh;
    var hullPct = Math.max(0, player.hull / player.maxHull);
    ctx.font = this._font(11, true);
    ctx.fillStyle = '#eef8f3';
    ctx.fillText((isSleigh ? 'SLEIGH ' : 'HULL ') + Math.ceil(hullPct * 100) + '%', x + 12 * s, y + 40 * s);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(barX, y + 34 * s, barW, 10 * s);
    ctx.fillStyle = hullPct < 0.3 ? '#ff3b30' : (hullPct < 0.6 ? '#ffb000' : '#39ff14');
    ctx.fillRect(barX, y + 34 * s, barW * hullPct, 10 * s);

    // Autocannon / Snowball Cannon Heat
    var hasAutoFire = !!(player.spec.autoFireBuiltIn || (options && options.autoFire));
    var isHeavyCannon = !!(player.spec.isBomber || player.spec.heavyCannon);
    var gunLbl = player.gunOverheated
      ? 'OVERHEAT'
      : ((player.spec.cannonLabel || 'VULCAN') + (isSleigh ? ' [RMB]' : (hasAutoFire ? ' [A]' : '')));
    ctx.fillStyle = player.gunOverheated ? '#ff3b30' : (player.autoFiring ? '#38e8ff' : '#eef8f3');
    ctx.fillText(gunLbl, x + 12 * s, y + 62 * s);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(barX, y + 57 * s, barW, 9 * s);
    ctx.fillStyle = player.gunOverheated ? '#ff3b30' : (isHeavyCannon ? '#38e8ff' : '#ffb000');
    ctx.fillRect(barX, y + 57 * s, barW * (player.gunHeat / 100), 9 * s);

    // Missiles, Cruise Missiles, Bombs, or Unlimited Presents
    var isBombLoadout = player.spec.secondaryType === 'bomb';
    var isCruiseLoadout = player.spec.secondaryType === 'cruise';
    ctx.fillStyle = '#eef8f3';
    if (isSleigh) {
      ctx.fillText('PRESENTS [LMB]', x + 12 * s, y + 84 * s);
      ctx.textAlign = 'right';
      ctx.fillStyle = player.presentCooldown > 0 ? '#ffb800' : '#39ff14';
      ctx.fillText(player.presentCooldown > 0 ? 'LOADING' : 'UNLIMITED', x + pw - 14 * s, y + 84 * s);
      ctx.textAlign = 'left';
    } else {
      ctx.fillText(player.spec.missileLabel, x + 12 * s, y + 84 * s);
      var slotStep = Math.min(22 * s, barW / Math.max(player.spec.maxMissiles, 1));
      var slotW = Math.max(8 * s, slotStep - 4 * s);
      for (var i = 0; i < player.spec.maxMissiles; i++) {
        var mx = barX + i * slotStep;
        ctx.fillStyle = i < player.missiles
          ? (isBombLoadout ? '#ffb800' : (isCruiseLoadout ? '#38e8ff' : '#39ff14'))
          : 'rgba(255,255,255,0.18)';
        ctx.fillRect(mx, y + 79 * s, slotW, 9 * s);
      }
    }

    // Flares / Tinsel Flares
    ctx.fillStyle = '#eef8f3';
    ctx.fillText(isSleigh ? 'TINSEL [F/MMB]' : 'FLARES [F/MMB]', x + 12 * s, y + 105 * s);
    ctx.textAlign = 'right';
    if (player.flareTimer <= 0) {
      ctx.fillStyle = '#39ff14';
      ctx.fillText('READY', x + pw - 14 * s, y + 105 * s);
    } else {
      ctx.fillStyle = '#ffb000';
      ctx.fillText('RELOAD ' + player.flareTimer.toFixed(1) + 's', x + pw - 14 * s, y + 105 * s);
    }
    ctx.textAlign = 'left';
  };

  HUD.prototype._drawWarningsAndRadio = function (ctx, w, h, state) {
    var s = this.scale;
    var player = state.player;
    var blink = (Math.floor(performance.now() / 180) % 2) === 0;
    ctx.textAlign = 'center';

    var warnY = h * 0.21;
    function drawWarnBanner(text, color) {
      ctx.font = this._font(16, true);
      var tw = ctx.measureText(text).width + 24 * s;
      var th = 28 * s;
      ctx.fillStyle = 'rgba(6, 10, 14, 0.78)';
      ctx.fillRect((w - tw) * 0.5, warnY - th * 0.5, tw, th);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6 * s;
      ctx.strokeRect((w - tw) * 0.5, warnY - th * 0.5, tw, th);
      ctx.fillStyle = color;
      ctx.fillText(text, w * 0.5, warnY);
      warnY += 34 * s;
    }

    if (state.incomingMissile && blink) {
      drawWarnBanner.call(this, '! MISSILE ALERT — PRESS [F / MMB] FLARES !', '#ff3b30');
    }
    if (player.pullUpWarn && blink) {
      drawWarnBanner.call(this, '! PULL UP — LOW ALTITUDE !', '#ffb000');
    }
    if (player.outOfBoundsWarn) {
      drawWarnBanner.call(this, 'RETURNING TO COMBAT SECTOR', '#ffb000');
    }

    if (this.radioTimer > 0 && this.radioText) {
      ctx.font = this._font(13, true);
      var tw = Math.min(w - 60 * s, ctx.measureText(this.radioText).width + 34 * s);
      var th = 32 * s;
      var ry = this.touchMode ? (h * 0.28) : (h - 56 * s - this.touchSafeBottom);
      ctx.fillStyle = 'rgba(6, 16, 24, 0.84)';
      ctx.fillRect((w - tw) * 0.5, ry - th * 0.5, tw, th);
      ctx.strokeStyle = 'rgba(56, 232, 255, 0.75)';
      ctx.lineWidth = 1.5 * s;
      ctx.strokeRect((w - tw) * 0.5, ry - th * 0.5, tw, th);
      ctx.fillStyle = '#38e8ff';
      ctx.fillText(this.radioText, w * 0.5, ry);
    }
  };

  IH.HUD = HUD;
})(window);
