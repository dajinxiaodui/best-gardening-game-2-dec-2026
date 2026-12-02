// Everything the player sees: sky, beds, crops at every stage, the toolbelt,
// the seed and harvest inventories, the season calendar, and the title and
// year-end screens. All art is drawn with canvas paths — no image files.
import {
  CANVAS, CROPS, CROP_ORDER, DAYS_PER_SEASON, GARDEN, SEASONS,
  SEASON_GOAL_COINS, TOOLS,
} from './config.js';
import {
  AGAIN_RECT, NEXT_DAY_RECT, SELL_RECT, plotRect, seedRowRect, toolRect,
} from './layout.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_SUMMARY = 'summary';

const CROP_COLORS = {
  sunflower: { leaf: '#3f9e3a', stem: '#2f7d2c', fruit: '#f7c948', face: '#7a4a21' },
  carrot: { leaf: '#4caf50', stem: '#388e3c', fruit: '#ed7d1e', face: '#c85f0e' },
  tomato: { leaf: '#2e8b3a', stem: '#256b2e', fruit: '#e23b2e', face: '#f6d365' },
  pumpkin: { leaf: '#3d8b37', stem: '#2c6e2a', fruit: '#ef8f2e', face: '#d96f16' },
};

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const particles = [];

  function spawnSplash(x, y) {
    for (let i = 0; i < 14; i += 1) {
      particles.push({
        x, y, vx: (Math.random() - 0.5) * 120, vy: -40 - Math.random() * 90,
        life: 0.7, max: 0.7, color: '#4db2ff', size: 2 + Math.random() * 3,
      });
    }
  }

  function spawnSparkle(x, y) {
    for (let i = 0; i < 10; i += 1) {
      particles.push({
        x, y, vx: (Math.random() - 0.5) * 60, vy: -30 - Math.random() * 60,
        life: 0.9, max: 0.9, color: '#ffd94d', size: 2 + Math.random() * 3,
      });
    }
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function text(str, x, y, size, color, align = 'left', bold = false) {
    ctx.fillStyle = color;
    ctx.font = `${bold ? '700' : '400'} ${size}px "Trebuchet MS", Verdana, sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(str, x, y);
  }

  function drawSun(x, y, time) {
    const pulse = 1 + Math.sin(time * 0.8) * 0.03;
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(x, y, 26 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 217, 77, 0.55)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2 + time * 0.1;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * 32, y + Math.sin(a) * 32);
      ctx.lineTo(x + Math.cos(a) * 42, y + Math.sin(a) * 42);
      ctx.stroke();
    }
  }

  function drawCloud(x, y, scale) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.beginPath();
    ctx.arc(x, y, 16 * scale, 0, Math.PI * 2);
    ctx.arc(x + 18 * scale, y - 6 * scale, 13 * scale, 0, Math.PI * 2);
    ctx.arc(x + 36 * scale, y, 15 * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawLeaf(x, y, size, angle, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, 0, size, size * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // One crop, drawn at its growth stage, centred at (x, y) on the soil line.
  function drawCrop(cropId, stage, cx, baseY, time) {
    const c = CROP_COLORS[cropId];
    const sway = Math.sin(time * 1.4 + cx * 0.05) * 2;
    if (stage === 0) {
      ctx.fillStyle = '#5b3a1e';
      for (const [dx, dy] of [[-14, -4], [0, -8], [14, -3]]) {
        ctx.beginPath();
        ctx.arc(cx + dx, baseY + dy, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    if (stage === 1) {
      ctx.strokeStyle = c.stem;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, baseY);
      ctx.lineTo(cx, baseY - 16);
      ctx.stroke();
      drawLeaf(cx - 7, baseY - 16, 8, -0.7, c.leaf);
      drawLeaf(cx + 7, baseY - 16, 8, 0.7, c.leaf);
      return;
    }
    const height = stage === 2 ? 30 : stage === 3 ? 44 : 56;
    ctx.strokeStyle = c.stem;
    ctx.lineWidth = stage === 4 ? 5 : 4;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.quadraticCurveTo(cx + sway, baseY - height / 2, cx + sway, baseY - height);
    ctx.stroke();
    drawLeaf(cx - 12, baseY - height * 0.55, 11, -0.8, c.leaf);
    drawLeaf(cx + 12, baseY - height * 0.45, 11, 0.8, c.leaf);
    if (cropId === 'sunflower') {
      if (stage === 2) {
        ctx.fillStyle = c.leaf;
        ctx.beginPath();
        ctx.arc(cx + sway, baseY - height - 4, 6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const r = stage === 3 ? 12 : 19;
        ctx.fillStyle = c.fruit;
        for (let i = 0; i < 10; i += 1) {
          const a = (i / 10) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(
            cx + sway + Math.cos(a) * r, baseY - height - 6 + Math.sin(a) * r,
            7, 4, a, 0, Math.PI * 2,
          );
          ctx.fill();
        }
        ctx.fillStyle = c.face;
        ctx.beginPath();
        ctx.arc(cx + sway, baseY - height - 6, r - 4, 0, Math.PI * 2);
        ctx.fill();
        if (stage === 4) {
          ctx.fillStyle = '#3a2410';
          for (const [dx, dy] of [[-4, -8], [4, -8], [-4, -4], [4, -4]]) {
            ctx.beginPath();
            ctx.arc(cx + sway + dx, baseY - height - 6 + dy, 1.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    } else if (cropId === 'carrot') {
      for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) {
        ctx.strokeStyle = c.leaf;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx, baseY - height * 0.4);
        ctx.lineTo(cx + Math.sin(a) * 14 + sway, baseY - height - 6);
        ctx.stroke();
      }
      if (stage >= 3) {
        ctx.fillStyle = c.fruit;
        ctx.beginPath();
        ctx.moveTo(cx - 9, baseY - 2);
        ctx.lineTo(cx + 9, baseY - 2);
        ctx.lineTo(cx, baseY - 16);
        ctx.closePath();
        ctx.fill();
      }
    } else if (cropId === 'tomato') {
      drawLeaf(cx - 10, baseY - height * 0.7, 12, -0.6, c.leaf);
      drawLeaf(cx + 10, baseY - height * 0.75, 12, 0.6, c.leaf);
      drawLeaf(cx, baseY - height * 0.9, 11, 0, c.leaf);
      // Fruit only shows once the plant is maturing (stage 3+), never on a
      // young plant: a stage-2 tomato is all leaves.
      const fruits = stage === 3 ? 2 : stage === 4 ? 3 : 0;
      for (let i = 0; i < fruits; i += 1) {
        const fx = cx + [-14, 10, 2][i] + sway * 0.5;
        const fy = baseY - [26, 34, 44][i];
        ctx.fillStyle = stage === 3 ? '#7fae4e' : c.fruit;
        ctx.beginPath();
        ctx.arc(fx, fy, stage === 4 ? 9 : 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.beginPath();
        ctx.arc(fx - 3, fy - 3, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (cropId === 'pumpkin') {
      drawLeaf(cx - 16, baseY - 12, 13, -0.5, c.leaf);
      drawLeaf(cx + 16, baseY - 14, 13, 0.5, c.leaf);
      drawLeaf(cx, baseY - height * 0.6, 12, 0, c.leaf);
      const r = stage === 2 ? 6 : stage === 3 ? 12 : 20;
      ctx.fillStyle = stage === 3 ? '#8fae4e' : c.fruit;
      ctx.beginPath();
      ctx.ellipse(cx + sway, baseY - r + 2, r, r * 0.85, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(120, 60, 10, 0.5)';
      ctx.lineWidth = 1.5;
      for (const dx of [-r * 0.45, 0, r * 0.45]) {
        ctx.beginPath();
        ctx.moveTo(cx + sway + dx, baseY - r * 1.7);
        ctx.quadraticCurveTo(cx + sway + dx * 1.2, baseY - r * 0.8, cx + sway + dx, baseY - 2);
        ctx.stroke();
      }
    }
    if (stage === 4) {
      const tw = 0.5 + Math.sin(time * 3 + cx) * 0.5;
      ctx.fillStyle = `rgba(255, 217, 77, ${0.5 + tw * 0.5})`;
      ctx.beginPath();
      ctx.arc(cx - 26, baseY - height - 14, 3, 0, Math.PI * 2);
      ctx.arc(cx + 26, baseY - height - 8, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawWateringCan(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = '#3f8fdb';
    roundRect(-16, -12, 30, 24, 6);
    ctx.fill();
    ctx.strokeStyle = '#2c6cb0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-16, -6);
    ctx.lineTo(-30, -14);
    ctx.lineTo(-34, -4);
    ctx.lineTo(-16, 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(14, -8);
    ctx.quadraticCurveTo(28, -8, 26, 6);
    ctx.stroke();
    ctx.fillStyle = '#7fc4ff';
    ctx.fillRect(-8, -16, 14, 5);
    ctx.restore();
  }

  function drawToolIcon(toolId, x, y) {
    ctx.save();
    ctx.translate(x, y);
    if (toolId === 'hoe') {
      ctx.strokeStyle = '#8a5a2b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-8, 10);
      ctx.lineTo(8, -10);
      ctx.stroke();
      ctx.fillStyle = '#b8c4cc';
      ctx.beginPath();
      ctx.moveTo(8, -10);
      ctx.lineTo(16, -2);
      ctx.lineTo(10, 2);
      ctx.closePath();
      ctx.fill();
    } else if (toolId === 'plant') {
      ctx.fillStyle = '#5b3a1e';
      ctx.beginPath();
      ctx.arc(-6, 4, 3, 0, Math.PI * 2);
      ctx.arc(5, 6, 3, 0, Math.PI * 2);
      ctx.arc(0, -4, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2f7d2c';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.lineTo(0, -12);
      ctx.stroke();
      drawLeaf(-5, -12, 6, -0.7, '#3f9e3a');
      drawLeaf(5, -12, 6, 0.7, '#3f9e3a');
    } else if (toolId === 'water') {
      drawWateringCan(0, 0, 0.8);
    } else if (toolId === 'harvest') {
      ctx.strokeStyle = '#8a5a2b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-12, -2);
      ctx.quadraticCurveTo(0, -16, 12, -2);
      ctx.stroke();
      ctx.fillStyle = '#b07a3a';
      roundRect(-13, -2, 26, 13, 4);
      ctx.fill();
      ctx.fillStyle = '#e23b2e';
      ctx.beginPath();
      ctx.arc(-5, -6, 4, 0, Math.PI * 2);
      ctx.arc(5, -6, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (toolId === 'weed') {
      ctx.fillStyle = '#3d8b37';
      ctx.beginPath();
      ctx.ellipse(-4, -6, 3, 9, -0.4, 0, Math.PI * 2);
      ctx.ellipse(4, -6, 3, 9, 0.4, 0, Math.PI * 2);
      ctx.ellipse(0, -8, 3, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7a4a21';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-8, 10);
      ctx.lineTo(8, 10);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawTopBar(state) {
    ctx.fillStyle = 'rgba(255, 253, 245, 0.96)';
    ctx.fillRect(0, 0, CANVAS.width, 64);
    ctx.fillStyle = '#2e7d32';
    ctx.fillRect(0, 64, CANVAS.width, 3);
    text('Sunnypatch Garden', 16, 42, 26, '#2e7d32', 'left', true);
    // Coins.
    ctx.fillStyle = '#f7c948';
    ctx.beginPath();
    ctx.arc(292, 32, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c8930a';
    ctx.lineWidth = 2;
    ctx.stroke();
    text('c', 292, 37, 15, '#8a5f00', 'center', true);
    text(`${state.coins}`, 310, 40, 22, '#5b3a1e', 'left', true);
    // Season goal.
    const goalDone = Math.min(state.earnedThisSeason, SEASON_GOAL_COINS);
    text(`Season goal ${goalDone}/${SEASON_GOAL_COINS}c`, 380, 40, 17, '#5b3a1e');
    ctx.fillStyle = '#e8ddc4';
    roundRect(560, 24, 110, 14, 7);
    ctx.fill();
    ctx.fillStyle = goalDone >= SEASON_GOAL_COINS ? '#4caf50' : '#f2b705';
    roundRect(560, 24, 110 * (goalDone / SEASON_GOAL_COINS), 14, 7);
    ctx.fill();
    // Season calendar: four seasons, seven day-dots each.
    let cx = 700;
    text('Season calendar', 700, 20, 12, '#8a7a5a', 'left', true);
    for (let s = 0; s < SEASONS.length; s += 1) {
      const season = SEASONS[s];
      const current = s === state.season;
      ctx.fillStyle = current ? season.color : '#e8ddc4';
      roundRect(cx, 26, 128, 26, 8);
      ctx.fill();
      if (current) {
        ctx.strokeStyle = '#2e7d32';
        ctx.lineWidth = 2;
        roundRect(cx, 26, 128, 26, 8);
        ctx.stroke();
      }
      text(season.name.slice(0, 3), cx + 6, 44, 12, current ? '#ffffff' : '#8a7a5a', 'left', true);
      for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
        const dotX = cx + 42 + d * 12;
        const done = s < state.season || (s === state.season && d < state.day - 1);
        const today = s === state.season && d === state.day - 1;
        ctx.fillStyle = today ? '#ffffff' : done ? season.color : 'rgba(255,255,255,0.65)';
        ctx.beginPath();
        ctx.arc(dotX, 39, today ? 5.5 : 4, 0, Math.PI * 2);
        ctx.fill();
        if (today) {
          ctx.strokeStyle = '#2e7d32';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }
      cx += 140;
    }
  }

  function drawSidebar(state, ui) {
    ctx.fillStyle = 'rgba(255, 253, 245, 0.96)';
    roundRect(8, 72, 224, 580, 12);
    ctx.fill();
    text('Tools  (keys 1–5)', 20, 92, 14, '#8a7a5a', 'left', true);
    TOOLS.forEach((tool, i) => {
      const r = toolRect(i);
      const selected = ui.tool === tool.id;
      ctx.fillStyle = selected ? '#dcefd2' : '#f4efe2';
      roundRect(r.x, r.y, r.w, r.h, 8);
      ctx.fill();
      if (selected) {
        ctx.strokeStyle = '#2e7d32';
        ctx.lineWidth = 2.5;
        roundRect(r.x, r.y, r.w, r.h, 8);
        ctx.stroke();
      }
      drawToolIcon(tool.id, r.x + 22, r.y + 20);
      text(tool.name, r.x + 44, r.y + 25, 15, '#3a2e1e', 'left', selected);
      text(`[${tool.key}]`, r.x + r.w - 10, r.y + 25, 12, '#8a7a5a', 'right');
    });
    if (ui.tool === 'water') {
      text('Can in hand — click a bed', 20, 336, 12, '#2c6cb0');
    } else {
      text('Click a bed to use the tool', 20, 336, 12, '#8a7a5a');
    }
    text('Seed inventory', 20, 350, 14, '#8a7a5a', 'left', true);
    CROP_ORDER.forEach((cropId, i) => {
      const crop = CROPS[cropId];
      const r = seedRowRect(i);
      const selected = ui.seed === cropId;
      ctx.fillStyle = selected ? '#fff3c4' : '#f4efe2';
      roundRect(r.x, r.y, r.w, r.h, 8);
      ctx.fill();
      if (selected) {
        ctx.strokeStyle = '#c8930a';
        ctx.lineWidth = 2;
        roundRect(r.x, r.y, r.w, r.h, 8);
        ctx.stroke();
      }
      drawCrop(cropId, 2, r.x + 22, r.y + 34, 0);
      text(crop.name, r.x + 44, r.y + 20, 13, '#3a2e1e', 'left', selected);
      text(`x${state.seeds[cropId]}  ·  ${crop.growDays}d  ·  ${crop.seedCost}c`, r.x + 44, r.y + 34, 11, '#8a7a5a');
      text(`+ buy`, r.x + r.w - 8, r.y + 20, 12, '#2c6cb0', 'right', true);
    });
    text('Harvest basket', 20, 548, 14, '#8a7a5a', 'left', true);
    const parts = CROP_ORDER.filter((c) => state.harvest[c] > 0)
      .map((c) => `${state.harvest[c]} ${CROPS[c].name}`);
    if (parts.length === 0) {
      text('Empty — pick something ripe!', 20, 572, 13, '#3a2e1e');
      text('Ripe crops glow — use the basket', 20, 592, 12, '#8a7a5a');
    } else {
      // Wrap the basket line so it never runs past the panel's edge.
      const lines = [''];
      for (const part of parts) {
        const last = lines[lines.length - 1];
        const joined = last === '' ? part : `${last} · ${part}`;
        if (joined.length > 26 && last !== '') lines.push(part);
        else lines[lines.length - 1] = joined;
      }
      lines.slice(0, 2).forEach((line, i) => text(line, 20, 572 + i * 18, 13, '#3a2e1e'));
    }
    ctx.fillStyle = '#2e7d32';
    roundRect(SELL_RECT.x, SELL_RECT.y, SELL_RECT.w, SELL_RECT.h, 8);
    ctx.fill();
    text('Sell basket  (S)', SELL_RECT.x + SELL_RECT.w / 2, SELL_RECT.y + 26, 16, '#ffffff', 'center', true);
  }

  function drawGarden(state, ui, time) {
    const season = SEASONS[state.season];
    // Grass.
    ctx.fillStyle = season.ground;
    ctx.fillRect(240, 72, CANVAS.width - 240, CANVAS.height - 72);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    for (let i = 0; i < 40; i += 1) {
      const gx = 260 + ((i * 173) % 1000);
      const gy = 90 + ((i * 97) % 560);
      ctx.beginPath();
      ctx.arc(gx, gy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Beds: one rounded frame per row.
    for (let row = 0; row < GARDEN.rows; row += 1) {
      const y = GARDEN.y + row * (GARDEN.plot + GARDEN.gap) - 5;
      ctx.fillStyle = 'rgba(90, 58, 30, 0.35)';
      roundRect(GARDEN.x - 8, y, GARDEN.cols * (GARDEN.plot + GARDEN.gap) - GARDEN.gap + 16, GARDEN.plot + 10, 12);
      ctx.fill();
    }
    state.plots.forEach((plot, index) => {
      const r = plotRect(index);
      const hovered = ui.mouse.inside && ui.mouse.x >= r.x && ui.mouse.x < r.x + r.w
        && ui.mouse.y >= r.y && ui.mouse.y < r.y + r.h;
      if (!plot.tilled) {
        ctx.fillStyle = hovered ? '#7fae4e' : '#6da344';
        roundRect(r.x, r.y, r.w, r.h, 10);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.25)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 5; i += 1) {
          const gx = r.x + 20 + i * 24;
          ctx.beginPath();
          ctx.moveTo(gx, r.y + r.h - 14);
          ctx.lineTo(gx + 4, r.y + r.h - 30);
          ctx.lineTo(gx + 8, r.y + r.h - 14);
          ctx.stroke();
        }
      } else {
        // Soil darkens with moisture; furrows run across it.
        const wet = plot.moisture / 100;
        ctx.fillStyle = `rgb(${Math.round(150 - wet * 38)}, ${Math.round(106 - wet * 26)}, ${Math.round(62 - wet * 12)})`;
        roundRect(r.x, r.y, r.w, r.h, 10);
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.18)';
        ctx.lineWidth = 2;
        for (let f = 1; f < 4; f += 1) {
          ctx.beginPath();
          ctx.moveTo(r.x + 10, r.y + (r.h / 4) * f);
          ctx.lineTo(r.x + r.w - 10, r.y + (r.h / 4) * f);
          ctx.stroke();
        }
        if (plot.crop) {
          const crop = CROPS[plot.crop];
          const stage = plot.growth >= crop.growDays
            ? 4 : Math.floor((plot.growth / crop.growDays) * 4);
          drawCrop(plot.crop, stage, r.x + r.w / 2, r.y + r.h - 26, time);
        }
      }
      if (hovered) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        roundRect(r.x, r.y, r.w, r.h, 10);
        ctx.stroke();
      }
    });
  }

  function drawPlotMarkers(state) {
    state.plots.forEach((plot, index) => {
      const r = plotRect(index);
      if (plot.weed) {
        ctx.fillStyle = '#2c5e2a';
        for (const [dx, dy] of [[-24, -8], [24, -8], [0, -14]]) {
          ctx.beginPath();
          ctx.ellipse(r.x + r.w / 2 + dx, r.y + r.h - 8 + dy, 4, 12, dx / 40, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#fff';
        text('weed!', r.x + r.w / 2, r.y + 22, 12, '#ffffff', 'center', true);
      }
      if (plot.tilled && plot.crop && plot.moisture < 35) {
        ctx.fillStyle = '#4db2ff';
        ctx.beginPath();
        ctx.arc(r.x + r.w - 20, r.y + 20, 11, 0, Math.PI * 2);
        ctx.fill();
        text('!', r.x + r.w - 20, r.y + 24, 13, '#ffffff', 'center', true);
      }
    });
  }

  function drawBottomBar(state, ui) {
    ctx.fillStyle = 'rgba(255, 253, 245, 0.96)';
    ctx.fillRect(240, 660, CANVAS.width - 240, 60);
    ctx.fillStyle = '#2e7d32';
    ctx.fillRect(240, 660, CANVAS.width - 240, 2);
    text(state.message, 256, 690, 15, '#3a2e1e');
    text('1–5 tools · Q change seed · Space next day · S sell · P pause', 256, 710, 12, '#8a7a5a');
    ctx.fillStyle = '#2e7d32';
    roundRect(NEXT_DAY_RECT.x, NEXT_DAY_RECT.y, NEXT_DAY_RECT.w, NEXT_DAY_RECT.h, 8);
    ctx.fill();
    text(`Next day  (Space)`, NEXT_DAY_RECT.x + NEXT_DAY_RECT.w / 2, NEXT_DAY_RECT.y + 25, 15, '#ffffff', 'center', true);
    // The tool in hand, drawn at the cursor over the garden.
    if (ui.mouse.inside && ui.mouse.x > 240 && ui.mouse.y > 72 && ui.mouse.y < 660) {
      ctx.save();
      ctx.globalAlpha = 0.9;
      drawToolIcon(ui.tool, ui.mouse.x, ui.mouse.y - 14);
      ctx.restore();
    }
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(20, 40, 20, 0.45)';
    ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
    ctx.fillStyle = '#fffdf5';
    roundRect(290, 110, 700, 440, 20);
    ctx.fill();
    ctx.strokeStyle = '#2e7d32';
    ctx.lineWidth = 3;
    roundRect(290, 110, 700, 440, 20);
    ctx.stroke();
    text('Sunnypatch Garden', 640, 180, 44, '#2e7d32', 'center', true);
    text('Grow a year of vegetables, one day at a time', 640, 214, 18, '#5b3a1e', 'center');
    text('Till the grass, sow seeds, keep the soil wet, pull the weeds,', 640, 268, 17, '#3a2e1e', 'center');
    text('and sell your harvest before the season turns.', 640, 292, 17, '#3a2e1e', 'center');
    text('Sunflowers hurry their neighbours along. Tomatoes love summer,', 640, 330, 17, '#3a2e1e', 'center');
    text('pumpkins love autumn — plant for the season, not just today.', 640, 354, 17, '#3a2e1e', 'center');
    text('Mouse: click beds and buttons  ·  Keys: 1–5 tools, Q seed, Space next day', 640, 402, 15, '#8a7a5a', 'center');
    if (best > 0) text(`Best harvest so far: ${best} coins earned`, 640, 434, 15, '#2e7d32', 'center', true);
    ctx.fillStyle = '#2e7d32';
    roundRect(490, 470, 300, 56, 12);
    ctx.fill();
    text('Start gardening', 640, 506, 20, '#ffffff', 'center', true);
    void state;
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(20, 40, 20, 0.55)';
    ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
    text('Paused', 640, 340, 48, '#ffffff', 'center', true);
    text('Press P or Space to keep gardening', 640, 384, 18, '#ffffff', 'center');
  }

  function drawSummary(state, best) {
    ctx.fillStyle = 'rgba(20, 40, 20, 0.5)';
    ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
    ctx.fillStyle = '#fffdf5';
    roundRect(290, 90, 700, 480, 20);
    ctx.fill();
    ctx.strokeStyle = '#2e7d32';
    ctx.lineWidth = 3;
    roundRect(290, 90, 700, 480, 20);
    ctx.stroke();
    text('The year is done!', 640, 160, 40, '#2e7d32', 'center', true);
    text('Four seasons of sun, rain and muddy knees.', 640, 194, 17, '#5b3a1e', 'center');
    const rows = [
      ['Coins earned', `${state.earnedTotal}`],
      ['Crops planted', `${state.plantedTotal}`],
      ['Crops harvested', `${state.harvestedTotal}`],
      ['Crops sold', `${state.soldTotal}`],
      ['Best year (this browser)', `${best}`],
    ];
    let y = 250;
    for (const [label, value] of rows) {
      text(label, 420, y, 19, '#3a2e1e');
      text(value, 860, y, 19, '#2e7d32', 'right', true);
      y += 40;
    }
    const verdict = state.earnedTotal >= 200
      ? 'A master gardener! The village eats well this winter.'
      : state.earnedTotal >= 100
        ? 'A fine harvest — the pantry is full.'
        : 'A quiet year. The soil remembers; try planting earlier.';
    text(verdict, 640, 470, 17, '#5b3a1e', 'center');
    ctx.fillStyle = '#2e7d32';
    roundRect(490, 500, 300, 56, 12);
    ctx.fill();
    text('Plant another year  (R)', 640, 536, 18, '#ffffff', 'center', true);
    void AGAIN_RECT;
  }

  function drawParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 220 * dt;
      ctx.globalAlpha = p.life / p.max;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function draw(state, screen, best, ui, time, dt) {
    const season = SEASONS[state.season];
    // Sky and ground.
    ctx.fillStyle = season.sky;
    ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
    drawSun(1180, 60, time);
    drawCloud(((time * 12) % 1400) - 100, 48, 1);
    drawCloud(((time * 8 + 500) % 1400) - 100, 100, 0.7);
    const birdX = ((time * 40) % 1500) - 100;
    ctx.strokeStyle = '#3a3a3a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(birdX, 130);
    ctx.quadraticCurveTo(birdX + 8, 124, birdX + 16, 130);
    ctx.quadraticCurveTo(birdX + 24, 124, birdX + 32, 130);
    ctx.stroke();
    drawTopBar(state);
    drawSidebar(state, ui);
    drawGarden(state, ui, time);
    drawPlotMarkers(state);
    drawBottomBar(state, ui);
    drawParticles(dt);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_SUMMARY) drawSummary(state, best);
  }

  return { draw, spawnSplash, spawnSparkle };
}
