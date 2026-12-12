import * as THREE from 'three';
import {
  DIFFICULTIES,
  LANES,
  OBSTACLE_TYPES,
  POWERUP_TYPES,
  WORLD_CONFIG,
} from './constants.js';
import { ObjectPool } from './pool.js';

export class World {
  constructor(scene) {
    this.scene = scene;
    this.nextPatternDist = 0;
    this.difficulty = DIFFICULTIES.easy;
    this.pathAnimTime = 0;

    this._initSharedAssets();
    this._initPools();
    this._initSpeedStreaks();
    this.reset();
  }

  _initSharedAssets() {
    this.mats = {
      gravel: new THREE.MeshStandardMaterial({ color: 0x3f4756, roughness: 0.95 }),
      rail: new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.65, roughness: 0.35 }),
      sleeper: new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 }),
      platform: new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 }),
      yellowLine: new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.6 }),
      pillar: new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 }),
      barrierOrange: new THREE.MeshStandardMaterial({ color: 0xff6b35, roughness: 0.55 }),
      barrierWhite: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 }),
      overheadSign: new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 }),
      overheadAccent: new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.4 }),
      trainGlass: new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.4, roughness: 0.2 }),
      trainRoof: new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.6 }),
      trainLight: new THREE.MeshBasicMaterial({ color: 0xfef08a }),
      rampDeck: new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.6 }),
      coin: new THREE.MeshStandardMaterial({
        color: 0xffd166,
        emissive: 0x8a5a00,
        emissiveIntensity: 0.35,
        metalness: 0.7,
        roughness: 0.25,
      }),
      shieldOrb: new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.65,
        roughness: 0.2,
      }),
      magnetOrb: new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: 0xbe123c,
        emissiveIntensity: 0.65,
        roughness: 0.25,
      }),
      boostOrb: new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xca8a04,
        emissiveIntensity: 0.7,
        roughness: 0.2,
      }),
      springPad: new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        emissive: 0x15803d,
        emissiveIntensity: 0.6,
        roughness: 0.35,
      }),
      pathGlowCyan: new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.75 }),
      pathGlowGold: new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.8 }),
      lampBulb: new THREE.MeshBasicMaterial({ color: 0xfef9c3 }),
      streakMat: new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.32 }),
      buildingColors: [
        new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 }),
        new THREE.MeshStandardMaterial({ color: 0x3b4d6b, roughness: 0.85 }),
        new THREE.MeshStandardMaterial({ color: 0x5b4b6b, roughness: 0.85 }),
        new THREE.MeshStandardMaterial({ color: 0x3b6064, roughness: 0.85 }),
      ],
      trainBodies: [
        new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.45 }),
        new THREE.MeshStandardMaterial({ color: 0x0096c7, roughness: 0.45 }),
        new THREE.MeshStandardMaterial({ color: 0x2a9d8f, roughness: 0.45 }),
        new THREE.MeshStandardMaterial({ color: 0xf4a261, roughness: 0.45 }),
      ],
    };

    const segLen = WORLD_CONFIG.segmentLength;
    this.geos = {
      bed: new THREE.BoxGeometry(9.6, 0.2, segLen),
      rail: new THREE.BoxGeometry(0.1, 0.12, segLen),
      sleeper: new THREE.BoxGeometry(1.75, 0.08, 0.32),
      platform: new THREE.BoxGeometry(5.5, 0.9, segLen),
      yellowLine: new THREE.BoxGeometry(0.22, 0.91, segLen),
      pole: new THREE.BoxGeometry(0.18, 5.2, 0.18),
      lampHead: new THREE.BoxGeometry(0.9, 0.16, 0.35),
      lampBulb: new THREE.BoxGeometry(0.65, 0.08, 0.22),
      pathStrip: new THREE.BoxGeometry(0.14, 0.06, 2.2),
      pathDividerDot: new THREE.BoxGeometry(0.16, 0.05, 1.4),
      archBeam: new THREE.BoxGeometry(11.4, 0.24, 0.28),
      signalNode: new THREE.OctahedronGeometry(0.22, 0),
      streak: new THREE.BoxGeometry(0.035, 0.035, 2.6),
      building: new THREE.BoxGeometry(4.2, 1, 7.2),
      coin: new THREE.CylinderGeometry(0.36, 0.36, 0.1, 14),
    };
    this.geos.coin.rotateX(Math.PI / 2);
  }

  _initSpeedStreaks() {
    this.speedStreaks = [];
    for (let i = 0; i < 32; i++) {
      const mesh = new THREE.Mesh(this.geos.streak, this.mats.streakMat);
      const side = i % 2 === 0 ? -1 : 1;
      mesh.position.set(
        side * (4.1 + (i % 4) * 0.75),
        1.1 + (i % 5) * 0.85,
        -i * 5.2
      );
      this.scene.add(mesh);
      this.speedStreaks.push(mesh);
    }
  }

  _initPools() {
    this.segmentPool = new ObjectPool(() => this._createTrackSegment(), WORLD_CONFIG.segmentCount);
    this.lowBarrierPool = new ObjectPool(() => this._createLowBarrier(), 12);
    this.highBarrierPool = new ObjectPool(() => this._createHighBarrier(), 12);
    this.trainPool = new ObjectPool(() => this._createTrain(), 10);
    this.rampPool = new ObjectPool(() => this._createRamp(), 6);
    this.coinPool = new ObjectPool(() => this._createCoin(), 100);
    this.powerupPool = new ObjectPool(() => this._createPowerup(), 10);
  }

  setDifficulty(diffConfig) {
    this.difficulty = diffConfig || DIFFICULTIES.easy;
  }

  _createTrackSegment() {
    const group = new THREE.Group();
    const segLen = WORLD_CONFIG.segmentLength;

    const bed = new THREE.Mesh(this.geos.bed, this.mats.gravel);
    bed.position.y = -0.1;
    bed.receiveShadow = true;
    group.add(bed);

    for (const laneX of LANES) {
      const leftRail = new THREE.Mesh(this.geos.rail, this.mats.rail);
      leftRail.position.set(laneX - 0.65, 0.04, 0);
      group.add(leftRail);

      const rightRail = new THREE.Mesh(this.geos.rail, this.mats.rail);
      rightRail.position.set(laneX + 0.65, 0.04, 0);
      group.add(rightRail);
    }

    const sleepersPerLane = 12;
    const sleeperInst = new THREE.InstancedMesh(
      this.geos.sleeper,
      this.mats.sleeper,
      sleepersPerLane * LANES.length
    );
    sleeperInst.receiveShadow = true;
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (const laneX of LANES) {
      for (let i = 0; i < sleepersPerLane; i++) {
        const z = -segLen / 2 + (i + 0.5) * (segLen / sleepersPerLane);
        dummy.position.set(laneX, 0.01, z);
        dummy.updateMatrix();
        sleeperInst.setMatrixAt(idx++, dummy.matrix);
      }
    }
    sleeperInst.instanceMatrix.needsUpdate = true;
    group.add(sleeperInst);

    const leftPlatform = new THREE.Mesh(this.geos.platform, this.mats.platform);
    leftPlatform.position.set(-7.55, 0.35, 0);
    leftPlatform.receiveShadow = true;
    group.add(leftPlatform);

    const leftLine = new THREE.Mesh(this.geos.yellowLine, this.mats.yellowLine);
    leftLine.position.set(-4.92, 0.36, 0);
    group.add(leftLine);

    const rightPlatform = new THREE.Mesh(this.geos.platform, this.mats.platform);
    rightPlatform.position.set(7.55, 0.35, 0);
    rightPlatform.receiveShadow = true;
    group.add(rightPlatform);

    const rightLine = new THREE.Mesh(this.geos.yellowLine, this.mats.yellowLine);
    rightLine.position.set(4.92, 0.36, 0);
    group.add(rightLine);

    const animNodes = [];

    // Animated lane-divider light pulses & sidewalk edge beacons
    for (let k = 0; k < 4; k++) {
      const zOff = -segLen / 2 + (k + 0.5) * (segLen / 4);
      for (const divX of [-1.25, 1.25]) {
        const dot = new THREE.Mesh(this.geos.pathDividerDot, this.mats.pathGlowCyan);
        dot.position.set(divX, 0.025, zOff);
        group.add(dot);
        animNodes.push({ mesh: dot, phase: k * 0.85, baseY: 0.025, type: 'pulse' });
      }
      for (const side of [-1, 1]) {
        const strip = new THREE.Mesh(this.geos.pathStrip, this.mats.pathGlowGold);
        strip.position.set(side * 4.78, 0.82, zOff);
        group.add(strip);
        animNodes.push({ mesh: strip, phase: k * 0.85, baseY: 0.82, type: 'pulse' });
      }
    }

    // Overhead signal arch with rotating beacon
    const archBeam = new THREE.Mesh(this.geos.archBeam, this.mats.pillar);
    archBeam.position.set(0, 5.45, 0);
    group.add(archBeam);

    for (const laneX of LANES) {
      const signal = new THREE.Mesh(this.geos.signalNode, this.mats.pathGlowCyan);
      signal.position.set(laneX, 5.18, 0.16);
      group.add(signal);
      animNodes.push({ mesh: signal, phase: laneX * 0.4, baseY: 5.18, type: 'spin' });
    }

    for (const side of [-1, 1]) {
      const pole = new THREE.Mesh(this.geos.pole, this.mats.pillar);
      pole.position.set(side * 5.6, 2.9, 0);
      group.add(pole);

      const arm = new THREE.Mesh(this.geos.lampHead, this.mats.trainRoof);
      arm.position.set(side * 5.2, 5.45, 0);
      group.add(arm);

      const bulb = new THREE.Mesh(this.geos.lampBulb, this.mats.lampBulb);
      bulb.position.set(side * 5.05, 5.36, 0);
      group.add(bulb);

      for (let b = 0; b < 2; b++) {
        const height = 7 + ((b * 5 + (side > 0 ? 3 : 1)) % 9);
        const mat = this.mats.buildingColors[(b + (side > 0 ? 1 : 0)) % this.mats.buildingColors.length];
        const bldg = new THREE.Mesh(this.geos.building, mat);
        bldg.scale.y = height;
        bldg.position.set(side * 9.5, height * 0.5 - 0.1, -6 + b * 12);
        group.add(bldg);
      }
    }

    this.scene.add(group);
    return { mesh: group, animNodes };
  }

  _createLowBarrier() {
    const group = new THREE.Group();

    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.95, 0.45), this.mats.pillar);
    leftLeg.position.set(-0.82, 0.475, 0);
    leftLeg.castShadow = true;

    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.95, 0.45), this.mats.pillar);
    rightLeg.position.set(0.82, 0.475, 0);
    rightLeg.castShadow = true;

    const board = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.46, 0.22), this.mats.barrierOrange);
    board.position.set(0, 0.74, 0);
    board.castShadow = true;

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.16, 0.24), this.mats.barrierWhite);
    stripe.position.set(0, 0.74, 0);

    group.add(leftLeg, rightLeg, board, stripe);
    this.scene.add(group);

    return {
      type: OBSTACLE_TYPES.LOW_BARRIER,
      mesh: group,
      halfWidth: 0.92,
      minY: 0,
      maxY: 1.0,
      halfLength: 0.3,
      roofY: 0,
      box: new THREE.Box3(),
    };
  }

  _createHighBarrier() {
    const group = new THREE.Group();

    const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.6, 0.22), this.mats.pillar);
    leftPost.position.set(-1.02, 1.3, 0);
    leftPost.castShadow = true;

    const rightPost = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.6, 0.22), this.mats.pillar);
    rightPost.position.set(1.02, 1.3, 0);
    rightPost.castShadow = true;

    const sign = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.25, 0.32), this.mats.overheadSign);
    sign.position.set(0, 1.82, 0);
    sign.castShadow = true;

    const accent = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.2, 0.35), this.mats.overheadAccent);
    accent.position.set(0, 1.35, 0);

    group.add(leftPost, rightPost, sign, accent);
    this.scene.add(group);

    return {
      type: OBSTACLE_TYPES.HIGH_BARRIER,
      mesh: group,
      halfWidth: 0.92,
      minY: 1.15,
      maxY: 2.55,
      halfLength: 0.3,
      roofY: 0,
      box: new THREE.Box3(),
    };
  }

  _createTrain() {
    const group = new THREE.Group();
    const length = 14;
    const width = 2.05;
    const height = 2.85;

    const bodyMat = this.mats.trainBodies[Math.floor(Math.random() * this.mats.trainBodies.length)];
    const body = new THREE.Mesh(new THREE.BoxGeometry(width, height - 0.25, length), bodyMat);
    body.position.y = (height - 0.25) / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(width - 0.1, 0.25, length - 0.1), this.mats.trainRoof);
    roof.position.y = height - 0.125;
    roof.receiveShadow = true;
    group.add(roof);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.85, 0.08), this.mats.trainGlass);
    windshield.position.set(0, 1.85, length / 2 + 0.01);
    group.add(windshield);

    const leftLight = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.08), this.mats.trainLight);
    leftLight.position.set(-0.62, 0.72, length / 2 + 0.01);
    group.add(leftLight);

    const rightLight = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.08), this.mats.trainLight);
    rightLight.position.set(0.62, 0.72, length / 2 + 0.01);
    group.add(rightLight);

    const sideWindows = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.65, length - 2.2), this.mats.trainGlass);
    sideWindows.position.set(0, 1.8, 0);
    group.add(sideWindows);

    this.scene.add(group);

    return {
      type: OBSTACLE_TYPES.TRAIN,
      mesh: group,
      bodyMesh: body,
      halfWidth: 0.96,
      minY: 0,
      maxY: height,
      halfLength: length / 2,
      roofY: height,
      box: new THREE.Box3(),
    };
  }

  _createRamp() {
    const group = new THREE.Group();
    const width = 1.95;
    const height = 2.85;
    const length = 4.2;

    const shape = new THREE.Shape();
    shape.moveTo(-length / 2, 0);
    shape.lineTo(length / 2, 0);
    shape.lineTo(-length / 2, height);
    shape.closePath();

    const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
      depth: width,
      bevelEnabled: false,
    });
    extrudeGeo.translate(0, 0, -width / 2);
    extrudeGeo.rotateY(-Math.PI / 2);

    const mesh = new THREE.Mesh(extrudeGeo, this.mats.rampDeck);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    this.scene.add(group);

    return {
      type: OBSTACLE_TYPES.RAMP_TRAIN,
      mesh: group,
      halfWidth: 0.94,
      minY: 0,
      maxY: height,
      halfLength: length / 2,
      roofY: height,
      box: new THREE.Box3(),
    };
  }

  _createCoin() {
    const mesh = new THREE.Mesh(this.geos.coin, this.mats.coin);
    mesh.castShadow = true;
    this.scene.add(mesh);

    return {
      mesh,
      box: new THREE.Box3(),
    };
  }

  _createPowerup() {
    const group = new THREE.Group();

    // Shield visual
    const shieldGroup = new THREE.Group();
    const shieldCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), this.mats.shieldOrb);
    const shieldRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.05, 8, 20), this.mats.shieldOrb);
    shieldGroup.add(shieldCore, shieldRing);

    // Magnet visual
    const magnetGroup = new THREE.Group();
    const magnetU = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.11, 10, 18, Math.PI),
      this.mats.magnetOrb
    );
    magnetU.rotation.z = Math.PI;
    const tipL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.22), this.mats.barrierWhite);
    tipL.position.set(-0.36, 0.08, 0);
    const tipR = tipL.clone();
    tipR.position.set(0.36, 0.08, 0);
    magnetGroup.add(magnetU, tipL, tipR);

    // Boost visual
    const boostGroup = new THREE.Group();
    const boostCrystal = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.76, 6), this.mats.boostOrb);
    const boostRing = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.05, 8, 20), this.mats.boostOrb);
    boostRing.rotation.x = Math.PI / 2;
    boostGroup.add(boostCrystal, boostRing);

    // Spring pad visual (sits flat on the track)
    const springGroup = new THREE.Group();
    const springBase = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.16, 1.45), this.mats.pillar);
    springBase.position.y = 0.08;
    const springTop = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.14, 1.2), this.mats.springPad);
    springTop.position.y = 0.24;
    const springArrow = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.38, 4), this.mats.overheadAccent);
    springArrow.position.y = 0.56;
    springGroup.add(springBase, springTop, springArrow);

    group.add(shieldGroup, magnetGroup, boostGroup, springGroup);
    this.scene.add(group);

    return {
      type: POWERUP_TYPES.SHIELD,
      mesh: group,
      variants: {
        [POWERUP_TYPES.SHIELD]: shieldGroup,
        [POWERUP_TYPES.MAGNET]: magnetGroup,
        [POWERUP_TYPES.BOOST]: boostGroup,
        [POWERUP_TYPES.SPRING]: springGroup,
      },
      box: new THREE.Box3(),
      baseY: 0.95,
    };
  }

  reset(populateObstacles = true) {
    this.segmentPool.releaseAll();
    this.lowBarrierPool.releaseAll();
    this.highBarrierPool.releaseAll();
    this.trainPool.releaseAll();
    this.rampPool.releaseAll();
    this.coinPool.releaseAll();
    this.powerupPool.releaseAll();

    const segLen = WORLD_CONFIG.segmentLength;
    for (let i = 0; i < WORLD_CONFIG.segmentCount; i++) {
      const seg = this.segmentPool.acquire();
      seg.mesh.position.set(0, 0, segLen - i * segLen);
    }

    this.nextPatternDist = 20;
    if (populateObstacles) {
      this._spawnPatternAt(-75);
      this._spawnPatternAt(-120);
      this._spawnPatternAt(-165);
    }
  }

  updateTrackOnly(deltaTime, worldSpeed) {
    this.pathAnimTime += deltaTime;
    const moveZ = worldSpeed * deltaTime;
    const segLen = WORLD_CONFIG.segmentLength;
    const totalTrackLength = WORLD_CONFIG.segmentCount * segLen;

    for (const seg of this.segmentPool.active) {
      seg.mesh.position.z += moveZ;
      if (seg.mesh.position.z > segLen * 1.5) {
        seg.mesh.position.z -= totalTrackLength;
      }

      if (seg.animNodes) {
        for (const node of seg.animNodes) {
          if (node.type === 'pulse') {
            const wave = 0.72 + 0.45 * Math.sin(this.pathAnimTime * 7.5 - node.phase);
            node.mesh.scale.set(wave, 1, 0.8 + 0.35 * wave);
          } else if (node.type === 'spin') {
            node.mesh.rotation.y += 2.6 * deltaTime;
            node.mesh.position.y = node.baseY + Math.sin(this.pathAnimTime * 4 + node.phase) * 0.08;
          }
        }
      }
    }

    // Animate fast air/speed streaks along the path sides
    const streakMove = moveZ * 1.55;
    for (const streak of this.speedStreaks) {
      streak.position.z += streakMove;
      if (streak.position.z > WORLD_CONFIG.despawnZ) {
        streak.position.z -= 166;
      }
    }
  }

  update(deltaTime, worldSpeed, playerPos = null, magnetActive = false) {
    this.updateTrackOnly(deltaTime, worldSpeed);
    const moveZ = worldSpeed * deltaTime;

    this._updateObstaclePool(this.lowBarrierPool, moveZ);
    this._updateObstaclePool(this.highBarrierPool, moveZ);
    this._updateObstaclePool(this.trainPool, moveZ);
    this._updateObstaclePool(this.rampPool, moveZ);

    // Update power-ups
    const pulseTime = performance.now() * 0.004;
    for (let i = this.powerupPool.active.length - 1; i >= 0; i--) {
      const item = this.powerupPool.active[i];
      item.mesh.position.z += moveZ;

      if (item.type === POWERUP_TYPES.SPRING) {
        item.mesh.position.y = 0;
        const p = item.mesh.position;
        item.box.min.set(p.x - 0.72, 0, p.z - 0.72);
        item.box.max.set(p.x + 0.72, 0.75, p.z + 0.72);
      } else {
        item.mesh.rotation.y += 2.6 * deltaTime;
        item.mesh.position.y = item.baseY + Math.sin(pulseTime + i) * 0.14;
        const p = item.mesh.position;
        item.box.min.set(p.x - 0.55, p.y - 0.55, p.z - 0.55);
        item.box.max.set(p.x + 0.55, p.y + 0.55, p.z + 0.55);
      }

      if (item.mesh.position.z > WORLD_CONFIG.despawnZ) {
        this.powerupPool.releaseAt(i);
      }
    }

    // Update coins (with optional magnet attraction!)
    for (let i = this.coinPool.active.length - 1; i >= 0; i--) {
      const coin = this.coinPool.active[i];
      coin.mesh.position.z += moveZ;
      coin.mesh.rotation.y += 3.8 * deltaTime;

      const p = coin.mesh.position;
      if (magnetActive && playerPos && p.z > -22 && p.z < 3) {
        const pull = 1 - Math.exp(-14 * deltaTime);
        p.x += (playerPos.x - p.x) * pull;
        p.y += (playerPos.y + 0.9 - p.y) * pull;
        p.z += (playerPos.z - p.z) * pull * 0.6;
      }

      coin.box.min.set(p.x - 0.44, p.y - 0.44, p.z - 0.44);
      coin.box.max.set(p.x + 0.44, p.y + 0.44, p.z + 0.44);

      if (p.z > WORLD_CONFIG.despawnZ) {
        this.coinPool.releaseAt(i);
      }
    }

    // Spawn new obstacle & coin patterns on schedule
    this.nextPatternDist -= moveZ;
    if (this.nextPatternDist <= 0) {
      this._spawnPatternAt(WORLD_CONFIG.spawnZ);
      const speedDelta = Math.max(0, worldSpeed - this.difficulty.baseSpeed);
      this.nextPatternDist =
        this.difficulty.patternGapBase + speedDelta * this.difficulty.patternGapSpeedFactor;
    }
  }

  _updateObstaclePool(pool, moveZ) {
    for (let i = pool.active.length - 1; i >= 0; i--) {
      const obs = pool.active[i];
      obs.mesh.position.z += moveZ;

      const p = obs.mesh.position;
      obs.box.min.set(p.x - obs.halfWidth, obs.minY, p.z - obs.halfLength);
      obs.box.max.set(p.x + obs.halfWidth, obs.maxY, p.z + obs.halfLength);

      if (p.z - obs.halfLength > WORLD_CONFIG.despawnZ) {
        pool.releaseAt(i);
      }
    }
  }

  _spawnObstacle(pool, laneIndex, z) {
    const obs = pool.acquire();
    obs.mesh.position.set(LANES[laneIndex], 0, z);
    if (obs.bodyMesh) {
      obs.bodyMesh.material =
        this.mats.trainBodies[Math.floor(Math.random() * this.mats.trainBodies.length)];
    }
    const p = obs.mesh.position;
    obs.box.min.set(p.x - obs.halfWidth, obs.minY, p.z - obs.halfLength);
    obs.box.max.set(p.x + obs.halfWidth, obs.maxY, p.z + obs.halfLength);
    return obs;
  }

  _spawnPowerup(type, laneIndex, z, y = 0.95) {
    const item = this.powerupPool.acquire();
    item.type = type;
    item.baseY = y;
    item.mesh.position.set(LANES[laneIndex], type === POWERUP_TYPES.SPRING ? 0 : y, z);
    item.mesh.rotation.y = 0;

    for (const [k, grp] of Object.entries(item.variants)) {
      grp.visible = k === type;
    }

    const p = item.mesh.position;
    if (type === POWERUP_TYPES.SPRING) {
      item.box.min.set(p.x - 0.72, 0, p.z - 0.72);
      item.box.max.set(p.x + 0.72, 0.75, p.z + 0.72);
    } else {
      item.box.min.set(p.x - 0.55, p.y - 0.55, p.z - 0.55);
      item.box.max.set(p.x + 0.55, p.y + 0.55, p.z + 0.55);
    }
    return item;
  }

  _spawnCoinLine(laneIndex, startZ, count, spacing = 2.4, y = 0.75) {
    for (let i = 0; i < count; i++) {
      const coin = this.coinPool.acquire();
      coin.mesh.position.set(LANES[laneIndex], y, startZ - i * spacing);
      coin.mesh.rotation.y = i * 0.4;
      const p = coin.mesh.position;
      coin.box.min.set(p.x - 0.44, p.y - 0.44, p.z - 0.44);
      coin.box.max.set(p.x + 0.44, p.y + 0.44, p.z + 0.44);
    }
  }

  _spawnCoinArc(laneIndex, centerZ, peakY = 2.35) {
    const offsets = [-3.2, -1.6, 0, 1.6, 3.2];
    for (const dz of offsets) {
      const t = dz / 3.2;
      const y = 0.8 + (1 - t * t) * (peakY - 0.8);
      const coin = this.coinPool.acquire();
      coin.mesh.position.set(LANES[laneIndex], y, centerZ + dz);
      coin.mesh.rotation.y = dz * 0.3;
      const p = coin.mesh.position;
      coin.box.min.set(p.x - 0.44, p.y - 0.44, p.z - 0.44);
      coin.box.max.set(p.x + 0.44, p.y + 0.44, p.z + 0.44);
    }
  }

  _maybeSpawnPowerup(laneIndex, z) {
    if (Math.random() > this.difficulty.powerupChance) return false;
    const roll = Math.random();
    if (roll < 0.36) {
      this._spawnPowerup(POWERUP_TYPES.SHIELD, laneIndex, z, 1.0);
    } else if (roll < 0.70) {
      this._spawnPowerup(POWERUP_TYPES.MAGNET, laneIndex, z, 1.0);
    } else {
      this._spawnPowerup(POWERUP_TYPES.BOOST, laneIndex, z, 1.0);
    }
    return true;
  }

  _spawnPatternAt(z) {
    const lanes = [0, 1, 2];
    for (let i = lanes.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [lanes[i], lanes[j]] = [lanes[j], lanes[i]];
    }

    const patternRoll = Math.random();

    if (this.difficulty.id === 'easy') {
      // Easy: generous open paths, simple barriers, single trains, and springs
      if (patternRoll < 0.35) {
        this._spawnObstacle(this.lowBarrierPool, lanes[0], z);
        this._spawnCoinArc(lanes[0], z, 2.2);
        this._spawnCoinLine(lanes[1], z + 3, 5, 2.5, 0.75);
        if (!this._maybeSpawnPowerup(lanes[2], z)) {
          this._spawnCoinLine(lanes[2], z + 2, 4, 2.5, 0.75);
        }
      } else if (patternRoll < 0.65) {
        this._spawnObstacle(this.highBarrierPool, lanes[0], z);
        this._spawnCoinLine(lanes[0], z + 2.4, 3, 2.4, 0.55);
        this._spawnCoinLine(lanes[1], z + 4, 5, 2.4, 0.75);
        this._maybeSpawnPowerup(lanes[2], z);
      } else if (patternRoll < 0.85) {
        this._spawnObstacle(this.trainPool, lanes[0], z - 4);
        this._spawnCoinLine(lanes[1], z + 4, 5, 2.5, 0.75);
        this._spawnObstacle(this.lowBarrierPool, lanes[2], z);
      } else {
        // Spring jump over a barrier onto high coins!
        this._spawnPowerup(POWERUP_TYPES.SPRING, lanes[0], z + 5.5);
        this._spawnObstacle(this.lowBarrierPool, lanes[0], z);
        this._spawnCoinArc(lanes[0], z - 1.5, 4.1);
        this._spawnCoinLine(lanes[1], z + 3, 4, 2.4, 0.75);
      }
      return;
    }

    // Intermediate & Expert patterns
    if (patternRoll < 0.24) {
      this._spawnObstacle(this.lowBarrierPool, lanes[0], z);
      this._spawnCoinArc(lanes[0], z, 2.2);
      this._spawnObstacle(this.highBarrierPool, lanes[1], z);
      this._spawnCoinLine(lanes[1], z + 2.4, 3, 2.4, 0.55);
      if (!this._maybeSpawnPowerup(lanes[2], z)) {
        this._spawnCoinLine(lanes[2], z + 4, 5, 2.4, 0.75);
      }
    } else if (patternRoll < 0.48) {
      this._spawnObstacle(this.trainPool, lanes[0], z - 4);
      if (Math.random() < 0.5) {
        this._spawnObstacle(this.lowBarrierPool, lanes[1], z);
        this._spawnCoinArc(lanes[1], z, 2.2);
      } else {
        this._spawnObstacle(this.highBarrierPool, lanes[1], z);
      }
      if (this.difficulty.expertCombos) {
        this._spawnObstacle(this.lowBarrierPool, lanes[2], z - 6);
      }
      this._spawnCoinLine(lanes[2], z + 4, 5, 2.4, 0.75);
    } else if (patternRoll < 0.72) {
      // Double trains + guaranteed open lane
      this._spawnObstacle(this.trainPool, lanes[0], z - 4);
      this._spawnObstacle(this.trainPool, lanes[1], z - 4);
      this._spawnCoinLine(lanes[2], z + 4, 6, 2.4, 0.75);
      this._maybeSpawnPowerup(lanes[2], z - 12);
    } else if (patternRoll < 0.88) {
      // Ramp onto train roof
      const train = this._spawnObstacle(this.trainPool, lanes[0], z - 4);
      const rampZ = train.mesh.position.z + train.halfLength + 2.1;
      this._spawnObstacle(this.rampPool, lanes[0], rampZ);

      for (let i = 0; i < 3; i++) {
        const coin = this.coinPool.acquire();
        const cz = rampZ + 1.3 - i * 1.3;
        const cy = 1.0 + i * 0.9;
        coin.mesh.position.set(LANES[lanes[0]], cy, cz);
      }
      this._spawnCoinLine(lanes[0], train.mesh.position.z + 5.0, 5, 2.4, 3.55);

      this._spawnObstacle(this.trainPool, lanes[1], z - 4);
      if (this.difficulty.expertCombos) {
        this._spawnObstacle(this.highBarrierPool, lanes[2], z);
      } else {
        this._spawnCoinLine(lanes[2], z + 3, 4, 2.5, 0.75);
      }
    } else {
      // Spring pad over train!
      this._spawnPowerup(POWERUP_TYPES.SPRING, lanes[0], z + 6.0);
      this._spawnObstacle(this.trainPool, lanes[0], z - 4);
      this._spawnCoinLine(lanes[0], z + 1.5, 5, 2.4, 3.85);
      this._spawnObstacle(this.highBarrierPool, lanes[1], z);
      this._spawnCoinLine(lanes[2], z + 3, 5, 2.4, 0.75);
    }
  }

  getActiveObstaclePools() {
    return [this.lowBarrierPool, this.highBarrierPool, this.trainPool, this.rampPool];
  }
}
