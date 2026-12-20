(function (global) {
  'use strict';

  var IH = global.IronHorizon = global.IronHorizon || {};
  var M = IH.Math;
  var Vec3 = M.Vec3;

  var AIRCRAFT_SPECS = {
    f22: {
      id: 'f22',
      name: 'F-22 RAPTOR',
      callsign: 'RAPTOR 1-1',
      missileLabel: 'AIM-9X',
      cruiseSpeed: 120,
      boostSpeed: 205,
      brakeSpeed: 68,
      pitchRate: 1.85,
      turnRate: 2.35,
      rollSpeed: 4.5,
      maxRoll: 1.05,
      maxHull: 115,
      maxMissiles: 5,
      missileReload: 3.1,
      flareCooldown: 5.2,
      cannonDmg: 15,
      stealthLockMult: 0.65
    },
    f15ex: {
      id: 'f15ex',
      name: 'F-15EX EAGLE II',
      callsign: 'EAGLE 2-1',
      missileLabel: 'AIM-9X',
      cruiseSpeed: 136,
      boostSpeed: 235,
      brakeSpeed: 74,
      pitchRate: 1.55,
      turnRate: 1.95,
      rollSpeed: 3.7,
      maxRoll: 0.95,
      maxHull: 135,
      maxMissiles: 6,
      missileReload: 2.6,
      flareCooldown: 5.8,
      cannonDmg: 19,
      stealthLockMult: 1.0
    },
    mig29: {
      id: 'mig29',
      name: 'MiG-29 FULCRUM',
      callsign: 'FULCRUM 3-1',
      missileLabel: 'R-73',
      cruiseSpeed: 124,
      boostSpeed: 210,
      brakeSpeed: 62,
      pitchRate: 2.2,
      turnRate: 2.85,
      rollSpeed: 5.6,
      maxRoll: 1.22,
      maxHull: 95,
      maxMissiles: 4,
      missileReload: 2.9,
      flareCooldown: 3.6,
      cannonDmg: 15,
      stealthLockMult: 0.95
    }
  };

  var DIFFICULTY_SPECS = {
    rookie: {
      id: 'rookie',
      label: 'ROOKIE',
      hpMult: 0.8,
      dmgMult: 0.65,
      fireRateMult: 0.68,
      missileRateMult: 0.55
    },
    veteran: {
      id: 'veteran',
      label: 'VETERAN',
      hpMult: 1.0,
      dmgMult: 1.0,
      fireRateMult: 1.0,
      missileRateMult: 1.0
    },
    ace: {
      id: 'ace',
      label: 'ACE',
      hpMult: 1.22,
      dmgMult: 1.32,
      fireRateMult: 1.35,
      missileRateMult: 1.45
    }
  };

  function createPlayer(jetId) {
    var spec = AIRCRAFT_SPECS[jetId] || AIRCRAFT_SPECS.f22;
    return {
      spec: spec,
      pos: [0, 140, 420],
      yaw: 0,
      pitch: 0,
      roll: 0,
      speed: spec.cruiseSpeed,
      hull: spec.maxHull,
      maxHull: spec.maxHull,
      boost: 100,
      boosting: false,
      braking: false,
      gunHeat: 0,
      gunOverheated: false,
      gunCooldown: 0,
      missiles: spec.maxMissiles,
      missileReloadTimer: 0,
      flareTimer: 0,
      lockTarget: null,
      lockProgress: 0,
      pullUpWarn: false,
      outOfBoundsWarn: false,
      invulnTimer: 0,
      alive: true
    };
  }

  function updatePlayer(player, input, dt, world) {
    if (!player.alive) return;
    var spec = player.spec;

    // Throttle / afterburner / airbrake
    player.boosting = input.boost && player.boost > 2;
    player.braking = input.brake && !player.boosting;
    var targetSpeed = spec.cruiseSpeed;
    if (player.boosting) {
      targetSpeed = spec.boostSpeed;
      player.boost = Math.max(0, player.boost - 28 * dt);
    } else if (player.braking) {
      targetSpeed = spec.brakeSpeed;
      player.boost = Math.min(100, player.boost + 14 * dt);
    } else {
      player.boost = Math.min(100, player.boost + 18 * dt);
    }
    player.speed = M.lerp(player.speed, targetSpeed, Math.min(1, dt * 4.5));

    // Pitch & Bank-to-Turn arcade-tactical flight
    var pitchCmd = M.clamp(input.pitch, -1, 1);
    var turnCmd = M.clamp(input.turn, -1, 1);

    player.pitch += pitchCmd * spec.pitchRate * dt;
    if (Math.abs(pitchCmd) < 0.05) {
      // Gentle auto-leveling pitch assist
      player.pitch = M.lerp(player.pitch, 0, dt * 0.65);
    }
    player.pitch = M.clamp(player.pitch, -0.95, 0.95);

    var targetRoll = turnCmd * spec.maxRoll;
    player.roll = M.lerp(player.roll, targetRoll, Math.min(1, dt * spec.rollSpeed));
    player.yaw = M.wrapAngle(player.yaw + player.roll * spec.turnRate * 0.85 * dt);

    // Move forward along aircraft basis
    var basis = M.basisFromEuler(player.yaw, player.pitch, player.roll);
    player.pos[0] += basis.forward[0] * player.speed * dt;
    player.pos[1] += basis.forward[1] * player.speed * dt;
    player.pos[2] += basis.forward[2] * player.speed * dt;

    // Altitude floor (ocean pull-up assist) & ceiling
    player.pullUpWarn = player.pos[1] < 38 && player.pitch < -0.15;
    if (player.pos[1] < 16) {
      player.pos[1] = 16;
      if (player.pitch < 0.08) player.pitch = M.lerp(player.pitch, 0.18, dt * 6);
    } else if (player.pos[1] > 680) {
      player.pos[1] = 680;
      if (player.pitch > 0) player.pitch = M.lerp(player.pitch, -0.05, dt * 4);
    }

    // Soft combat zone boundary (gently steers back if > 2100m from center)
    var distCenter = Math.hypot(player.pos[0], player.pos[2]);
    player.outOfBoundsWarn = distCenter > 1950;
    if (distCenter > 2250) {
      var toCenterYaw = Math.atan2(-player.pos[0], player.pos[2]);
      var diff = M.wrapAngle(toCenterYaw - player.yaw);
      player.yaw = M.wrapAngle(player.yaw + M.clamp(diff, -1, 1) * 1.6 * dt);
    }

    // Gun heat & cooldown
    if (player.gunCooldown > 0) player.gunCooldown -= dt;
    if (!input.fireGun || player.gunOverheated) {
      player.gunHeat = Math.max(0, player.gunHeat - 34 * dt);
      if (player.gunOverheated && player.gunHeat < 25) {
        player.gunOverheated = false;
      }
    }

    // Missile auto-reload
    if (player.missiles < spec.maxMissiles) {
      player.missileReloadTimer += dt;
      if (player.missileReloadTimer >= spec.missileReload) {
        player.missileReloadTimer = 0;
        player.missiles++;
      }
    } else {
      player.missileReloadTimer = 0;
    }

    if (player.flareTimer > 0) player.flareTimer = Math.max(0, player.flareTimer - dt);
    if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);

    // Afterburner trail particles
    if (Math.random() < (player.boosting ? 0.9 : 0.35)) {
      var tail = Vec3.sub(player.pos, Vec3.scale(basis.forward, 4.8));
      var sideOff = (Math.random() < 0.5 ? -0.55 : 0.55);
      tail = Vec3.add(tail, Vec3.scale(basis.right, sideOff));
      world.spawnParticle(
        tail,
        Vec3.scale(basis.forward, -18),
        player.boosting ? [1.0, 0.65, 0.18] : [0.45, 0.78, 1.0],
        player.boosting ? 1.45 : 0.75,
        player.boosting ? 0.22 : 0.14
      );
    }
  }

  function createEnemy(type, pos, diff, waveNum) {
    var hpScale = diff.hpMult * (1 + Math.max(0, waveNum - 1) * 0.12);
    if (type === 'fighter') {
      return {
        type: 'fighter',
        mesh: 'enemyFighter',
        label: 'BANDIT',
        pos: pos.slice(),
        yaw: Math.random() * Math.PI * 2,
        pitch: 0,
        roll: 0,
        speed: 96 + Math.min(waveNum * 4, 28),
        hp: Math.round(42 * hpScale),
        maxHp: Math.round(42 * hpScale),
        radius: 9.5,
        score: 250,
        fireTimer: 1.4 + Math.random() * 1.5,
        missileTimer: 6.0 + Math.random() * 5.0,
        evadeTimer: 0,
        alive: true
      };
    }
    if (type === 'bomber') {
      return {
        type: 'bomber',
        mesh: 'bomber',
        label: 'HEAVY BOMBER',
        pos: pos.slice(),
        yaw: Math.random() * Math.PI * 2,
        pitch: 0,
        roll: 0,
        speed: 58,
        hp: Math.round(135 * hpScale),
        maxHp: Math.round(135 * hpScale),
        radius: 15.5,
        score: 600,
        fireTimer: 1.8 + Math.random(),
        missileTimer: 999,
        evadeTimer: 0,
        alive: true
      };
    }
    if (type === 'destroyer') {
      return {
        type: 'destroyer',
        mesh: 'destroyer',
        label: 'DESTROYER',
        pos: [pos[0], 0, pos[2]],
        yaw: Math.random() * Math.PI * 2,
        pitch: 0,
        roll: 0,
        speed: 14,
        hp: Math.round(180 * hpScale),
        maxHp: Math.round(180 * hpScale),
        radius: 22,
        score: 850,
        fireTimer: 1.4 + Math.random() * 1.2,
        missileTimer: 5.5 + Math.random() * 4.0,
        evadeTimer: 0,
        alive: true
      };
    }
    // Airborne Command Fortress Boss
    return {
      type: 'boss',
      mesh: 'boss',
      label: 'COMMAND FORTRESS',
      pos: [pos[0], 250, pos[2]],
      yaw: Math.random() * Math.PI * 2,
      pitch: 0,
      roll: 0,
      speed: 44,
      hp: Math.round(620 * hpScale),
      maxHp: Math.round(620 * hpScale),
      radius: 34,
      score: 3000,
      fireTimer: 1.1,
      missileTimer: 4.5,
      evadeTimer: 0,
      alive: true
    };
  }

  function updateEnemy(e, player, diff, dt, world) {
    if (!e.alive) return;
    var toPlayer = Vec3.sub(player.pos, e.pos);
    var dist = Vec3.len(toPlayer);
    var desiredYaw = Math.atan2(toPlayer[0], -toPlayer[2]);
    var horizDist = Math.max(Math.hypot(toPlayer[0], toPlayer[2]), 1);
    var desiredPitch = Math.atan2(toPlayer[1], horizDist);

    if (e.type === 'fighter') {
      if (dist < 130 && e.evadeTimer <= 0) {
        e.evadeTimer = 2.4;
      }
      if (e.evadeTimer > 0) {
        e.evadeTimer -= dt;
        desiredYaw = M.wrapAngle(desiredYaw + Math.PI * 0.72);
        desiredPitch = 0.25;
      }
      var yawDiff = M.wrapAngle(desiredYaw - e.yaw);
      e.roll = M.lerp(e.roll, M.clamp(yawDiff * 1.6, -1.0, 1.0), dt * 4);
      e.yaw = M.wrapAngle(e.yaw + M.clamp(yawDiff, -1.7, 1.7) * dt);
      e.pitch = M.lerp(e.pitch, M.clamp(desiredPitch, -0.65, 0.65), dt * 2.2);

      var b = M.basisFromEuler(e.yaw, e.pitch, e.roll);
      e.pos[0] += b.forward[0] * e.speed * dt;
      e.pos[1] += b.forward[1] * e.speed * dt;
      e.pos[2] += b.forward[2] * e.speed * dt;
      e.pos[1] = M.clamp(e.pos[1], 32, 520);

      // Fire cannon if nose is aimed near player
      e.fireTimer -= dt * diff.fireRateMult;
      if (e.fireTimer <= 0 && dist < 620 && Math.abs(yawDiff) < 0.28) {
        e.fireTimer = 0.9 + Math.random() * 0.7;
        var dir = Vec3.normalize(toPlayer);
        world.spawnBullet(e.pos, dir, 310, 9 * diff.dmgMult, false);
      }
      // Occasional IR missile
      e.missileTimer -= dt * diff.missileRateMult * player.spec.stealthLockMult;
      if (e.missileTimer <= 0 && dist > 180 && dist < 820 && Math.abs(yawDiff) < 0.45) {
        e.missileTimer = 9.0 + Math.random() * 5.0;
        world.spawnEnemyMissile(e.pos, b.forward, 22 * diff.dmgMult);
      }
    } else if (e.type === 'bomber') {
      // Wide gentle circle over the archipelago
      e.yaw = M.wrapAngle(e.yaw + 0.14 * dt);
      e.roll = 0.14;
      var bb = M.basisFromEuler(e.yaw, 0, e.roll);
      e.pos[0] += bb.forward[0] * e.speed * dt;
      e.pos[2] += bb.forward[2] * e.speed * dt;
      e.fireTimer -= dt * diff.fireRateMult;
      if (e.fireTimer <= 0 && dist < 480) {
        e.fireTimer = 1.45;
        world.spawnBullet(e.pos, Vec3.normalize(toPlayer), 270, 8 * diff.dmgMult, false);
      }
    } else if (e.type === 'destroyer') {
      e.yaw = M.wrapAngle(e.yaw + 0.05 * dt);
      var db = M.basisFromEuler(e.yaw, 0, 0);
      e.pos[0] += db.forward[0] * e.speed * dt;
      e.pos[2] += db.forward[2] * e.speed * dt;
      e.pos[1] = 0;

      // AA flak bursts
      e.fireTimer -= dt * diff.fireRateMult;
      if (e.fireTimer <= 0 && dist < 760) {
        e.fireTimer = 1.15;
        var turretPos = [e.pos[0], 12, e.pos[2]];
        world.spawnBullet(turretPos, Vec3.normalize(Vec3.sub(player.pos, turretPos)), 290, 9 * diff.dmgMult, false);
      }
      // Surface-to-Air Missile (SAM)
      e.missileTimer -= dt * diff.missileRateMult * player.spec.stealthLockMult;
      if (e.missileTimer <= 0 && dist > 180 && dist < 1050) {
        e.missileTimer = 8.5 + Math.random() * 4.0;
        world.spawnEnemyMissile([e.pos[0], 14, e.pos[2]], [0, 0.7, 0], 24 * diff.dmgMult, true);
      }
    } else if (e.type === 'boss') {
      // Airborne Command Fortress orbits high and unleashes barrages
      e.yaw = M.wrapAngle(e.yaw + 0.16 * dt);
      e.roll = 0.12;
      var fb = M.basisFromEuler(e.yaw, 0, e.roll);
      e.pos[0] += fb.forward[0] * e.speed * dt;
      e.pos[2] += fb.forward[2] * e.speed * dt;

      e.fireTimer -= dt * diff.fireRateMult;
      if (e.fireTimer <= 0 && dist < 850) {
        e.fireTimer = 0.75;
        var dirB = Vec3.normalize(toPlayer);
        world.spawnBullet(Vec3.add(e.pos, Vec3.scale(fb.right, 10)), dirB, 310, 10 * diff.dmgMult, false);
        world.spawnBullet(Vec3.sub(e.pos, Vec3.scale(fb.right, 10)), dirB, 310, 10 * diff.dmgMult, false);
      }
      e.missileTimer -= dt * diff.missileRateMult * player.spec.stealthLockMult;
      if (e.missileTimer <= 0 && dist < 1100) {
        e.missileTimer = 6.2;
        world.spawnEnemyMissile(e.pos, Vec3.normalize(toPlayer), 26 * diff.dmgMult, false);
      }
    }
  }

  IH.Entities = {
    AIRCRAFT_SPECS: AIRCRAFT_SPECS,
    DIFFICULTY_SPECS: DIFFICULTY_SPECS,
    createPlayer: createPlayer,
    updatePlayer: updatePlayer,
    createEnemy: createEnemy,
    updateEnemy: updateEnemy
  };
})(window);
