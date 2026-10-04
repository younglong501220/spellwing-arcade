/**
 * Procedural Canvas Vector/Pixel Renderer for Gunbird STG
 */

import { CharacterDef, Enemy, Item, Particle, FloatingText, Bullet, EnemyBullet, PlayerState } from './types';

export class GameRenderer {
  public static drawBackground(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    bgY: number,
    stage: number,
    clouds: Array<{ x: number; y: number; speed: number; size: number; alpha: number }>,
    islands: Array<{ x: number; y: number; speed: number; size: number; type: number }>
  ) {
    // 1. Sky Gradient based on stage
    const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
    if (stage === 1) {
      // Stage 1: Cloud Sea & Radiant Golden Sky
      skyGrad.addColorStop(0, '#0f172a'); // deep navy top
      skyGrad.addColorStop(0.3, '#1e3a8a'); // rich cobalt
      skyGrad.addColorStop(0.7, '#0284c7'); // sky cyan
      skyGrad.addColorStop(1, '#bae6fd'); // pale cloud horizon
    } else {
      // Stage 2: Twilight Aerial Fortress
      skyGrad.addColorStop(0, '#180e29'); // dark twilight purple
      skyGrad.addColorStop(0.4, '#4c1d95'); // royal violet
      skyGrad.addColorStop(0.8, '#c026d3'); // sunset fuchsia
      skyGrad.addColorStop(1, '#f97316'); // glowing dusk amber
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    // 2. Far floating islands / airships
    islands.forEach(island => {
      if (!island || typeof island.x !== 'number' || typeof island.y !== 'number') return;
      ctx.save();
      ctx.translate(island.x, island.y);
      ctx.globalAlpha = 0.45;

      // Island base rock
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(-island.size * 0.8, 0);
      ctx.lineTo(island.size * 0.8, 0);
      ctx.lineTo(island.size * 0.4, island.size * 0.7);
      ctx.lineTo(-island.size * 0.3, island.size * 0.8);
      ctx.closePath();
      ctx.fill();

      // Island green top
      ctx.fillStyle = stage === 1 ? '#15803d' : '#831843';
      ctx.fillRect(-island.size * 0.8, -4, island.size * 1.6, 6);

      // Steampunk architecture on island
      if (island.type === 0) {
        // Windmill
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-6, -20, 12, 18);
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.5;
        const spin = (Date.now() * 0.003);
        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.lineTo(Math.cos(spin) * 14, -18 + Math.sin(spin) * 14);
        ctx.moveTo(0, -18);
        ctx.lineTo(Math.cos(spin + Math.PI / 2) * 14, -18 + Math.sin(spin + Math.PI / 2) * 14);
        ctx.moveTo(0, -18);
        ctx.lineTo(Math.cos(spin + Math.PI) * 14, -18 + Math.sin(spin + Math.PI) * 14);
        ctx.moveTo(0, -18);
        ctx.lineTo(Math.cos(spin + 3 * Math.PI / 2) * 14, -18 + Math.sin(spin + 3 * Math.PI / 2) * 14);
        ctx.stroke();
      } else {
        // Steampunk tower / castle
        ctx.fillStyle = '#64748b';
        ctx.fillRect(-10, -22, 20, 20);
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.moveTo(-12, -22);
        ctx.lineTo(12, -22);
        ctx.lineTo(0, -34);
        ctx.closePath();
        ctx.fill();
      }

      ctx.restore();
    });

    // 3. Volumetric Clouds
    clouds.forEach(c => {
      if (!c || typeof c.x !== 'number' || typeof c.y !== 'number') return;
      ctx.save();
      ctx.fillStyle = `rgba(255, 255, 255, ${c.alpha})`;
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.size * 0.5, 0, Math.PI * 2);
      ctx.arc(c.x + c.size * 0.35, c.y - c.size * 0.1, c.size * 0.45, 0, Math.PI * 2);
      ctx.arc(c.x - c.size * 0.35, c.y - c.size * 0.08, c.size * 0.42, 0, Math.PI * 2);
      ctx.arc(c.x + c.size * 0.15, c.y + c.size * 0.15, c.size * 0.38, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  public static drawPlayer(
    ctx: CanvasRenderingContext2D,
    p: PlayerState,
    char: CharacterDef
  ) {
    if (!p || typeof p.x !== 'number' || typeof p.y !== 'number' || !char) return;

    if (p.invulnerableTime > 0 && Math.floor(p.invulnerableTime / 4) % 2 === 0) {
      // Invulnerability flicker
      return;
    }

    ctx.save();
    ctx.translate(p.x, p.y);

    // Dynamic bank tilt based on horizontal movement
    ctx.rotate(p.tilt * 0.12);

    if (char.id === 'marion') {
      // --- MARION (小魔女 瑪莉安) ---
      // Flying broomstick
      ctx.fillStyle = '#92400e';
      ctx.fillRect(-22, 2, 44, 4);
      // Straw tail
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(-22, 2);
      ctx.lineTo(-34, -4);
      ctx.lineTo(-34, 10);
      ctx.closePath();
      ctx.fill();

      // Cape fluttering
      ctx.fillStyle = '#be123c';
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.lineTo(-14, 18);
      ctx.lineTo(4, 14);
      ctx.closePath();
      ctx.fill();

      // Witch Dress
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(-11, 14);
      ctx.lineTo(11, 14);
      ctx.closePath();
      ctx.fill();

      // Hair
      ctx.fillStyle = '#fda4af';
      ctx.beginPath();
      ctx.arc(-7, -4, 5, 0, Math.PI * 2);
      ctx.arc(7, -4, 5, 0, Math.PI * 2);
      ctx.fill();

      // Face
      ctx.fillStyle = '#ffe4e6';
      ctx.beginPath();
      ctx.arc(0, -7, 7, 0, Math.PI * 2);
      ctx.fill();

      // Large Witch Hat
      ctx.fillStyle = '#4c1d95';
      ctx.beginPath();
      ctx.moveTo(-16, -10);
      ctx.lineTo(16, -10);
      ctx.lineTo(0, -28);
      ctx.closePath();
      ctx.fill();
      // Hat ribbon
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(-12, -12, 24, 3);
    } else if (char.id === 'valnus') {
      // --- VALNUS (古代鋼鐵巨神 瓦納斯) ---
      // Exhaust Thrusters Flames
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(-8, 14);
      ctx.lineTo(0, 24 + Math.random() * 8);
      ctx.lineTo(8, 14);
      ctx.closePath();
      ctx.fill();

      // Armor Torso
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-16, -16, 32, 30);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(-12, -12, 24, 22);

      // Brass Rivets & Shoulder Plates
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-20, -14, 8, 12);
      ctx.fillRect(12, -14, 8, 12);

      // Steam Core Eye
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-4, -6, 8, 4);

      // Steam Exhaust Smokestacks
      ctx.fillStyle = '#451a03';
      ctx.fillRect(-14, -24, 5, 10);
      ctx.fillRect(9, -24, 5, 10);
    } else if (char.id === 'alucard') {
      // --- ALUCARD (吸血鬼 阿魯卡特) ---
      // Flowing Dark Cape
      ctx.fillStyle = '#3b0764';
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(-20, 20);
      ctx.lineTo(-6, 12);
      ctx.lineTo(0, 22);
      ctx.lineTo(6, 12);
      ctx.lineTo(20, 20);
      ctx.closePath();
      ctx.fill();

      // Silver Gothic Armor
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-8, -10, 16, 20);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-4, -8, 8, 12);

      // Silver Hair & Head
      ctx.fillStyle = '#f1f5f9';
      ctx.beginPath();
      ctx.arc(0, -14, 7, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // --- YUAN NANG (修行仙人 雲南) ---
      // Green Aerial Robe
      ctx.fillStyle = '#065f46';
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(-14, 16);
      ctx.lineTo(14, 16);
      ctx.closePath();
      ctx.fill();

      // Gold Belt & Sash
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-6, 2, 12, 4);

      // Head
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(0, -10, 7, 0, Math.PI * 2);
      ctx.fill();

      // Halo prayer beads ring behind head
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, -10, 14, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Power Level Satellites / Orbiting Familiars
    if (p.power >= 2) {
      const orbitSpeed = Date.now() * 0.005;
      const radius = 28;
      const count = p.power === 2 ? 1 : p.power === 3 ? 2 : 4;
      for (let i = 0; i < count; i++) {
        const angle = orbitSpeed + (Math.PI * 2 / count) * i;
        const ox = Math.cos(angle) * radius;
        const oy = Math.sin(angle) * (radius * 0.6);

        ctx.fillStyle = char.accentColor;
        ctx.beginPath();
        ctx.arc(ox, oy, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ox, oy, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Charge Shot Aura Effect
    if (p.chargeTime > 8) {
      const chargeRatio = Math.min(1, p.chargeTime / p.maxCharge);
      ctx.save();
      ctx.strokeStyle = chargeRatio >= 1 ? '#facc15' : char.color;
      ctx.lineWidth = chargeRatio >= 1 ? 3 : 2;
      ctx.beginPath();
      const pulse = Math.sin(Date.now() * 0.02) * 4;
      ctx.arc(0, 0, 22 + pulse * chargeRatio, 0, Math.PI * 2);
      ctx.stroke();

      if (chargeRatio >= 1) {
        // Sparkle rotating star
        ctx.fillStyle = 'rgba(250, 204, 21, 0.4)';
        ctx.fillRect(-16, -2, 32, 4);
        ctx.fillRect(-2, -16, 4, 32);
      }
      ctx.restore();
    }

    // Precise Psikyo Core Hitbox Indicator (Red center with white border)
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(0, 0, p.hitRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.restore();
  }

  public static drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy) {
    if (!e || typeof e.x !== 'number' || typeof e.y !== 'number') return;
    ctx.save();
    ctx.translate(e.x, e.y);

    if (e.type === 'scout_biplane') {
      // Steampunk Scout Biplane
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(0, 16);
      ctx.lineTo(-16, -10);
      ctx.lineTo(16, -10);
      ctx.closePath();
      ctx.fill();

      // Wing struts & copper cowling
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(-6, -4, 12, 8);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-14, 12, 28, 3);
      // Propeller blur
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.fillRect(-12, 15, 24, 2);
    } else if (e.type === 'armored_blimp') {
      // Heavy Armored Steam Blimp
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.ellipse(0, 0, 36, 24, 0, 0, Math.PI * 2);
      ctx.fill();

      // Copper armor plates
      ctx.fillStyle = '#b45309';
      ctx.fillRect(-24, -8, 48, 16);

      // Rotating gear paddles
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-38, -6, 6, 12);
      ctx.fillRect(32, -6, 6, 12);

      // Turret cannons
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(0, 6, 9, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.type === 'steam_drone') {
      // Brass Mechanical Drone
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(0, 2, 6, 0, Math.PI * 2);
      ctx.fill();

      // 4 propellers
      const rot = Date.now() * 0.02;
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const a = rot + (Math.PI / 2) * i;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 12, Math.sin(a) * 12);
        ctx.lineTo(Math.cos(a) * 22, Math.sin(a) * 22);
        ctx.stroke();
      }
    } else if (e.type === 'kite_fighter') {
      // Steampunk Origami Kite Fighter
      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.moveTo(0, 20);
      ctx.lineTo(-24, -14);
      ctx.lineTo(0, -6);
      ctx.lineTo(24, -14);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.type === 'boss_golem') {
      // --- BOSS: GIGAS STEAM GOLEM ---
      const phase2 = (e.phase || 1) >= 2;

      // Colossal Colossus Shoulders & Hull
      ctx.fillStyle = phase2 ? '#7f1d1d' : '#334155';
      ctx.beginPath();
      ctx.moveTo(0, 52);
      ctx.lineTo(-54, -36);
      ctx.lineTo(54, -36);
      ctx.closePath();
      ctx.fill();

      // Heavy Brass Armor Chest
      ctx.fillStyle = '#b45309';
      ctx.fillRect(-38, -26, 76, 42);

      // Core Arcane Furnace (Overheated in phase 2)
      ctx.fillStyle = phase2 ? '#ef4444' : '#06b6d4';
      ctx.beginPath();
      const corePulse = Math.sin(Date.now() * 0.015) * 4;
      ctx.arc(0, 0, 18 + corePulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();

      // Flanking Gatling Vulcan Pods
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-62, -18, 14, 30);
      ctx.fillRect(48, -18, 14, 30);

      // Steam Exhaust Smokestacks venting smoke
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-28, -48, 10, 16);
      ctx.fillRect(18, -48, 10, 16);
    } else if (e.type === 'boss_dreadnought') {
      // --- BOSS 2: AERO DREADNOUGHT ---
      ctx.fillStyle = '#1e1b4b';
      ctx.beginPath();
      ctx.moveTo(0, 60);
      ctx.lineTo(-65, -45);
      ctx.lineTo(65, -45);
      ctx.closePath();
      ctx.fill();

      // Iron Battleship Deck
      ctx.fillStyle = '#6d28d9';
      ctx.fillRect(-45, -30, 90, 48);

      // Multiple Main Cannons
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-35, 10, 8, 20);
      ctx.fillRect(27, 10, 8, 20);
      ctx.fillRect(-8, 25, 16, 25);
    }

    // Health bar for mini-bosses / blimps (not main boss which has top HUD bar)
    if (e.maxHp >= 40 && e.type !== 'boss_golem' && e.type !== 'boss_dreadnought') {
      const barW = e.radius * 2;
      const hpRatio = Math.max(0, e.hp / e.maxHp);
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(-barW / 2, -e.radius - 8, barW, 4);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-barW / 2, -e.radius - 8, barW * hpRatio, 4);
    }

    ctx.restore();
  }

  public static drawBullets(
    ctx: CanvasRenderingContext2D,
    playerBullets: Bullet[],
    enemyBullets: EnemyBullet[]
  ) {
    // 1. Player Bullets
    playerBullets.forEach(b => {
      if (!b || typeof b.x !== 'number' || typeof b.y !== 'number') return;
      ctx.save();
      ctx.fillStyle = b.color;

      if (b.type === 'laser') {
        // High intensity energy beam
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x - 7, b.y - 25, 14, 45);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(b.x - 3, b.y - 25, 6, 45);
      } else if (b.type === 'fist') {
        // Valnus Giant Rocket Fist
        ctx.translate(b.x, b.y);
        ctx.fillStyle = '#f97316';
        ctx.fillRect(-10, -14, 20, 28);
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(0, -14, 10, 0, Math.PI * 2);
        ctx.fill();
        // Thruster flame
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-6, 14, 12, 10);
      } else if (b.type === 'scythe') {
        // Alucard Blood Scythe
        ctx.translate(b.x, b.y);
        ctx.rotate((b.angle || 0) + Date.now() * 0.015);
        ctx.beginPath();
        ctx.arc(0, 0, b.radius * 1.4, 0, Math.PI);
        ctx.fillStyle = b.color;
        ctx.fill();
      } else if (b.type === 'homing') {
        // Star bullet
        ctx.translate(b.x, b.y);
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, b.radius * 0.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Standard energy projectile
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });

    // 2. Enemy Bullets (Authentic Psikyo bright teardrops & orbs)
    enemyBullets.forEach(eb => {
      if (!eb || typeof eb.x !== 'number' || typeof eb.y !== 'number') return;
      ctx.save();
      ctx.translate(eb.x, eb.y);

      if (eb.isSniper) {
        // Fast teardrop / needle bullet aligned to trajectory
        const angle = Math.atan2(eb.vy, eb.vx);
        ctx.rotate(angle);
        ctx.fillStyle = eb.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, 8, 4, 0, 0, Math.PI * 2);
        ctx.fill();

        // Glowing white core
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(0, 0, 5, 2, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Round danger orb
        ctx.fillStyle = eb.color;
        ctx.beginPath();
        ctx.arc(0, 0, eb.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, eb.radius * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    });
  }

  public static drawItems(ctx: CanvasRenderingContext2D, items: Item[]) {
    items.forEach(it => {
      if (!it || typeof it.x !== 'number' || typeof it.y !== 'number') return;
      ctx.save();
      ctx.translate(it.x, it.y);
      ctx.rotate(it.angle);

      if (it.type === 'POWER') {
        // Red Power Box
        ctx.fillStyle = '#e11d48';
        ctx.fillRect(-10, -10, 20, 20);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-10, -10, 20, 20);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('P', 0, 1);
      } else if (it.type === 'BOMB') {
        // Blue Bomb Box
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(-10, -10, 20, 20);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-10, -10, 20, 20);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('B', 0, 1);
      } else if (it.type === 'COIN') {
        // Flashing Psikyo Secret Gold Coin
        const isFlashing = Math.floor(it.sparkleTimer / 6) % 2 === 0;
        ctx.fillStyle = isFlashing ? '#fef08a' : '#eab308';
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ca8a04';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#713f12';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('★', 0, 1);
      } else if (it.type === 'LIFE') {
        // Heart Life Up
        ctx.fillStyle = '#ec4899';
        ctx.font = '16px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('♥', 0, 0);
      }

      ctx.restore();
    });
  }

  public static drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]) {
    particles.forEach(p => {
      if (!p || typeof p.x !== 'number' || typeof p.y !== 'number') return;
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha * (p.life / p.maxLife));
      ctx.fillStyle = p.color;

      if (p.shape === 'star') {
        ctx.translate(p.x, p.y);
        ctx.fillRect(-p.size, -1, p.size * 2, 2);
        ctx.fillRect(-1, -p.size, 2, p.size * 2);
      } else if (p.shape === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    });
  }

  public static drawFloatingTexts(ctx: CanvasRenderingContext2D, texts: FloatingText[]) {
    texts.forEach(ft => {
      if (!ft || typeof ft.x !== 'number' || typeof ft.y !== 'number') return;
      ctx.save();
      const alpha = Math.min(1, ft.life / (ft.maxLife * 0.4));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = ft.color;
      ctx.shadowColor = '#000000';
      ctx.shadowBlur = 4;
      ctx.font = 'bold 15px "Rajdhani", "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    });
  }
}
