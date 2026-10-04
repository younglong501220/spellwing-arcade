import { 
  GameState, 
  Difficulty, 
  PlayerState, 
  Bullet, 
  EnemyBullet, 
  Enemy, 
  Item, 
  Particle, 
  FloatingText, 
  HighScoreEntry 
} from './types';
import { CHARACTERS, getCharacterById } from './characters';
import { soundEngine } from './audio';
import { GameRenderer } from './renderer';

export interface EngineCallbacks {
  onStateChange: (state: GameState) => void;
  onScoreChange: (score: number, highScore: number) => void;
  onPlayerUpdate: (lives: number, bombs: number, power: number, chargeRatio: number) => void;
  onBossUpdate: (active: boolean, hp: number, maxHp: number, name: string) => void;
  onStageChange: (stage: number) => void;
}

export class GunbirdEngine {
  public canvas: HTMLCanvasElement;
  public ctx: CanvasRenderingContext2D;

  public state: GameState = 'TITLE';
  public difficulty: Difficulty = 'NORMAL';
  public selectedCharIdx: number = 0;
  public stage: number = 1;

  public score: number = 0;
  public highScore: number = 25000;
  public highScoresList: HighScoreEntry[] = [];

  public player: PlayerState | null = null;
  public bullets: Bullet[] = [];
  public enemyBullets: EnemyBullet[] = [];
  public enemies: Enemy[] = [];
  public items: Item[] = [];
  public particles: Particle[] = [];
  public floatingTexts: FloatingText[] = [];

  public boss: Enemy | null = null;
  public bossWarningTimer: number = 0;
  public shakeTimer: number = 0;
  public bombEffectTimer: number = 0;
  public bombColor: string = '#facc15';

  public stageTime: number = 0;
  public isAutoFire: boolean = true;
  private isShootKeyDown: boolean = false;
  private nextEntityId: number = 1;

  // Background layers
  private bgY: number = 0;
  private bgClouds: Array<{ x: number; y: number; speed: number; size: number; alpha: number }> = [];
  private bgIslands: Array<{ x: number; y: number; speed: number; size: number; type: number }> = [];

  // Key tracking
  public keys: { [key: string]: boolean } = {};
  public touchStick: { x: number; y: number; active: boolean } = { x: 0, y: 0, active: false };

  private handleKeyDown: ((e: KeyboardEvent) => void) | null = null;
  private handleKeyUp: ((e: KeyboardEvent) => void) | null = null;

  private callbacks: EngineCallbacks;
  private animFrameId: number | null = null;
  private lastTimestamp: number = 0;

  public readonly WIDTH = 480;
  public readonly HEIGHT = 640;

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) throw new Error('Cannot get 2d context');
    this.ctx = context;
    this.callbacks = callbacks;

    this.loadHighScores();
    this.initBackground();
    this.setupInputs();

    this.lastTimestamp = performance.now();
    this.loop = this.loop.bind(this);
    this.animFrameId = requestAnimationFrame(this.loop);
  }

  private loadHighScores() {
    try {
      const stored = localStorage.getItem('gunbird_highscores');
      if (stored) {
        this.highScoresList = JSON.parse(stored);
        if (this.highScoresList.length > 0) {
          this.highScore = this.highScoresList[0].score;
        }
      } else {
        this.highScoresList = [
          { rank: 1, charName: 'Marion', score: 25000, date: '2026/10/01', stage: 2 },
          { rank: 2, charName: 'Valnus', score: 18500, date: '2026/09/28', stage: 1 },
          { rank: 3, charName: 'Alucard', score: 12000, date: '2026/09/20', stage: 1 },
          { rank: 4, charName: 'Yuan Nang', score: 9800, date: '2026/09/15', stage: 1 },
          { rank: 5, charName: 'Marion', score: 5000, date: '2026/09/10', stage: 1 }
        ];
        this.highScore = 25000;
        this.saveHighScores();
      }
    } catch {
      this.highScore = 25000;
    }
    this.callbacks.onScoreChange(this.score, this.highScore);
  }

  private saveHighScores() {
    try {
      localStorage.setItem('gunbird_highscores', JSON.stringify(this.highScoresList));
    } catch {
      // Storage unavailable
    }
  }

  private recordCurrentScore() {
    const char = CHARACTERS[this.selectedCharIdx];
    const newEntry: HighScoreEntry = {
      rank: 1,
      charName: char.englishName,
      score: this.score,
      date: new Date().toLocaleDateString('zh-TW'),
      stage: this.stage
    };

    const combined = [...this.highScoresList, newEntry];
    combined.sort((a, b) => b.score - a.score);
    this.highScoresList = combined.slice(0, 5).map((entry, idx) => ({
      ...entry,
      rank: idx + 1
    }));
    this.highScore = this.highScoresList[0].score;
    this.saveHighScores();
    this.callbacks.onScoreChange(this.score, this.highScore);
  }

  private initBackground() {
    this.bgClouds = Array.from({ length: 9 }, () => ({
      x: Math.random() * this.WIDTH,
      y: Math.random() * this.HEIGHT,
      speed: 0.8 + Math.random() * 1.5,
      size: 45 + Math.random() * 55,
      alpha: 0.25 + Math.random() * 0.35
    }));

    this.bgIslands = Array.from({ length: 4 }, () => ({
      x: Math.random() * this.WIDTH,
      y: Math.random() * this.HEIGHT,
      speed: 0.3 + Math.random() * 0.4,
      size: 35 + Math.random() * 45,
      type: Math.random() > 0.5 ? 1 : 0
    }));
  }

  private setupInputs() {
    this.handleKeyDown = (e: KeyboardEvent) => {
      soundEngine.init();
      this.keys[e.code] = true;

      if (this.state === 'TITLE') {
        if (['KeyJ', 'KeyZ', 'Space', 'Enter'].includes(e.code)) {
          this.setState('SELECT');
        }
      } else if (this.state === 'SELECT') {
        if (['ArrowLeft', 'KeyA'].includes(e.code)) {
          this.selectedCharIdx = (this.selectedCharIdx - 1 + CHARACTERS.length) % CHARACTERS.length;
          soundEngine.playLaser('marion');
        } else if (['ArrowRight', 'KeyD'].includes(e.code)) {
          this.selectedCharIdx = (this.selectedCharIdx + 1) % CHARACTERS.length;
          soundEngine.playLaser('marion');
        } else if (['KeyJ', 'KeyZ', 'Space', 'Enter'].includes(e.code)) {
          this.startNewGame();
        }
      } else if (this.state === 'PLAYING') {
        if (e.code === 'KeyK' || e.code === 'KeyX') {
          this.triggerBomb();
        }
        if (e.code === 'KeyL' || e.code === 'KeyC') {
          this.isAutoFire = !this.isAutoFire;
          this.addFloatingText(this.player?.x || this.WIDTH / 2, (this.player?.y || 500) - 40, this.isAutoFire ? 'AUTO-FIRE ON' : 'AUTO-FIRE OFF', '#22c55e');
        }
        if (e.code === 'KeyP' || e.code === 'Escape') {
          this.togglePause();
        }
        if (['KeyJ', 'KeyZ'].includes(e.code)) {
          this.isShootKeyDown = true;
        }
      } else if (this.state === 'PAUSED') {
        if (e.code === 'KeyP' || e.code === 'Escape') {
          this.togglePause();
        }
      } else if (['GAMEOVER', 'VICTORY'].includes(this.state)) {
        if (['KeyJ', 'KeyZ', 'Space', 'Enter'].includes(e.code)) {
          this.setState('SELECT');
        }
      }
    };

    this.handleKeyUp = (e: KeyboardEvent) => {
      this.keys[e.code] = false;

      if (['KeyJ', 'KeyZ'].includes(e.code)) {
        this.isShootKeyDown = false;
        // Release Charge Shot if charged!
        if (this.player && this.player.chargeTime >= this.player.maxCharge) {
          this.triggerChargeShot();
        }
        if (this.player) {
          this.player.chargeTime = 0;
        }
      }
    };

    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
  }

  public setState(nextState: GameState) {
    this.state = nextState;
    this.callbacks.onStateChange(nextState);

    if (nextState === 'TITLE' || nextState === 'SELECT') {
      soundEngine.playBGM('title');
    } else if (nextState === 'PLAYING') {
      soundEngine.playBGM(this.stage === 2 ? 'stage2' : 'stage1');
    } else if (nextState === 'PAUSED') {
      // Keep BGM state or mute
    } else if (nextState === 'VICTORY' || nextState === 'GAMEOVER') {
      soundEngine.stopBGM();
    }
  }

  public togglePause() {
    if (this.state === 'PLAYING') {
      this.setState('PAUSED');
    } else if (this.state === 'PAUSED') {
      this.setState('PLAYING');
    }
  }

  public setDifficulty(diff: Difficulty) {
    this.difficulty = diff;
  }

  public startNewGame() {
    const char = CHARACTERS[this.selectedCharIdx];
    this.score = 0;
    this.stage = 1;
    this.stageTime = 0;
    this.boss = null;
    this.bossWarningTimer = 0;
    this.bullets = [];
    this.enemyBullets = [];
    this.enemies = [];
    this.items = [];
    this.particles = [];
    this.floatingTexts = [];
    this.shakeTimer = 0;
    this.bombEffectTimer = 0;

    const startingLives = this.difficulty === 'EASY' ? 4 : this.difficulty === 'NORMAL' ? 3 : 2;
    const startingBombs = this.difficulty === 'EASY' ? 3 : 2;

    this.player = {
      charId: char.id,
      x: this.WIDTH / 2,
      y: this.HEIGHT - 90,
      lives: startingLives,
      maxLives: 5,
      bombs: startingBombs,
      maxBombs: 5,
      power: 1,
      invulnerableTime: 120,
      chargeTime: 0,
      maxCharge: 45,
      isCharging: 0,
      shootCooldown: 0,
      hitRadius: 4, // Precise Psikyo hitbox
      tilt: 0
    };

    this.callbacks.onScoreChange(this.score, this.highScore);
    this.callbacks.onStageChange(this.stage);
    this.callbacks.onBossUpdate(false, 0, 0, '');
    this.updatePlayerCallback();

    soundEngine.playPowerUp();
    this.setState('PLAYING');
  }

  private updatePlayerCallback() {
    if (!this.player) return;
    const chargeRatio = Math.min(1, this.player.chargeTime / this.player.maxCharge);
    this.callbacks.onPlayerUpdate(
      this.player.lives,
      this.player.bombs,
      this.player.power,
      chargeRatio
    );
  }

  // --- Actions ---

  public triggerChargeShot() {
    if (!this.player || this.player.lives <= 0) return;
    const char = CHARACTERS[this.selectedCharIdx];
    soundEngine.playChargeRelease();
    this.shakeTimer = 10;
    this.addFloatingText(this.player.x, this.player.y - 45, char.chargeSkillName, '#facc15');

    if (char.id === 'marion') {
      // Marion: 3 piercing starlight orbital beams
      for (let i = -1; i <= 1; i++) {
        this.bullets.push({
          id: this.nextEntityId++,
          x: this.player.x + i * 22,
          y: this.player.y - 20,
          vx: i * 1.5,
          vy: -15,
          damage: 32,
          radius: 14,
          color: '#f43f5e',
          type: 'laser',
          piercing: true
        });
      }
    } else if (char.id === 'valnus') {
      // Valnus: Giant twin rocket fists
      for (let i = -1; i <= 1; i += 2) {
        this.bullets.push({
          id: this.nextEntityId++,
          x: this.player.x + i * 18,
          y: this.player.y - 15,
          vx: i * 2,
          vy: -12,
          damage: 48,
          radius: 18,
          color: '#f97316',
          type: 'fist',
          piercing: false
        });
      }
    } else if (char.id === 'alucard') {
      // Alucard: 5 blood scythes fan out
      for (let i = -2; i <= 2; i++) {
        this.bullets.push({
          id: this.nextEntityId++,
          x: this.player.x + i * 12,
          y: this.player.y - 15,
          vx: i * 2.8,
          vy: -13,
          damage: 24,
          radius: 14,
          color: '#a855f7',
          type: 'scythe',
          angle: i * 0.2
        });
      }
    } else {
      // Yuan Nang: Golden Ascending Dragon energy waves
      for (let i = -1; i <= 1; i++) {
        this.bullets.push({
          id: this.nextEntityId++,
          x: this.player.x + i * 16,
          y: this.player.y - 20,
          vx: i * 1.2,
          vy: -14,
          damage: 35,
          radius: 16,
          color: '#10b981',
          type: 'wave',
          piercing: true
        });
      }
    }

    this.player.chargeTime = 0;
    this.updatePlayerCallback();
  }

  public triggerBomb() {
    if (!this.player || this.player.bombs <= 0) return;
    this.player.bombs--;
    this.bombEffectTimer = 90;
    this.player.invulnerableTime = 140;
    this.shakeTimer = 22;

    const char = CHARACTERS[this.selectedCharIdx];
    this.bombColor = char.color;
    soundEngine.playBomb();

    this.addFloatingText(this.player.x, this.player.y - 45, char.bombSkillName, '#38bdf8');

    // Bullet cancel: Turn all enemy bullets into floating score coins/stars!
    this.enemyBullets.forEach(b => {
      this.score += 60;
      this.createExplosion(b.x, b.y, 4, '#facc15', 'star');
    });
    this.enemyBullets = [];

    // Damage all enemies
    this.enemies.forEach(e => {
      e.hp -= 90;
      this.createExplosion(e.x, e.y, 8, char.color);
    });

    if (this.boss) {
      this.boss.hp -= 140;
      this.createExplosion(this.boss.x, this.boss.y, 25, char.color);
    }

    this.callbacks.onScoreChange(this.score, this.highScore);
    this.updatePlayerCallback();
  }

  // --- Main Game Loop ---
  private loop(timestamp: number) {
    const dt = Math.min((timestamp - this.lastTimestamp) / 1000, 0.1);
    this.lastTimestamp = timestamp;

    if (this.state === 'PLAYING') {
      this.update(dt);
    }
    this.render();

    this.animFrameId = requestAnimationFrame(this.loop);
  }

  private update(_dt: number) {
    this.stageTime++;

    // Background scrolling
    this.bgY += 1.8;
    this.bgClouds.forEach(c => {
      c.y += c.speed;
      if (c.y > this.HEIGHT + 60) {
        c.y = -60;
        c.x = Math.random() * this.WIDTH;
      }
    });

    this.bgIslands.forEach(island => {
      island.y += island.speed;
      if (island.y > this.HEIGHT + 70) {
        island.y = -70;
        island.x = Math.random() * this.WIDTH;
      }
    });

    if (this.shakeTimer > 0) this.shakeTimer--;
    if (this.bombEffectTimer > 0) this.bombEffectTimer--;
    if (this.bossWarningTimer > 0) this.bossWarningTimer--;

    this.updatePlayerLogic();
    this.updateBullets();
    this.updateEnemyBullets();
    this.updateEnemies();
    this.updateItems();
    this.updateParticles();
    this.updateFloatingTexts();
    this.spawnEnemyWaves();

    if (this.score > this.highScore) {
      this.highScore = this.score;
      this.callbacks.onScoreChange(this.score, this.highScore);
    }
  }

  private updatePlayerLogic() {
    if (!this.player) return;
    const p = this.player;
    const char = CHARACTERS[this.selectedCharIdx];

    // Direction input
    let dx = 0;
    let dy = 0;

    if (this.keys['ArrowLeft'] || this.keys['KeyA']) dx -= 1;
    if (this.keys['ArrowRight'] || this.keys['KeyD']) dx += 1;
    if (this.keys['ArrowUp'] || this.keys['KeyW']) dy -= 1;
    if (this.keys['ArrowDown'] || this.keys['KeyS']) dy += 1;

    // Virtual touch stick integration
    if (this.touchStick?.active && typeof this.touchStick.x === 'number' && typeof this.touchStick.y === 'number') {
      dx += this.touchStick.x;
      dy += this.touchStick.y;
    }

    // Normalize diagonal
    if (dx !== 0 && dy !== 0) {
      dx *= 0.7071;
      dy *= 0.7071;
    }

    // Tilt animation
    p.tilt = dx * 0.8;

    p.x += dx * char.speed;
    p.y += dy * char.speed;

    // Bounds clamp
    p.x = Math.max(22, Math.min(this.WIDTH - 22, p.x));
    p.y = Math.max(35, Math.min(this.HEIGHT - 35, p.y));

    if (p.invulnerableTime > 0) p.invulnerableTime--;

    // Shoot & Charge input
    const isFireHeld = this.isShootKeyDown || this.keys['KeyJ'] || this.keys['KeyZ'];
    if (isFireHeld) {
      p.chargeTime = Math.min(p.maxCharge, p.chargeTime + 1);
      if (p.chargeTime === p.maxCharge) {
        soundEngine.playChargeUp();
        this.addFloatingText(p.x, p.y - 30, 'READY!!', '#facc15');
      }
    }

    if (p.shootCooldown > 0) p.shootCooldown--;

    const shouldShoot = isFireHeld || this.isAutoFire;
    if (shouldShoot && p.shootCooldown <= 0) {
      p.shootCooldown = 7;
      this.firePlayerBullets();
    }

    this.updatePlayerCallback();
  }

  private firePlayerBullets() {
    if (!this.player) return;
    const p = this.player;
    const char = CHARACTERS[this.selectedCharIdx];
    soundEngine.playLaser(char.id);

    const pow = p.power;

    if (char.id === 'marion') {
      // Marion: Twin starlight shot + spreading magic stars + homing satellites
      this.bullets.push({
        id: this.nextEntityId++,
        x: p.x - 7,
        y: p.y - 14,
        vx: 0,
        vy: -13,
        damage: 5,
        radius: 5,
        color: '#f43f5e'
      });
      this.bullets.push({
        id: this.nextEntityId++,
        x: p.x + 7,
        y: p.y - 14,
        vx: 0,
        vy: -13,
        damage: 5,
        radius: 5,
        color: '#f43f5e'
      });

      if (pow >= 2) {
        this.bullets.push({ id: this.nextEntityId++, x: p.x - 16, y: p.y - 8, vx: -2.2, vy: -12, damage: 4, radius: 4, color: '#e11d48' });
        this.bullets.push({ id: this.nextEntityId++, x: p.x + 16, y: p.y - 8, vx: 2.2, vy: -12, damage: 4, radius: 4, color: '#e11d48' });
      }
      if (pow >= 3) {
        this.bullets.push({ id: this.nextEntityId++, x: p.x - 24, y: p.y - 2, vx: -4, vy: -11, damage: 4, radius: 4, color: '#c026d3' });
        this.bullets.push({ id: this.nextEntityId++, x: p.x + 24, y: p.y - 2, vx: 4, vy: -11, damage: 4, radius: 4, color: '#c026d3' });
      }
      if (pow >= 4) {
        // Homing star familiars
        this.bullets.push({ id: this.nextEntityId++, x: p.x - 28, y: p.y + 6, vx: -1.5, vy: -13, damage: 6, radius: 6, color: '#facc15', type: 'homing' });
        this.bullets.push({ id: this.nextEntityId++, x: p.x + 28, y: p.y + 6, vx: 1.5, vy: -13, damage: 6, radius: 6, color: '#facc15', type: 'homing' });
      }
    } else if (char.id === 'valnus') {
      // Valnus: Heavy brass vulcan cannon
      this.bullets.push({
        id: this.nextEntityId++,
        x: p.x,
        y: p.y - 16,
        vx: 0,
        vy: -14,
        damage: 8,
        radius: 7,
        color: '#f97316'
      });

      if (pow >= 2) {
        this.bullets.push({ id: this.nextEntityId++, x: p.x - 14, y: p.y - 10, vx: -1.4, vy: -13, damage: 5, radius: 5, color: '#ea580c' });
        this.bullets.push({ id: this.nextEntityId++, x: p.x + 14, y: p.y - 10, vx: 1.4, vy: -13, damage: 5, radius: 5, color: '#ea580c' });
      }
      if (pow >= 3) {
        this.bullets.push({ id: this.nextEntityId++, x: p.x - 24, y: p.y - 4, vx: -3, vy: -12, damage: 5, radius: 5, color: '#c2410c' });
        this.bullets.push({ id: this.nextEntityId++, x: p.x + 24, y: p.y - 4, vx: 3, vy: -12, damage: 5, radius: 5, color: '#c2410c' });
      }
      if (pow >= 4) {
        // Heavy super-shell
        this.bullets.push({ id: this.nextEntityId++, x: p.x, y: p.y - 22, vx: 0, vy: -16, damage: 12, radius: 10, color: '#ef4444' });
      }
    } else if (char.id === 'alucard') {
      // Alucard: Crimson sonic scythes
      this.bullets.push({ id: this.nextEntityId++, x: p.x - 6, y: p.y - 12, vx: -0.6, vy: -13, damage: 6, radius: 6, color: '#a855f7', type: 'scythe' });
      this.bullets.push({ id: this.nextEntityId++, x: p.x + 6, y: p.y - 12, vx: 0.6, vy: -13, damage: 6, radius: 6, color: '#a855f7', type: 'scythe' });

      if (pow >= 2) {
        this.bullets.push({ id: this.nextEntityId++, x: p.x - 18, y: p.y - 8, vx: -2.5, vy: -12, damage: 4, radius: 5, color: '#9333ea', type: 'scythe' });
        this.bullets.push({ id: this.nextEntityId++, x: p.x + 18, y: p.y - 8, vx: 2.5, vy: -12, damage: 4, radius: 5, color: '#9333ea', type: 'scythe' });
      }
      if (pow >= 3) {
        this.bullets.push({ id: this.nextEntityId++, x: p.x - 26, y: p.y, vx: -4.2, vy: -11, damage: 4, radius: 5, color: '#7e22ce', type: 'scythe' });
        this.bullets.push({ id: this.nextEntityId++, x: p.x + 26, y: p.y, vx: 4.2, vy: -11, damage: 4, radius: 5, color: '#7e22ce', type: 'scythe' });
      }
      if (pow >= 4) {
        this.bullets.push({ id: this.nextEntityId++, x: p.x, y: p.y - 20, vx: 0, vy: -15, damage: 10, radius: 8, color: '#dc2626', type: 'scythe' });
      }
    } else {
      // Yuan Nang: Jade dragon Chi spheres
      this.bullets.push({ id: this.nextEntityId++, x: p.x, y: p.y - 14, vx: 0, vy: -14, damage: 7, radius: 7, color: '#10b981' });

      if (pow >= 2) {
        this.bullets.push({ id: this.nextEntityId++, x: p.x - 15, y: p.y - 8, vx: -1.6, vy: -13, damage: 4, radius: 5, color: '#059669' });
        this.bullets.push({ id: this.nextEntityId++, x: p.x + 15, y: p.y - 8, vx: 1.6, vy: -13, damage: 4, radius: 5, color: '#059669' });
      }
      if (pow >= 3) {
        this.bullets.push({ id: this.nextEntityId++, x: p.x - 25, y: p.y - 2, vx: -3.5, vy: -12, damage: 4, radius: 5, color: '#047857' });
        this.bullets.push({ id: this.nextEntityId++, x: p.x + 25, y: p.y - 2, vx: 3.5, vy: -12, damage: 4, radius: 5, color: '#047857' });
      }
      if (pow >= 4) {
        this.bullets.push({ id: this.nextEntityId++, x: p.x - 12, y: p.y - 22, vx: -0.5, vy: -15, damage: 6, radius: 7, color: '#facc15' });
        this.bullets.push({ id: this.nextEntityId++, x: p.x + 12, y: p.y - 22, vx: 0.5, vy: -15, damage: 6, radius: 7, color: '#facc15' });
      }
    }
  }

  private updateBullets() {
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      if (!b) continue;

      // Homing guidance toward closest enemy
      if (b.type === 'homing') {
        const target = this.boss || (this.enemies.length > 0 ? this.enemies[0] : null);
        if (target && typeof target.x === 'number' && typeof target.y === 'number') {
          const angle = Math.atan2(target.y - b.y, target.x - b.x);
          b.vx += Math.cos(angle) * 0.45;
          b.vy += Math.sin(angle) * 0.45;
        }
      }

      b.x += b.vx;
      b.y += b.vy;

      let hit = false;

      // Check hit on standard enemies
      for (let j = this.enemies.length - 1; j >= 0; j--) {
        const e = this.enemies[j];
        if (!e) continue;
        const dist = Math.hypot(b.x - e.x, b.y - e.y);
        if (dist < e.radius + b.radius) {
          e.hp -= b.damage;
          hit = true;
          this.createExplosion(b.x, b.y, 2, b.color, 'spark');

          if (e.hp <= 0) {
            this.destroyEnemy(e, j);
          }
          break;
        }
      }

      // Check hit on boss
      if (!hit && this.boss && typeof this.boss.x === 'number') {
        const dist = Math.hypot(b.x - this.boss.x, b.y - this.boss.y);
        if (dist < this.boss.radius + b.radius) {
          this.boss.hp -= b.damage;
          hit = true;
          this.createExplosion(b.x, b.y, 3, b.color, 'spark');

          // Boss phase transition
          if (this.boss.phase === 1 && this.boss.hp <= this.boss.maxHp * 0.5) {
            this.boss.phase = 2;
            this.shakeTimer = 18;
            soundEngine.playExplosion(true);
            this.addFloatingText(this.boss.x, this.boss.y - 30, 'PHASE 2: OVERDRIVE!', '#ef4444');
            this.createExplosion(this.boss.x, this.boss.y, 20, '#ef4444');
          }

          this.callbacks.onBossUpdate(
            true,
            this.boss.hp,
            this.boss.maxHp,
            this.boss.type === 'boss_golem' ? '古代神像巨神 GIGAS GOLEM' : '空中戰艦 AERO DREADNOUGHT'
          );

          if (this.boss.hp <= 0) {
            this.destroyBoss();
            break;
          }
        }
      }

      if (hit && !b.piercing) {
        this.bullets.splice(i, 1);
      } else if (b.y < -40 || b.y > this.HEIGHT + 40 || b.x < -40 || b.x > this.WIDTH + 40) {
        this.bullets.splice(i, 1);
      }
    }
  }

  private destroyEnemy(e: Enemy, idx: number) {
    const isHeavy = e.radius > 24;
    soundEngine.playExplosion(isHeavy);
    this.createExplosion(e.x, e.y, isHeavy ? 20 : 10, '#f97316');
    this.score += e.scoreValue;
    this.addFloatingText(e.x, e.y, `+${e.scoreValue}`, '#facc15');

    // Item drop
    if (Math.random() < e.dropRate) {
      this.spawnItem(e.x, e.y);
    }

    this.enemies.splice(idx, 1);
    this.callbacks.onScoreChange(this.score, this.highScore);
  }

  private destroyBoss() {
    if (!this.boss) return;
    soundEngine.playBomb();
    this.createExplosion(this.boss.x, this.boss.y, 50, '#ef4444', 'ring');
    this.shakeTimer = 35;
    this.score += 25000;
    this.addFloatingText(this.boss.x, this.boss.y, '+25000 BOSS DEFEATED!', '#22c55e');

    // Cancel all enemy bullets to stars
    this.enemyBullets.forEach(b => {
      this.score += 100;
      this.createExplosion(b.x, b.y, 4, '#facc15', 'star');
    });
    this.enemyBullets = [];

    this.boss = null;
    this.callbacks.onBossUpdate(false, 0, 0, '');
    this.callbacks.onScoreChange(this.score, this.highScore);

    if (this.stage === 1) {
      // Transition to Stage 2
      this.setState('STAGE_CLEAR');
      setTimeout(() => {
        if (this.state === 'STAGE_CLEAR') {
          this.stage = 2;
          this.stageTime = 0;
          this.enemies = [];
          this.bullets = [];
          this.enemyBullets = [];
          this.callbacks.onStageChange(this.stage);
          this.setState('PLAYING');
        }
      }, 3500);
    } else {
      // Victory!
      this.recordCurrentScore();
      this.setState('VICTORY');
    }
  }

  private updateEnemyBullets() {
    for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
      const eb = this.enemyBullets[i];
      if (!eb) continue;

      eb.x += eb.vx;
      eb.y += eb.vy;

      // Hit player check (Strict Psikyo 4px core hitbox)
      if (this.player && this.player.invulnerableTime <= 0) {
        const dist = Math.hypot(eb.x - this.player.x, eb.y - this.player.y);
        if (dist < this.player.hitRadius + eb.radius * 0.7) {
          this.killPlayer();
          // Break immediately since killPlayer clears this.enemyBullets
          break;
        }
      }

      if (eb.y > this.HEIGHT + 30 || eb.y < -30 || eb.x < -30 || eb.x > this.WIDTH + 30) {
        this.enemyBullets.splice(i, 1);
      }
    }
  }

  private killPlayer() {
    if (!this.player) return;
    soundEngine.playPlayerDie();
    this.createExplosion(this.player.x, this.player.y, 30, '#ef4444', 'ring');
    this.shakeTimer = 22;

    this.player.lives--;
    this.player.power = Math.max(1, this.player.power - 1);
    this.player.invulnerableTime = 160;
    this.player.x = this.WIDTH / 2;
    this.player.y = this.HEIGHT - 90;

    // Clear bullets on death
    this.enemyBullets = [];

    this.updatePlayerCallback();

    if (this.player.lives < 0) {
      this.recordCurrentScore();
      this.setState('GAMEOVER');
    }
  }

  private updateEnemies() {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (!e) continue;
      e.tick++;

      if (e.pattern === 'sine') {
        e.y += e.vy;
        e.x += Math.sin(e.tick * 0.08) * 3;
      } else if (e.pattern === 'hover') {
        if (e.y < (e.targetY || 130)) {
          e.y += e.vy;
        } else {
          e.x += Math.sin(e.tick * 0.035) * 2.2;
        }
      } else if (e.pattern === 'dive') {
        e.y += e.vy;
        e.x += e.vx;
      } else {
        e.x += e.vx;
        e.y += e.vy;
      }

      // Shooting logic
      if (e.shootTimer > 0) {
        e.shootTimer--;
        if (e.shootTimer <= 0) {
          this.enemyShoot(e);
          e.shootTimer = e.shootInterval;
        }
      }

      if (e.y > this.HEIGHT + 60 || e.x < -80 || e.x > this.WIDTH + 80) {
        this.enemies.splice(i, 1);
      }
    }

    // Boss logic
    if (this.boss && typeof this.boss.x === 'number') {
      const b = this.boss;
      b.tick++;

      // Entrance
      if (b.y < 125) {
        b.y += 1.2;
      } else {
        b.x = this.WIDTH / 2 + Math.sin(b.tick * 0.02) * 110;
      }

      b.shootTimer--;
      if (b.shootTimer <= 0) {
        this.bossShoot(b);
        const isEnraged = b.phase === 2;
        b.shootTimer = isEnraged ? 32 : 46;
      }
    }
  }

  private enemyShoot(e: Enemy) {
    if (!e || !this.player) return;
    soundEngine.playEnemyShoot();
    const angle = Math.atan2(this.player.y - e.y, this.player.x - e.x);

    const speedMult = this.difficulty === 'EASY' ? 0.8 : this.difficulty === 'HARD' ? 1.25 : 1.0;

    if (e.type === 'scout_biplane') {
      // Psikyo signature fast sniper bullet aimed directly at player
      this.enemyBullets.push({
        id: this.nextEntityId++,
        x: e.x,
        y: e.y,
        vx: Math.cos(angle) * (5.2 * speedMult),
        vy: Math.sin(angle) * (5.2 * speedMult),
        radius: 4.5,
        color: '#f97316',
        isSniper: true
      });
    } else if (e.type === 'armored_blimp') {
      // 3-way to 5-way spread
      const count = this.difficulty === 'HARD' ? 5 : 3;
      const spreadStep = 0.25;
      const startOffset = -((count - 1) / 2) * spreadStep;
      for (let i = 0; i < count; i++) {
        const shotAngle = angle + startOffset + i * spreadStep;
        this.enemyBullets.push({
          id: this.nextEntityId++,
          x: e.x,
          y: e.y,
          vx: Math.cos(shotAngle) * (4.2 * speedMult),
          vy: Math.sin(shotAngle) * (4.2 * speedMult),
          radius: 5,
          color: '#38bdf8'
        });
      }
    } else if (e.type === 'steam_drone' || e.type === 'kite_fighter') {
      // Dual sniper needles
      for (let i = -1; i <= 1; i += 2) {
        this.enemyBullets.push({
          id: this.nextEntityId++,
          x: e.x + i * 10,
          y: e.y,
          vx: Math.cos(angle + i * 0.1) * (4.8 * speedMult),
          vy: Math.sin(angle + i * 0.1) * (4.8 * speedMult),
          radius: 4,
          color: '#f43f5e',
          isSniper: true
        });
      }
    }
  }

  private bossShoot(b: Enemy) {
    if (!b || typeof b.x !== 'number' || !this.player || typeof this.player.x !== 'number') return;
    soundEngine.playEnemyShoot();
    const angle = Math.atan2(this.player.y - b.y, this.player.x - b.x);
    const speedMult = this.difficulty === 'EASY' ? 0.8 : this.difficulty === 'HARD' ? 1.2 : 1.0;
    const isEnraged = b.phase === 2;

    // 1. Ring / spiral bullets
    const ringCount = isEnraged ? 18 : 12;
    for (let i = 0; i < ringCount; i++) {
      const ringAngle = (Math.PI * 2 / ringCount) * i + (b.tick * 0.06);
      this.enemyBullets.push({
        id: this.nextEntityId++,
        x: b.x,
        y: b.y,
        vx: Math.cos(ringAngle) * (3.4 * speedMult),
        vy: Math.sin(ringAngle) * (3.4 * speedMult),
        radius: 5,
        color: isEnraged ? '#ef4444' : '#a855f7'
      });
    }

    // 2. High-speed Psikyo sniper needles from arm pods
    for (let i = -1; i <= 1; i += 2) {
      this.enemyBullets.push({
        id: this.nextEntityId++,
        x: b.x + i * 35,
        y: b.y + 15,
        vx: Math.cos(angle) * (5.5 * speedMult),
        vy: Math.sin(angle) * (5.5 * speedMult),
        radius: 5,
        color: '#facc15',
        isSniper: true
      });
    }

    // Phase 2 extra: Overheat scatter burst
    if (isEnraged && b.tick % 2 === 0) {
      for (let a = -0.4; a <= 0.4; a += 0.2) {
        this.enemyBullets.push({
          id: this.nextEntityId++,
          x: b.x,
          y: b.y + 20,
          vx: Math.cos(angle + a) * (4.2 * speedMult),
          vy: Math.sin(angle + a) * (4.2 * speedMult),
          radius: 4,
          color: '#fb923c'
        });
      }
    }
  }

  private updateItems() {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      if (!it) continue;
      it.x += it.vx;
      it.y += it.vy;
      it.vy += 0.08; // gentle gravity
      it.angle += 0.05;
      it.sparkleTimer++;

      // Wall bounce
      if (it.x < 16 || it.x > this.WIDTH - 16) it.vx *= -1;

      // Pickup radius
      if (this.player && typeof this.player.x === 'number') {
        const dist = Math.hypot(it.x - this.player.x, it.y - this.player.y);
        if (dist < 34) {
          if (it.type === 'POWER') {
            soundEngine.playPowerUp();
            this.player.power = Math.min(4, this.player.power + 1);
            this.addFloatingText(it.x, it.y, 'POWER UP!', '#e11d48');
          } else if (it.type === 'BOMB') {
            soundEngine.playPowerUp();
            this.player.bombs = Math.min(5, this.player.bombs + 1);
            this.addFloatingText(it.x, it.y, 'BOMB +1', '#0284c7');
          } else if (it.type === 'COIN') {
            // Secret Psikyo Coin Sparkle Timing!
            const isFlashing = Math.floor(it.sparkleTimer / 6) % 2 === 0;
            const coinScore = isFlashing ? 2000 : 500;
            soundEngine.playCoin(isFlashing ? 2 : 1);
            this.score += coinScore;
            this.addFloatingText(it.x, it.y, `+${coinScore}`, isFlashing ? '#facc15' : '#eab308');
          } else if (it.type === 'LIFE') {
            soundEngine.playPowerUp();
            this.player.lives = Math.min(5, this.player.lives + 1);
            this.addFloatingText(it.x, it.y, 'EXTEND +1 LIFE!', '#ec4899');
          }

          this.updatePlayerCallback();
          this.callbacks.onScoreChange(this.score, this.highScore);
          this.items.splice(i, 1);
          continue;
        }
      }

      if (it.y > this.HEIGHT + 35) {
        this.items.splice(i, 1);
      }
    }
  }

  public spawnItem(x: number, y: number) {
    const rand = Math.random();
    let type: 'POWER' | 'BOMB' | 'COIN' | 'LIFE' = 'COIN';
    if (rand < 0.45) type = 'POWER';
    else if (rand < 0.8) type = 'COIN';
    else if (rand < 0.96) type = 'BOMB';
    else type = 'LIFE';

    this.items.push({
      id: this.nextEntityId++,
      type,
      x,
      y,
      vx: (Math.random() - 0.5) * 2.2,
      vy: -2.8,
      angle: 0,
      sparkleTimer: Math.floor(Math.random() * 20)
    });
  }

  private updateParticles() {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      if (!p) continue;
      p.x += p.vx;
      p.y += p.vy;
      p.life--;
      if (p.shape === 'ring') {
        p.size += 2.2;
      }
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  private updateFloatingTexts() {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      if (!ft) continue;
      ft.y -= 0.8;
      ft.life--;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  public createExplosion(x: number, y: number, count = 10, color = '#f97316', shape: 'circle' | 'spark' | 'ring' | 'star' = 'circle') {
    if (shape === 'ring') {
      this.particles.push({
        x,
        y,
        vx: 0,
        vy: 0,
        size: 8,
        color,
        alpha: 1,
        life: 25,
        maxLife: 25,
        shape: 'ring'
      });
    }

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.2 + Math.random() * 4.5;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 2 + Math.random() * 5,
        color,
        alpha: 1,
        life: 18 + Math.random() * 16,
        maxLife: 34,
        shape
      });
    }
  }

  public addFloatingText(x: number, y: number, text: string, color = '#ffffff') {
    this.floatingTexts.push({
      id: this.nextEntityId++,
      x,
      y,
      text,
      color,
      life: 45,
      maxLife: 45
    });
  }

  private spawnEnemyWaves() {
    const t = this.stageTime;

    if (this.stage === 1) {
      // --- STAGE 1 WAVES ---
      if (t === 40 || t === 180 || t === 320) {
        // Left squad
        for (let i = 0; i < 4; i++) {
          this.enemies.push({
            id: this.nextEntityId++,
            type: 'scout_biplane',
            x: 60 + i * 42,
            y: -30 - i * 30,
            vx: 0,
            vy: 3.2,
            pattern: 'sine',
            radius: 16,
            hp: 12,
            maxHp: 12,
            shootTimer: 35 + i * 10,
            shootInterval: 75,
            scoreValue: 200,
            dropRate: 0.35,
            tick: i * 10
          });
        }
      } else if (t === 100 || t === 250) {
        // Right squad
        for (let i = 0; i < 4; i++) {
          this.enemies.push({
            id: this.nextEntityId++,
            type: 'scout_biplane',
            x: this.WIDTH - 60 - i * 42,
            y: -30 - i * 30,
            vx: 0,
            vy: 3.2,
            pattern: 'sine',
            radius: 16,
            hp: 12,
            maxHp: 12,
            shootTimer: 35 + i * 10,
            shootInterval: 75,
            scoreValue: 200,
            dropRate: 0.35,
            tick: i * 10 + 20
          });
        }
      } else if (t === 200 || t === 420) {
        // Armored Blimp (mid-boss)
        this.enemies.push({
          id: this.nextEntityId++,
          type: 'armored_blimp',
          x: this.WIDTH / 2 + (Math.random() - 0.5) * 140,
          y: -60,
          vx: 0,
          vy: 1.5,
          targetY: 135,
          pattern: 'hover',
          radius: 32,
          hp: 95,
          maxHp: 95,
          shootTimer: 45,
          shootInterval: 55,
          scoreValue: 1500,
          dropRate: 0.95,
          tick: 0
        });
      } else if (t === 360) {
        // Fast Kite Fighters dive
        for (let i = 0; i < 3; i++) {
          this.enemies.push({
            id: this.nextEntityId++,
            type: 'kite_fighter',
            x: 80 + i * 140,
            y: -40,
            vx: (i - 1) * 0.8,
            vy: 4.5,
            pattern: 'dive',
            radius: 18,
            hp: 16,
            maxHp: 16,
            shootTimer: 25,
            shootInterval: 45,
            scoreValue: 350,
            dropRate: 0.4,
            tick: 0
          });
        }
      } else if (t === 560 && !this.boss) {
        // Boss Warning
        this.bossWarningTimer = 120;
        soundEngine.playBossWarning();
        soundEngine.playBGM('boss');
        this.addFloatingText(this.WIDTH / 2, this.HEIGHT / 2 - 40, '!! WARNING !!', '#ef4444');
        this.addFloatingText(this.WIDTH / 2, this.HEIGHT / 2, 'GIGAS STEAM GOLEM APPROACHING', '#facc15');

        setTimeout(() => {
          if (this.state === 'PLAYING' && !this.boss) {
            this.boss = {
              id: this.nextEntityId++,
              type: 'boss_golem',
              x: this.WIDTH / 2,
              y: -100,
              vx: 0,
              vy: 1.2,
              radius: 50,
              hp: 750,
              maxHp: 750,
              phase: 1,
              shootTimer: 60,
              shootInterval: 46,
              scoreValue: 25000,
              dropRate: 1,
              pattern: 'boss',
              tick: 0
            };
            this.callbacks.onBossUpdate(true, 750, 750, '古代神像巨神 GIGAS GOLEM');
          }
        }, 1800);
      }
    } else {
      // --- STAGE 2: AERIAL FORTRESS WAVES ---
      if (t === 30 || t === 150) {
        // Steam Drone swarm
        for (let i = 0; i < 5; i++) {
          this.enemies.push({
            id: this.nextEntityId++,
            type: 'steam_drone',
            x: 50 + i * 90,
            y: -30,
            vx: 0,
            vy: 2.8,
            pattern: 'sine',
            radius: 18,
            hp: 20,
            maxHp: 20,
            shootTimer: 30 + i * 8,
            shootInterval: 60,
            scoreValue: 400,
            dropRate: 0.45,
            tick: i * 15
          });
        }
      } else if (t === 220) {
        // Twin Heavy Blimps
        this.enemies.push({
          id: this.nextEntityId++,
          type: 'armored_blimp',
          x: 120,
          y: -60,
          vx: 0,
          vy: 1.5,
          targetY: 140,
          pattern: 'hover',
          radius: 32,
          hp: 120,
          maxHp: 120,
          shootTimer: 40,
          shootInterval: 50,
          scoreValue: 1800,
          dropRate: 0.9,
          tick: 0
        });
        this.enemies.push({
          id: this.nextEntityId++,
          type: 'armored_blimp',
          x: this.WIDTH - 120,
          y: -60,
          vx: 0,
          vy: 1.5,
          targetY: 140,
          pattern: 'hover',
          radius: 32,
          hp: 120,
          maxHp: 120,
          shootTimer: 55,
          shootInterval: 50,
          scoreValue: 1800,
          dropRate: 0.9,
          tick: 20
        });
      } else if (t === 480 && !this.boss) {
        // Stage 2 Boss Warning
        this.bossWarningTimer = 120;
        soundEngine.playBossWarning();
        soundEngine.playBGM('boss');
        this.addFloatingText(this.WIDTH / 2, this.HEIGHT / 2 - 40, '!! WARNING !!', '#ef4444');
        this.addFloatingText(this.WIDTH / 2, this.HEIGHT / 2, 'AERO DREADNOUGHT ARRIVING', '#c084fc');

        setTimeout(() => {
          if (this.state === 'PLAYING' && !this.boss) {
            this.boss = {
              id: this.nextEntityId++,
              type: 'boss_dreadnought',
              x: this.WIDTH / 2,
              y: -110,
              vx: 0,
              vy: 1.2,
              radius: 56,
              hp: 1100,
              maxHp: 1100,
              phase: 1,
              shootTimer: 60,
              shootInterval: 40,
              scoreValue: 35000,
              dropRate: 1,
              pattern: 'boss',
              tick: 0
            };
            this.callbacks.onBossUpdate(true, 1100, 1100, '空中戰艦 AERO DREADNOUGHT');
          }
        }, 1800);
      }
    }
  }

  // --- Rendering ---
  public render() {
    const ctx = this.ctx;
    ctx.save();

    // Screen Shake effect
    if (this.shakeTimer > 0) {
      const shakeAmt = this.shakeTimer * 0.9;
      const ox = (Math.random() - 0.5) * shakeAmt;
      const oy = (Math.random() - 0.5) * shakeAmt;
      ctx.translate(ox, oy);
    }

    // 1. Parallax Sky & Islands Background
    GameRenderer.drawBackground(
      ctx,
      this.WIDTH,
      this.HEIGHT,
      this.bgY,
      this.stage,
      this.bgClouds,
      this.bgIslands
    );

    // 2. State-specific rendering
    if (this.state === 'TITLE') {
      this.renderTitleOverlay(ctx);
    } else if (this.state === 'SELECT') {
      this.renderSelectOverlay(ctx);
    } else {
      // In-game entities
      GameRenderer.drawItems(ctx, this.items);
      GameRenderer.drawBullets(ctx, this.bullets, this.enemyBullets);

      this.enemies.forEach(e => {
        GameRenderer.drawEnemy(ctx, e);
      });

      if (this.boss) {
        GameRenderer.drawEnemy(ctx, this.boss);
      }

      if (this.player && this.player.lives >= 0) {
        const char = CHARACTERS[this.selectedCharIdx];
        GameRenderer.drawPlayer(ctx, this.player, char);
      }

      GameRenderer.drawParticles(ctx, this.particles);
      GameRenderer.drawFloatingTexts(ctx, this.floatingTexts);

      // Bomb Fullscreen Flash / Magic Burst
      if (this.bombEffectTimer > 0) {
        const alpha = Math.min(0.65, this.bombEffectTimer / 100);
        ctx.fillStyle = `rgba(250, 204, 21, ${alpha})`;
        ctx.fillRect(0, 0, this.WIDTH, this.HEIGHT);
      }

      // Boss Warning overlay
      if (this.bossWarningTimer > 0 && Math.floor(this.bossWarningTimer / 10) % 2 === 0) {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.2)';
        ctx.fillRect(0, 0, this.WIDTH, this.HEIGHT);
      }

      if (this.state === 'STAGE_CLEAR') {
        this.renderStageClearOverlay(ctx);
      } else if (this.state === 'GAMEOVER') {
        this.renderGameOverOverlay(ctx);
      } else if (this.state === 'VICTORY') {
        this.renderVictoryOverlay(ctx);
      }
    }

    ctx.restore();
  }

  private renderTitleOverlay(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(0, 0, this.WIDTH, this.HEIGHT);

    ctx.textAlign = 'center';

    // Logo
    ctx.shadowColor = '#f43f5e';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#fde047';
    ctx.font = '900 48px "Impact", sans-serif';
    ctx.fillText('GUNBIRD', this.WIDTH / 2, 170);

    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px "Microsoft JhengHei", "Rajdhani", sans-serif';
    ctx.fillText('武裝飛鳥：天空魔導大冒險', this.WIDTH / 2, 215);

    ctx.fillStyle = '#93c5fd';
    ctx.font = '13px monospace';
    ctx.fillText('彩京 PSIKYO 街機黃金射擊時代致敬', this.WIDTH / 2, 255);

    // Character preview sprites in title
    CHARACTERS.forEach((c, idx) => {
      const px = 100 + idx * 95;
      const py = 350;
      GameRenderer.drawPlayer(
        ctx,
        {
          charId: c.id,
          x: px,
          y: py,
          lives: 3,
          maxLives: 3,
          bombs: 2,
          maxBombs: 2,
          power: 3,
          invulnerableTime: 0,
          chargeTime: 0,
          maxCharge: 45,
          isCharging: 0,
          shootCooldown: 0,
          hitRadius: 4,
          tilt: 0
        },
        c
      );

      ctx.fillStyle = c.color;
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(c.englishName, px, py + 40);
    });

    // Blinking prompt
    if (Math.floor(Date.now() / 450) % 2 === 0) {
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 18px monospace';
      ctx.fillText('PRESS Z / J / SPACE TO START', this.WIDTH / 2, 480);
    }

    ctx.fillStyle = '#64748b';
    ctx.font = '12px monospace';
    ctx.fillText('INSERT COIN · FREE PLAY', this.WIDTH / 2, 590);
    ctx.textAlign = 'left';
  }

  private renderSelectOverlay(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.fillRect(0, 0, this.WIDTH, this.HEIGHT);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde047';
    ctx.font = '900 28px "Impact", sans-serif';
    ctx.fillText('SELECT YOUR PILOT', this.WIDTH / 2, 60);

    CHARACTERS.forEach((char, idx) => {
      const y = 100 + idx * 115;
      const isSelected = idx === this.selectedCharIdx;

      // Card frame
      ctx.fillStyle = isSelected ? 'rgba(56, 189, 248, 0.18)' : 'rgba(255, 255, 255, 0.04)';
      ctx.fillRect(25, y, this.WIDTH - 50, 105);
      ctx.strokeStyle = isSelected ? '#facc15' : '#334155';
      ctx.lineWidth = isSelected ? 3 : 1;
      ctx.strokeRect(25, y, this.WIDTH - 50, 105);

      // Character Sprite
      GameRenderer.drawPlayer(
        ctx,
        {
          charId: char.id,
          x: 65,
          y: y + 52,
          lives: 3,
          maxLives: 3,
          bombs: 2,
          maxBombs: 2,
          power: 2,
          invulnerableTime: 0,
          chargeTime: isSelected ? 30 : 0,
          maxCharge: 45,
          isCharging: 0,
          shootCooldown: 0,
          hitRadius: 4,
          tilt: 0
        },
        char
      );

      ctx.textAlign = 'left';
      ctx.fillStyle = isSelected ? '#facc15' : '#ffffff';
      ctx.font = 'bold 16px "Microsoft JhengHei", "Rajdhani"';
      ctx.fillText(`${char.name} (${char.englishName})`, 115, y + 28);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '12px monospace';
      ctx.fillText(`${char.title}`, 115, y + 48);

      ctx.fillStyle = '#38bdf8';
      ctx.font = '11px monospace';
      ctx.fillText(`速度: ${'★'.repeat(Math.round(char.speed))} | 威力: ${'★'.repeat(char.shotPower)}`, 115, y + 68);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '11px "Microsoft JhengHei"';
      ctx.fillText(`蓄力技: ${char.chargeSkillName.split(' ')[0]}`, 115, y + 88);
    });

    ctx.textAlign = 'center';
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('◄ A / D ► 選擇角色 | [Z / J] 確認出擊', this.WIDTH / 2, 605);
    ctx.textAlign = 'left';
  }

  private renderStageClearOverlay(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(0, 0, this.WIDTH, this.HEIGHT);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#22c55e';
    ctx.font = '900 38px "Impact", sans-serif';
    ctx.fillText('STAGE 1 CLEAR!!', this.WIDTH / 2, 240);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(`SCORE: ${this.score}`, this.WIDTH / 2, 290);

    ctx.fillStyle = '#fde047';
    ctx.font = '16px monospace';
    ctx.fillText('PREPARING STAGE 2: AERIAL FORTRESS...', this.WIDTH / 2, 350);
    ctx.textAlign = 'left';
  }

  private renderGameOverOverlay(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.82)';
    ctx.fillRect(0, 0, this.WIDTH, this.HEIGHT);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ef4444';
    ctx.font = '900 44px "Impact", sans-serif';
    ctx.fillText('GAME OVER', this.WIDTH / 2, 260);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(`FINAL SCORE: ${this.score}`, this.WIDTH / 2, 310);
    ctx.fillText(`HIGH SCORE: ${this.highScore}`, this.WIDTH / 2, 345);

    if (Math.floor(Date.now() / 400) % 2 === 0) {
      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 16px monospace';
      ctx.fillText('PRESS Z / J / ENTER TO CONTINUE', this.WIDTH / 2, 430);
    }
    ctx.textAlign = 'left';
  }

  private renderVictoryOverlay(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = 'rgba(6, 78, 59, 0.88)';
    ctx.fillRect(0, 0, this.WIDTH, this.HEIGHT);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#4ade80';
    ctx.font = '900 42px "Impact", sans-serif';
    ctx.fillText('MISSION COMPLETE!!', this.WIDTH / 2, 230);

    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 22px "Microsoft JhengHei"';
    ctx.fillText('恭喜拯救空之世界！天空之鳥再次翺翔！', this.WIDTH / 2, 280);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(`FINAL RECORD: ${this.score}`, this.WIDTH / 2, 335);

    ctx.fillStyle = '#a7f3d0';
    ctx.font = '16px monospace';
    ctx.fillText('PRESS Z / J TO RETURN TO SELECT', this.WIDTH / 2, 440);
    ctx.textAlign = 'left';
  }

  public destroy() {
    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
    if (this.handleKeyDown) {
      window.removeEventListener('keydown', this.handleKeyDown);
      this.handleKeyDown = null;
    }
    if (this.handleKeyUp) {
      window.removeEventListener('keyup', this.handleKeyUp);
      this.handleKeyUp = null;
    }
    soundEngine.stopBGM();
  }
}
