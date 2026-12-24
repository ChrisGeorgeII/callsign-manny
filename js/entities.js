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
      isBomber: false,
      secondaryType: 'missile',
      missileLabel: 'AIM-9X',
      cannonLabel: 'VULCAN',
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
      cannonCooldown: 0.085,
      cannonHeatPerShot: 4.8,
      cannonSpread: 0.012,
      cannonSpeedAdd: 460,
      stealthLockMult: 0.65
    },
    f15ex: {
      id: 'f15ex',
      name: 'F-15EX EAGLE II',
      callsign: 'EAGLE 2-1',
      isBomber: false,
      secondaryType: 'missile',
      missileLabel: 'AIM-9X',
      cannonLabel: 'VULCAN',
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
      cannonCooldown: 0.085,
      cannonHeatPerShot: 4.8,
      cannonSpread: 0.012,
      cannonSpeedAdd: 460,
      stealthLockMult: 1.0
    },
    mig29: {
      id: 'mig29',
      name: 'MiG-29 FULCRUM',
      callsign: 'FULCRUM 3-1',
      isBomber: false,
      secondaryType: 'missile',
      missileLabel: 'R-73',
      cannonLabel: 'VULCAN',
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
      cannonCooldown: 0.085,
      cannonHeatPerShot: 4.8,
      cannonSpread: 0.012,
      cannonSpeedAdd: 460,
      stealthLockMult: 0.95
    },
    b1b: {
      id: 'b1b',
      name: 'B-1B LANCER',
      callsign: 'BONE 4-1',
      isBomber: true,
      heavyCannon: true,
      secondaryType: 'bomb',
      missileLabel: 'JDAM',
      cannonLabel: '30MM GUN',
      cruiseSpeed: 132,
      boostSpeed: 228,
      brakeSpeed: 64,
      pitchRate: 1.42,
      turnRate: 1.72,
      rollSpeed: 3.2,
      maxRoll: 0.86,
      maxHull: 165,
      maxMissiles: 8,
      missileReload: 2.2,
      bombDamage: 145,
      bombRadius: 58,
      flareCooldown: 4.6,
      cannonDmg: 25,
      cannonCooldown: 0.068,
      cannonHeatPerShot: 3.1,
      cannonSpread: 0.008,
      cannonSpeedAdd: 540,
      stealthLockMult: 0.88
    },
    b21: {
      id: 'b21',
      name: 'B-21 RAIDER',
      callsign: 'RAIDER 5-1',
      isBomber: true,
      heavyCannon: true,
      secondaryType: 'bomb',
      missileLabel: 'GBU-57',
      cannonLabel: '30MM GUN',
      cruiseSpeed: 118,
      boostSpeed: 194,
      brakeSpeed: 58,
      pitchRate: 1.52,
      turnRate: 1.88,
      rollSpeed: 3.5,
      maxRoll: 0.88,
      maxHull: 155,
      maxMissiles: 6,
      missileReload: 2.7,
      bombDamage: 190,
      bombRadius: 72,
      flareCooldown: 4.2,
      cannonDmg: 28,
      cannonCooldown: 0.072,
      cannonHeatPerShot: 3.3,
      cannonSpread: 0.007,
      cannonSpeedAdd: 560,
      stealthLockMult: 0.45
    },
    f16c: {
      id: 'f16c',
      name: 'F-16C FALCON',
      callsign: 'VIPER 6-1',
      isBomber: false,
      multirole: true,
      loadoutPenalty: 1.0,
      secondaryType: 'missile',
      missileLabel: 'AIM-9X',
      cannonLabel: 'VULCAN',
      cruiseSpeed: 114,
      boostSpeed: 192,
      brakeSpeed: 62,
      pitchRate: 1.72,
      turnRate: 2.18,
      rollSpeed: 4.2,
      maxRoll: 1.02,
      maxHull: 105,
      maxMissiles: 5,
      missileReload: 2.9,
      flareCooldown: 4.6,
      cannonDmg: 16,
      cannonCooldown: 0.082,
      cannonHeatPerShot: 4.5,
      cannonSpread: 0.011,
      cannonSpeedAdd: 470,
      stealthLockMult: 0.92
    },
    a10c: {
      id: 'a10c',
      name: 'A-10C WARTHOG',
      callsign: 'HAWG 7-1',
      isBomber: false,
      heavyCannon: true,
      autoFireBuiltIn: true,
      secondaryType: 'cruise',
      missileLabel: 'AGM-65',
      cannonLabel: 'GAU-8 30MM',
      cruiseSpeed: 84,
      boostSpeed: 128,
      brakeSpeed: 48,
      pitchRate: 1.28,
      turnRate: 1.52,
      rollSpeed: 2.8,
      maxRoll: 0.78,
      maxHull: 215,
      maxMissiles: 6,
      missileReload: 2.5,
      missileDamage: 105,
      missileSplash: 42,
      missileSpeed: 280,
      missileTurnRate: 3.1,
      missileLockRange: 1650,
      navalDmgMult: 1.5,
      groundDmgMult: 1.65,
      flareCooldown: 4.0,
      cannonDmg: 32,
      cannonCooldown: 0.055,
      cannonHeatPerShot: 2.1,
      cannonSpread: 0.008,
      cannonSpeedAdd: 540,
      stealthLockMult: 1.05
    },
    f18f: {
      id: 'f18f',
      name: 'F/A-18F HORNET',
      callsign: 'HORNET 8-1',
      isBomber: false,
      secondaryType: 'cruise',
      missileLabel: 'AGM-84',
      cannonLabel: 'VULCAN',
      cruiseSpeed: 128,
      boostSpeed: 218,
      brakeSpeed: 64,
      pitchRate: 1.88,
      turnRate: 2.38,
      rollSpeed: 4.5,
      maxRoll: 1.06,
      maxHull: 130,
      maxMissiles: 6,
      missileReload: 2.8,
      missileDamage: 115,
      missileSplash: 52,
      missileSpeed: 255,
      missileTurnRate: 2.6,
      missileLockRange: 2100,
      navalDmgMult: 2.2,
      groundDmgMult: 1.55,
      flareCooldown: 4.8,
      cannonDmg: 18,
      cannonCooldown: 0.082,
      cannonHeatPerShot: 4.4,
      cannonSpread: 0.011,
      cannonSpeedAdd: 480,
      stealthLockMult: 0.88
    },
    f35: {
      id: 'f35',
      name: 'F-35 LIGHTNING II',
      callsign: 'PANTHER 9-1',
      isBomber: false,
      heavyCannon: true,
      multirole: true,
      loadoutPenalty: 0.15,
      secondaryType: 'missile',
      missileLabel: 'AIM-120',
      cannonLabel: '25MM GAU',
      cruiseSpeed: 138,
      boostSpeed: 236,
      brakeSpeed: 64,
      pitchRate: 2.12,
      turnRate: 2.68,
      rollSpeed: 5.2,
      maxRoll: 1.15,
      maxHull: 160,
      maxMissiles: 6,
      missileReload: 2.3,
      flareCooldown: 3.8,
      cannonDmg: 24,
      cannonCooldown: 0.072,
      cannonHeatPerShot: 3.4,
      cannonSpread: 0.008,
      cannonSpeedAdd: 520,
      stealthLockMult: 0.48
    },
    santaSleigh: {
      id: 'santaSleigh',
      name: "SANTA'S SLEIGH",
      callsign: 'CLAUS 1-1',
      isSleigh: true,
      isBomber: true,
      primaryBomb: true,
      heavyCannon: true,
      secondaryType: 'bomb',
      missileLabel: 'PRESENTS',
      cannonLabel: 'SNOWBALL',
      cruiseSpeed: 112,
      boostSpeed: 196,
      brakeSpeed: 54,
      pitchRate: 1.9,
      turnRate: 2.35,
      rollSpeed: 4.4,
      maxRoll: 1.0,
      maxHull: 175,
      maxMissiles: 99,
      missileReload: 0.25,
      presentCooldown: 0.26,
      bombDamage: 165,
      bombRadius: 68,
      flareCooldown: 4.0,
      cannonDmg: 24,
      cannonCooldown: 0.075,
      cannonHeatPerShot: 3.2,
      cannonSpread: 0.01,
      cannonSpeedAdd: 500,
      stealthLockMult: 0.8
    }
  };

  var LOADOUT_SPECS = {
    aa: {
      id: 'aa',
      label: 'AIR-TO-AIR',
      shortLabel: 'AA MSL',
      secondaryType: 'missile',
      missileLabel: 'AIM-9X',
      f35MissileLabel: 'AIM-120',
      maxMissiles: 5,
      f35MaxMissiles: 6,
      missileReload: 2.9,
      f35MissileReload: 2.3,
      missileDamage: 78,
      f35MissileDamage: 92,
      speedPenalty: 0.0,
      agilityPenalty: 0.0
    },
    bomb: {
      id: 'bomb',
      label: 'GROUND STRIKE',
      shortLabel: 'JDAM',
      secondaryType: 'bomb',
      missileLabel: 'JDAM',
      f35MissileLabel: 'JDAM-ER',
      maxMissiles: 6,
      f35MaxMissiles: 6,
      missileReload: 2.6,
      f35MissileReload: 2.3,
      bombDamage: 145,
      f35BombDamage: 165,
      bombRadius: 58,
      f35BombRadius: 64,
      speedPenalty: 0.14,
      agilityPenalty: 0.18
    },
    cruise: {
      id: 'cruise',
      label: 'CRUISE STRIKE',
      shortLabel: 'CRUISE',
      secondaryType: 'cruise',
      missileLabel: 'AGM-84',
      f35MissileLabel: 'JASSM',
      maxMissiles: 4,
      f35MaxMissiles: 6,
      missileReload: 3.1,
      f35MissileReload: 2.5,
      missileDamage: 112,
      f35MissileDamage: 128,
      missileSplash: 50,
      f35MissileSplash: 56,
      missileSpeed: 255,
      missileTurnRate: 2.65,
      missileLockRange: 2050,
      navalDmgMult: 2.0,
      groundDmgMult: 1.5,
      speedPenalty: 0.12,
      agilityPenalty: 0.15
    }
  };

  function resolveAircraftSpec(jetId, loadoutId) {
    var base = AIRCRAFT_SPECS[jetId] || AIRCRAFT_SPECS.f22;
    var spec = {};
    var keys = Object.keys(base);
    for (var i = 0; i < keys.length; i++) {
      spec[keys[i]] = base[keys[i]];
    }
    if (base.multirole) {
      var ld = LOADOUT_SPECS[loadoutId] || LOADOUT_SPECS.aa;
      var isF35 = base.id === 'f35';
      var penScale = base.loadoutPenalty !== undefined ? base.loadoutPenalty : 1.0;
      var spdMult = 1.0 - ld.speedPenalty * penScale;
      var agiMult = 1.0 - ld.agilityPenalty * penScale;

      spec.loadoutId = ld.id;
      spec.loadoutLabel = ld.label;
      spec.secondaryType = ld.secondaryType;
      spec.missileLabel = isF35 ? ld.f35MissileLabel : ld.missileLabel;
      spec.maxMissiles = isF35 ? ld.f35MaxMissiles : ld.maxMissiles;
      spec.missileReload = isF35 ? ld.f35MissileReload : ld.missileReload;
      spec.cruiseSpeed = Math.round(base.cruiseSpeed * spdMult);
      spec.boostSpeed = Math.round(base.boostSpeed * spdMult);
      spec.pitchRate = +(base.pitchRate * agiMult).toFixed(2);
      spec.turnRate = +(base.turnRate * agiMult).toFixed(2);
      spec.rollSpeed = +(base.rollSpeed * agiMult).toFixed(2);

      if (ld.secondaryType === 'bomb') {
        spec.bombDamage = isF35 ? ld.f35BombDamage : ld.bombDamage;
        spec.bombRadius = isF35 ? ld.f35BombRadius : ld.bombRadius;
      } else if (ld.secondaryType === 'cruise') {
        spec.missileDamage = isF35 ? ld.f35MissileDamage : ld.missileDamage;
        spec.missileSplash = isF35 ? ld.f35MissileSplash : ld.missileSplash;
        spec.missileSpeed = ld.missileSpeed;
        spec.missileTurnRate = ld.missileTurnRate;
        spec.missileLockRange = ld.missileLockRange;
        spec.navalDmgMult = ld.navalDmgMult;
        spec.groundDmgMult = ld.groundDmgMult;
      } else {
        spec.missileDamage = isF35 ? ld.f35MissileDamage : ld.missileDamage;
      }
    }
    return spec;
  }

  var DIFFICULTY_SPECS = {
    easy: {
      id: 'easy',
      label: 'EASY',
      hpMult: 0.65,
      dmgMult: 0.45,
      fireRateMult: 0.52,
      missileRateMult: 0.40,
      autoFire: true
    },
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

  function createPlayer(jetId, loadoutId) {
    var spec = resolveAircraftSpec(jetId, loadoutId);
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
      presentCooldown: 0,
      autoFiring: false,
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
    if (player.presentCooldown > 0) player.presentCooldown -= dt;
    var coolingGun = spec.primaryBomb
      ? ((!input.fireSecondaryGun && !player.autoFiring) || player.gunOverheated)
      : ((!input.fireGun && !player.autoFiring) || player.gunOverheated);
    if (coolingGun) {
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

    // Afterburner / magical sleigh-dust trail particles
    if (Math.random() < (player.boosting ? 0.9 : (spec.isSleigh ? 0.55 : 0.35))) {
      var tail = Vec3.sub(player.pos, Vec3.scale(basis.forward, spec.isSleigh ? 3.8 : 4.8));
      var sideOff = (Math.random() < 0.5 ? -1.1 : 1.1) * (spec.isSleigh ? 1.2 : 0.5);
      tail = Vec3.add(tail, Vec3.scale(basis.right, sideOff));
      var trailCol;
      if (spec.isSleigh) {
        var rPick = Math.random();
        trailCol = player.boosting
          ? (rPick < 0.5 ? [1.0, 0.88, 0.25] : [1.0, 0.22, 0.22])
          : (rPick < 0.6 ? [1.0, 0.92, 0.45] : [0.55, 0.95, 1.0]);
      } else {
        trailCol = player.boosting ? [1.0, 0.65, 0.18] : [0.45, 0.78, 1.0];
      }
      world.spawnParticle(
        tail,
        Vec3.scale(basis.forward, -18),
        trailCol,
        player.boosting ? 1.45 : (spec.isSleigh ? 0.95 : 0.75),
        player.boosting ? 0.28 : (spec.isSleigh ? 0.32 : 0.14)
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
        isGround: true,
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
    if (type === 'tank') {
      return {
        type: 'tank',
        mesh: 'tank',
        label: 'ARMOR TANK',
        isGround: true,
        pos: [pos[0], 0, pos[2]],
        yaw: Math.random() * Math.PI * 2,
        pitch: 0,
        roll: 0,
        speed: 13,
        hp: Math.round(85 * hpScale),
        maxHp: Math.round(85 * hpScale),
        radius: 14,
        score: 300,
        fireTimer: 1.5 + Math.random() * 1.4,
        missileTimer: 999,
        evadeTimer: 0,
        alive: true
      };
    }
    if (type === 'samSite') {
      return {
        type: 'samSite',
        mesh: 'samSite',
        label: 'SAM BATTERY',
        isGround: true,
        pos: [pos[0], 0, pos[2]],
        yaw: Math.random() * Math.PI * 2,
        pitch: 0,
        roll: 0,
        speed: 4,
        hp: Math.round(115 * hpScale),
        maxHp: Math.round(115 * hpScale),
        radius: 15,
        score: 450,
        fireTimer: 999,
        missileTimer: 5.0 + Math.random() * 4.0,
        evadeTimer: 0,
        alive: true
      };
    }
    if (type === 'aaTurret') {
      return {
        type: 'aaTurret',
        mesh: 'aaTurret',
        label: 'AA FLAK',
        isGround: true,
        pos: [pos[0], 0, pos[2]],
        yaw: Math.random() * Math.PI * 2,
        pitch: 0,
        roll: 0,
        speed: 0,
        hp: Math.round(95 * hpScale),
        maxHp: Math.round(95 * hpScale),
        radius: 14,
        score: 350,
        fireTimer: 0.9 + Math.random() * 1.0,
        missileTimer: 999,
        evadeTimer: 0,
        alive: true
      };
    }
    if (type === 'bunker') {
      return {
        type: 'bunker',
        mesh: 'bunker',
        label: 'CMD BUNKER',
        isGround: true,
        pos: [pos[0], 0, pos[2]],
        yaw: Math.random() * Math.PI * 2,
        pitch: 0,
        roll: 0,
        speed: 0,
        hp: Math.round(230 * hpScale),
        maxHp: Math.round(230 * hpScale),
        radius: 22,
        score: 700,
        fireTimer: 1.3 + Math.random() * 1.1,
        missileTimer: 999,
        evadeTimer: 0,
        alive: true
      };
    }
    if (type === 'landBoss') {
      return {
        type: 'landBoss',
        mesh: 'landBoss',
        label: 'LAND DREADNOUGHT',
        isGround: true,
        isBoss: true,
        pos: [pos[0], 0, pos[2]],
        yaw: Math.random() * Math.PI * 2,
        pitch: 0,
        roll: 0,
        speed: 11,
        hp: Math.round(760 * hpScale),
        maxHp: Math.round(760 * hpScale),
        radius: 36,
        score: 3500,
        fireTimer: 0.9,
        missileTimer: 4.8,
        evadeTimer: 0,
        alive: true
      };
    }
    if (type === 'xmasHouse') {
      return {
        type: 'xmasHouse',
        mesh: 'xmasHouse',
        label: 'FESTIVE HOUSE',
        isGround: true,
        isHouse: true,
        pos: [pos[0], 0, pos[2]],
        yaw: Math.random() * Math.PI * 2,
        pitch: 0,
        roll: 0,
        speed: 0,
        hp: Math.round(75 * hpScale),
        maxHp: Math.round(75 * hpScale),
        radius: 17,
        score: 350,
        fireTimer: 999,
        missileTimer: 999,
        evadeTimer: 0,
        alive: true
      };
    }
    if (type === 'xmasMansion') {
      return {
        type: 'xmasMansion',
        mesh: 'xmasMansion',
        label: 'WINTER MANOR',
        isGround: true,
        isHouse: true,
        pos: [pos[0], 0, pos[2]],
        yaw: Math.random() * Math.PI * 2,
        pitch: 0,
        roll: 0,
        speed: 0,
        hp: Math.round(165 * hpScale),
        maxHp: Math.round(165 * hpScale),
        radius: 23,
        score: 750,
        fireTimer: 999,
        missileTimer: 999,
        evadeTimer: 0,
        alive: true
      };
    }
    if (type === 'grinchSnowman') {
      return {
        type: 'grinchSnowman',
        mesh: 'grinchSnowman',
        label: 'AA SNOWMAN',
        isGround: true,
        pos: [pos[0], 0, pos[2]],
        yaw: Math.random() * Math.PI * 2,
        pitch: 0,
        roll: 0,
        speed: 0,
        hp: Math.round(92 * hpScale),
        maxHp: Math.round(92 * hpScale),
        radius: 15,
        score: 400,
        fireTimer: 1.0 + Math.random() * 1.0,
        missileTimer: 999,
        evadeTimer: 0,
        alive: true
      };
    }
    if (type === 'naughtySam') {
      return {
        type: 'naughtySam',
        mesh: 'naughtySam',
        label: 'NAUGHTY SAM',
        isGround: true,
        pos: [pos[0], 0, pos[2]],
        yaw: Math.random() * Math.PI * 2,
        pitch: 0,
        roll: 0,
        speed: 3,
        hp: Math.round(108 * hpScale),
        maxHp: Math.round(108 * hpScale),
        radius: 15,
        score: 480,
        fireTimer: 999,
        missileTimer: 5.2 + Math.random() * 3.8,
        evadeTimer: 0,
        alive: true
      };
    }
    if (type === 'grinchFighter') {
      return {
        type: 'grinchFighter',
        mesh: 'grinchFighter',
        label: 'GRINCH SLEIGH',
        pos: pos.slice(),
        yaw: Math.random() * Math.PI * 2,
        pitch: 0,
        roll: 0,
        speed: 92 + Math.min(waveNum * 4, 24),
        hp: Math.round(44 * hpScale),
        maxHp: Math.round(44 * hpScale),
        radius: 10,
        score: 300,
        fireTimer: 1.5 + Math.random() * 1.4,
        missileTimer: 6.5 + Math.random() * 4.5,
        evadeTimer: 0,
        alive: true
      };
    }
    if (type === 'snowmanBoss') {
      return {
        type: 'snowmanBoss',
        mesh: 'snowmanBoss',
        label: 'ABOMINABLE FORTRESS',
        isGround: true,
        isBoss: true,
        pos: [pos[0], 0, pos[2]],
        yaw: Math.random() * Math.PI * 2,
        pitch: 0,
        roll: 0,
        speed: 10,
        hp: Math.round(720 * hpScale),
        maxHp: Math.round(720 * hpScale),
        radius: 36,
        score: 3500,
        fireTimer: 0.95,
        missileTimer: 5.0,
        evadeTimer: 0,
        alive: true
      };
    }
    // Airborne Command Fortress Boss
    return {
      type: 'boss',
      mesh: 'boss',
      label: 'COMMAND FORTRESS',
      isBoss: true,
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

    if (e.type === 'fighter' || e.type === 'grinchFighter') {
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
    } else if (e.type === 'tank') {
      e.yaw = M.wrapAngle(e.yaw + 0.08 * dt);
      var tb = M.basisFromEuler(e.yaw, 0, 0);
      e.pos[0] += tb.forward[0] * e.speed * dt;
      e.pos[2] += tb.forward[2] * e.speed * dt;
      e.pos[1] = 0;

      // Steer gently back toward center if drifting out of sector
      if (Math.hypot(e.pos[0], e.pos[2]) > 1450) {
        e.yaw = Math.atan2(-e.pos[0], e.pos[2]);
      }

      e.fireTimer -= dt * diff.fireRateMult;
      if (e.fireTimer <= 0 && dist < 720) {
        e.fireTimer = 1.45 + Math.random() * 0.5;
        var tankTurret = [e.pos[0], 5.5, e.pos[2]];
        world.spawnBullet(tankTurret, Vec3.normalize(Vec3.sub(player.pos, tankTurret)), 280, 8 * diff.dmgMult, false);
      }
    } else if (e.type === 'samSite' || e.type === 'naughtySam') {
      e.yaw = M.wrapAngle(e.yaw + 0.04 * dt);
      var sb = M.basisFromEuler(e.yaw, 0, 0);
      e.pos[0] += sb.forward[0] * e.speed * dt;
      e.pos[2] += sb.forward[2] * e.speed * dt;
      e.pos[1] = 0;

      e.missileTimer -= dt * diff.missileRateMult * player.spec.stealthLockMult;
      if (e.missileTimer <= 0 && dist > 160 && dist < 1150) {
        e.missileTimer = 8.2 + Math.random() * 3.8;
        world.spawnEnemyMissile([e.pos[0], 9, e.pos[2]], [0, 0.85, 0], 23 * diff.dmgMult, true);
      }
    } else if (e.type === 'aaTurret' || e.type === 'grinchSnowman') {
      e.yaw = M.lerp(e.yaw, desiredYaw, Math.min(1, dt * 1.5));
      e.pos[1] = 0;

      e.fireTimer -= dt * diff.fireRateMult;
      if (e.fireTimer <= 0 && dist < 840) {
        e.fireTimer = 0.88 + Math.random() * 0.35;
        var aaPos = [e.pos[0], e.type === 'grinchSnowman' ? 10 : 7.5, e.pos[2]];
        world.spawnBullet(aaPos, Vec3.normalize(Vec3.sub(player.pos, aaPos)), 310, 8 * diff.dmgMult, false);
      }
    } else if (e.type === 'xmasHouse' || e.type === 'xmasMansion') {
      // Festive houses sit peacefully on the snowfield waiting for Santa's present bombs
      e.pos[1] = 0;
    } else if (e.type === 'bunker') {
      e.pos[1] = 0;
      e.fireTimer -= dt * diff.fireRateMult;
      if (e.fireTimer <= 0 && dist < 760) {
        e.fireTimer = 1.25;
        var bnkPos = [e.pos[0], 11, e.pos[2]];
        world.spawnBullet(bnkPos, Vec3.normalize(Vec3.sub(player.pos, bnkPos)), 290, 9 * diff.dmgMult, false);
      }
    } else if (e.type === 'landBoss' || e.type === 'snowmanBoss') {
      // Mobile Land Dreadnought patrols the valley floor
      e.yaw = M.wrapAngle(e.yaw + 0.06 * dt);
      var lb = M.basisFromEuler(e.yaw, 0, 0);
      e.pos[0] += lb.forward[0] * e.speed * dt;
      e.pos[2] += lb.forward[2] * e.speed * dt;
      e.pos[1] = 0;

      if (Math.hypot(e.pos[0], e.pos[2]) > 1200) {
        e.yaw = Math.atan2(-e.pos[0], e.pos[2]);
      }

      e.fireTimer -= dt * diff.fireRateMult;
      if (e.fireTimer <= 0 && dist < 940) {
        e.fireTimer = 0.72;
        var tLeft = Vec3.add([e.pos[0], 14, e.pos[2]], Vec3.scale(lb.right, -8.5));
        var tRight = Vec3.add([e.pos[0], 14, e.pos[2]], Vec3.scale(lb.right, 8.5));
        world.spawnBullet(tLeft, Vec3.normalize(Vec3.sub(player.pos, tLeft)), 320, 9 * diff.dmgMult, false);
        world.spawnBullet(tRight, Vec3.normalize(Vec3.sub(player.pos, tRight)), 320, 9 * diff.dmgMult, false);
      }
      e.missileTimer -= dt * diff.missileRateMult * player.spec.stealthLockMult;
      if (e.missileTimer <= 0 && dist < 1200) {
        e.missileTimer = 6.0;
        world.spawnEnemyMissile([e.pos[0], 16, e.pos[2]], [0, 0.85, 0], 25 * diff.dmgMult, true);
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
    LOADOUT_SPECS: LOADOUT_SPECS,
    DIFFICULTY_SPECS: DIFFICULTY_SPECS,
    resolveAircraftSpec: resolveAircraftSpec,
    createPlayer: createPlayer,
    updatePlayer: updatePlayer,
    createEnemy: createEnemy,
    updateEnemy: updateEnemy
  };
})(window);
