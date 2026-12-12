import * as THREE from 'three';
import {
  DIFFICULTIES,
  FACE_EXPRESSIONS,
  HEAD_SHAPES,
  OBSTACLE_TYPES,
  POWERUP_TYPES,
  ROBOT_COLORS,
  STORAGE_KEYS,
  ZONES,
} from './constants.js';
import {
  GOAL_TYPES,
  LEVELS,
  computeStars,
  formatGoalText,
  getLevelTarget,
  loadDifficulty,
  loadProgress,
  loadRobotConfig,
  saveDifficulty,
  saveProgress,
  saveRobotConfig,
} from './levels.js';
import { SoundEffects } from './audio.js';
import { drawRobotHeadPortrait } from './faceRenderer.js';
import { Player } from './player.js';
import { World } from './world.js';

const SCREEN_STATE = {
  MENU: 'menu',
  LEVELS: 'levels',
  CUSTOMIZER: 'customizer',
  PLAYING: 'playing',
  PAUSED: 'paused',
  LEVEL_COMPLETE: 'level_complete',
  GAME_OVER: 'gameover',
};

const RUN_MODE = {
  LEVEL: 'level',
  ENDLESS: 'endless',
};

class Game {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.sfx = new SoundEffects();

    this.difficultyId = loadDifficulty();
    this.progress = loadProgress();
    this.robotConfig = loadRobotConfig();
    this.highScore = Number(localStorage.getItem(STORAGE_KEYS.highScore) || 0);

    this.state = SCREEN_STATE.MENU;
    this.runMode = RUN_MODE.LEVEL;
    this.currentLevelIndex = Math.max(0, (this.progress[this.difficultyId]?.unlocked || 1) - 1);

    this.worldSpeed = DIFFICULTIES[this.difficultyId].baseSpeed;
    this.distance = 0;
    this.coins = 0;
    this.bonusScore = 0;
    this.score = 0;
    this.closeCalls = 0;
    this.closeCallCooldown = 0;
    this.shakeTimer = 0;

    this.hudReactionLabel = '';
    this.hudReactionTimer = 0;
    this._lastHudFaceSig = '';

    this._bindDOM();
    this._initScene();

    this.player = new Player(this.scene, this.sfx, this.robotConfig);
    this.world = new World(this.scene);
    this.clock = new THREE.Clock();

    this._buildCustomizerControls();
    this._bindInputs();
    this._applyZoneTheme(0);
    this._refreshAllUI();
    this._animate();
  }

  _bindDOM() {
    this.ui = {
      hud: document.getElementById('hud'),
      hudModeLabel: document.getElementById('hud-mode-label'),
      scoreValue: document.getElementById('score-value'),
      bestValue: document.getElementById('best-value'),
      coinsValue: document.getElementById('coins-value'),
      speedValue: document.getElementById('speed-value'),
      goalPanel: document.getElementById('goal-panel'),
      goalLabel: document.getElementById('goal-label'),
      goalProgressText: document.getElementById('goal-progress-text'),
      goalFill: document.getElementById('goal-fill'),
      hudFacePreview: document.getElementById('hud-face-preview'),
      hudReactionTag: document.getElementById('hud-reaction-tag'),
      chipShield: document.getElementById('chip-shield'),
      chipMagnet: document.getElementById('chip-magnet'),
      magnetTime: document.getElementById('magnet-time'),
      chipBoost: document.getElementById('chip-boost'),
      boostTime: document.getElementById('boost-time'),
      muteBtn: document.getElementById('mute-btn'),
      pauseBtn: document.getElementById('pause-btn'),

      startScreen: document.getElementById('start-screen'),
      menuMuteBtn: document.getElementById('menu-mute-btn'),
      menuRobotPreview: document.getElementById('menu-robot-preview'),
      menuRobotSummary: document.getElementById('menu-robot-summary'),
      startHighScore: document.getElementById('start-high-score'),
      menuDiffBadge: document.getElementById('menu-diff-badge'),
      menuStarsTotal: document.getElementById('menu-stars-total'),
      playCurrentBtn: document.getElementById('play-current-btn'),
      openLevelsBtn: document.getElementById('open-levels-btn'),
      openCustomizerBtn: document.getElementById('open-customizer-btn'),
      openCustomizerInline: document.getElementById('open-customizer-inline'),
      playEndlessBtn: document.getElementById('play-endless-btn'),

      levelsScreen: document.getElementById('levels-screen'),
      levelsBackBtn: document.getElementById('levels-back-btn'),
      levelsStarsCount: document.getElementById('levels-stars-count'),
      diffTabs: Array.from(document.querySelectorAll('.diff-tab')),
      difficultyDesc: document.getElementById('difficulty-desc'),
      levelsGrid: document.getElementById('levels-grid'),

      customizerScreen: document.getElementById('customizer-screen'),
      customizerBackBtn: document.getElementById('customizer-back-btn'),
      customizerSaveBtn: document.getElementById('customizer-save-btn'),
      customizerRobotPreview: document.getElementById('customizer-robot-preview'),
      customizerPreviewLabel: document.getElementById('customizer-preview-label'),
      headShapeOptions: document.getElementById('head-shape-options'),
      expressionOptions: document.getElementById('expression-options'),
      colorOptions: document.getElementById('color-options'),
      reactionBtns: Array.from(document.querySelectorAll('.react-btn')),

      pauseScreen: document.getElementById('pause-screen'),
      pauseSubtitle: document.getElementById('pause-subtitle'),
      resumeBtn: document.getElementById('resume-btn'),
      pauseRestartBtn: document.getElementById('pause-restart-btn'),
      pauseLevelsBtn: document.getElementById('pause-levels-btn'),
      pauseMenuBtn: document.getElementById('pause-menu-btn'),

      resultScreen: document.getElementById('result-screen'),
      resultBadge: document.getElementById('result-badge'),
      resultTitle: document.getElementById('result-title'),
      resultSubtitle: document.getElementById('result-subtitle'),
      resultStars: document.getElementById('result-stars'),
      starSlots: Array.from(document.querySelectorAll('.star-slot')),
      finalScore: document.getElementById('final-score'),
      finalCoins: document.getElementById('final-coins'),
      finalBest: document.getElementById('final-best'),
      nextLevelBtn: document.getElementById('next-level-btn'),
      retryBtn: document.getElementById('retry-btn'),
      resultLevelsBtn: document.getElementById('result-levels-btn'),
      resultMenuBtn: document.getElementById('result-menu-btn'),
    };
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(ZONES[0].fogColor);
    this.scene.fog = new THREE.FogExp2(ZONES[0].fogColor, ZONES[0].fogDensity);

    this.camera = new THREE.PerspectiveCamera(
      58,
      window.innerWidth / window.innerHeight,
      0.1,
      240
    );
    this.camera.position.set(0, 4.4, 7.6);
    this.cameraLookAt = new THREE.Vector3(0, 1.4, -10);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.hemiLight = new THREE.HemisphereLight(ZONES[0].hemiSky, ZONES[0].hemiGround, 0.95);
    this.scene.add(this.hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff7ed, 1.35);
    sunLight.position.set(14, 24, 12);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 70;
    sunLight.shadow.camera.left = -14;
    sunLight.shadow.camera.right = 14;
    sunLight.shadow.camera.top = 18;
    sunLight.shadow.camera.bottom = -18;
    this.scene.add(sunLight);
  }

  _applyZoneTheme(zoneIndex) {
    const zone = ZONES[zoneIndex % ZONES.length];
    this.scene.background.setHex(zone.fogColor);
    this.scene.fog.color.setHex(zone.fogColor);
    this.scene.fog.density = zone.fogDensity;
    this.hemiLight.color.setHex(zone.hemiSky);
    this.hemiLight.groundColor.setHex(zone.hemiGround);
  }

  _buildCustomizerControls() {
    this.ui.headShapeOptions.innerHTML = '';
    for (const shape of HEAD_SHAPES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-chip';
      btn.dataset.shape = shape.id;
      btn.textContent = shape.label;
      btn.addEventListener('click', () => {
        this.sfx.playClick();
        this.robotConfig.headShape = shape.id;
        this._onRobotConfigChanged();
      });
      this.ui.headShapeOptions.appendChild(btn);
    }

    this.ui.expressionOptions.innerHTML = '';
    for (const expr of FACE_EXPRESSIONS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-chip';
      btn.dataset.expr = expr.id;
      btn.textContent = expr.label;
      btn.addEventListener('click', () => {
        this.sfx.playClick();
        this.robotConfig.expression = expr.id;
        this.player.activeReaction = null;
        this.player.reactionTimer = 0;
        this._onRobotConfigChanged();
      });
      this.ui.expressionOptions.appendChild(btn);
    }

    this.ui.colorOptions.innerHTML = '';
    for (const col of ROBOT_COLORS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'swatch-btn';
      btn.dataset.colorId = col.id;
      btn.title = col.label;
      btn.style.backgroundColor = col.hex;
      btn.addEventListener('click', () => {
        this.sfx.playClick();
        this.robotConfig.colorId = col.id;
        this._onRobotConfigChanged();
      });
      this.ui.colorOptions.appendChild(btn);
    }

    for (const btn of this.ui.reactionBtns) {
      btn.addEventListener('click', () => {
        this.sfx.playClick();
        const reaction = btn.dataset.react;
        this.player.triggerReaction(reaction, 1.4);
        drawRobotHeadPortrait(this.ui.customizerRobotPreview, this.robotConfig, reaction);
      });
    }
  }

  _onRobotConfigChanged() {
    saveRobotConfig(this.robotConfig);
    this.player.setRobotConfig(this.robotConfig);
    this._refreshCustomizerUI();
    this._refreshMenuUI();
  }

  _bindInputs() {
    window.addEventListener('resize', () => this._onResize());

    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;

      if (e.code === 'KeyM') {
        this._toggleMute();
        return;
      }

      if (e.code === 'KeyP' || e.code === 'Escape') {
        if (this.state === SCREEN_STATE.PLAYING) {
          this.pauseGame();
        } else if (this.state === SCREEN_STATE.PAUSED) {
          this.resumeGame();
        } else if (this.state === SCREEN_STATE.LEVELS || this.state === SCREEN_STATE.CUSTOMIZER) {
          this.navigateTo(SCREEN_STATE.MENU);
        }
        return;
      }

      if (this.state === SCREEN_STATE.MENU) {
        if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          this.startLevelRun(this._getNextPlayableLevelIndex());
        }
        return;
      }

      if (this.state === SCREEN_STATE.GAME_OVER || this.state === SCREEN_STATE.LEVEL_COMPLETE) {
        if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          if (this.state === SCREEN_STATE.LEVEL_COMPLETE && this.currentLevelIndex < 29) {
            this.startLevelRun(this.currentLevelIndex + 1);
          } else {
            this.retryRun();
          }
        }
        return;
      }

      if (this.state !== SCREEN_STATE.PLAYING) return;

      switch (e.code) {
        case 'ArrowLeft':
        case 'KeyA':
          e.preventDefault();
          this.player.moveLeft();
          break;
        case 'ArrowRight':
        case 'KeyD':
          e.preventDefault();
          this.player.moveRight();
          break;
        case 'ArrowUp':
        case 'KeyW':
        case 'Space':
          e.preventDefault();
          this.player.requestJump();
          break;
        case 'ArrowDown':
        case 'KeyS':
          e.preventDefault();
          this.player.requestRoll();
          break;
      }
    });

    // Touch / Swipe gesture support
    let touchStartX = 0;
    let touchStartY = 0;
    let swipeHandled = false;
    const SWIPE_THRESHOLD = 28;

    this.canvas.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches.length === 0) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
        swipeHandled = false;
      },
      { passive: true }
    );

    this.canvas.addEventListener(
      'touchmove',
      (e) => {
        if (this.state !== SCREEN_STATE.PLAYING || swipeHandled || e.touches.length === 0) return;
        const dx = e.touches[0].clientX - touchStartX;
        const dy = e.touches[0].clientY - touchStartY;

        if (Math.abs(dx) < SWIPE_THRESHOLD && Math.abs(dy) < SWIPE_THRESHOLD) return;

        swipeHandled = true;
        if (Math.abs(dx) > Math.abs(dy)) {
          if (dx > 0) this.player.moveRight();
          else this.player.moveLeft();
        } else {
          if (dy < 0) this.player.requestJump();
          else this.player.requestRoll();
        }
      },
      { passive: true }
    );

    // Navigation & Button Listeners
    this.ui.playCurrentBtn.addEventListener('click', () => {
      this.sfx.playClick();
      this.startLevelRun(this._getNextPlayableLevelIndex());
    });
    this.ui.playEndlessBtn.addEventListener('click', () => {
      this.sfx.playClick();
      this.startEndlessRun();
    });
    this.ui.openLevelsBtn.addEventListener('click', () => {
      this.sfx.playClick();
      this.navigateTo(SCREEN_STATE.LEVELS);
    });
    this.ui.openCustomizerBtn.addEventListener('click', () => {
      this.sfx.playClick();
      this.navigateTo(SCREEN_STATE.CUSTOMIZER);
    });
    this.ui.openCustomizerInline.addEventListener('click', () => {
      this.sfx.playClick();
      this.navigateTo(SCREEN_STATE.CUSTOMIZER);
    });

    this.ui.levelsBackBtn.addEventListener('click', () => {
      this.sfx.playClick();
      this.navigateTo(SCREEN_STATE.MENU);
    });
    for (const tab of this.ui.diffTabs) {
      tab.addEventListener('click', () => {
        this.sfx.playClick();
        this.difficultyId = tab.dataset.diff;
        saveDifficulty(this.difficultyId);
        this._refreshLevelsUI();
        this._refreshMenuUI();
      });
    }

    this.ui.customizerBackBtn.addEventListener('click', () => {
      this.sfx.playClick();
      this.navigateTo(SCREEN_STATE.MENU);
    });
    this.ui.customizerSaveBtn.addEventListener('click', () => {
      this.sfx.playClick();
      saveRobotConfig(this.robotConfig);
      this.navigateTo(SCREEN_STATE.MENU);
    });

    this.ui.pauseBtn.addEventListener('click', () => {
      if (this.state === SCREEN_STATE.PLAYING) this.pauseGame();
      else if (this.state === SCREEN_STATE.PAUSED) this.resumeGame();
    });
    this.ui.resumeBtn.addEventListener('click', () => this.resumeGame());
    this.ui.pauseRestartBtn.addEventListener('click', () => this.retryRun());
    this.ui.pauseLevelsBtn.addEventListener('click', () => {
      this.sfx.playClick();
      this.navigateTo(SCREEN_STATE.LEVELS);
    });
    this.ui.pauseMenuBtn.addEventListener('click', () => {
      this.sfx.playClick();
      this.navigateTo(SCREEN_STATE.MENU);
    });

    this.ui.nextLevelBtn.addEventListener('click', () => {
      this.sfx.playClick();
      if (this.currentLevelIndex < 29) {
        this.startLevelRun(this.currentLevelIndex + 1);
      }
    });
    this.ui.retryBtn.addEventListener('click', () => {
      this.sfx.playClick();
      this.retryRun();
    });
    this.ui.resultLevelsBtn.addEventListener('click', () => {
      this.sfx.playClick();
      this.navigateTo(SCREEN_STATE.LEVELS);
    });
    this.ui.resultMenuBtn.addEventListener('click', () => {
      this.sfx.playClick();
      this.navigateTo(SCREEN_STATE.MENU);
    });

    this.ui.muteBtn.addEventListener('click', () => this._toggleMute());
    this.ui.menuMuteBtn.addEventListener('click', () => this._toggleMute());
  }

  _getNextPlayableLevelIndex() {
    const unlocked = this.progress[this.difficultyId]?.unlocked || 1;
    return Math.max(0, Math.min(29, unlocked - 1));
  }

  _getTotalStarsForDifficulty(diffId = this.difficultyId) {
    const starsMap = this.progress[diffId]?.stars || {};
    return Object.values(starsMap).reduce((sum, s) => sum + Number(s || 0), 0);
  }

  _toggleMute() {
    const muted = this.sfx.toggleMute();
    const icon = muted ? '🔇' : '🔊';
    this.ui.muteBtn.textContent = icon;
    this.ui.menuMuteBtn.textContent = icon;
  }

  _onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  navigateTo(screen) {
    this.state = screen;
    if (screen === SCREEN_STATE.MENU || screen === SCREEN_STATE.CUSTOMIZER) {
      this.player.reset();
      this.world.reset(false);
      this._applyZoneTheme(0);
    }
    this._refreshAllUI();
  }

  startLevelRun(levelIndex) {
    this.runMode = RUN_MODE.LEVEL;
    this.currentLevelIndex = Math.max(0, Math.min(29, levelIndex));
    const level = LEVELS[this.currentLevelIndex];
    const diff = DIFFICULTIES[this.difficultyId];

    this.worldSpeed = diff.baseSpeed + Math.min(6, level.speedBonus * 0.45);
    this._applyZoneTheme(level.zoneIndex);
    this._beginRun();
  }

  startEndlessRun() {
    this.runMode = RUN_MODE.ENDLESS;
    const diff = DIFFICULTIES[this.difficultyId];
    this.worldSpeed = diff.baseSpeed;
    this._applyZoneTheme(0);
    this._beginRun();
  }

  retryRun() {
    if (this.runMode === RUN_MODE.LEVEL) {
      this.startLevelRun(this.currentLevelIndex);
    } else {
      this.startEndlessRun();
    }
  }

  _beginRun() {
    const diff = DIFFICULTIES[this.difficultyId];
    this.distance = 0;
    this.coins = 0;
    this.bonusScore = 0;
    this.score = 0;
    this.closeCalls = 0;
    this.closeCallCooldown = 0;
    this.shakeTimer = 0;
    this.hudReactionLabel = '';
    this.hudReactionTimer = 0;

    this.player.reset();
    this.player.setDifficultyJumpScale(diff.jumpScale);
    this.world.setDifficulty(diff);
    this.world.reset(true);
    this.clock.getDelta();

    this.state = SCREEN_STATE.PLAYING;
    this._refreshAllUI();
    this._updateHUD(true);
  }

  pauseGame() {
    if (this.state !== SCREEN_STATE.PLAYING) return;
    this.state = SCREEN_STATE.PAUSED;
    this.ui.pauseSubtitle.textContent =
      this.runMode === RUN_MODE.LEVEL
        ? `Stage ${LEVELS[this.currentLevelIndex].id} · ${DIFFICULTIES[this.difficultyId].label}`
        : `Endless Run · ${DIFFICULTIES[this.difficultyId].label}`;
    this._syncOverlays();
  }

  resumeGame() {
    if (this.state !== SCREEN_STATE.PAUSED) return;
    this.clock.getDelta();
    this.state = SCREEN_STATE.PLAYING;
    this._syncOverlays();
  }

  _triggerLevelComplete() {
    this.state = SCREEN_STATE.LEVEL_COMPLETE;
    this.player.triggerReaction('clear', 99);
    this.sfx.playLevelComplete();

    const level = LEVELS[this.currentLevelIndex];
    const diffProgress = this.progress[this.difficultyId];

    const starsEarned = computeStars(level, this.difficultyId, {
      score: this.score,
      coins: this.coins,
      hadShieldUnused: this.player.hasShield,
      closeCalls: this.closeCalls,
    });

    const prevStars = diffProgress.stars[level.id] || 0;
    diffProgress.stars[level.id] = Math.max(prevStars, starsEarned);
    diffProgress.bestScores[level.id] = Math.max(diffProgress.bestScores[level.id] || 0, this.score);
    if (level.id >= diffProgress.unlocked && level.id < 30) {
      diffProgress.unlocked = level.id + 1;
    }
    saveProgress(this.progress);

    if (this.score > this.highScore) {
      this.highScore = this.score;
      localStorage.setItem(STORAGE_KEYS.highScore, String(this.highScore));
    }

    this._showResultScreen({
      isVictory: true,
      starsEarned,
      isNewRecord: false,
      subtitle: `${level.name} (${DIFFICULTIES[this.difficultyId].label}) cleared! Goal: ${formatGoalText(level, this.difficultyId)}.`,
    });
  }

  _triggerGameOver() {
    this.state = SCREEN_STATE.GAME_OVER;
    this.shakeTimer = 0.35;
    this.player.triggerReaction('wipeout', 99);
    this.sfx.playCrash();

    const isNewRecord = this.score > this.highScore;
    if (isNewRecord) {
      this.highScore = this.score;
      localStorage.setItem(STORAGE_KEYS.highScore, String(this.highScore));
    }

    const subtitle =
      this.runMode === RUN_MODE.LEVEL
        ? `Stage ${LEVELS[this.currentLevelIndex].id} Goal: ${formatGoalText(LEVELS[this.currentLevelIndex], this.difficultyId)}`
        : `Endless Mode · ${DIFFICULTIES[this.difficultyId].label}`;

    this._showResultScreen({
      isVictory: false,
      starsEarned: 0,
      isNewRecord,
      subtitle,
    });
  }

  _showResultScreen({ isVictory, starsEarned, isNewRecord, subtitle }) {
    this.ui.resultTitle.textContent = isVictory ? 'LEVEL COMPLETE!' : 'WIPEOUT!';
    this.ui.resultTitle.classList.toggle('victory', isVictory);
    this.ui.resultTitle.classList.toggle('danger', !isVictory);

    this.ui.resultBadge.classList.remove('hidden', 'success', 'record');
    if (isVictory) {
      this.ui.resultBadge.textContent = `STAGE ${LEVELS[this.currentLevelIndex].id} CLEARED`;
      this.ui.resultBadge.classList.add('success');
    } else if (isNewRecord) {
      this.ui.resultBadge.textContent = 'NEW HIGH SCORE!';
      this.ui.resultBadge.classList.add('record');
    } else {
      this.ui.resultBadge.classList.add('hidden');
    }

    this.ui.resultSubtitle.textContent = subtitle;
    this.ui.resultStars.classList.toggle('hidden', !isVictory);
    this.ui.starSlots.forEach((slot, idx) => {
      slot.classList.toggle('earned', idx < starsEarned);
    });

    this.ui.finalScore.textContent = this.score.toLocaleString();
    this.ui.finalCoins.textContent = this.coins.toLocaleString();
    this.ui.finalBest.textContent = this.highScore.toLocaleString();

    const showNext = isVictory && this.runMode === RUN_MODE.LEVEL && this.currentLevelIndex < 29;
    this.ui.nextLevelBtn.classList.toggle('hidden', !showNext);
    this.ui.retryBtn.classList.toggle('primary-btn', !showNext);
    this.ui.retryBtn.classList.toggle('secondary-btn', showNext);

    this._refreshAllUI();
  }

  _refreshAllUI() {
    const muteIcon = this.sfx.muted ? '🔇' : '🔊';
    this.ui.muteBtn.textContent = muteIcon;
    this.ui.menuMuteBtn.textContent = muteIcon;

    this._refreshMenuUI();
    this._refreshLevelsUI();
    this._refreshCustomizerUI();
    this._syncOverlays();
  }

  _refreshMenuUI() {
    const shapeLabel =
      HEAD_SHAPES.find((h) => h.id === this.robotConfig.headShape)?.label || 'Boxy';
    const exprLabel =
      FACE_EXPRESSIONS.find((e) => e.id === this.robotConfig.expression)?.label || 'Happy';
    this.ui.menuRobotSummary.textContent = `${shapeLabel} · ${exprLabel}`;
    drawRobotHeadPortrait(this.ui.menuRobotPreview, this.robotConfig);

    this.ui.startHighScore.textContent = this.highScore.toLocaleString();
    this.ui.menuDiffBadge.textContent = DIFFICULTIES[this.difficultyId].label;
    this.ui.menuStarsTotal.textContent = `★ ${this._getTotalStarsForDifficulty()} / 90`;

    const nextLvl = this._getNextPlayableLevelIndex() + 1;
    this.ui.playCurrentBtn.textContent = `PLAY LEVEL ${nextLvl} (${DIFFICULTIES[this.difficultyId].label.toUpperCase()})`;
  }

  _refreshLevelsUI() {
    const diff = DIFFICULTIES[this.difficultyId];
    this.ui.difficultyDesc.textContent = diff.description;
    this.ui.levelsStarsCount.textContent = `${this._getTotalStarsForDifficulty()} / 90`;

    for (const tab of this.ui.diffTabs) {
      tab.classList.toggle('active', tab.dataset.diff === this.difficultyId);
    }

    const diffProg = this.progress[this.difficultyId];
    const grid = this.ui.levelsGrid;
    grid.innerHTML = '';

    LEVELS.forEach((level, idx) => {
      const unlocked = level.id <= diffProg.unlocked;
      const stars = diffProg.stars[level.id] || 0;
      const isNext = level.id === diffProg.unlocked;

      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'level-card';
      if (!unlocked) card.classList.add('locked');
      if (isNext) card.classList.add('current-next');
      card.disabled = !unlocked;

      let starsHtml = '';
      for (let s = 1; s <= 3; s++) {
        starsHtml += s <= stars ? '★' : '<span class="empty">★</span>';
      }

      card.innerHTML = `
        <div class="level-top">
          <span>LVL ${level.id}</span>
          <span class="level-stars">${unlocked ? starsHtml : '🔒'}</span>
        </div>
        <div class="level-goal">${formatGoalText(level, this.difficultyId)}</div>
        <div class="level-zone">${level.zoneName}</div>
      `;

      if (unlocked) {
        card.addEventListener('click', () => {
          this.sfx.playClick();
          this.startLevelRun(idx);
        });
      }

      grid.appendChild(card);
    });
  }

  _refreshCustomizerUI() {
    const shapeLabel =
      HEAD_SHAPES.find((h) => h.id === this.robotConfig.headShape)?.label || 'Boxy';
    const exprLabel =
      FACE_EXPRESSIONS.find((e) => e.id === this.robotConfig.expression)?.label || 'Happy';
    this.ui.customizerPreviewLabel.textContent = `${shapeLabel} · ${exprLabel}`;

    drawRobotHeadPortrait(
      this.ui.customizerRobotPreview,
      this.robotConfig,
      this.player.activeReaction
    );

    for (const btn of this.ui.headShapeOptions.children) {
      btn.classList.toggle('active', btn.dataset.shape === this.robotConfig.headShape);
    }
    for (const btn of this.ui.expressionOptions.children) {
      btn.classList.toggle('active', btn.dataset.expr === this.robotConfig.expression);
    }
    for (const btn of this.ui.colorOptions.children) {
      btn.classList.toggle('active', btn.dataset.colorId === this.robotConfig.colorId);
    }
  }

  _syncOverlays() {
    const inRun =
      this.state === SCREEN_STATE.PLAYING ||
      this.state === SCREEN_STATE.PAUSED ||
      this.state === SCREEN_STATE.LEVEL_COMPLETE ||
      this.state === SCREEN_STATE.GAME_OVER;

    this.ui.hud.classList.toggle('hidden', !inRun);
    this.ui.startScreen.classList.toggle('hidden', this.state !== SCREEN_STATE.MENU);
    this.ui.levelsScreen.classList.toggle('hidden', this.state !== SCREEN_STATE.LEVELS);
    this.ui.customizerScreen.classList.toggle('hidden', this.state !== SCREEN_STATE.CUSTOMIZER);
    this.ui.pauseScreen.classList.toggle('hidden', this.state !== SCREEN_STATE.PAUSED);
    this.ui.resultScreen.classList.toggle(
      'hidden',
      this.state !== SCREEN_STATE.GAME_OVER && this.state !== SCREEN_STATE.LEVEL_COMPLETE
    );
  }

  _setHudReaction(label, duration = 0.9) {
    this.hudReactionLabel = label;
    this.hudReactionTimer = duration;
  }

  _checkCollisions() {
    let supportGroundY = 0;
    const playerBox = this.player.box;
    let nearThreat = false;

    for (const pool of this.world.getActiveObstaclePools()) {
      for (let i = pool.active.length - 1; i >= 0; i--) {
        const obs = pool.active[i];

        // Check close-call proximity around z = 0
        if (
          this.closeCallCooldown <= 0 &&
          obs.type !== OBSTACLE_TYPES.RAMP_TRAIN &&
          obs.box.max.z > -0.6 &&
          obs.box.min.z < 0.6
        ) {
          const dx = Math.abs(obs.mesh.position.x - this.player.position.x);
          const clearedLowJump =
            obs.type === OBSTACLE_TYPES.LOW_BARRIER &&
            dx < 1.1 &&
            this.player.position.y > obs.maxY &&
            this.player.position.y < obs.maxY + 0.85;
          const adjacentTrain = obs.type === OBSTACLE_TYPES.TRAIN && dx > 1.4 && dx < 2.75;
          if (clearedLowJump || adjacentTrain) {
            nearThreat = true;
          }
        }

        if (!playerBox.intersectsBox(obs.box)) continue;

        if (obs.type === OBSTACLE_TYPES.RAMP_TRAIN) {
          const frontZ = obs.mesh.position.z + obs.halfLength;
          const backZ = obs.mesh.position.z - obs.halfLength;
          const t = THREE.MathUtils.clamp((frontZ - 0) / (frontZ - backZ), 0, 1);
          const rampHeight = t * obs.roofY;
          if (rampHeight > supportGroundY) {
            supportGroundY = rampHeight;
          }
        } else if (obs.type === OBSTACLE_TYPES.TRAIN) {
          if (this.player.position.y >= obs.roofY - 0.55) {
            if (obs.roofY > supportGroundY) {
              supportGroundY = obs.roofY;
            }
          } else if (this.player.invincibleTimer > 0) {
            // Invincible pass-through (Boost or Shield recovery)
            continue;
          } else if (this.player.consumeShield()) {
            this._setHudReaction('SHIELD SAVED!', 1.2);
            this.shakeTimer = 0.22;
            continue;
          } else {
            return true;
          }
        } else {
          // Low or High Barrier
          if (this.player.invincibleTimer > 0) {
            pool.releaseAt(i);
            continue;
          }
          if (this.player.consumeShield()) {
            pool.releaseAt(i);
            this._setHudReaction('SHIELD SAVED!', 1.2);
            this.shakeTimer = 0.22;
            continue;
          }
          return true;
        }
      }
    }

    if (nearThreat && this.closeCallCooldown <= 0) {
      this.closeCalls += 1;
      this.bonusScore += 15;
      this.closeCallCooldown = 1.6;
      this.player.triggerReaction('close_call', 0.85);
      this._setHudReaction('CLOSE CALL +15', 0.95);
      this.sfx.playCloseCall();
    }

    this.player.setGroundHeight(supportGroundY);

    // Power-up & Spring Pad pickups
    const powerups = this.world.powerupPool.active;
    for (let i = powerups.length - 1; i >= 0; i--) {
      const pwr = powerups[i];
      if (!playerBox.intersectsBox(pwr.box)) continue;

      if (pwr.type === POWERUP_TYPES.SHIELD) {
        this.player.grantShield();
        this.sfx.playPowerup();
        this._setHudReaction('SHIELD ON!', 1.1);
      } else if (pwr.type === POWERUP_TYPES.MAGNET) {
        this.player.grantMagnet();
        this.sfx.playPowerup();
        this._setHudReaction('MAGNET!', 1.1);
      } else if (pwr.type === POWERUP_TYPES.BOOST) {
        this.player.grantBoost();
        this.sfx.playPowerup();
        this._setHudReaction('TURBO BOOST!', 1.1);
      } else if (pwr.type === POWERUP_TYPES.SPRING) {
        this.player.triggerSpring();
        this._setHudReaction('SUPER JUMP!', 0.95);
      }
      this.world.powerupPool.releaseAt(i);
    }

    // Coin pickups
    const coins = this.world.coinPool.active;
    for (let i = coins.length - 1; i >= 0; i--) {
      if (playerBox.intersectsBox(coins[i].box)) {
        this.coins += 1;
        this.sfx.playCoin();
        this.player.triggerReaction('coin', 0.55);
        if (this.hudReactionTimer <= 0) {
          this._setHudReaction('COIN +25', 0.55);
        }
        this.world.coinPool.releaseAt(i);
      }
    }

    return false;
  }

  _checkLevelGoalReached() {
    if (this.runMode !== RUN_MODE.LEVEL) return false;
    const level = LEVELS[this.currentLevelIndex];
    const target = getLevelTarget(level, this.difficultyId);

    if (level.goalType === GOAL_TYPES.DISTANCE) return this.distance >= target;
    if (level.goalType === GOAL_TYPES.COINS) return this.coins >= target;
    return this.score >= target;
  }

  _updateCamera(deltaTime) {
    // Showcase front angle on Menu, Customizer, and Result screens
    if (
      this.state === SCREEN_STATE.MENU ||
      this.state === SCREEN_STATE.CUSTOMIZER ||
      this.state === SCREEN_STATE.LEVELS ||
      this.state === SCREEN_STATE.LEVEL_COMPLETE ||
      this.state === SCREEN_STATE.GAME_OVER
    ) {
      const targetPosX = this.state === SCREEN_STATE.CUSTOMIZER ? 0.8 : 0.4;
      const targetPosY = 2.05;
      const targetPosZ = 4.5;
      const lerpAlpha = 1 - Math.exp(-6 * deltaTime);

      this.camera.position.x = THREE.MathUtils.lerp(this.camera.position.x, targetPosX, lerpAlpha);
      this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, targetPosY, lerpAlpha);
      this.camera.position.z = THREE.MathUtils.lerp(this.camera.position.z, targetPosZ, lerpAlpha);

      if (Math.abs(this.camera.fov - 52) > 0.1) {
        this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, 52, lerpAlpha);
        this.camera.updateProjectionMatrix();
      }

      if (this.shakeTimer > 0) {
        this.shakeTimer -= deltaTime;
        const intensity = this.shakeTimer * 0.65;
        this.camera.position.x += (Math.random() - 0.5) * intensity;
        this.camera.position.y += (Math.random() - 0.5) * intensity;
      }

      this.cameraLookAt.set(0, 1.25, 0);
      this.camera.lookAt(this.cameraLookAt);
      return;
    }

    // Active chase camera
    const targetCamX = this.player.position.x * 0.62;
    const targetCamY = 4.35 + this.player.position.y * 0.45;
    const lerpAlpha = 1 - Math.exp(-9 * deltaTime);

    this.camera.position.x += (targetCamX - this.camera.position.x) * lerpAlpha;
    this.camera.position.y += (targetCamY - this.camera.position.y) * lerpAlpha;
    this.camera.position.z = THREE.MathUtils.lerp(this.camera.position.z, 7.6, lerpAlpha);

    const diff = DIFFICULTIES[this.difficultyId];
    const speedRatio = Math.max(
      0,
      Math.min(1, (this.worldSpeed - diff.baseSpeed) / Math.max(1, diff.maxSpeed - diff.baseSpeed))
    );
    const boostFov = this.player.boostTimer > 0 ? 7 : 0;
    const targetFov = 58 + speedRatio * 9 + boostFov;

    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, lerpAlpha);
      this.camera.updateProjectionMatrix();
    }

    if (this.shakeTimer > 0) {
      this.shakeTimer -= deltaTime;
      const intensity = this.shakeTimer * 0.65;
      this.camera.position.x += (Math.random() - 0.5) * intensity;
      this.camera.position.y += (Math.random() - 0.5) * intensity;
    }

    this.cameraLookAt.set(
      this.player.position.x * 0.4,
      1.35 + this.player.position.y * 0.35,
      -10
    );
    this.camera.lookAt(this.cameraLookAt);
  }

  _updateHUD(forceFace = false) {
    const diff = DIFFICULTIES[this.difficultyId];

    if (this.runMode === RUN_MODE.LEVEL) {
      const level = LEVELS[this.currentLevelIndex];
      const target = getLevelTarget(level, this.difficultyId);
      this.ui.hudModeLabel.textContent = `LVL ${level.id} · ${diff.label.toUpperCase()}`;
      this.ui.goalPanel.classList.remove('hidden');
      this.ui.goalLabel.textContent = `GOAL: ${formatGoalText(level, this.difficultyId)}`;

      let currentVal = 0;
      let suffix = '';
      if (level.goalType === GOAL_TYPES.DISTANCE) {
        currentVal = Math.min(target, Math.floor(this.distance));
        suffix = 'm';
      } else if (level.goalType === GOAL_TYPES.COINS) {
        currentVal = Math.min(target, this.coins);
      } else {
        currentVal = Math.min(target, this.score);
      }

      const pct = Math.min(100, (currentVal / Math.max(1, target)) * 100);
      this.ui.goalProgressText.textContent = `${currentVal.toLocaleString()} / ${target.toLocaleString()}${suffix}`;
      this.ui.goalFill.style.width = `${pct.toFixed(1)}%`;
    } else {
      this.ui.hudModeLabel.textContent = `ENDLESS · ${diff.label.toUpperCase()}`;
      this.ui.goalPanel.classList.add('hidden');
    }

    this.ui.scoreValue.textContent = this.score.toLocaleString();
    this.ui.coinsValue.textContent = this.coins.toLocaleString();
    this.ui.bestValue.textContent = Math.max(this.highScore, this.score).toLocaleString();

    const effectiveSpeed = this.worldSpeed * (this.player.boostTimer > 0 ? 1.45 : 1);
    const speedMult = effectiveSpeed / diff.baseSpeed;
    this.ui.speedValue.textContent = `${speedMult.toFixed(1)}x`;

    // Power-up HUD chips
    this.ui.chipShield.classList.toggle('hidden', !this.player.hasShield);
    this.ui.chipMagnet.classList.toggle('hidden', this.player.magnetTimer <= 0);
    if (this.player.magnetTimer > 0) {
      this.ui.magnetTime.textContent = `${this.player.magnetTimer.toFixed(1)}s`;
    }
    this.ui.chipBoost.classList.toggle('hidden', this.player.boostTimer <= 0);
    if (this.player.boostTimer > 0) {
      this.ui.boostTime.textContent = `${this.player.boostTimer.toFixed(1)}s`;
    }

    // Live face reaction chip in HUD
    const faceSig = `${this.robotConfig.headShape}|${this.robotConfig.expression}|${this.robotConfig.colorId}|${this.player.activeReaction || 'base'}`;
    if (forceFace || faceSig !== this._lastHudFaceSig) {
      this._lastHudFaceSig = faceSig;
      drawRobotHeadPortrait(
        this.ui.hudFacePreview,
        this.robotConfig,
        this.player.activeReaction
      );
    }

    if (this.hudReactionTimer > 0) {
      this.ui.hudReactionTag.textContent = this.hudReactionLabel;
      this.ui.hudReactionTag.classList.remove('hidden');
    } else {
      this.ui.hudReactionTag.classList.add('hidden');
    }
  }

  _animate() {
    requestAnimationFrame(() => this._animate());

    const deltaTime = Math.min(this.clock.getDelta(), 0.05);

    if (this.state === SCREEN_STATE.PLAYING) {
      const diff = DIFFICULTIES[this.difficultyId];
      this.worldSpeed = Math.min(
        diff.maxSpeed,
        this.worldSpeed + diff.speedIncreasePerSec * deltaTime
      );

      if (this.closeCallCooldown > 0) {
        this.closeCallCooldown -= deltaTime;
      }
      if (this.hudReactionTimer > 0) {
        this.hudReactionTimer -= deltaTime;
      }

      const activeSpeed = this.worldSpeed * (this.player.boostTimer > 0 ? 1.45 : 1);

      this.world.update(
        deltaTime,
        activeSpeed,
        this.player.position,
        this.player.magnetTimer > 0
      );
      this.player.update(deltaTime, activeSpeed);

      if (this._checkCollisions()) {
        this._triggerGameOver();
      } else {
        this.distance += activeSpeed * deltaTime;
        this.score = Math.floor(this.distance) + this.coins * 25 + this.bonusScore;

        if (this.runMode === RUN_MODE.ENDLESS) {
          const endlessZone = Math.floor(this.distance / 450) % ZONES.length;
          this._applyZoneTheme(endlessZone);
        }

        if (this._checkLevelGoalReached()) {
          this._triggerLevelComplete();
        } else {
          this._updateHUD();
        }
      }
    } else if (
      this.state === SCREEN_STATE.MENU ||
      this.state === SCREEN_STATE.CUSTOMIZER ||
      this.state === SCREEN_STATE.LEVELS
    ) {
      this.world.updateTrackOnly(deltaTime, 6.5);
      this.player.updateShowcase(deltaTime, this.state === SCREEN_STATE.CUSTOMIZER);
    } else if (
      this.state === SCREEN_STATE.LEVEL_COMPLETE ||
      this.state === SCREEN_STATE.GAME_OVER
    ) {
      this.player.updateShowcase(deltaTime, false);
    }

    this._updateCamera(deltaTime);
    this.renderer.render(this.scene, this.camera);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new Game();
});
