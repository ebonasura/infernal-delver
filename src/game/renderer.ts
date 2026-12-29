/**
 * Canvas Renderer for Infernal Delver
 * High-performance 60FPS retro arcade rendering with dynamic lighting,
 * procedural demon sprites, crumbling tunnel physics, and particle FX.
 */

import {
  CELL_SIZE,
  GRID_COLS,
  GRID_ROWS,
  Player,
  Demon,
  Boulder,
  CrumbleZone,
  Particle,
  FloatingText,
  RelicItem,
  HarpoonTether,
} from './types.ts';
import { LevelConfig } from './levels.ts';

export class GameRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private animTimer: number = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not get 2D rendering context');
    this.ctx = ctx;
  }

  public render(
    levelConfig: LevelConfig,
    grid: number[][],
    player: Player,
    demons: Demon[],
    boulders: Boulder[],
    crumbles: CrumbleZone[],
    tether: HarpoonTether,
    particles: Particle[],
    floatingTexts: FloatingText[],
    relic: RelicItem | null,
    screenShake: number
  ) {
    this.animTimer += 0.05;
    const ctx = this.ctx;
    const width = this.canvas.width;
    const height = this.canvas.height;

    ctx.save();

    // Screen Shake when boulders crash or tunnels collapse
    if (screenShake > 0) {
      const shakeX = (Math.random() - 0.5) * screenShake * 8;
      const shakeY = (Math.random() - 0.5) * screenShake * 8;
      ctx.translate(shakeX, shakeY);
    }

    // 1. Clear background (Underworld sky and deep black base)
    ctx.fillStyle = '#050404';
    ctx.fillRect(0, 0, width, height);

    // 2. Draw Surface (Rows 0 & 1: Hellgate battlements & Crimson Sky)
    this.drawSurface(ctx, levelConfig);

    // 3. Draw Subterranean Strata & Excavated Tunnels
    this.drawStrataAndTunnels(ctx, grid, levelConfig);

    // 4. Draw Crumbling Tunnel Warnings & Collapsing Cavities
    this.drawCrumbleZones(ctx, crumbles);

    // 5. Draw Relic / Underworld Treasure
    if (relic && relic.active) {
      this.drawRelic(ctx, relic);
    }

    // 6. Draw Boulders / Basalt Monoliths
    boulders.forEach((b) => this.drawBoulder(ctx, b));

    // 7. Draw Harpoon Tether (Wire & Tip)
    if (tether.active) {
      this.drawHarpoonTether(ctx, tether);
    }

    // 8. Draw Demons (Cacodemons & Hell Drakes)
    demons.forEach((demon) => this.drawDemon(ctx, demon));

    // 9. Draw Player (Hell Delver)
    if (player.isAlive) {
      this.drawPlayer(ctx, player);
    } else {
      this.drawPlayerDeath(ctx, player);
    }

    // 10. Draw Particles (Embers, Rock Debris, Smoke, Demon Blood)
    this.drawParticles(ctx, particles);

    // 11. Draw Floating Score Popups
    this.drawFloatingTexts(ctx, floatingTexts);

    // 12. Draw Centered Animated Slain Indicator
    if (!player.isAlive && player.deathTimer > 0) {
      this.drawCenteredSlainBanner(ctx, player);
    }

    ctx.restore();
  }

  // --- Surface & Sky ---
  private drawSurface(ctx: CanvasRenderingContext2D, config: LevelConfig) {
    const surfaceHeight = 2 * CELL_SIZE;

    // Fiery sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, surfaceHeight);
    skyGrad.addColorStop(0, '#1c0505');
    skyGrad.addColorStop(0.7, config.palette.sky);
    skyGrad.addColorStop(1, '#0c0202');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, this.canvas.width, surfaceHeight);

    // Sinister ruined spires in the distance
    ctx.fillStyle = '#110303';
    ctx.beginPath();
    ctx.moveTo(10, surfaceHeight);
    ctx.lineTo(30, 20);
    ctx.lineTo(50, surfaceHeight);
    ctx.moveTo(80, surfaceHeight);
    ctx.lineTo(110, 10);
    ctx.lineTo(140, surfaceHeight);
    ctx.moveTo(420, surfaceHeight);
    ctx.lineTo(460, 15);
    ctx.lineTo(500, surfaceHeight);
    ctx.fill();

    // Hellgate Surface Exit at top-left (where fleeing demons attempt to escape)
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    ctx.fillStyle = '#220808';
    ctx.strokeRect(10, 8, 48, 54);
    ctx.fillRect(10, 8, 48, 54);

    // Portal arch inside escape exit
    ctx.fillStyle = '#450a0a';
    ctx.beginPath();
    ctx.arc(34, 40, 18, Math.PI, 0);
    ctx.lineTo(52, 62);
    ctx.lineTo(16, 62);
    ctx.closePath();
    ctx.fill();

    // Portal glow
    const pulse = Math.sin(this.animTimer * 2) * 0.2 + 0.5;
    ctx.fillStyle = `rgba(239, 68, 68, ${pulse})`;
    ctx.font = '8px "Press Start 2P", monospace';
    ctx.fillText('EXIT', 20, 24);

    // Ground line dividing surface and subterranean earth
    ctx.fillStyle = '#26130e';
    ctx.fillRect(0, surfaceHeight - 4, this.canvas.width, 4);
    ctx.strokeStyle = config.palette.rimGlow;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, surfaceHeight);
    ctx.lineTo(this.canvas.width, surfaceHeight);
    ctx.stroke();
  }

  // --- Subterranean Strata & Excavated Tunnels ---
  private drawStrataAndTunnels(
    ctx: CanvasRenderingContext2D,
    grid: number[][],
    config: LevelConfig
  ) {
    const strataColors = [
      '#000000',
      config.palette.strata1,
      config.palette.strata2,
      config.palette.strata3,
      config.palette.strata4,
    ];

    for (let r = 2; r < GRID_ROWS; r++) {
      const y = r * CELL_SIZE;

      for (let c = 0; c < GRID_COLS; c++) {
        const x = c * CELL_SIZE;
        const cell = grid[r][c];

        if (cell > 0) {
          // SOLID EARTH / STRATA
          ctx.fillStyle = strataColors[cell] || '#2a1a16';
          ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE);

          // Subtle organic texture on solid blocks
          ctx.fillStyle = 'rgba(0,0,0,0.18)';
          ctx.fillRect(x + 2, y + 2, CELL_SIZE - 4, CELL_SIZE - 4);

          // Ember specks and veins in rock
          if ((c * 7 + r * 13) % 5 === 0) {
            ctx.fillStyle = 'rgba(249, 115, 22, 0.25)';
            ctx.fillRect(x + 8, y + 12, 3, 2);
          } else if ((c * 11 + r * 3) % 7 === 0) {
            ctx.fillStyle = 'rgba(234, 179, 8, 0.18)';
            ctx.fillRect(x + 18, y + 20, 2, 2);
          }
        } else {
          // EXCAVATED TUNNEL
          ctx.fillStyle = config.palette.tunnelBg;
          ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE);

          // Inner shadow on tunnel walls to give 3D depth
          this.drawTunnelEdgeShadow(ctx, grid, c, r, x, y);
        }
      }
    }
  }

  private drawTunnelEdgeShadow(
    ctx: CanvasRenderingContext2D,
    grid: number[][],
    c: number,
    r: number,
    x: number,
    y: number
  ) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';

    // Ceiling wall above
    if (r > 2 && grid[r - 1][c] > 0) {
      ctx.fillRect(x, y, CELL_SIZE, 4);
    }
    // Left wall
    if (c > 0 && grid[r][c - 1] > 0) {
      ctx.fillRect(x, y, 4, CELL_SIZE);
    }
    // Right wall
    if (c < GRID_COLS - 1 && grid[r][c + 1] > 0) {
      ctx.fillRect(x + CELL_SIZE - 4, y, 4, CELL_SIZE);
    }
    // Floor wall
    if (r < GRID_ROWS - 1 && grid[r + 1][c] > 0) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
      ctx.fillRect(x, y + CELL_SIZE - 3, CELL_SIZE, 3);
    }
  }

  // --- Crumbling Tunnel Zones ---
  private drawCrumbleZones(ctx: CanvasRenderingContext2D, crumbles: CrumbleZone[]) {
    crumbles.forEach((cr) => {
      const x = cr.col * CELL_SIZE;
      const y = cr.row * CELL_SIZE;

      if (cr.state === 'WARNING') {
        // Warning tremor: ceiling fracturing with red warning pulse
        const pulse = Math.sin(this.animTimer * 12) * 0.5 + 0.5;

        ctx.fillStyle = `rgba(239, 68, 68, ${pulse * 0.35})`;
        ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE);

        // Cracks on the ceiling
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 4, y);
        ctx.lineTo(x + 14, y + 8);
        ctx.lineTo(x + 22, y + 4);
        ctx.lineTo(x + 32, y + 10);
        ctx.stroke();

        // Warning skull / caution indicator
        ctx.fillStyle = '#fca5a5';
        ctx.font = '9px "Press Start 2P", monospace';
        ctx.fillText('!', x + 14, y + 20);

        // Falling dust dots
        ctx.fillStyle = '#f87171';
        for (let i = 0; i < 4; i++) {
          const dustY = y + ((this.animTimer * 40 + i * 8) % CELL_SIZE);
          const dustX = x + 6 + i * 7;
          ctx.fillRect(dustX, dustY, 2, 2);
        }
      } else if (cr.state === 'COLLAPSING') {
        // Active cave-in collapse: tumbling jagged rocks crushing the corridor!
        ctx.fillStyle = 'rgba(185, 28, 28, 0.6)';
        ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE);

        // Falling heavy rock chunks
        ctx.fillStyle = '#442211';
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 1;

        const rockY = y + ((1 - cr.collapsingTimer / 0.8) * CELL_SIZE);
        ctx.beginPath();
        ctx.rect(x + 4, Math.min(y + CELL_SIZE - 12, rockY), 28, 14);
        ctx.fill();
        ctx.stroke();

        // Dust clouds
        ctx.fillStyle = 'rgba(239, 68, 68, 0.4)';
        ctx.beginPath();
        ctx.arc(x + 12, y + CELL_SIZE - 6, 10, 0, Math.PI * 2);
        ctx.arc(x + 24, y + CELL_SIZE - 6, 12, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }

  // --- Boulders / Basalt Monoliths ---
  private drawBoulder(ctx: CanvasRenderingContext2D, boulder: Boulder) {
    if (boulder.state === 'DESTROYED') return;

    let x = boulder.col * CELL_SIZE;
    let y = boulder.exactY;

    // Shaking tremor when player digs underneath
    if (boulder.state === 'SHAKING') {
      x += (Math.random() - 0.5) * 4;
      y += (Math.random() - 0.5) * 3;
    }

    ctx.save();
    ctx.translate(x + CELL_SIZE / 2, y + CELL_SIZE / 2);

    // Basalt Boulder Body
    ctx.fillStyle = '#382e2b';
    ctx.beginPath();
    ctx.arc(0, 0, CELL_SIZE * 0.45, 0, Math.PI * 2);
    ctx.fill();

    // Jagged basalt rim
    ctx.strokeStyle = boulder.state === 'SHAKING' ? '#ef4444' : '#1c1513';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Carved Demonic Gargoyle Rune on the boulder
    ctx.fillStyle = boulder.state === 'SHAKING' ? '#f87171' : '#78716c';
    ctx.beginPath();
    // Eyes
    ctx.arc(-5, -3, 2.5, 0, Math.PI * 2);
    ctx.arc(5, -3, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Snarl
    ctx.strokeStyle = boulder.state === 'SHAKING' ? '#f87171' : '#78716c';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-7, 5);
    ctx.lineTo(0, 2);
    ctx.lineTo(7, 5);
    ctx.stroke();

    // Motion streaks if falling
    if (boulder.state === 'FALLING') {
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-10, -CELL_SIZE * 0.4);
      ctx.lineTo(-10, -CELL_SIZE * 0.8);
      ctx.moveTo(10, -CELL_SIZE * 0.4);
      ctx.lineTo(10, -CELL_SIZE * 0.8);
      ctx.stroke();
    }

    ctx.restore();
  }

  // --- Harpoon Tether & Brimstone Wire ---
  private drawHarpoonTether(ctx: CanvasRenderingContext2D, tether: HarpoonTether) {
    ctx.save();

    // Pulsating brimstone beam
    const glow = Math.sin(this.animTimer * 20) * 0.3 + 0.7;
    ctx.strokeStyle = `rgba(249, 115, 22, ${glow})`;
    ctx.lineWidth = 3;

    ctx.beginPath();
    ctx.moveTo(tether.startX, tether.startY);
    ctx.lineTo(tether.endX, tether.endY);
    ctx.stroke();

    // Core white-hot tether filament
    ctx.strokeStyle = '#fff7ed';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Harpoon tip / barbed lance head
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(tether.endX, tether.endY, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // --- Demons (Cacodemons & Hell Drakes) ---
  private drawDemon(ctx: CanvasRenderingContext2D, demon: Demon) {
    if (demon.state === 'SQUASHED') return;

    const x = demon.x * CELL_SIZE + CELL_SIZE / 2;
    const y = demon.y * CELL_SIZE + CELL_SIZE / 2;

    ctx.save();
    ctx.translate(x, y);

    // Inflation scale calculation
    const scaleFactor = 1 + demon.inflateStage * 0.32;
    ctx.scale(scaleFactor, scaleFactor);

    // Ethereal Phasing Glow when floating through solid rock
    if (demon.isPhasing) {
      ctx.shadowColor = '#a855f7';
      ctx.shadowBlur = 15;
      ctx.globalAlpha = 0.8;
    }

    if (demon.type === 'CACODEMON') {
      this.drawCacodemonSprite(ctx, demon);
    } else {
      this.drawHellDrakeSprite(ctx, demon);
    }

    // Danger glow when at stage 3 (one pump away from bursting!)
    if (demon.inflateStage === 3) {
      const dangerFlash = Math.sin(this.animTimer * 30) * 0.5 + 0.5;
      ctx.strokeStyle = `rgba(255, 255, 255, ${dangerFlash})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();

    // Hell Drake Flame Breath Attack
    if (demon.type === 'HELL_DRAKE' && demon.isFiring) {
      this.drawHellfireBreath(ctx, demon);
    }
  }

  private drawCacodemonSprite(ctx: CanvasRenderingContext2D, demon: Demon) {
    const isPhasing = demon.isPhasing;

    // Body: Round demonic orb
    ctx.fillStyle = isPhasing ? '#9333ea' : '#dc2626';
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();

    // Shading rim
    ctx.strokeStyle = isPhasing ? '#c084fc' : '#7f1d1d';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Horns
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    // Left horn
    ctx.moveTo(-8, -9);
    ctx.lineTo(-14, -17);
    ctx.lineTo(-3, -11);
    // Right horn
    ctx.moveTo(8, -9);
    ctx.lineTo(14, -17);
    ctx.lineTo(3, -11);
    ctx.fill();

    // Single cyclopean demonic eye
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(0, -1, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // Pupil looking towards movement direction
    let pupilX = 0;
    let pupilY = 0;
    if (demon.dir === 'LEFT') pupilX = -2.5;
    if (demon.dir === 'RIGHT') pupilX = 2.5;
    if (demon.dir === 'UP') pupilY = -2.5;
    if (demon.dir === 'DOWN') pupilY = 2;

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(pupilX, -1 + pupilY, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Sinister fanged maw
    ctx.fillStyle = '#450a0a';
    ctx.beginPath();
    ctx.arc(0, 6, 5, 0, Math.PI);
    ctx.fill();

    // Sharp white fangs
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-3, 6);
    ctx.lineTo(-1.5, 9);
    ctx.lineTo(0, 6);
    ctx.lineTo(1.5, 9);
    ctx.lineTo(3, 6);
    ctx.fill();
  }

  private drawHellDrakeSprite(ctx: CanvasRenderingContext2D, demon: Demon) {
    const isPhasing = demon.isPhasing;
    const facingLeft = demon.dir === 'LEFT';

    ctx.save();
    if (facingLeft) {
      ctx.scale(-1, 1);
    }

    // Undulation wave based on animation timer
    const undulateSpeed = 10;
    const anim = this.animTimer * undulateSpeed;

    // Worm Segments (Tail to Head)
    // 4 body segments + 1 flared maw head
    const segments = [
      { x: -14, radius: 5.5, yOff: Math.sin(anim - 2.4) * 2.5 },
      { x: -8,  radius: 7.0, yOff: Math.sin(anim - 1.6) * 3.0 },
      { x: -1,  radius: 8.5, yOff: Math.sin(anim - 0.8) * 3.0 },
      { x: 6,   radius: 9.5, yOff: Math.sin(anim) * 2.2 },
    ];

    // 1. Draw connecting molten body core behind plates
    ctx.fillStyle = isPhasing ? '#9333ea' : '#ea580c';
    ctx.beginPath();
    segments.forEach((seg, idx) => {
      if (idx === 0) ctx.moveTo(seg.x, seg.yOff);
      else ctx.lineTo(seg.x, seg.yOff);
    });
    ctx.lineTo(12, 0);
    ctx.lineWidth = 10;
    ctx.strokeStyle = isPhasing ? '#a855f7' : '#f97316';
    ctx.stroke();

    // 2. Draw each segmented chitinous worm ring
    segments.forEach((seg, i) => {
      ctx.save();
      ctx.translate(seg.x, seg.yOff);

      // Outer chitin plate ring
      ctx.fillStyle = isPhasing ? '#581c87' : '#7c2d12';
      ctx.beginPath();
      ctx.arc(0, 0, seg.radius, 0, Math.PI * 2);
      ctx.fill();

      // Ring edge highlight
      ctx.strokeStyle = isPhasing ? '#c084fc' : '#c2410c';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Inner glowing magma ring band
      ctx.fillStyle = isPhasing ? '#c084fc' : '#f59e0b';
      ctx.beginPath();
      ctx.arc(0, 0, seg.radius * 0.5, 0, Math.PI * 2);
      ctx.fill();

      // Dorsal worm spines / barbed bristles
      ctx.fillStyle = isPhasing ? '#a855f7' : '#451a03';
      ctx.beginPath();
      ctx.moveTo(-2, -seg.radius);
      ctx.lineTo(0, -seg.radius - 4);
      ctx.lineTo(2, -seg.radius);
      ctx.fill();

      // Ventral crawling bristles
      ctx.beginPath();
      ctx.moveTo(-1, seg.radius);
      ctx.lineTo(0, seg.radius + 3);
      ctx.lineTo(1, seg.radius);
      ctx.fill();

      ctx.restore();
    });

    // 3. Worm Head & Tooth-Lined Lamprey Maw (Front at x: 12)
    const headY = Math.sin(anim + 0.4) * 1.5;
    ctx.save();
    ctx.translate(12, headY);

    // Flared head bulb
    ctx.fillStyle = isPhasing ? '#7e22ce' : '#9a3412';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = isPhasing ? '#e9d5ff' : '#ea580c';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Tooth-lined circular maw cavity
    ctx.fillStyle = '#260505';
    ctx.beginPath();
    ctx.arc(3, 0, 7.5, 0, Math.PI * 2);
    ctx.fill();

    // Fiery molten gullet (charges up when firing!)
    const isChargingFire = demon.isFiring;
    const gulletGlow = isChargingFire ? '#ffffff' : '#f97316';
    ctx.fillStyle = gulletGlow;
    ctx.beginPath();
    ctx.arc(4, 0, isChargingFire ? 5.5 : 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Sharp inward-pointing concentric fangs around the circular maw
    ctx.fillStyle = '#ffffff';
    const numFangs = 6;
    for (let f = 0; f < numFangs; f++) {
      const angle = (f / numFangs) * Math.PI * 2;
      const fangOuterX = 3 + Math.cos(angle) * 7.5;
      const fangOuterY = Math.sin(angle) * 7.5;
      const fangInnerX = 3 + Math.cos(angle) * 3.5;
      const fangInnerY = Math.sin(angle) * 3.5;

      ctx.beginPath();
      ctx.moveTo(fangOuterX, fangOuterY);
      ctx.lineTo(fangInnerX, fangInnerY);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Cluster of glowing demonic worm eyes around the collar
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(-2, -5, 1.5, 0, Math.PI * 2);
    ctx.arc(-4, -2, 1.5, 0, Math.PI * 2);
    ctx.arc(-2, 5, 1.5, 0, Math.PI * 2);
    ctx.arc(-4, 2, 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    ctx.restore();
  }

  private drawHellfireBreath(ctx: CanvasRenderingContext2D, demon: Demon) {
    const dirSign = demon.dir === 'LEFT' ? -1 : 1;
    const startX = demon.x * CELL_SIZE + CELL_SIZE / 2 + dirSign * 12;
    const startY = demon.y * CELL_SIZE + CELL_SIZE / 2;
    const beamLength = CELL_SIZE * 2.8;

    ctx.save();

    // Searing flame core gradient
    const grad = ctx.createLinearGradient(
      startX,
      startY,
      startX + dirSign * beamLength,
      startY
    );
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.2, '#fef08a');
    grad.addColorStop(0.45, '#f97316');
    grad.addColorStop(0.85, '#dc2626');
    grad.addColorStop(1, 'rgba(220, 38, 38, 0)');

    // Turbulent flame blast shape
    const flicker = Math.sin(this.animTimer * 40) * 3;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(startX, startY - 4);
    ctx.quadraticCurveTo(
      startX + dirSign * (beamLength * 0.5),
      startY - 16 + flicker,
      startX + dirSign * beamLength,
      startY - 12
    );
    ctx.lineTo(startX + dirSign * beamLength, startY + 12);
    ctx.quadraticCurveTo(
      startX + dirSign * (beamLength * 0.5),
      startY + 16 - flicker,
      startX,
      startY + 4
    );
    ctx.closePath();
    ctx.fill();

    // Inner blinding white core jet
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(startX + dirSign * (beamLength * 0.7), startY);
    ctx.stroke();

    ctx.restore();
  }

  // --- Player (Hell Delver) ---
  private drawPlayer(ctx: CanvasRenderingContext2D, player: Player) {
    const x = player.x * CELL_SIZE + CELL_SIZE / 2;
    const y = player.y * CELL_SIZE + CELL_SIZE / 2;

    ctx.save();
    ctx.translate(x, y);

    // Invulnerability flashing after respawn
    if (player.invulnerableTimer > 0) {
      if (Math.floor(this.animTimer * 20) % 2 === 0) {
        ctx.globalAlpha = 0.4;
      }
    }

    // Orient Delver according to direction
    const facingLeft = player.dir === 'LEFT';
    if (facingLeft) {
      ctx.scale(-1, 1);
    }

    // Heavy Gothic Armor Plate
    ctx.fillStyle = '#44403c'; // Dark steel plate
    ctx.beginPath();
    ctx.roundRect(-8, -4, 16, 16, 3);
    ctx.fill();

    // Brimstone Compressor Tank on back
    ctx.fillStyle = '#b45309';
    ctx.fillRect(-12, -2, 5, 12);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-11, 1, 3, 6);

    // Horned Greathelm
    ctx.fillStyle = '#292524';
    ctx.beginPath();
    ctx.arc(0, -6, 8, 0, Math.PI * 2);
    ctx.fill();

    // Crimson Visor Slit (glowing eye of the delver)
    ctx.fillStyle = '#f87171';
    ctx.fillRect(facingLeft ? -6 : 1, -8, 5, 2.5);

    // Holy Brimstone Lance in hand
    ctx.fillStyle = '#d97706';
    ctx.fillRect(4, 2, 10, 3);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(18, 3.5);
    ctx.lineTo(14, 7);
    ctx.fill();

    // Walking animation legs
    const legOffset = Math.sin(player.walkFrame * 0.8) * 4;
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(-5, 12, 4, 5 + legOffset);
    ctx.fillRect(1, 12, 4, 5 - legOffset);

    // Surface Radiation Hazard Alert & Countdown
    if (player.surfaceRadiationTimer < player.maxRadiationTimer) {
      this.drawPlayerRadiationWarning(ctx, player);
    }

    ctx.restore();
  }

  private drawPlayerRadiationWarning(ctx: CanvasRenderingContext2D, player: Player) {
    const timeLeft = player.surfaceRadiationTimer;
    const maxTime = player.maxRadiationTimer || 5.0;
    const isCritical = timeLeft < 2.2;

    ctx.save();

    // Counter-flip horizontal scale so badge and text remain upright when facing left
    if (player.dir === 'LEFT') {
      ctx.scale(-1, 1);
    }

    // Searing radiation ionization halo around character
    const pulse = Math.sin(this.animTimer * (isCritical ? 35 : 18)) * 0.3 + 0.6;
    ctx.strokeStyle = isCritical ? `rgba(239, 68, 68, ${pulse})` : `rgba(34, 197, 94, ${pulse})`;
    ctx.lineWidth = isCritical ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.arc(0, 4, 18, 0, Math.PI * 2);
    ctx.stroke();

    // Floating Radiation Countdown Badge
    ctx.fillStyle = 'rgba(10, 4, 4, 0.9)';
    ctx.beginPath();
    ctx.roundRect(-24, -30, 48, 14, 3);
    ctx.fill();

    ctx.strokeStyle = isCritical ? '#ef4444' : '#22c55e';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Text: ☢ 4.8s
    ctx.font = '7px "Press Start 2P", monospace';
    ctx.fillStyle = isCritical ? '#fca5a5' : '#86efac';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`☢ ${timeLeft.toFixed(1)}s`, 0, -22);

    // Mini countdown gauge bar
    const ratio = Math.max(0, Math.min(1, timeLeft / maxTime));
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(-22, -14, 44, 2.5);

    ctx.fillStyle = isCritical ? '#ef4444' : '#22c55e';
    ctx.fillRect(-22, -14, 44 * ratio, 2.5);

    ctx.restore();
  }

  private drawPlayerDeath(ctx: CanvasRenderingContext2D, player: Player) {
    const x = player.x * CELL_SIZE + CELL_SIZE / 2;
    const y = player.y * CELL_SIZE + CELL_SIZE / 2;

    ctx.save();
    ctx.translate(x, y);

    // Disintegrating into holy embers
    const progress = 1 - (player.deathTimer / (player.maxDeathTimer || 2.2));
    ctx.fillStyle = `rgba(239, 68, 68, ${Math.max(0, 1 - progress)})`;
    ctx.beginPath();
    ctx.arc(0, 0, 10 + progress * 24, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // --- Centered Animated SLAIN Indicator ---
  private drawCenteredSlainBanner(ctx: CanvasRenderingContext2D, player: Player) {
    const width = this.canvas.width;
    const height = this.canvas.height;
    const centerX = width / 2;
    const centerY = height / 2;

    const maxDuration = player.maxDeathTimer || 2.2;
    const elapsed = maxDuration - player.deathTimer;
    const isEnding = player.deathTimer < 0.45;
    const alpha = isEnding ? Math.max(0, player.deathTimer / 0.45) : 1.0;

    // Scale-in slam punch in first 0.32 seconds
    let scale = 1.0;
    if (elapsed < 0.32) {
      const slamProgress = elapsed / 0.32;
      // Overshoot slam: drops from 2.5 down to 1.0
      scale = 1.0 + (1 - slamProgress) * (1 - slamProgress) * 1.5;
    } else {
      // Menacing breathing pulse
      scale = 1.0 + Math.sin(this.animTimer * 9) * 0.04;
    }

    ctx.save();
    ctx.globalAlpha = alpha;

    // 1. Full-screen edge blood-red vignette flash
    const vignetteGrad = ctx.createRadialGradient(
      centerX,
      centerY,
      height * 0.2,
      centerX,
      centerY,
      height * 0.7
    );
    vignetteGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignetteGrad.addColorStop(0.7, 'rgba(127, 29, 29, 0.3)');
    vignetteGrad.addColorStop(1, 'rgba(69, 10, 10, 0.75)');
    ctx.fillStyle = vignetteGrad;
    ctx.fillRect(0, 0, width, height);

    // 2. Translucent widescreen obsidian banner across center
    const bannerHeight = 124;
    const bannerY = centerY - bannerHeight / 2;

    ctx.fillStyle = 'rgba(12, 6, 6, 0.88)';
    ctx.fillRect(0, bannerY, width, bannerHeight);

    // Subtle dark gradient wash across banner
    const bannerGrad = ctx.createLinearGradient(0, bannerY, 0, bannerY + bannerHeight);
    bannerGrad.addColorStop(0, 'rgba(239, 68, 68, 0.25)');
    bannerGrad.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
    bannerGrad.addColorStop(1, 'rgba(239, 68, 68, 0.25)');
    ctx.fillStyle = bannerGrad;
    ctx.fillRect(0, bannerY, width, bannerHeight);

    // Glowing blood-red hairline borders
    const borderGlow = Math.sin(this.animTimer * 12) * 0.3 + 0.7;
    ctx.strokeStyle = `rgba(239, 68, 68, ${borderGlow})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, bannerY);
    ctx.lineTo(width, bannerY);
    ctx.moveTo(0, bannerY + bannerHeight);
    ctx.lineTo(width, bannerY + bannerHeight);
    ctx.stroke();

    // Secondary inner gold accent lines
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, bannerY + 3);
    ctx.lineTo(width, bannerY + 3);
    ctx.moveTo(0, bannerY + bannerHeight - 3);
    ctx.lineTo(width, bannerY + bannerHeight - 3);
    ctx.stroke();

    // 3. Render Animated Main Text & Subtext centered
    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.scale(scale, scale);

    // Top ornamental accent rune
    ctx.font = '10px "Press Start 2P", monospace';
    ctx.fillStyle = '#f87171';
    ctx.textAlign = 'center';
    ctx.fillText('—  ☠  —', 0, -28);

    // Main Title Text (e.g. "SLAIN!", "INCINERATED!", "CAVED IN!")
    const deathTitle = player.deathReason || 'SLAIN!';
    
    // Choose font size based on text length to guarantee fit
    let fontSize = 32;
    if (deathTitle.length > 8) fontSize = 24;
    if (deathTitle.length > 12) fontSize = 20;

    ctx.font = `${fontSize}px "Press Start 2P", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Deep drop shadow glow
    ctx.shadowColor = '#dc2626';
    ctx.shadowBlur = 24 + Math.sin(this.animTimer * 15) * 8;

    // Thick bevel outline
    ctx.strokeStyle = '#050202';
    ctx.lineWidth = 8;
    ctx.strokeText(deathTitle, 0, 2);

    // Fiery tri-color vertical gradient fill
    const textGrad = ctx.createLinearGradient(0, -fontSize / 2, 0, fontSize / 2);
    textGrad.addColorStop(0, '#ffffff');
    textGrad.addColorStop(0.2, '#fef08a');
    textGrad.addColorStop(0.55, '#f97316');
    textGrad.addColorStop(1, '#dc2626');

    ctx.fillStyle = textGrad;
    ctx.fillText(deathTitle, 0, 2);

    // Reset shadow for subtext
    ctx.shadowBlur = 0;

    // Subtext: Lives remaining or Final Breath
    ctx.font = '9px "Press Start 2P", monospace';
    if (player.lives > 0) {
      ctx.fillStyle = '#facc15';
      ctx.fillText(`LIVES REMAINING: ${player.lives}`, 0, 34);
    } else {
      ctx.fillStyle = '#ef4444';
      ctx.fillText('FINAL BREATH CONSUMED', 0, 34);
    }

    ctx.restore();

    ctx.restore();
  }

  // --- Relic Item ---
  private drawRelic(ctx: CanvasRenderingContext2D, relic: RelicItem) {
    const x = relic.col * CELL_SIZE + CELL_SIZE / 2;
    const y = relic.row * CELL_SIZE + CELL_SIZE / 2 + Math.sin(this.animTimer * 4) * 3;

    ctx.save();
    ctx.translate(x, y);

    // Golden halo glow
    ctx.shadowColor = '#eab308';
    ctx.shadowBlur = 12;

    // Chalice base
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(0, -4, 9, 0, Math.PI);
    ctx.fill();

    // Stem & Foot
    ctx.fillRect(-2, 5, 4, 6);
    ctx.fillRect(-6, 11, 12, 3);

    // Blood / Wine inside chalice
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-6, -5, 12, 3);

    ctx.restore();
  }

  // --- Particles & Explosions ---
  private drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]) {
    particles.forEach((p) => {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = alpha;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1.0;
  }

  // --- Floating Score Popups ---
  private drawFloatingTexts(ctx: CanvasRenderingContext2D, texts: FloatingText[]) {
    texts.forEach((ft) => {
      const alpha = Math.max(0, ft.life / ft.maxLife);
      ctx.fillStyle = ft.color;
      ctx.globalAlpha = alpha;
      ctx.font = '10px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(ft.text, ft.x, ft.y);
    });
    ctx.globalAlpha = 1.0;
  }
}
