const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const $ = (id) => document.getElementById(id);
const startScreen = $("startScreen");
const gameOverScreen = $("gameOver");
const scoreEl = $("score");
const coinEl = $("coins");

const config = {
  speed: Number(localStorage.getItem("neonSpeed") || 1),
  spawn: Number(localStorage.getItem("neonSpawn") || 2),
  coinMultiplier: Number(localStorage.getItem("neonCoins") || 1)
};

const stats = {
  best: Number(localStorage.getItem("neonBest") || 0),
  coins: Number(localStorage.getItem("neonTotalCoins") || 0),
  runs: Number(localStorage.getItem("neonRuns") || 0)
};

let width = 0, height = 0, dpr = 1;
let state = "menu";
let lane = 1;
let targetLane = 1;
let jumpY = 0;
let jumpVelocity = 0;
let sliding = 0;
let distance = 0;
let runCoins = 0;
let speed = 18;
let obstacles = [];
let coins = [];
let particles = [];
let lastSpawn = 0;
let roadOffset = 0;
let touchStart = null;
let flash = 0;

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener("resize", resize);
resize();

function laneX(l, y = height * 0.72) {
  const horizon = width * 0.5;
  const depth = Math.max(0, Math.min(1, 1 - (y - height * 0.48) / (height * 0.52)));
  const trackWidth = width * (0.42 + depth * 0.33);
  return horizon + (l - 1) * trackWidth / 3.2;
}

function perspectiveY(z) {
  const horizon = height * 0.44;
  const bottom = height * 1.08;
  return horizon + (bottom - horizon) * (1 - z);
}

function resetGame() {
  lane = 1;
  targetLane = 1;
  jumpY = 0;
  jumpVelocity = 0;
  sliding = 0;
  distance = 0;
  runCoins = 0;
  obstacles = [];
  coins = [];
  particles = [];
  lastSpawn = 0;
  speed = 18 * config.speed;
  coinEl.textContent = "0";
  scoreEl.textContent = "00000";
  state = "playing";
  startScreen.classList.add("hidden");
  gameOverScreen.classList.add("hidden");
  stats.runs++;
  localStorage.setItem("neonRuns", stats.runs);
  updateAdminStats();
}

function endGame() {
  if (state !== "playing") return;
  state = "dead";
  flash = 1;
  stats.coins += runCoins;
  stats.best = Math.max(stats.best, Math.floor(distance));
  localStorage.setItem("neonTotalCoins", stats.coins);
  localStorage.setItem("neonBest", stats.best);
  updateAdminStats();
  setTimeout(() => {
    $("finalScore").textContent = `${Math.floor(distance)} m`;
    gameOverScreen.classList.remove("hidden");
  }, 420);
}

function move(direction) {
  if (state !== "playing") return;
  targetLane = Math.max(0, Math.min(2, targetLane + direction));
}

function jump() {
  if (state === "playing" && jumpY === 0 && sliding <= 0) jumpVelocity = 670;
}

function slide() {
  if (state === "playing" && jumpY === 0) sliding = 0.62;
}

window.addEventListener("keydown", (e) => {
  if (["ArrowLeft", "a", "A"].includes(e.key)) move(-1);
  if (["ArrowRight", "d", "D"].includes(e.key)) move(1);
  if (["ArrowUp", "w", "W", " "].includes(e.key)) jump();
  if (["ArrowDown", "s", "S"].includes(e.key)) slide();
  if (e.key === "Enter" && state !== "playing") resetGame();
});

canvas.addEventListener("pointerdown", (e) => {
  touchStart = { x: e.clientX, y: e.clientY };
});
canvas.addEventListener("pointerup", (e) => {
  if (!touchStart) return;
  const dx = e.clientX - touchStart.x;
  const dy = e.clientY - touchStart.y;
  if (Math.abs(dx) > 35 && Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 1 : -1);
  else if (dy < -35) jump();
  else if (dy > 35) slide();
  touchStart = null;
});

$("playBtn").addEventListener("click", resetGame);
$("retryBtn").addEventListener("click", resetGame);

const adminPanel = $("adminPanel");
$("adminBtn").addEventListener("click", () => {
  $("adminPassword").value = "";
  $("loginError").classList.remove("visible");
  $("adminLogin").classList.remove("hidden");
  setTimeout(() => $("adminPassword").focus(), 50);
});
$("closeAdmin").addEventListener("click", () => {
  adminPanel.classList.remove("open");
  adminPanel.setAttribute("aria-hidden", "true");
});

$("closeLogin").addEventListener("click", () => {
  $("adminLogin").classList.add("hidden");
});

$("loginForm").addEventListener("submit", (event) => {
  event.preventDefault();
  if ($("adminPassword").value === "adm402") {
    $("adminLogin").classList.add("hidden");
    adminPanel.classList.add("open");
    adminPanel.setAttribute("aria-hidden", "false");
  } else {
    $("loginError").classList.add("visible");
    $("adminPassword").select();
  }
});

function bindRange(id, outId, key, formatter, onChange) {
  const input = $(id);
  const out = $(outId);
  input.value = config[key];
  out.textContent = formatter(config[key]);
  input.addEventListener("input", () => {
    const value = Number(input.value);
    config[key] = value;
    out.textContent = formatter(value);
    localStorage.setItem(key === "speed" ? "neonSpeed" : key === "spawn" ? "neonSpawn" : "neonCoins", value);
    if (onChange) onChange(value);
  });
}

bindRange("speedInput", "speedOut", "speed", v => `${v.toFixed(1)}x`, v => { if (state === "playing") speed = 18 * v; });
bindRange("spawnInput", "spawnOut", "spawn", v => ["", "Baixa", "Normal", "Alta"][v]);
bindRange("coinInput", "coinOut", "coinMultiplier", v => `${v}x`);

function updateAdminStats() {
  $("bestDistance").textContent = `${stats.best} m`;
  $("totalCoins").textContent = stats.coins;
  $("runs").textContent = stats.runs;
}
updateAdminStats();

$("resetStats").addEventListener("click", () => {
  stats.best = 0;
  stats.coins = 0;
  stats.runs = 0;
  localStorage.setItem("neonBest", "0");
  localStorage.setItem("neonTotalCoins", "0");
  localStorage.setItem("neonRuns", "0");
  updateAdminStats();
});

function spawnPattern() {
  const available = [0, 1, 2];
  const count = config.spawn === 1 ? 1 : config.spawn === 2 ? (Math.random() < 0.45 ? 2 : 1) : (Math.random() < 0.3 ? 1 : 2);
  const shuffled = available.sort(() => Math.random() - 0.5);
  const used = shuffled.slice(0, count);
  used.forEach(laneIndex => {
    const roll = Math.random();
    if (roll < 0.55) obstacles.push({ lane: laneIndex, z: 1.04, kind: "barrier", hit: false });
    else if (roll < 0.78) obstacles.push({ lane: laneIndex, z: 1.04, kind: "train", hit: false });
    else obstacles.push({ lane: laneIndex, z: 1.04, kind: "sign", hit: false });
  });

  const safeLane = available.find(l => !used.includes(l));
  if (safeLane !== undefined && Math.random() < 0.7) {
    for (let i = 0; i < 5; i++) {
      coins.push({ lane: safeLane, z: 1.12 + i * 0.09, phase: Math.random() * 6 });
    }
  }
}

function update(dt) {
  if (state === "playing") {
    speed = 18 * config.speed + Math.min(distance * 0.012, 8);
    distance += dt * speed * 0.65;
    roadOffset = (roadOffset + dt * speed) % 1;
    lane += (targetLane - lane) * Math.min(1, dt * 11);
    jumpVelocity -= 1500 * dt;
    jumpY += jumpVelocity * dt;
    if (jumpY < 0) { jumpY = 0; jumpVelocity = 0; }
    if (sliding > 0) sliding -= dt;

    lastSpawn -= dt;
    if (lastSpawn <= 0) {
      spawnPattern();
      lastSpawn = Math.max(0.48, 1.25 - config.spawn * 0.11 - distance * 0.00008);
    }

    const moveZ = dt * speed * 0.0018;
    obstacles.forEach(o => o.z -= moveZ);
    coins.forEach(c => c.z -= moveZ);

    obstacles = obstacles.filter(o => o.z > -0.12);
    coins = coins.filter(c => c.z > -0.12);

    obstacles.forEach(o => {
      if (!o.hit && o.z < 0.08 && o.z > -0.035 && Math.abs(o.lane - lane) < 0.38) {
        if (o.kind === "sign") {
          if (jumpY > 48) return;
        } else if (o.kind === "barrier") {
          if (jumpY > 82) return;
        } else if (o.kind === "train") {
          if (jumpY > 100) return;
        }
        o.hit = true;
        endGame();
      }
    });

    coins.forEach(c => {
      if (c.z < 0.08 && c.z > -0.02 && Math.abs(c.lane - lane) < 0.38 && jumpY < 115) {
        c.z = -1;
        runCoins += config.coinMultiplier;
        coinEl.textContent = runCoins;
        for (let i = 0; i < 8; i++) {
          particles.push({
            x: laneX(c.lane),
            y: perspectiveY(c.z),
            vx: (Math.random() - 0.5) * 180,
            vy: -100 - Math.random() * 150,
            life: 1
          });
        }
      }
    });
  }

  particles.forEach(p => {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 300 * dt;
    p.life -= dt * 1.8;
  });
  particles = particles.filter(p => p.life > 0);
  if (flash > 0) flash -= dt * 2.5;
  scoreEl.textContent = String(Math.floor(distance)).padStart(5, "0");
}

function drawSky() {
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, "#19104a");
  gradient.addColorStop(0.48, "#47307c");
  gradient.addColorStop(0.49, "#b94c81");
  gradient.addColorStop(1, "#17173b");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  ctx.globalAlpha = 0.2;
  ctx.fillStyle = "#ffb3ef";
  for (let i = 0; i < 7; i++) {
    const x = (i * width / 6 + roadOffset * 30) % width;
    ctx.fillRect(x, height * 0.15 + (i % 3) * 28, 2, 2);
  }
  ctx.globalAlpha = 1;

  const sunX = width * 0.5;
  const sunY = height * 0.38;
  const sunR = Math.min(width, height) * 0.09;
  ctx.fillStyle = "rgba(255, 180, 200, .82)";
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#3f2467";
  for (let y = sunY - sunR * 0.45; y < sunY + sunR; y += sunR * 0.22) {
    ctx.fillRect(sunX - sunR, y, sunR * 2, 5);
  }

  ctx.fillStyle = "#17163e";
  for (let side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const bx = side < 0 ? i * width * 0.13 : width - i * width * 0.13;
      const bh = height * (0.12 + (i % 3) * 0.04);
      ctx.fillRect(bx - 38, height * 0.44 - bh, 76, bh);
      ctx.fillStyle = i % 2 ? "#ff80b4" : "#62d6df";
      ctx.globalAlpha = .45;
      for (let wy = height * 0.44 - bh + 12; wy < height * 0.44 - 8; wy += 16) {
        ctx.fillRect(bx - 24, wy, 8, 5);
        ctx.fillRect(bx + 10, wy, 8, 5);
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#17163e";
    }
  }
}

function drawRoad() {
  const horizon = height * 0.44;
  ctx.fillStyle = "#262746";
  ctx.beginPath();
  ctx.moveTo(width * 0.38, horizon);
  ctx.lineTo(width * 0.62, horizon);
  ctx.lineTo(width * 0.97, height);
  ctx.lineTo(width * 0.03, height);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "rgba(255,255,255,.12)";
  ctx.lineWidth = 2;
  for (let i = 0; i <= 6; i++) {
    const z = (i / 6 + roadOffset) % 1;
    const y = horizon + (height - horizon) * z * z;
    ctx.beginPath();
    ctx.moveTo(width * 0.5 - (width * 0.47) * z, y);
    ctx.lineTo(width * 0.5 + (width * 0.47) * z, y);
    ctx.stroke();
  }

  ctx.strokeStyle = "#ff73a8";
  ctx.lineWidth = 3;
  [-0.5, 0.5].forEach(boundary => {
    ctx.beginPath();
    ctx.moveTo(width * 0.5 + width * 0.105 * boundary, horizon);
    ctx.lineTo(width * 0.5 + width * 0.47 * boundary, height);
    ctx.stroke();
  });

  ctx.strokeStyle = "rgba(102,246,255,.55)";
  ctx.lineWidth = 2;
  [-1, 1].forEach(side => {
    ctx.beginPath();
    ctx.moveTo(width * 0.5 + side * width * 0.16, horizon);
    ctx.lineTo(width * 0.5 + side * width * 0.30, height);
    ctx.stroke();
  });
}

function drawCoin(c) {
  if (c.z < 0 || c.z > 1.12) return;
  const y = perspectiveY(c.z);
  const scale = 0.2 + c.z * 0.9;
  const r = 10 * scale;
  const x = laneX(c.lane, y);
  ctx.save();
  ctx.translate(x, y - 62 * scale - Math.sin(c.phase + distance * 0.05) * 4);
  ctx.rotate(Math.cos(distance * 0.05 + c.phase) * 0.45);
  ctx.fillStyle = "#ffe778";
  ctx.strokeStyle = "#ff9f36";
  ctx.lineWidth = 4 * scale;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.72, r, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawObstacle(o) {
  if (o.z < 0 || o.z > 1.12) return;
  const y = perspectiveY(o.z);
  const scale = 0.18 + o.z * 0.95;
  const x = laneX(o.lane, y);
  ctx.save();
  ctx.translate(x, y);

  if (o.kind === "barrier") {
    ctx.fillStyle = "#20203e";
    ctx.fillRect(-34 * scale, -56 * scale, 68 * scale, 56 * scale);
    ctx.fillStyle = "#f65c96";
    ctx.fillRect(-38 * scale, -62 * scale, 76 * scale, 20 * scale);
    ctx.fillStyle = "#ffe373";
    for (let i = -2; i <= 2; i++) ctx.fillRect(i * 14 * scale - 5 * scale, -58 * scale, 7 * scale, 12 * scale);
  } else if (o.kind === "sign") {
    ctx.fillStyle = "#6e668d";
    ctx.fillRect(-38 * scale, -118 * scale, 76 * scale, 44 * scale);
    ctx.fillStyle = "#ffde67";
    ctx.fillRect(-31 * scale, -111 * scale, 62 * scale, 30 * scale);
    ctx.fillStyle = "#35304f";
    ctx.fillRect(-28 * scale, -74 * scale, 8 * scale, 74 * scale);
    ctx.fillRect(20 * scale, -74 * scale, 8 * scale, 74 * scale);
  } else {
    ctx.fillStyle = "#f4f3ed";
    ctx.fillRect(-42 * scale, -150 * scale, 84 * scale, 150 * scale);
    ctx.fillStyle = "#ff5c95";
    ctx.fillRect(-42 * scale, -150 * scale, 84 * scale, 24 * scale);
    ctx.fillStyle = "#69e6ef";
    ctx.fillRect(-28 * scale, -112 * scale, 56 * scale, 46 * scale);
    ctx.fillStyle = "#242342";
    ctx.beginPath();
    ctx.arc(-24 * scale, -8 * scale, 10 * scale, 0, Math.PI * 2);
    ctx.arc(24 * scale, -8 * scale, 10 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawRunner() {
  const x = laneX(lane);
  const groundY = height * 0.79;
  const y = groundY - jumpY;
  ctx.save();
  ctx.translate(x, y);

  ctx.globalAlpha = 0.25;
  ctx.fillStyle = "#050515";
  ctx.beginPath();
  ctx.ellipse(0, jumpY + 8, 34 - jumpY * 0.04, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  const runAnim = state === "playing" ? Math.sin(distance * 0.3) : 0;
  ctx.rotate(runAnim * 0.02);
  if (sliding > 0) {
    ctx.translate(0, 18);
    ctx.scale(1.15, 0.48);
  }

  ctx.fillStyle = "#ff4f9a";
  ctx.beginPath();
  ctx.moveTo(-28, -48);
  ctx.lineTo(28, -48);
  ctx.lineTo(20, 8);
  ctx.lineTo(-20, 8);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#64edf4";
  ctx.fillRect(-25, -20, 50, 18);

  ctx.fillStyle = "#ffd0b5";
  ctx.beginPath();
  ctx.arc(0, -68, 19, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#282744";
  ctx.beginPath();
  ctx.arc(-2, -75, 21, Math.PI, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ffd0b5";
  ctx.fillRect(-17, -58, 34, 10);

  ctx.strokeStyle = "#ffd0b5";
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-22, -35);
  ctx.lineTo(-32 - runAnim * 8, -8);
  ctx.moveTo(22, -35);
  ctx.lineTo(32 + runAnim * 8, -8);
  ctx.stroke();

  ctx.strokeStyle = "#27284c";
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(-12, 2);
  ctx.lineTo(-17 - runAnim * 12, 35);
  ctx.moveTo(12, 2);
  ctx.lineTo(17 + runAnim * 12, 35);
  ctx.stroke();

  ctx.fillStyle = "#68edf3";
  ctx.fillRect(-28 - runAnim * 12, 31, 22, 9);
  ctx.fillRect(6 + runAnim * 12, 31, 22, 9);
  ctx.restore();
}

function drawParticles() {
  particles.forEach(p => {
    ctx.globalAlpha = p.life;
    ctx.fillStyle = "#ffe779";
    ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
  });
  ctx.globalAlpha = 1;
}

function render() {
  drawSky();
  drawRoad();

  const sortedCoins = [...coins].sort((a, b) => b.z - a.z);
  const sortedObstacles = [...obstacles].sort((a, b) => b.z - a.z);
  sortedCoins.forEach(drawCoin);
  sortedObstacles.forEach(drawObstacle);
  drawParticles();
  drawRunner();

  if (flash > 0) {
    ctx.fillStyle = `rgba(255, 80, 140, ${flash * .35})`;
    ctx.fillRect(0, 0, width, height);
  }
}

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.033);
  lastTime = now;
  update(dt);
  render();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
