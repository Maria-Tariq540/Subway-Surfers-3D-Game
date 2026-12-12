import * as THREE from 'three';
import {
  DEFAULT_LANE_INDEX,
  LANES,
  PLAYER_CONFIG,
  POWERUP_DURATIONS,
  ROBOT_COLORS,
} from './constants.js';
import { drawRobotFaceScreen } from './faceRenderer.js';

export class Player {
  constructor(scene, sfx, robotConfig) {
    this.scene = scene;
    this.sfx = sfx;
    this.robotConfig = { ...robotConfig };

    this.laneIndex = DEFAULT_LANE_INDEX;
    this.position = new THREE.Vector3(LANES[this.laneIndex], 0, 0);
    this.velocityY = 0;
    this.groundY = 0;
    this.isGrounded = true;
    this.isRolling = false;
    this.rollTimer = 0;
    this.fastFalling = false;
    this.jumpScale = 1.0;

    // Power-up states
    this.hasShield = false;
    this.magnetTimer = 0;
    this.boostTimer = 0;
    this.invincibleTimer = 0;

    // Face reaction state
    this.activeReaction = null;
    this.reactionTimer = 0;
    this._lastDrawnSignature = '';

    this.runCycle = 0;
    this.tiltAngle = 0;
    this.showcaseSpin = 0;

    // Input buffer for responsive rapid keypresses
    this.bufferedJumpTimer = 0;
    this.bufferedRollTimer = 0;

    this.box = new THREE.Box3();
    this.group = new THREE.Group();
    this.visual = new THREE.Group();
    this.group.add(this.visual);

    this._initFaceTexture();
    this._buildCharacter();
    this._buildPowerupAuras();
    this._buildShadow();
    this.scene.add(this.group);

    this.setRobotConfig(this.robotConfig);
    this.reset();
  }

  _initFaceTexture() {
    this.faceCanvas = document.createElement('canvas');
    this.faceCanvas.width = 128;
    this.faceCanvas.height = 128;
    this.faceCtx = this.faceCanvas.getContext('2d');
    this.faceTexture = new THREE.CanvasTexture(this.faceCanvas);
    this.faceTexture.colorSpace = THREE.SRGBColorSpace;
  }

  _buildCharacter() {
    this.accentMat = new THREE.MeshStandardMaterial({ color: 0x00b4d8, roughness: 0.45 });
    const shellMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 });
    const jointMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
    const packMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 });
    this.faceScreenMat = new THREE.MeshBasicMaterial({ map: this.faceTexture });

    // Torso (sleek robot chassis)
    this.torso = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.66, 0.36), shellMat);
    this.torso.position.y = 1.02;
    this.torso.castShadow = true;
    this.visual.add(this.torso);

    const chestCore = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.38), this.accentMat);
    chestCore.position.y = 1.06;
    this.visual.add(chestCore);

    // Jet/battery pack on back (+Z)
    const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.44, 0.2), packMat);
    backpack.position.set(0, 1.04, 0.25);
    backpack.castShadow = true;
    this.visual.add(backpack);

    const packCore = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.26, 0.22), this.accentMat);
    packCore.position.set(0, 1.04, 0.26);
    this.visual.add(packCore);

    // Head container + 4 distinct head shapes
    this.head = new THREE.Group();
    this.head.position.set(0, 1.56, 0);
    this.visual.add(this.head);

    this.headVariants = {};

    // 1) Boxy head
    const boxy = new THREE.Group();
    const boxyShell = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.44), shellMat);
    boxyShell.castShadow = true;
    const boxyScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.3), this.faceScreenMat);
    boxyScreen.position.set(0, 0, -0.225);
    boxyScreen.rotation.y = Math.PI;
    const boxyRearStrip = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.04), this.accentMat);
    boxyRearStrip.position.set(0, 0.03, 0.225);
    const antStem = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.04), jointMat);
    antStem.position.set(0, 0.28, 0);
    const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 10), this.accentMat);
    antTip.position.set(0, 0.37, 0);
    const earL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 12), this.accentMat);
    earL.rotation.z = Math.PI / 2;
    earL.position.set(-0.25, 0, 0);
    const earR = earL.clone();
    earR.position.set(0.25, 0, 0);
    boxy.add(boxyShell, boxyScreen, boxyRearStrip, antStem, antTip, earL, earR);
    this.headVariants.boxy = boxy;
    this.head.add(boxy);

    // 2) Round head
    const round = new THREE.Group();
    const roundShell = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 16), shellMat);
    roundShell.castShadow = true;
    const roundBezel = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.3, 0.12), jointMat);
    roundBezel.position.set(0, 0, -0.2);
    const roundScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.33, 0.25), this.faceScreenMat);
    roundScreen.position.set(0, 0, -0.265);
    roundScreen.rotation.y = Math.PI;
    const ringEarL = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 8, 16), this.accentMat);
    ringEarL.rotation.y = Math.PI / 2;
    ringEarL.position.set(-0.25, 0, 0);
    const ringEarR = ringEarL.clone();
    ringEarR.position.set(0.25, 0, 0);
    const roundRear = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 0.05), this.accentMat);
    roundRear.position.set(0, 0.02, 0.25);
    round.add(roundShell, roundBezel, roundScreen, ringEarL, ringEarR, roundRear);
    this.headVariants.round = round;
    this.head.add(round);

    // 3) Visor head
    const visor = new THREE.Group();
    const visorShell = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.36, 0.48), shellMat);
    visorShell.castShadow = true;
    const visorScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.24), this.faceScreenMat);
    visorScreen.position.set(0, 0, -0.245);
    visorScreen.rotation.y = Math.PI;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.38), this.accentMat);
    fin.position.set(0, 0.23, 0.02);
    const visorBand = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.44), this.accentMat);
    visorBand.position.set(0, 0.02, 0.03);
    visor.add(visorShell, visorScreen, fin, visorBand);
    this.headVariants.visor = visor;
    this.head.add(visor);

    // 4) Mecha head
    const mecha = new THREE.Group();
    const mechaShell = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), shellMat);
    mechaShell.scale.set(1.05, 0.92, 1.0);
    mechaShell.castShadow = true;
    const mechaFaceBox = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, 0.14), jointMat);
    mechaFaceBox.position.set(0, -0.01, -0.18);
    const mechaScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.24), this.faceScreenMat);
    mechaScreen.position.set(0, -0.01, -0.255);
    mechaScreen.rotation.y = Math.PI;
    const crestL = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 4), this.accentMat);
    crestL.position.set(-0.18, 0.26, -0.04);
    crestL.rotation.z = 0.38;
    const crestR = crestL.clone();
    crestR.position.set(0.18, 0.26, -0.04);
    crestR.rotation.z = -0.38;
    const mechaRear = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.06), this.accentMat);
    mechaRear.position.set(0, 0.03, 0.25);
    mecha.add(mechaShell, mechaFaceBox, mechaScreen, crestL, crestR, mechaRear);
    this.headVariants.mecha = mecha;
    this.head.add(mecha);

    // Arms
    this.leftArmPivot = new THREE.Group();
    this.leftArmPivot.position.set(-0.39, 1.28, 0);
    const leftArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.54, 0.17), shellMat);
    leftArmMesh.position.y = -0.24;
    leftArmMesh.castShadow = true;
    const leftBand = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.12, 0.19), this.accentMat);
    leftBand.position.y = -0.36;
    this.leftArmPivot.add(leftArmMesh, leftBand);
    this.visual.add(this.leftArmPivot);

    this.rightArmPivot = new THREE.Group();
    this.rightArmPivot.position.set(0.39, 1.28, 0);
    const rightArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.54, 0.17), shellMat);
    rightArmMesh.position.y = -0.24;
    rightArmMesh.castShadow = true;
    const rightBand = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.12, 0.19), this.accentMat);
    rightBand.position.y = -0.36;
    this.rightArmPivot.add(rightArmMesh, rightBand);
    this.visual.add(this.rightArmPivot);

    // Legs
    this.leftLegPivot = new THREE.Group();
    this.leftLegPivot.position.set(-0.16, 0.68, 0);
    const leftLegMesh = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.54, 0.21), jointMat);
    leftLegMesh.position.y = -0.27;
    leftLegMesh.castShadow = true;
    const leftShoe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.34), shoeMat);
    leftShoe.position.set(0, -0.61, -0.04);
    leftShoe.castShadow = true;
    this.leftLegPivot.add(leftLegMesh, leftShoe);
    this.visual.add(this.leftLegPivot);

    this.rightLegPivot = new THREE.Group();
    this.rightLegPivot.position.set(0.16, 0.68, 0);
    const rightLegMesh = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.54, 0.21), jointMat);
    rightLegMesh.position.y = -0.27;
    rightLegMesh.castShadow = true;
    const rightShoe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.34), shoeMat);
    rightShoe.position.set(0, -0.61, -0.04);
    rightShoe.castShadow = true;
    this.rightLegPivot.add(rightLegMesh, rightShoe);
    this.visual.add(this.rightLegPivot);
  }

  _buildPowerupAuras() {
    this.shieldMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1.12, 20, 16),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.26,
        wireframe: false,
        depthWrite: false,
      })
    );
    this.shieldMesh.position.y = 1.05;
    this.shieldMesh.visible = false;
    this.group.add(this.shieldMesh);

    this.magnetRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.75, 0.05, 8, 24),
      new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        transparent: true,
        opacity: 0.78,
      })
    );
    this.magnetRing.rotation.x = Math.PI / 2;
    this.magnetRing.position.y = 0.95;
    this.magnetRing.visible = false;
    this.group.add(this.magnetRing);

    this.boostAura = new THREE.Mesh(
      new THREE.ConeGeometry(0.85, 1.9, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        transparent: true,
        opacity: 0.25,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.boostAura.rotation.x = -Math.PI / 2;
    this.boostAura.position.set(0, 1.0, 0.5);
    this.boostAura.visible = false;
    this.group.add(this.boostAura);
  }

  _buildShadow() {
    const geo = new THREE.CircleGeometry(0.55, 16);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x090d16,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    });
    this.shadowMesh = new THREE.Mesh(geo, mat);
    this.scene.add(this.shadowMesh);
  }

  setRobotConfig(config) {
    this.robotConfig = { ...config };

    // Update accent color
    const foundColor = ROBOT_COLORS.find((c) => c.id === config.colorId) || ROBOT_COLORS[0];
    this.accentMat.color.setHex(foundColor.num);

    // Toggle active head shape
    for (const [shapeId, group] of Object.entries(this.headVariants)) {
      group.visible = shapeId === (config.headShape || 'boxy');
    }

    this._redrawFace(true);
  }

  triggerReaction(reaction, duration = 0.9) {
    this.activeReaction = reaction;
    this.reactionTimer = duration;
    this._redrawFace();
  }

  _redrawFace(force = false) {
    const signature = `${this.robotConfig.expression}|${this.robotConfig.colorId}|${this.activeReaction || 'base'}`;
    if (!force && signature === this._lastDrawnSignature) return;
    this._lastDrawnSignature = signature;
    drawRobotFaceScreen(this.faceCtx, 128, this.robotConfig, this.activeReaction);
    this.faceTexture.needsUpdate = true;
  }

  setDifficultyJumpScale(scale) {
    this.jumpScale = scale;
  }

  reset() {
    this.laneIndex = DEFAULT_LANE_INDEX;
    this.position.set(LANES[this.laneIndex], 0, 0);
    this.velocityY = 0;
    this.groundY = 0;
    this.isGrounded = true;
    this.isRolling = false;
    this.rollTimer = 0;
    this.fastFalling = false;
    this.runCycle = 0;
    this.tiltAngle = 0;
    this.bufferedJumpTimer = 0;
    this.bufferedRollTimer = 0;

    this.hasShield = false;
    this.magnetTimer = 0;
    this.boostTimer = 0;
    this.invincibleTimer = 0;
    this.activeReaction = null;
    this.reactionTimer = 0;

    this.shieldMesh.visible = false;
    this.magnetRing.visible = false;
    this.boostAura.visible = false;
    this.visual.visible = true;

    this.group.position.copy(this.position);
    this.group.rotation.y = 0;
    this.visual.scale.set(1, 1, 1);
    this.visual.rotation.set(0, 0, 0);
    this.visual.position.set(0, 0, 0);
    this._redrawFace(true);
    this.updateHitbox();
  }

  grantShield() {
    this.hasShield = true;
    this.shieldMesh.visible = true;
    this.triggerReaction('powerup', 1.0);
  }

  consumeShield() {
    if (!this.hasShield) return false;
    this.hasShield = false;
    this.shieldMesh.visible = false;
    this.invincibleTimer = POWERUP_DURATIONS.invincibleGrace;
    this.triggerReaction('close_call', 1.1);
    this.sfx.playShieldBreak();
    return true;
  }

  grantMagnet() {
    this.magnetTimer = POWERUP_DURATIONS.magnet;
    this.magnetRing.visible = true;
    this.triggerReaction('powerup', 1.0);
  }

  grantBoost() {
    this.boostTimer = POWERUP_DURATIONS.boost;
    this.invincibleTimer = Math.max(this.invincibleTimer, POWERUP_DURATIONS.boost);
    this.boostAura.visible = true;
    this.triggerReaction('powerup', 1.1);
  }

  triggerSpring() {
    this.isRolling = false;
    this.rollTimer = 0;
    this.fastFalling = false;
    this.isGrounded = false;
    this.velocityY = PLAYER_CONFIG.springJumpVelocity * this.jumpScale;
    this.triggerReaction('powerup', 0.9);
    this.sfx.playSpring();
  }

  moveLeft() {
    if (this.laneIndex > 0) {
      this.laneIndex -= 1;
      this.sfx.playLaneSwitch();
    }
  }

  moveRight() {
    if (this.laneIndex < LANES.length - 1) {
      this.laneIndex += 1;
      this.sfx.playLaneSwitch();
    }
  }

  requestJump() {
    this.bufferedJumpTimer = PLAYER_CONFIG.inputBufferTime;
  }

  requestRoll() {
    if (!this.isGrounded) {
      this.fastFalling = true;
    }
    this.bufferedRollTimer = PLAYER_CONFIG.inputBufferTime;
  }

  _executeJump() {
    this.isRolling = false;
    this.rollTimer = 0;
    this.fastFalling = false;
    this.isGrounded = false;
    this.velocityY = PLAYER_CONFIG.jumpVelocity * this.jumpScale;
    this.bufferedJumpTimer = 0;
    this.sfx.playJump();
  }

  _executeRoll() {
    this.isRolling = true;
    this.rollTimer = PLAYER_CONFIG.rollDuration;
    this.fastFalling = false;
    this.bufferedRollTimer = 0;
    this.sfx.playRoll();
  }

  setGroundHeight(y) {
    this.groundY = y;
  }

  updateShowcase(deltaTime, turntable = false) {
    // Showcase pose on Menu / Customizer / Results so player faces camera cleanly
    this.position.set(0, 0, 0);
    this.group.position.set(0, 0, 0);
    this.showcaseSpin += deltaTime * 0.9;
    this.group.rotation.y = turntable ? Math.PI + Math.sin(this.showcaseSpin) * 0.45 : Math.PI;
    this.visual.scale.set(1, 1, 1);
    this.visual.rotation.set(0, 0, 0);
    this.visual.position.y = Math.sin(this.showcaseSpin * 2.2) * 0.04;
    this.visual.visible = true;

    this.leftArmPivot.rotation.x = Math.sin(this.showcaseSpin * 2) * 0.14;
    this.rightArmPivot.rotation.x = -Math.sin(this.showcaseSpin * 2) * 0.14;
    this.leftLegPivot.rotation.x = 0;
    this.rightLegPivot.rotation.x = 0;
    this.shadowMesh.position.set(0, 0.02, 0);
    this.shadowMesh.scale.setScalar(1);

    if (this.reactionTimer > 0) {
      this.reactionTimer -= deltaTime;
      if (this.reactionTimer <= 0 && this.activeReaction !== 'wipeout' && this.activeReaction !== 'clear') {
        this.activeReaction = null;
        this._redrawFace();
      }
    }
  }

  update(deltaTime, forwardSpeed) {
    this.group.rotation.y = 0;

    // Power-up timers
    if (this.magnetTimer > 0) {
      this.magnetTimer = Math.max(0, this.magnetTimer - deltaTime);
      this.magnetRing.rotation.z += deltaTime * 5;
      this.magnetRing.visible = this.magnetTimer > 0;
    }

    if (this.boostTimer > 0) {
      this.boostTimer = Math.max(0, this.boostTimer - deltaTime);
      this.boostAura.scale.setScalar(1 + Math.sin(performance.now() * 0.02) * 0.12);
      this.boostAura.visible = this.boostTimer > 0;
    }

    if (this.invincibleTimer > 0) {
      this.invincibleTimer = Math.max(0, this.invincibleTimer - deltaTime);
      this.visual.visible = this.boostTimer > 0 || Math.floor(this.invincibleTimer * 18) % 2 === 0;
    } else {
      this.visual.visible = true;
    }

    if (this.hasShield) {
      this.shieldMesh.rotation.y += deltaTime * 1.4;
      const pulse = 1 + Math.sin(performance.now() * 0.008) * 0.04;
      this.shieldMesh.scale.setScalar(pulse);
    }

    // Face reaction timer
    if (this.reactionTimer > 0) {
      this.reactionTimer -= deltaTime;
      if (this.reactionTimer <= 0) {
        this.activeReaction = null;
        this._redrawFace();
      }
    }

    // Tick input buffers
    if (this.bufferedJumpTimer > 0) {
      this.bufferedJumpTimer -= deltaTime;
    }
    if (this.bufferedRollTimer > 0) {
      this.bufferedRollTimer -= deltaTime;
    }

    // Consume buffered actions when eligible
    if (this.bufferedJumpTimer > 0 && this.isGrounded) {
      this._executeJump();
    } else if (this.bufferedRollTimer > 0 && this.isGrounded && !this.isRolling) {
      this._executeRoll();
    }

    // Horizontal lane lerp
    const targetX = LANES[this.laneIndex];
    const diffX = targetX - this.position.x;
    const lerpAlpha = 1 - Math.exp(-PLAYER_CONFIG.laneLerpSpeed * deltaTime);
    this.position.x += diffX * lerpAlpha;

    // Vertical gravity & ground clamping
    if (!this.isGrounded || this.position.y > this.groundY) {
      const gravity = this.fastFalling ? PLAYER_CONFIG.fastFallGravity : PLAYER_CONFIG.gravity;
      this.velocityY += gravity * deltaTime;
      this.position.y += this.velocityY * deltaTime;

      if (this.position.y <= this.groundY) {
        this.position.y = this.groundY;
        this.velocityY = 0;
        this.isGrounded = true;
        this.fastFalling = false;

        if (this.bufferedJumpTimer > 0) {
          this._executeJump();
        } else if (this.bufferedRollTimer > 0) {
          this._executeRoll();
        }
      } else {
        this.isGrounded = false;
      }
    } else {
      this.position.y = this.groundY;
    }

    // Roll timer
    if (this.isRolling) {
      this.rollTimer -= deltaTime;
      if (this.rollTimer <= 0) {
        this.isRolling = false;
      }
    }

    this._animate(deltaTime, forwardSpeed, diffX);

    this.group.position.copy(this.position);
    this.updateHitbox();
  }

  _animate(deltaTime, forwardSpeed, diffX) {
    const targetTilt = THREE.MathUtils.clamp(-diffX * 0.18, -0.35, 0.35);
    this.tiltAngle = THREE.MathUtils.lerp(this.tiltAngle, targetTilt, 1 - Math.exp(-18 * deltaTime));

    if (this.isRolling) {
      const rollProgress = 1 - Math.max(0, this.rollTimer / PLAYER_CONFIG.rollDuration);
      this.visual.scale.set(1.08, 0.52, 1.08);
      this.visual.position.y = 0.02;
      this.visual.rotation.set(-rollProgress * Math.PI * 2, 0, this.tiltAngle * 0.5);
    } else {
      this.visual.scale.set(1, 1, 1);
      this.visual.rotation.set(0, 0, this.tiltAngle);

      if (!this.isGrounded) {
        this.visual.position.y = 0;
        this.leftLegPivot.rotation.x = 0.55;
        this.rightLegPivot.rotation.x = -0.45;
        this.leftArmPivot.rotation.x = -0.9;
        this.rightArmPivot.rotation.x = 0.7;
      } else {
        this.runCycle += deltaTime * forwardSpeed * 0.72;
        const swing = Math.sin(this.runCycle);
        this.visual.position.y = Math.abs(Math.cos(this.runCycle)) * 0.06;

        this.leftLegPivot.rotation.x = swing * 0.9;
        this.rightLegPivot.rotation.x = -swing * 0.9;
        this.leftArmPivot.rotation.x = -swing * 0.85;
        this.rightArmPivot.rotation.x = swing * 0.85;
      }
    }

    const heightAboveGround = Math.max(0, this.position.y - this.groundY);
    const shadowScale = Math.max(0.42, 1 - heightAboveGround * 0.18);
    this.shadowMesh.position.set(this.position.x, this.groundY + 0.02, 0);
    this.shadowMesh.scale.setScalar(shadowScale);
    this.shadowMesh.material.opacity = Math.max(0.12, 0.38 - heightAboveGround * 0.08);
  }

  updateHitbox() {
    const halfW = PLAYER_CONFIG.hitboxHalfWidth;
    const halfD = PLAYER_CONFIG.hitboxHalfDepth;
    const height = this.isRolling ? PLAYER_CONFIG.rollingHeight : PLAYER_CONFIG.standingHeight;

    this.box.min.set(this.position.x - halfW, this.position.y + 0.02, this.position.z - halfD);
    this.box.max.set(this.position.x + halfW, this.position.y + height, this.position.z + halfD);
  }
}
