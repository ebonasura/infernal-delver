/**
 * Game Engine for Infernal Delver
 * Orchestrates authentic Dig Dug mechanics, demonic AI, crumbling tunnels,
 * rock physics, and event handlers.
 */

import {
  GRID_COLS,
  GRID_ROWS,
  CELL_SIZE,
  Direction,
  Player,
  Demon,
  Boulder,
  CrumbleZone,
  Particle,
  FloatingText,
  RelicItem,
  HarpoonTether,
  GameScreen,
} from './types.ts';
import { LevelConfig, getLevelConfig, generateLevelLayout } from './levels.ts';
import { soundEngine } from '../audio/soundEngine.ts';
import {
  loadBestScore,
  saveBestScore,
  recordRun,
  resetAllHighScores,
} from './highScores.ts';

export class GameEngine {
  public levelNum: number = 1;
  public levelConfig: LevelConfig;
  public grid: number[][] = [];
  public player: Player;
  public demons: Demon[] = [];
  public boulders: Boulder[] = [];
  public crumbles: CrumbleZone[] = [];
  public tether: HarpoonTether;
  public particles: Particle[] = [];
  public floatingTexts: FloatingText[] = [];
  public relic: RelicItem | null = null;
  public droppedBouldersCount: number = 0;

  public score: number = 0;
  public highScore: number = 0;
  public lastRunRecordId: string | null = null;
  public isNewHighScore: boolean = false;
  private runStartHighScore: number = 0;
  public screen: GameScreen = 'TITLE';
  public screenShake: number = 0;
  public crumbleTimer: number = 0;
  public stageClearTimer: number = 0;

  private onStateChange: () => void;

  constructor(onStateChange: () => void) {
    this.onStateChange = onStateChange;
    this.levelConfig = getLevelConfig(1);
    this.player = this.createDefaultPlayer();
    this.tether = this.createDefaultTether();
    this.loadHighScore();
    this.initLevel(1);
  }

  private loadHighScore() {
    this.highScore = loadBestScore();
    this.runStartHighScore = this.highScore;
  }

  private addScore(points: number) {
    if (points <= 0) return;
    this.score += points;
    if (this.score > this.highScore) {
      this.highScore = saveBestScore(this.score);
      if (this.score > this.runStartHighScore) {
        this.isNewHighScore = true;
      }
    }
    this.onStateChange();
  }

  public resetHighScores() {
    resetAllHighScores();
    this.highScore = 0;
    this.runStartHighScore = 0;
    this.lastRunRecordId = null;
    this.isNewHighScore = false;
    this.onStateChange();
  }

  public syncHighScore(globalBest: number) {
    if (globalBest > this.highScore) {
      this.highScore = Math.floor(globalBest);
      if (this.screen !== 'PLAYING') {
        this.runStartHighScore = this.highScore;
      }
      this.onStateChange();
    }
  }

  private createDefaultPlayer(): Player {
    return {
      x: 7,
      y: 5,
      dir: 'RIGHT',
      nextDir: 'NONE',
      isDigging: false,
      isPumping: false,
      pumpTargetId: null,
      lives: 3,
      invulnerableTimer: 2.0,
      animFrame: 0,
      walkFrame: 0,
      isAlive: true,
      deathTimer: 0,
      maxDeathTimer: 2.2,
      deathReason: '',
      surfaceRadiationTimer: 5.0,
      maxRadiationTimer: 5.0,
    };
  }

  private createDefaultTether(): HarpoonTether {
    return {
      active: false,
      startX: 0,
      startY: 0,
      endX: 0,
      endY: 0,
      dir: 'RIGHT',
      range: 0,
      maxRange: CELL_SIZE * 3.2,
      targetDemonId: null,
    };
  }

  public startGame() {
    this.score = 0;
    this.highScore = loadBestScore();
    this.runStartHighScore = this.highScore;
    this.lastRunRecordId = null;
    this.isNewHighScore = false;
    this.player.lives = 3;
    this.initLevel(1);
    this.screen = 'PLAYING';
    soundEngine.startBgm();
    this.onStateChange();
  }

  public initLevel(lvl: number) {
    this.levelNum = lvl;
    this.levelConfig = getLevelConfig(lvl);
    const layout = generateLevelLayout(lvl);

    this.grid = layout.grid;
    this.droppedBouldersCount = 0;
    this.relic = null;
    this.crumbles = [];
    this.particles = [];
    this.floatingTexts = [];
    this.screenShake = 0;
    this.crumbleTimer = this.levelConfig.crumbleFrequency;
    this.stageClearTimer = 0;

    // Reset player position
    this.player.x = layout.playerStart.col;
    this.player.y = layout.playerStart.row;
    this.player.dir = 'RIGHT';
    this.player.nextDir = 'NONE';
    this.player.isAlive = true;
    this.player.invulnerableTimer = 2.0;
    this.player.deathTimer = 0;
    this.player.maxDeathTimer = 2.2;
    this.player.deathReason = '';
    this.player.surfaceRadiationTimer = 5.0;
    this.player.maxRadiationTimer = 5.0;
    this.player.pumpTargetId = null;
    this.tether = this.createDefaultTether();

    // Create Boulders
    this.boulders = layout.boulderPositions.map((bp, idx) => ({
      id: `boulder_${idx}`,
      col: bp.col,
      row: bp.row,
      exactY: bp.row * CELL_SIZE,
      state: 'RESTING',
      shakeTimer: 0,
      fallSpeed: 0,
      crushCount: 0,
    }));

    // Create Demons
    const demons: Demon[] = [];

    layout.cacoPositions.forEach((pos, idx) => {
      demons.push({
        id: `caco_${idx}`,
        type: 'CACODEMON',
        x: pos.col,
        y: pos.row,
        targetX: pos.col,
        targetY: pos.row,
        dir: pos.dir,
        state: 'PATROL',
        speed: 1.8 * this.levelConfig.demonSpeedMultiplier,
        baseSpeed: 1.8 * this.levelConfig.demonSpeedMultiplier,
        inflateStage: 0,
        deflateTimer: 0,
        phaseTimer: 0,
        phaseCooldown: 7 + Math.random() * 6,
        isPhasing: false,
        fireTimer: 0,
        fireCooldown: 0,
        isFiring: false,
        fireFrame: 0,
        animFrame: 0,
        eyeLookDir: pos.dir,
      });
    });

    layout.drakePositions.forEach((pos, idx) => {
      demons.push({
        id: `drake_${idx}`,
        type: 'HELL_DRAKE',
        x: pos.col,
        y: pos.row,
        targetX: pos.col,
        targetY: pos.row,
        dir: pos.dir,
        state: 'PATROL',
        speed: 1.6 * this.levelConfig.demonSpeedMultiplier,
        baseSpeed: 1.6 * this.levelConfig.demonSpeedMultiplier,
        inflateStage: 0,
        deflateTimer: 0,
        phaseTimer: 0,
        phaseCooldown: 9 + Math.random() * 8,
        isPhasing: false,
        fireTimer: 0,
        fireCooldown: 4 + Math.random() * 4,
        isFiring: false,
        fireFrame: 0,
        animFrame: 0,
        eyeLookDir: pos.dir,
      });
    });

    this.demons = demons;
  }

  // --- Input Handling ---
  public handleDirectionInput(dir: Direction) {
    if (this.screen !== 'PLAYING' || !this.player.isAlive) return;
    this.player.nextDir = dir;
  }

  public handleFirePress() {
    if (this.screen !== 'PLAYING' || !this.player.isAlive) return;

    // If already tethered to a monster, pump it!
    if (this.tether.active && this.tether.targetDemonId) {
      const target = this.demons.find((d) => d.id === this.tether.targetDemonId);
      if (target && target.inflateStage < 4) {
        target.inflateStage++;
        target.deflateTimer = 0.85; // reset deflation grace period
        soundEngine.playPump(target.inflateStage);

        // Spawn fiery inflation sparks
        this.addParticles(
          target.x * CELL_SIZE + CELL_SIZE / 2,
          target.y * CELL_SIZE + CELL_SIZE / 2,
          '#f59e0b',
          6
        );

        if (target.inflateStage >= 4) {
          this.destroyDemon(target, 'PUMPED');
          this.releaseTether();
        }
      }
      return;
    }

    // Otherwise, shoot harpoon lance forward!
    this.shootHarpoon();
  }

  private shootHarpoon() {
    this.tether.active = true;
    this.tether.dir = this.player.dir;
    this.tether.range = 0;
    this.tether.targetDemonId = null;

    const startX = this.player.x * CELL_SIZE + CELL_SIZE / 2;
    const startY = this.player.y * CELL_SIZE + CELL_SIZE / 2;
    this.tether.startX = startX;
    this.tether.startY = startY;
    this.tether.endX = startX;
    this.tether.endY = startY;

    soundEngine.playHarpoonShoot();
  }

  public releaseTether() {
    this.tether.active = false;
    this.tether.targetDemonId = null;
    this.tether.range = 0;
  }

  // --- Main Game Loop Update (60FPS Delta) ---
  public update(dt: number) {
    if (this.screen !== 'PLAYING') return;

    // Screen Shake decay
    if (this.screenShake > 0) {
      this.screenShake = Math.max(0, this.screenShake - dt * 2.5);
    }

    // Player Invulnerability countdown
    if (this.player.invulnerableTimer > 0) {
      this.player.invulnerableTimer = Math.max(0, this.player.invulnerableTimer - dt);
    }

    // If player is dead, update death sequence
    if (!this.player.isAlive) {
      this.player.deathTimer -= dt;
      if (this.player.deathTimer <= 0) {
        if (this.player.lives > 0) {
          this.respawnPlayer();
        } else {
          this.screen = 'GAME_OVER';
          soundEngine.stopBgm();
          const result = recordRun(this.score, this.levelNum);
          this.lastRunRecordId = result.recordId;
          this.highScore = Math.max(this.highScore, loadBestScore());
          this.onStateChange();
        }
      }
      this.updateParticles(dt);
      return;
    }

    // 1. Update Player Movement & Digging
    this.updatePlayer(dt);

    // 2. Update Harpoon Tether Extent & Collision
    this.updateTether(dt);

    // 3. Update Boulders (Shaking, Falling, Squashing)
    this.updateBoulders(dt);

    // 4. Update Crumbling Tunnels (Tremors & Cave-ins)
    this.updateCrumbleZones(dt);

    // 5. Update Demons AI (Patrol, Phasing, Fire, Deflation)
    this.updateDemons(dt);

    // 6. Update Relic
    this.updateRelic(dt);

    // 7. Update Particles & Floating Text
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);

    // 8. Check Stage Clear condition
    this.checkStageClear(dt);
  }

  // --- Player Logic ---
  private updatePlayer(dt: number) {
    const p = this.player;

    // Change direction if grid-aligned
    if (p.nextDir !== 'NONE' && p.nextDir !== p.dir) {
      const snapDist = 0.15;
      const nearestCol = Math.round(p.x);
      const nearestRow = Math.round(p.y);

      // Check if near grid intersection
      if (Math.abs(p.x - nearestCol) < snapDist && Math.abs(p.y - nearestRow) < snapDist) {
        p.x = nearestCol;
        p.y = nearestRow;
        p.dir = p.nextDir;
        p.nextDir = 'NONE';
      }
    }

    // Movement calculation
    let speed = 3.2; // tiles per second

    // If tether is locked onto an enemy, player stays put while pumping
    if (this.tether.active && this.tether.targetDemonId) {
      return;
    }

    let dx = 0;
    let dy = 0;
    if (p.dir === 'UP') dy = -1;
    if (p.dir === 'DOWN') dy = 1;
    if (p.dir === 'LEFT') dx = -1;
    if (p.dir === 'RIGHT') dx = 1;

    if (dx !== 0 || dy !== 0) {
      let nextX = p.x + dx * speed * dt;
      let nextY = p.y + dy * speed * dt;
      let didWrap = false;

      // Horizontal Screen Edge Wrap-Around: appear on opposite side of screen
      if (nextX > GRID_COLS - 0.45) {
        nextX = 0;
        didWrap = true;
      } else if (nextX < -0.45) {
        nextX = GRID_COLS - 1;
        didWrap = true;
      }

      // Vertical movement is strictly bounded at surface (row 1) and deepest floor (row GRID_ROWS - 1)
      nextY = Math.max(1, Math.min(GRID_ROWS - 1, nextY));

      if (didWrap) {
        // Disconnect tether if wrapping through screen edges
        this.releaseTether();

        // Warp soul particles at portal exit point
        this.addParticles(
          p.x * CELL_SIZE + CELL_SIZE / 2,
          p.y * CELL_SIZE + CELL_SIZE / 2,
          '#f97316',
          8,
          'soul'
        );
      }

      // Check digging into solid dirt
      const targetCol = Math.max(0, Math.min(GRID_COLS - 1, Math.round(nextX)));
      const targetRow = Math.max(0, Math.min(GRID_ROWS - 1, Math.round(nextY)));

      if (targetRow >= 2 && targetRow < GRID_ROWS && targetCol >= 0 && targetCol < GRID_COLS) {
        if (this.grid[targetRow][targetCol] > 0) {
          // Excavating dirt!
          this.grid[targetRow][targetCol] = 0;
          soundEngine.playDig();
          speed *= 0.82; // slight digging friction

          // Emit excavation dust
          this.addParticles(
            targetCol * CELL_SIZE + CELL_SIZE / 2,
            targetRow * CELL_SIZE + CELL_SIZE / 2,
            '#a8a29e',
            3,
            'rock'
          );

          // Small chance of disturbing ceiling stability nearby
          this.triggerDigFatigue(targetCol, targetRow);
        }
      }

      p.x = nextX;
      p.y = nextY;
      p.walkFrame += dt * 10;
    }

    // Surface Radiation Logic (Surface rows 0 & 1: p.y < 2.0)
    if (p.y < 2.0 && p.isAlive) {
      p.surfaceRadiationTimer = Math.max(0, p.surfaceRadiationTimer - dt);

      // Warning audio click frequency increases as timer drops
      if (Math.random() < (0.2 + (1 - p.surfaceRadiationTimer / 5.0) * 0.65)) {
        soundEngine.playRadiationWarning(p.surfaceRadiationTimer);
      }

      // Searing toxic radiation sparks flying off player
      if (Math.random() < 0.45) {
        this.addParticles(
          p.x * CELL_SIZE + CELL_SIZE / 2 + (Math.random() - 0.5) * 16,
          p.y * CELL_SIZE + CELL_SIZE / 2 + (Math.random() - 0.5) * 16,
          p.surfaceRadiationTimer < 2.0 ? '#ef4444' : '#22c55e',
          2,
          'ember'
        );
      }

      // 5-second timer expired: CHARACTER EXPLODES!
      if (p.surfaceRadiationTimer <= 0 && p.invulnerableTimer <= 0) {
        soundEngine.playPop();
        this.screenShake = 1.8;

        // Catastrophic explosion particles
        this.addParticles(
          p.x * CELL_SIZE + CELL_SIZE / 2,
          p.y * CELL_SIZE + CELL_SIZE / 2,
          '#22c55e',
          35,
          'ember'
        );
        this.addParticles(
          p.x * CELL_SIZE + CELL_SIZE / 2,
          p.y * CELL_SIZE + CELL_SIZE / 2,
          '#ef4444',
          35,
          'ember'
        );

        this.killPlayer('RADIATION_EXPLOSION');
        return;
      }
    } else if (p.y >= 2.0) {
      // Subterranean: safely cool down and recover radiation tolerance back to 5.0s
      if (p.surfaceRadiationTimer < p.maxRadiationTimer) {
        p.surfaceRadiationTimer = Math.min(p.maxRadiationTimer, p.surfaceRadiationTimer + dt * 2.5);
      }
    }
  }

  // --- Crumbling Tunnels / Ceiling Fatigue ---
  private triggerDigFatigue(col: number, row: number) {
    // If player digs directly beneath a tunnel ceiling, 8% chance to provoke a structural stress tremor
    if (row > 2 && Math.random() < 0.08) {
      this.spawnCrumbleZone(col, row - 1);
    }
  }

  private spawnCrumbleZone(col: number, row: number) {
    if (row < 2 || row >= GRID_ROWS || col < 0 || col >= GRID_COLS) return;

    // Don't duplicate active zones
    const existing = this.crumbles.find((c) => c.col === col && c.row === row);
    if (existing) return;

    soundEngine.playTremorWarning();
    this.crumbles.push({
      id: `crumble_${Date.now()}_${Math.random()}`,
      col,
      row,
      timer: 2.0, // 2-second warning before collapse!
      state: 'WARNING',
      collapsingTimer: 0.8,
    });
  }

  private updateCrumbleZones(dt: number) {
    // Background seismic stress timer
    this.crumbleTimer -= dt;
    if (this.crumbleTimer <= 0) {
      this.crumbleTimer = this.levelConfig.crumbleFrequency;

      // Pick an excavated tunnel cell with open space to stress
      const excavatedCells: { col: number; row: number }[] = [];
      for (let r = 2; r < GRID_ROWS - 1; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          if (this.grid[r][c] === 0) {
            excavatedCells.push({ col: c, row: r });
          }
        }
      }

      if (excavatedCells.length > 0) {
        const pick = excavatedCells[Math.floor(Math.random() * excavatedCells.length)];
        this.spawnCrumbleZone(pick.col, pick.row);
      }
    }

    // Process active crumble zones
    for (let i = this.crumbles.length - 1; i >= 0; i--) {
      const cr = this.crumbles[i];

      if (cr.state === 'WARNING') {
        cr.timer -= dt;

        // Emit dust particles while warning
        if (Math.random() < 0.35) {
          this.addParticles(
            cr.col * CELL_SIZE + CELL_SIZE / 2,
            cr.row * CELL_SIZE + 4,
            '#ef4444',
            1,
            'dust'
          );
        }

        if (cr.timer <= 0) {
          // Transition to full cave-in collapse!
          cr.state = 'COLLAPSING';
          soundEngine.playCaveInCollapse();
          this.screenShake = 0.8;

          // Huge debris burst
          this.addParticles(
            cr.col * CELL_SIZE + CELL_SIZE / 2,
            cr.row * CELL_SIZE + CELL_SIZE / 2,
            '#b91c1c',
            16,
            'rock'
          );
        }
      } else if (cr.state === 'COLLAPSING') {
        cr.collapsingTimer -= dt;

        // Check if player is caught in the cave-in!
        const playerCol = Math.round(this.player.x);
        const playerRow = Math.round(this.player.y);
        if (playerCol === cr.col && playerRow === cr.row && this.player.isAlive && this.player.invulnerableTimer <= 0) {
          this.killPlayer('CRUSHED_BY_CAVEIN');
        }

        // Check if any demons are caught in the cave-in!
        this.demons.forEach((demon) => {
          if (demon.state === 'SQUASHED') return;
          const dCol = Math.round(demon.x);
          const dRow = Math.round(demon.y);
          if (dCol === cr.col && dRow === cr.row) {
            this.destroyDemon(demon, 'CRUMBLED');
          }
        });

        if (cr.collapsingTimer <= 0) {
          // Finished collapsing, remove zone
          this.crumbles.splice(i, 1);
        }
      }
    }
  }

  // --- Harpoon Tether Logic ---
  private updateTether(dt: number) {
    if (!this.tether.active) return;

    // Anchor tether to player position
    this.tether.startX = this.player.x * CELL_SIZE + CELL_SIZE / 2;
    this.tether.startY = this.player.y * CELL_SIZE + CELL_SIZE / 2;

    // If tether is already locked on a monster
    if (this.tether.targetDemonId) {
      const target = this.demons.find((d) => d.id === this.tether.targetDemonId);
      if (!target || target.state === 'SQUASHED') {
        this.releaseTether();
        return;
      }

      this.tether.endX = target.x * CELL_SIZE + CELL_SIZE / 2;
      this.tether.endY = target.y * CELL_SIZE + CELL_SIZE / 2;
      return;
    }

    // Extending harpoon outward in player direction
    const extendSpeed = CELL_SIZE * 18; // rapid lance thrust
    this.tether.range += extendSpeed * dt;

    let targetX = this.tether.startX;
    let targetY = this.tether.startY;

    if (this.tether.dir === 'UP') targetY -= this.tether.range;
    if (this.tether.dir === 'DOWN') targetY += this.tether.range;
    if (this.tether.dir === 'LEFT') targetX -= this.tether.range;
    if (this.tether.dir === 'RIGHT') targetX += this.tether.range;

    this.tether.endX = targetX;
    this.tether.endY = targetY;

    // Check collision with solid rock (lance stops at undug rock)
    const tipCol = Math.floor(targetX / CELL_SIZE);
    const tipRow = Math.floor(targetY / CELL_SIZE);

    if (
      tipRow >= 2 &&
      tipRow < GRID_ROWS &&
      tipCol >= 0 &&
      tipCol < GRID_COLS &&
      this.grid[tipRow][tipCol] > 0
    ) {
      // Hit solid rock wall, snap back
      this.releaseTether();
      return;
    }

    // Check collision with demons
    for (const demon of this.demons) {
      if (demon.state === 'SQUASHED' || demon.isPhasing) continue;

      const dX = demon.x * CELL_SIZE + CELL_SIZE / 2;
      const dY = demon.y * CELL_SIZE + CELL_SIZE / 2;
      const dist = Math.hypot(targetX - dX, targetY - dY);

      if (dist < CELL_SIZE * 0.55) {
        // Latched onto demon!
        this.tether.targetDemonId = demon.id;
        demon.state = 'INFLATED';
        if (demon.inflateStage === 0) {
          demon.inflateStage = 1;
        }
        demon.deflateTimer = 1.0;
        soundEngine.playHarpoonHit();
        return;
      }
    }

    // Reached maximum lance range without hitting anything
    if (this.tether.range >= this.tether.maxRange) {
      this.releaseTether();
    }
  }

  // --- Boulder Mechanics ---
  private updateBoulders(dt: number) {
    this.boulders.forEach((b) => {
      if (b.state === 'DESTROYED') return;

      const underRow = b.row + 1;
      const hasSupport = underRow < GRID_ROWS && this.grid[underRow][b.col] > 0;

      // Resting boulder checks if dirt below has been dug out
      if (b.state === 'RESTING') {
        if (!hasSupport) {
          // No support below! Start shaking
          b.state = 'SHAKING';
          b.shakeTimer = 0.85; // 0.85s rumble warning before plummeting
          soundEngine.playBoulderShake();
        }
      } else if (b.state === 'SHAKING') {
        b.shakeTimer -= dt;
        if (b.shakeTimer <= 0) {
          b.state = 'FALLING';
          b.fallSpeed = 4.0;
          b.crushCount = 0;
        }
      } else if (b.state === 'FALLING') {
        b.fallSpeed += dt * 14; // gravity acceleration
        b.exactY += b.fallSpeed * dt * CELL_SIZE;

        const currentGridRow = Math.floor(b.exactY / CELL_SIZE);
        b.row = currentGridRow;

        // Check squash collisions with Player
        const pCol = Math.round(this.player.x);
        const pRow = Math.round(this.player.y);
        if (pCol === b.col && (pRow === currentGridRow || pRow === currentGridRow + 1) && this.player.isAlive && this.player.invulnerableTimer <= 0) {
          this.killPlayer('SQUASHED_BY_BOULDER');
        }

        // Check squash collisions with Demons
        this.demons.forEach((demon) => {
          if (demon.state === 'SQUASHED') return;
          const dCol = Math.round(demon.x);
          const dRow = Math.round(demon.y);

          if (dCol === b.col && (dRow === currentGridRow || dRow === currentGridRow + 1)) {
            b.crushCount++;
            this.destroyDemon(demon, 'SQUASHED', b.crushCount);
          }
        });

        // Check floor/obstacle impact
        const nextGridRow = Math.floor((b.exactY + CELL_SIZE * 0.9) / CELL_SIZE);
        if (nextGridRow >= GRID_ROWS - 1 || (nextGridRow < GRID_ROWS && this.grid[nextGridRow][b.col] > 0)) {
          // Boulder crashes and shatters!
          b.state = 'DESTROYED';
          soundEngine.playBoulderCrash();
          this.screenShake = 1.0;

          // Emit shattered rock fragments
          this.addParticles(
            b.col * CELL_SIZE + CELL_SIZE / 2,
            b.exactY + CELL_SIZE / 2,
            '#57534e',
            14,
            'rock'
          );

          this.droppedBouldersCount++;
          // Spawns relic after 2 boulders drop!
          if (this.droppedBouldersCount === 2 && (!this.relic || !this.relic.active)) {
            this.spawnRelic();
          }
        }
      }
    });
  }

  // --- Demons AI ---
  private updateDemons(dt: number) {
    const activeDemons = this.demons.filter((d) => d.state !== 'SQUASHED');
    const isOnlyOneRemaining = activeDemons.length === 1;

    this.demons.forEach((demon) => {
      if (demon.state === 'SQUASHED') return;

      // Handle inflation & deflation
      if (demon.state === 'INFLATED') {
        demon.deflateTimer -= dt;
        if (demon.deflateTimer <= 0) {
          demon.inflateStage = Math.max(0, demon.inflateStage - 1);
          demon.deflateTimer = 0.55;

          if (demon.inflateStage === 0) {
            demon.state = 'PATROL';
            if (this.tether.targetDemonId === demon.id) {
              this.releaseTether();
            }
          }
        }
        return; // immobilized while inflated
      }

      // Check if fleeing (last demon fleeing to surface exit)
      if (isOnlyOneRemaining && demon.state !== 'FLEEING') {
        demon.state = 'FLEEING';
        this.addFloatingText('FLEEING!', demon.x * CELL_SIZE + CELL_SIZE / 2, demon.y * CELL_SIZE * CELL_SIZE, '#f87171');
      }

      // Hell Drake Fire Breath timer
      if (demon.type === 'HELL_DRAKE') {
        this.updateHellDrakeFire(demon, dt);
        if (demon.isFiring) return; // stays still while spewing fire
      }

      // Phasing cooldown (drifting through rock)
      if (!demon.isPhasing) {
        demon.phaseCooldown -= dt;
        if (demon.phaseCooldown <= 0 && demon.state !== 'FLEEING') {
          demon.isPhasing = true;
          demon.phaseTimer = 4.5;
          demon.speed = demon.baseSpeed * 0.7; // slower while phasing
          this.addParticles(
            demon.x * CELL_SIZE + CELL_SIZE / 2,
            demon.y * CELL_SIZE + CELL_SIZE / 2,
            '#a855f7',
            5,
            'soul'
          );
        }
      } else {
        demon.phaseTimer -= dt;
        // Check if arrived at an excavated tunnel to solidify
        const curCol = Math.round(demon.x);
        const curRow = Math.round(demon.y);

        if (demon.phaseTimer <= 0 || (this.grid[curRow]?.[curCol] === 0 && demon.phaseTimer < 3.0)) {
          demon.isPhasing = false;
          demon.phaseCooldown = 8 + Math.random() * 8;
          demon.speed = demon.baseSpeed;
          demon.x = curCol;
          demon.y = curRow;
        }
      }

      // Demon Movement Execution
      this.moveDemon(demon, dt, isOnlyOneRemaining);

      // Check lethal touch with Delver
      const dX = demon.x * CELL_SIZE + CELL_SIZE / 2;
      const dY = demon.y * CELL_SIZE + CELL_SIZE / 2;
      const pX = this.player.x * CELL_SIZE + CELL_SIZE / 2;
      const pY = this.player.y * CELL_SIZE + CELL_SIZE / 2;
      const dist = Math.hypot(dX - pX, dY - pY);

      if (dist < CELL_SIZE * 0.65) {
        if (this.player.isAlive && this.player.invulnerableTimer <= 0) {
          // If demon is inflated at stage 1 or 2, player can squeeze past without dying!
          if (demon.inflateStage >= 1) {
            // Safe to pass through!
          } else {
            this.killPlayer('DEMON_TOUCH');
          }
        }
      }
    });
  }

  private moveDemon(demon: Demon, dt: number, isFleeing: boolean) {
    if (demon.isPhasing) {
      // Direct vector homing toward player through solid rock
      const targetX = isFleeing ? 1 : this.player.x;
      const targetY = isFleeing ? 1 : this.player.y;
      const angle = Math.atan2(targetY - demon.y, targetX - demon.x);

      demon.x += Math.cos(angle) * demon.speed * dt;
      demon.y += Math.sin(angle) * demon.speed * dt;
      demon.dir = Math.cos(angle) < 0 ? 'LEFT' : 'RIGHT';
      return;
    }

    if (isFleeing) {
      // Last demon flees towards exit at top-left (col 1, row 1)
      if (demon.y > 1) {
        demon.y -= demon.speed * dt;
        demon.dir = 'UP';
      } else if (demon.x > 1) {
        demon.x -= demon.speed * dt;
        demon.dir = 'LEFT';
      } else {
        // Escaped through the Hellgate!
        demon.state = 'SQUASHED';
        this.addFloatingText('ESCAPED!', 40, 40, '#f87171');
        return;
      }
      return;
    }

    // Standard tunnel patrol & chasing
    let dx = 0;
    let dy = 0;
    if (demon.dir === 'UP') dy = -1;
    if (demon.dir === 'DOWN') dy = 1;
    if (demon.dir === 'LEFT') dx = -1;
    if (demon.dir === 'RIGHT') dx = 1;

    const nextX = demon.x + dx * demon.speed * dt;
    const nextY = demon.y + dy * demon.speed * dt;

    // Check if path ahead is clear (tunnel cell == 0)
    const checkCol = Math.round(nextX + dx * 0.4);
    const checkRow = Math.round(nextY + dy * 0.4);

    const isBlocked =
      checkRow < 2 ||
      checkRow >= GRID_ROWS ||
      checkCol < 0 ||
      checkCol >= GRID_COLS ||
      this.grid[checkRow][checkCol] > 0;

    if (!isBlocked) {
      demon.x = nextX;
      demon.y = nextY;
    } else {
      // Hit a wall: pick a perpendicular open tunnel direction
      demon.x = Math.round(demon.x);
      demon.y = Math.round(demon.y);

      const dirs: Direction[] = ['UP', 'DOWN', 'LEFT', 'RIGHT'];
      const validDirs = dirs.filter((d) => {
        let testDx = 0;
        let testDy = 0;
        if (d === 'UP') testDy = -1;
        if (d === 'DOWN') testDy = 1;
        if (d === 'LEFT') testDx = -1;
        if (d === 'RIGHT') testDx = 1;

        const r = demon.y + testDy;
        const c = demon.x + testDx;
        return (
          r >= 2 &&
          r < GRID_ROWS &&
          c >= 0 &&
          c < GRID_COLS &&
          this.grid[r][c] === 0
        );
      });

      if (validDirs.length > 0) {
        // Bias towards player direction
        const bestDir = validDirs[Math.floor(Math.random() * validDirs.length)];
        demon.dir = bestDir;
      } else {
        // Dead end: reverse direction
        demon.dir = demon.dir === 'LEFT' ? 'RIGHT' : 'LEFT';
      }
    }
  }

  private updateHellDrakeFire(demon: Demon, dt: number) {
    if (demon.isFiring) {
      demon.fireTimer -= dt;
      if (demon.fireTimer <= 0) {
        demon.isFiring = false;
        demon.fireCooldown = 4.5 + Math.random() * 4;
      } else {
        // Check if Hellfire breath hits the Delver!
        const dirSign = demon.dir === 'LEFT' ? -1 : 1;
        const beamStartX = demon.x * CELL_SIZE + CELL_SIZE / 2;
        const beamEndX = beamStartX + dirSign * CELL_SIZE * 2.8;
        const beamY = demon.y * CELL_SIZE + CELL_SIZE / 2;

        const pX = this.player.x * CELL_SIZE + CELL_SIZE / 2;
        const pY = this.player.y * CELL_SIZE + CELL_SIZE / 2;

        if (
          Math.abs(pY - beamY) < CELL_SIZE * 0.5 &&
          ((dirSign > 0 && pX >= beamStartX && pX <= beamEndX) ||
            (dirSign < 0 && pX <= beamStartX && pX >= beamEndX))
        ) {
          if (this.player.isAlive && this.player.invulnerableTimer <= 0) {
            this.killPlayer('HELLFIRE_INCINERATED');
          }
        }
      }
      return;
    }

    demon.fireCooldown -= dt;
    if (demon.fireCooldown <= 0 && !demon.isPhasing) {
      // Check if player is on the same horizontal line of sight
      const rowDiff = Math.abs(this.player.y - demon.y);
      const colDiff = this.player.x - demon.x;

      if (rowDiff < 0.6) {
        const playerIsLeft = colDiff < 0;
        const facingPlayer = (playerIsLeft && demon.dir === 'LEFT') || (!playerIsLeft && demon.dir === 'RIGHT');

        if (facingPlayer && Math.abs(colDiff) < 3.2) {
          // Unleash Hellfire Breath!
          demon.isFiring = true;
          demon.fireTimer = 0.65;
          soundEngine.playDrakeFlame();
        }
      }
    }
  }

  // --- Demon Defeat & Score ---
  private destroyDemon(demon: Demon, reason: 'PUMPED' | 'SQUASHED' | 'CRUMBLED', multiplier: number = 1) {
    demon.state = 'SQUASHED';
    soundEngine.playPop();

    let points = 200;
    const depthStratum = Math.floor(demon.y / 4);

    if (reason === 'PUMPED') {
      points = 200 + depthStratum * 150;
      // Bonus if Hell Drake killed horizontally (classic Dig Dug high skill rule)
      if (demon.type === 'HELL_DRAKE' && (demon.dir === 'LEFT' || demon.dir === 'RIGHT')) {
        points *= 2;
      }
    } else if (reason === 'SQUASHED') {
      const boulderMultipliers = [1000, 2500, 4000, 7000];
      points = boulderMultipliers[Math.min(multiplier - 1, boulderMultipliers.length - 1)] || 1000;
    } else if (reason === 'CRUMBLED') {
      points = 1500; // Cave-in lure bonus!
    }

    this.addScore(points);

    // Spawn score popup
    const popupText = reason === 'CRUMBLED' ? `CAVE-IN! +${points}` : reason === 'SQUASHED' && multiplier > 1 ? `COMBO! +${points}` : `+${points}`;
    this.addFloatingText(
      popupText,
      demon.x * CELL_SIZE + CELL_SIZE / 2,
      demon.y * CELL_SIZE + CELL_SIZE / 2,
      '#facc15'
    );

    // Explosive demon blood and ember particles
    const bloodColor = demon.type === 'CACODEMON' ? '#ef4444' : '#f97316';
    this.addParticles(
      demon.x * CELL_SIZE + CELL_SIZE / 2,
      demon.y * CELL_SIZE + CELL_SIZE / 2,
      bloodColor,
      20,
      'ember'
    );
  }

  // --- Relic Mechanics ---
  private spawnRelic() {
    this.relic = {
      active: true,
      col: 7,
      row: 8,
      type: 'CHALICE',
      name: this.levelConfig.relicName,
      points: this.levelConfig.relicPoints,
      timer: 16.0, // 16 seconds to claim relic before it vanishes
    };
  }

  private updateRelic(dt: number) {
    if (!this.relic || !this.relic.active) return;

    this.relic.timer -= dt;
    if (this.relic.timer <= 0) {
      this.relic.active = false;
      return;
    }

    // Check player collection
    const pCol = Math.round(this.player.x);
    const pRow = Math.round(this.player.y);

    if (pCol === this.relic.col && pRow === this.relic.row) {
      this.addScore(this.relic.points);
      soundEngine.playRelicBonus();

      this.addFloatingText(
        `${this.relic.name}! +${this.relic.points}`,
        this.relic.col * CELL_SIZE + CELL_SIZE / 2,
        this.relic.row * CELL_SIZE + CELL_SIZE / 2,
        '#38bdf8'
      );

      this.addParticles(
        this.relic.col * CELL_SIZE + CELL_SIZE / 2,
        this.relic.row * CELL_SIZE + CELL_SIZE / 2,
        '#eab308',
        15,
        'soul'
      );

      this.relic.active = false;
    }
  }

  // --- Player Death & Respawn ---
  private killPlayer(reason: string) {
    this.player.isAlive = false;
    this.player.deathTimer = 2.2;
    this.player.maxDeathTimer = 2.2;
    this.player.lives--;
    this.releaseTether();
    this.screenShake = 1.2;
    soundEngine.playPlayerDeath();

    const deathText =
      reason === 'RADIATION_EXPLOSION'
        ? 'IRRADIATED!'
        : reason === 'CRUSHED_BY_CAVEIN'
        ? 'CAVED IN!'
        : reason === 'SQUASHED_BY_BOULDER'
        ? 'SQUASHED!'
        : reason === 'HELLFIRE_INCINERATED'
        ? 'INCINERATED!'
        : 'SLAIN!';

    this.player.deathReason = deathText;
    soundEngine.announceSlain(deathText);

    // Burst embers from player location
    this.addParticles(
      this.player.x * CELL_SIZE + CELL_SIZE / 2,
      this.player.y * CELL_SIZE + CELL_SIZE / 2,
      reason === 'RADIATION_EXPLOSION' ? '#22c55e' : '#ef4444',
      30,
      'ember'
    );
    this.onStateChange();
  }

  private respawnPlayer() {
    this.player.x = 7;
    this.player.y = 5;
    this.player.dir = 'RIGHT';
    this.player.nextDir = 'NONE';
    this.player.isAlive = true;
    this.player.invulnerableTimer = 2.5;
    this.player.deathTimer = 0;
    this.player.deathReason = '';
    this.player.surfaceRadiationTimer = 5.0;
    this.player.maxRadiationTimer = 5.0;
    this.onStateChange();
  }

  // --- Stage Clear Progression ---
  private checkStageClear(dt: number) {
    const remainingDemons = this.demons.filter((d) => d.state !== 'SQUASHED');
    if (remainingDemons.length === 0) {
      this.stageClearTimer += dt;
      if (this.stageClearTimer >= 1.2 && this.screen === 'PLAYING') {
        this.screen = 'STAGE_CLEAR';
        soundEngine.playStageClear();
        this.onStateChange();

        // Advance to next depth after brief celebration
        window.setTimeout(() => {
          if (this.screen === 'STAGE_CLEAR') {
            this.initLevel(this.levelNum + 1);
            this.screen = 'PLAYING';
            this.onStateChange();
          }
        }, 2400);
      }
    }
  }

  // --- Particles & VFX ---
  private addParticles(
    x: number,
    y: number,
    color: string,
    count: number,
    type: 'ember' | 'rock' | 'fire' | 'dust' | 'soul' = 'ember'
  ) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 20 + Math.random() * 80;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color,
        size: 1.5 + Math.random() * 3.5,
        life: 0.4 + Math.random() * 0.5,
        maxLife: 0.8,
        type,
      });
    }
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 45 * dt; // gravity

      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  private addFloatingText(text: string, x: number, y: number, color: string) {
    this.floatingTexts.push({
      id: `ft_${Date.now()}_${Math.random()}`,
      text,
      x,
      y,
      color,
      life: 1.1,
      maxLife: 1.1,
      scale: 1,
    });
  }

  private updateFloatingTexts(dt: number) {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y -= 22 * dt; // float upward
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }
}
