// ==========================================
// SISTEMA DE SONIDOS SINTETIZADOS (WEB AUDIO API)
// ==========================================
const SoundFX = {
  ctx: null,
  muted: false,

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  },

  playTone(freq, type, duration, delay = 0, volume = 0.15) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration);
  },

  click() {
    this.playTone(520, "triangle", 0.06, 0, 0.1);
  },

  toggleOp(isSub) {
    this.playTone(isSub ? 380 : 620, "sine", 0.1, 0, 0.12);
  },

  roll(value) {
    if (value > 0) {
      this.playTone(440, "sine", 0.08, 0, 0.12);
      this.playTone(580, "sine", 0.12, 0.07, 0.14);
    } else if (value < 0) {
      this.playTone(440, "sine", 0.08, 0, 0.12);
      this.playTone(310, "sine", 0.12, 0.07, 0.14);
    } else {
      this.playTone(260, "triangle", 0.18, 0, 0.12);
    }
  },

  drillMove() {
    this.playTone(190, "sawtooth", 0.09, 0, 0.09);
    this.playTone(240, "triangle", 0.08, 0.05, 0.08);
  },

  extractSuccess() {
    this.playTone(523.25, "triangle", 0.12, 0, 0.16);    // Do5
    this.playTone(659.25, "triangle", 0.12, 0.09, 0.16); // Mi5
    this.playTone(783.99, "triangle", 0.12, 0.18, 0.16); // Sol5
    this.playTone(1046.5, "sine", 0.28, 0.27, 0.18);     // Do6
  },

  warning() {
    this.playTone(210, "sawtooth", 0.14, 0, 0.1);
    this.playTone(175, "sawtooth", 0.18, 0.12, 0.1);
  },

  victory() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0, 0.12, 0.24, 0.36, 0.52, 0.66];
    notes.forEach((n, i) => this.playTone(n, "triangle", 0.2, times[i], 0.16));
  }
};

// Catálogo con tus 4 minerales e imágenes locales
const MINERAL_TYPES = [
  {
    name: "Bornita",
    formula: "Cu₅FeS₄ • Sulfuro iridiscente",
    image: "assets/Bornita.png",
    color: "#a855f7"
  },
  {
    name: "Calcopirita",
    formula: "CuFeS₂ • Mena dorada de cobre",
    image: "assets/Calcopirita.png",
    color: "#eab308"
  },
  {
    name: "Cobre",
    formula: "Cu • Metal nativo refinado",
    image: "assets/Cobre.png",
    color: "#f97316"
  },
  {
    name: "Molibdeno",
    formula: "MoS₂ • Aleación gris de alta resistencia",
    image: "assets/Molibdeno.png",
    color: "#94a3b8"
  }
];

const SLIDER_MIN = -10;
const SLIDER_MAX = 10;

const PLAYER_COLORS = [
  { name: "Ámbar", hex: "#f59e0b", bg: "rgba(245, 158, 11, 0.18)" },
  { name: "Cian", hex: "#06b6d4", bg: "rgba(6, 182, 212, 0.18)" },
  { name: "Esmeralda", hex: "#10b981", bg: "rgba(16, 185, 129, 0.18)" },
  { name: "Fucsia", hex: "#ec4899", bg: "rgba(236, 72, 153, 0.18)" },
  { name: "Violeta", hex: "#a855f7", bg: "rgba(168, 85, 247, 0.18)" },
  { name: "Coral", hex: "#f43f5e", bg: "rgba(244, 63, 94, 0.18)" }
];

// Estado global de la partida
const state = {
  mode: "solo",
  players: [],
  currentPlayerIdx: 0,
  turnNumber: 1,
  deck: [],
  drills: [],
  currentRoll: null,
  isSubtracting: false,
  hasRolled: false,
  isAnimating: false
};

// Referencias DOM
const startScreen = document.getElementById("start-screen");
const gameScreen = document.getElementById("game-screen");
const endModal = document.getElementById("end-modal");
const toggleOpBtn = document.getElementById("btn-toggle-op");
const toggleSoundBtn = document.getElementById("btn-toggle-sound");

// Botón de silencio
if (toggleSoundBtn) {
  toggleSoundBtn.addEventListener("click", () => {
    SoundFX.muted = !SoundFX.muted;
    toggleSoundBtn.textContent = SoundFX.muted ? "🔇" : "🔊";
    if (!SoundFX.muted) SoundFX.click();
  });
}

// Botón inicial de portada -> mostrar menú
document.getElementById("btn-show-menu").addEventListener("click", () => {
  SoundFX.click();
  document.getElementById("splash-start").classList.add("hidden");
  document.getElementById("menu-card").classList.remove("hidden");
});

// Selección de modo en pantalla de inicio
document.querySelectorAll(".mode-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    SoundFX.click();
    document.querySelectorAll(".mode-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.mode = btn.dataset.mode;

    document.getElementById("solo-config").classList.toggle("hidden", state.mode !== "solo");
    document.getElementById("multi-config").classList.toggle("hidden", state.mode !== "multi");
  });
});

document.getElementById("btn-start-game").addEventListener("click", () => {
  SoundFX.click();
  initGame();
});

document.getElementById("btn-back-menu").addEventListener("click", () => {
  SoundFX.click();
  gameScreen.classList.remove("active");
  startScreen.classList.add("active");
});

document.getElementById("btn-restart").addEventListener("click", () => {
  SoundFX.click();
  endModal.classList.add("hidden");
  gameScreen.classList.remove("active");
  startScreen.classList.add("active");
});

document.getElementById("btn-roll").addEventListener("click", rollAdjustment);

// Alternar entre Sumar o Restar (Invertir signo) en modo individual
toggleOpBtn.addEventListener("click", () => {
  if (state.mode !== "solo" || !state.hasRolled || state.isAnimating || state.currentRoll === 0) return;
  state.isSubtracting = !state.isSubtracting;
  SoundFX.toggleOp(state.isSubtracting);
  updateOpToggleUI();
  updateInstructionForRoll();
  renderDrills();
});

function formatSigned(num) {
  if (num > 0) return `+${num}`;
  return `${num}`;
}

function getEffectiveDelta() {
  if (state.currentRoll === null) return 0;
  return state.mode === "solo" && state.isSubtracting ? -state.currentRoll : state.currentRoll;
}

function updateOpToggleUI() {
  if (state.mode !== "solo") {
    toggleOpBtn.classList.add("hidden");
    return;
  }

  toggleOpBtn.classList.remove("hidden");
  toggleOpBtn.disabled = !state.hasRolled || state.isAnimating || state.currentRoll === 0;

  if (state.isSubtracting) {
    toggleOpBtn.classList.add("subtract-active");
    toggleOpBtn.textContent = "➖ MODO: RESTAR (Signo invertido)";
  } else {
    toggleOpBtn.classList.remove("subtract-active");
    toggleOpBtn.textContent = "➕ MODO: SUMAR";
  }
}

function updateInstructionForRoll() {
  const instruction = document.getElementById("instruction-text");
  const delta = getEffectiveDelta();
  const rawStr = formatSigned(state.currentRoll);

  if (state.mode === "solo" && state.isSubtracting) {
    instruction.textContent = `Restando [${rawStr}] → desplazamiento efectivo de ${formatSigned(delta)}. Elige una perforadora.`;
  } else if (delta > 0) {
    instruction.textContent = `Impulso positivo (${formatSigned(delta)}): elige una perforadora para avanzar a la derecha.`;
  } else {
    instruction.textContent = `Impulso negativo (${formatSigned(delta)}): elige una perforadora para retroceder a la izquierda.`;
  }
}

function buildDeck(totalCards) {
  const deck = [];
  for (let i = 0; i < totalCards; i++) {
    const mineral = MINERAL_TYPES[i % MINERAL_TYPES.length];
    let target = 0;
    while (target === 0) {
      target = Math.floor(Math.random() * 21) - 10;
    }
    deck.push({
      id: i + 1,
      mineral,
      target
    });
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function initGame() {
  const totalCards =
    state.mode === "solo"
      ? parseInt(document.getElementById("solo-target").value, 10)
      : parseInt(document.getElementById("deck-size").value, 10);

  const numPlayers =
    state.mode === "solo"
      ? 1
      : parseInt(document.getElementById("player-count").value, 10);

  state.players = Array.from({ length: numPlayers }, (_, idx) => ({
    name: state.mode === "solo" ? "Operador Minero" : `Jugador ${idx + 1}`,
    score: 0,
    color: PLAYER_COLORS[idx % PLAYER_COLORS.length]
  }));

  state.currentPlayerIdx = 0;
  state.turnNumber = 1;
  state.deck = buildDeck(totalCards);
  state.currentRoll = null;
  state.isSubtracting = false;
  state.hasRolled = false;
  state.isAnimating = false;

  state.drills = Array.from({ length: 4 }, (_, idx) => ({
    id: idx + 1,
    position: 0,
    card: state.deck.pop() || null
  }));

  resetRollUI();
  updateLog("Turno iniciado. Genera un ajuste aleatorio para calibrar una perforadora.");
  renderAll();

  startScreen.classList.remove("active");
  gameScreen.classList.add("active");
}

function resetRollUI() {
  state.currentRoll = null;
  state.isSubtracting = false;
  state.hasRolled = false;
  const rollBtn = document.getElementById("btn-roll");
  const rollDisplay = document.getElementById("roll-display");
  const instruction = document.getElementById("instruction-text");

  rollBtn.disabled = false;
  rollDisplay.textContent = "?";
  rollDisplay.className = "roll-display neutral";
  instruction.textContent = "Presiona el botón para generar un impulso entre -3 y +3.";
  updateOpToggleUI();
}

function hasValidMove(rollValue) {
  if (rollValue === 0) return false;

  return state.drills.some((drill) => {
    if (!drill.card) return false;
    const sumPos = drill.position + rollValue;
    const canSum = sumPos >= SLIDER_MIN && sumPos <= SLIDER_MAX;

    if (state.mode === "solo") {
      const subPos = drill.position - rollValue;
      const canSub = subPos >= SLIDER_MIN && subPos <= SLIDER_MAX;
      return canSum || canSub;
    }

    return canSum;
  });
}

function rollAdjustment() {
  if (state.hasRolled || state.isAnimating) return;

  let value = 0;
  if (state.mode === "solo") {
    const nonZeroRolls = [-3, -2, -1, 1, 2, 3];
    value = nonZeroRolls[Math.floor(Math.random() * nonZeroRolls.length)];
  } else {
    value = Math.floor(Math.random() * 7) - 3;
  }

  state.currentRoll = value;
  state.isSubtracting = false;
  state.hasRolled = true;

  const rollBtn = document.getElementById("btn-roll");
  const rollDisplay = document.getElementById("roll-display");
  const instruction = document.getElementById("instruction-text");

  rollBtn.disabled = true;
  rollDisplay.textContent = formatSigned(value);

  if (value > 0) {
    rollDisplay.className = "roll-display positive";
  } else if (value < 0) {
    rollDisplay.className = "roll-display negative";
  } else {
    rollDisplay.className = "roll-display zero";
  }

  updateOpToggleUI();

  if (value === 0) {
    SoundFX.roll(0);
    instruction.textContent = "Impulso 0: sin variación en los sensores. Pasando turno...";
    updateLog(`${getCurrentPlayer().name} obtuvo 0. La calibración no cambia.`);
    renderDrills();

    state.isAnimating = true;
    setTimeout(() => {
      state.isAnimating = false;
      nextTurn();
    }, 1500);
    return;
  }

  if (!hasValidMove(value)) {
    SoundFX.warning();
    instruction.textContent = `Sin jugadas válidas para ${formatSigned(value)} (límites alcanzados). Saltando turno...`;
    updateLog(
      `⚠️ ${getCurrentPlayer().name} obtuvo ${formatSigned(value)}, pero ninguna perforadora tiene margen disponible. Se salta el turno.`
    );
    renderDrills();

    state.isAnimating = true;
    setTimeout(() => {
      state.isAnimating = false;
      nextTurn();
    }, 1800);
    return;
  }

  SoundFX.roll(value);
  updateInstructionForRoll();
  renderDrills();
}

function applyAdjustmentToDrill(drillIndex) {
  if (!state.hasRolled || state.isAnimating || state.currentRoll === 0) return;

  const drill = state.drills[drillIndex];
  if (!drill || !drill.card) return;

  const prevPos = drill.position;
  const effectiveDelta = getEffectiveDelta();
  const nextPos = prevPos + effectiveDelta;

  if (nextPos < SLIDER_MIN || nextPos > SLIDER_MAX) {
    SoundFX.warning();
    updateLog(`⚠️ Fuera de rango: Perforadora ${drill.id} superaría el límite (${SLIDER_MIN} a +${SLIDER_MAX}).`);
    return;
  }

  drill.position = nextPos;
  const player = getCurrentPlayer();
  const opSymbol = state.mode === "solo" && state.isSubtracting ? "-" : "+";
  const operationText = `[${formatSigned(prevPos)}] ${opSymbol} [${formatSigned(state.currentRoll)}] = ${formatSigned(nextPos)}`;

  if (drill.position === drill.card.target) {
    SoundFX.extractSuccess();
    state.isAnimating = true;
    updateOpToggleUI();
    player.score += 1;
    const extractedMineral = drill.card.mineral.name;

    updateLog(
      `✅ ¡VETA EXTRAÍDA! ${player.name} calibró Perforadora ${drill.id} (${operationText}) y extrajo ${extractedMineral}.`
    );

    renderAll(drillIndex);

    setTimeout(() => {
      drill.card = state.deck.pop() || null;

      if (drill.card && drill.card.target === drill.position) {
        drill.card.target = drill.position >= SLIDER_MAX ? drill.position - 1 : drill.position + 1;
      }

      state.isAnimating = false;
      if (checkGameOver()) return;
      nextTurn();
    }, 1500);
  } else {
    SoundFX.drillMove();
    updateLog(
      `🔧 ${player.name} ajustó Perforadora ${drill.id}: ${operationText} (Meta: ${formatSigned(drill.card.target)}).`
    );
    nextTurn();
  }
}

function nextTurn() {
  state.turnNumber += 1;
  state.currentPlayerIdx = (state.currentPlayerIdx + 1) % state.players.length;
  resetRollUI();
  renderAll();
}

function checkGameOver() {
  const activeDrills = state.drills.filter((d) => d.card !== null);
  if (state.deck.length === 0 && activeDrills.length === 0) {
    showEndScreen();
    return true;
  }
  return false;
}

function showEndScreen() {
  SoundFX.victory();
  const sorted = [...state.players].sort((a, b) => b.score - a.score);
  const titleEl = document.getElementById("winner-title");
  const subtitleEl = document.getElementById("winner-subtitle");
  const rankingEl = document.getElementById("final-ranking");

  if (state.mode === "solo") {
    titleEl.textContent = "¡Yacimiento Completado!";
    subtitleEl.textContent = `Extrajiste ${sorted[0].score} minerales en ${state.turnNumber} turnos.`;
  } else {
    const topScore = sorted[0].score;
    const winners = sorted.filter((p) => p.score === topScore);
    if (winners.length > 1) {
      titleEl.textContent = "¡Empate en la Mina!";
      subtitleEl.textContent = `${winners.map((w) => w.name).join(" y ")} empataron con ${topScore} minerales extraídos.`;
    } else {
      titleEl.textContent = `🏆 ¡Ganó ${winners[0].name}!`;
      subtitleEl.textContent = `Lideró la extracción con ${topScore} minerales extraídos.`;
    }
  }

  rankingEl.innerHTML = sorted
    .map(
      (p, i) => `
      <div class="rank-row" style="border-left: 4px solid ${p.color.hex};">
        <span style="display:flex; align-items:center; gap:8px;">
          <span class="player-dot" style="background:${p.color.hex}"></span>
          #${i + 1} ${p.name}
        </span>
        <span>⛏️ ${p.score} minerales extraídos</span>
      </div>
    `
    )
    .join("");

  endModal.classList.remove("hidden");
}

function getCurrentPlayer() {
  return state.players[state.currentPlayerIdx];
}

function updateLog(message) {
  document.getElementById("action-log").textContent = message;
}

function renderAll(calibratedIndex = -1) {
  const activePlayer = getCurrentPlayer();

  const activeCardsCount = state.drills.filter((d) => d.card !== null).length;
  document.getElementById("deck-counter").textContent = `Vetas en juego/mazo: ${state.deck.length + activeCardsCount}`;
  document.getElementById("turn-counter").textContent = `Turno: ${state.turnNumber}`;

  const playerNameEl = document.getElementById("active-player-name");
  playerNameEl.textContent = activePlayer.name;
  playerNameEl.style.color = activePlayer.color.hex;

  document.getElementById("action-log").style.borderLeftColor = activePlayer.color.hex;

  const scoreboard = document.getElementById("scoreboard");
  scoreboard.innerHTML = state.players
    .map((p, idx) => {
      const isTurn = idx === state.currentPlayerIdx;
      const chipStyle = isTurn
        ? `border-color: ${p.color.hex}; background: ${p.color.bg}; box-shadow: 0 0 12px ${p.color.bg};`
        : `border-color: ${p.color.hex}66;`;

      return `
        <div class="player-chip ${isTurn ? "active-turn" : ""}" style="${chipStyle}">
          <span class="player-dot" style="background:${p.color.hex}"></span>
          <span>${p.name}</span>
          <span class="score-badge" style="background:${p.color.hex}; color:#0f172a;">${p.score}</span>
        </div>
      `;
    })
    .join("");

  renderDrills(calibratedIndex);
}

function renderDrills(calibratedIndex = -1) {
  const grid = document.getElementById("drills-grid");
  const effectiveDelta = getEffectiveDelta();
  const isSub = state.mode === "solo" && state.isSubtracting;

  grid.innerHTML = state.drills
    .map((drill, idx) => {
      if (!drill.card) {
        return `
          <article class="drill-unit empty-drill">
            <div class="drill-header">
              <span class="drill-title">PERFORADORA #0${drill.id}</span>
              <span class="status-tag">VETA AGOTADA</span>
            </div>
            <p style="text-align:center; color:#64748b; margin:auto;">Sin minerales pendientes en este sector.</p>
          </article>
        `;
      }

      const isMatched = drill.position === drill.card.target || idx === calibratedIndex;
      const canApply = state.hasRolled && !state.isAnimating && state.currentRoll !== 0;
      const predictedPos = canApply ? drill.position + effectiveDelta : drill.position;
      const outOfBounds = predictedPos < SLIDER_MIN || predictedPos > SLIDER_MAX;
      const targetSignClass = drill.card.target > 0 ? "target-pos" : "target-neg";
      const posSignClass =
        drill.position > 0 ? "pos-val" : drill.position < 0 ? "neg-val" : "";

      let ticksHTML = "";
      for (let n = SLIDER_MIN; n <= SLIDER_MAX; n++) {
        const classes = ["tick"];
        if (n < 0) classes.push("neg-zone");
        else if (n > 0) classes.push("pos-zone");
        else classes.push("zero-tick");

        if (n === drill.card.target) classes.push("target-tick");
        if (n === drill.position) {
          classes.push("active-tick");
          if (isMatched) classes.push("matched");
        }
        ticksHTML += `<div class="${classes.join(" ")}" title="Cota ${formatSigned(n)}">${n}</div>`;
      }

      let btnClass = "apply-btn";
      let btnLabel = "Genera un ajuste primero";
      if (canApply) {
        if (outOfBounds) {
          btnLabel = `Fuera de límite (${formatSigned(predictedPos)})`;
        } else {
          btnClass += effectiveDelta > 0 ? " ready-pos" : " ready-neg";
          const opLabel = isSub
            ? `Restar [${formatSigned(state.currentRoll)}]`
            : `Sumar [${formatSigned(state.currentRoll)}]`;
          btnLabel = `${opLabel} → Ir a ${formatSigned(predictedPos)}`;
        }
      }

      return `
        <article class="drill-unit ${canApply && !outOfBounds ? "selectable" : ""} ${isMatched ? "calibrated" : ""}">
          <div class="drill-header">
            <span class="drill-title">PERFORADORA #0${drill.id}</span>
            <span class="status-tag" style="color:${isMatched ? "#22c55e" : "#94a3b8"}">
              ${isMatched ? "● CALIBRADA" : "● EN AJUSTE"}
            </span>
          </div>

          <div class="mineral-card">
            <div class="mineral-visual">
              <img src="${drill.card.mineral.image}" alt="${drill.card.mineral.name}" class="mineral-img" />
              <div class="mineral-meta">
                <h3 style="color:${drill.card.mineral.color}">${drill.card.mineral.name}</h3>
                <span>${drill.card.mineral.formula}</span>
              </div>
            </div>
            <div class="target-box ${targetSignClass}">
              <span class="lbl">Cota Meta</span>
              <span class="val">${formatSigned(drill.card.target)}</span>
            </div>
          </div>

          <div class="slider-section">
            <div class="slider-readout">
              <span>Deslizador de Calibración:</span>
              <span class="current-pos ${posSignClass}">Posición actual: ${formatSigned(drill.position)}</span>
            </div>
            <div class="number-line">${ticksHTML}</div>
            <button
              class="${btnClass}"
              onclick="applyAdjustmentToDrill(${idx})"
              ${!canApply || outOfBounds ? "disabled" : ""}
            >
              ${btnLabel}
            </button>
          </div>
        </article>
      `;
    })
    .join("");
}

// ==========================================
// TUTORIAL INTERACTIVO PASO A PASO
// ==========================================
const TUTORIAL_STEPS = [
  {
    title: "1. Tu Misión en la Mina",
    body: `
      <p>Tienes a cargo <strong>4 perforadoras</strong>. Cada una muestra una tarjeta con un mineral (Bornita, Calcopirita, Cobre o Molibdeno) y su <strong>Cota Meta</strong> entre <strong>-10 y +10</strong>.</p>
      <div class="tut-example-box">
        <div>🔹 <strong style="color:#38bdf8;">Cotas Negativas (-10 a -1):</strong> Niveles profundos hacia la izquierda del cero.</div>
        <div style="margin-top:6px;">🔸 <strong style="color:#fb923c;">Cotas Positivas (+1 a +10):</strong> Niveles superiores hacia la derecha del cero.</div>
      </div>
    `
  },
  {
    title: "2. El Generador de Impulsos (-3 a +3)",
    body: `
      <p>En tu turno, presiona <strong>⚡ GENERAR AJUSTE</strong>. Obtendrás un número entero aleatorio entre <strong>-3 y +3</strong>.</p>
      <div class="tut-example-box">
        <div>• Si sale <strong>positivo (+1, +2, +3)</strong>, moverás el deslizador hacia la <strong>derecha</strong>.</div>
        <div style="margin-top:4px;">• Si sale <strong>negativo (-1, -2, -3)</strong>, retrocederás hacia la <strong>izquierda</strong>.</div>
        <div style="margin-top:4px;">• Si sale <strong>0</strong> (o ninguna perforadora tiene espacio), el turno pasa automáticamente.</div>
      </div>
    `
  },
  {
    title: "3. Suma y Resta de Enteros en el Deslizador",
    body: `
      <p>Elige <strong>una sola perforadora</strong> para aplicar el impulso. En el <strong>modo 1 Jugador</strong> también puedes presionar <strong>Modo: Sumar</strong> para cambiar a <strong>Restar (Signo invertido)</strong>:</p>
      <div class="tut-example-box">
        <div>Suma de enteros:</div>
        <span class="tut-math">[+4] + [+3] = +7</span>
        <span class="tut-math">[+2] + [-3] = -1</span>
        <div style="margin-top:10px;">Resta de enteros (Modo 1 Jugador):</div>
        <span class="tut-math" style="color:#fb7185;">[+2] - [-4] = +6</span>
      </div>
    `
  },
  {
    title: "4. Extraer Vetas y Ganar Puntos",
    body: `
      <p>Cuando la posición del deslizador coincide exactamente con la <strong>Cota Meta</strong> del mineral, ¡la perforadora queda calibrada y ganas <strong>1 punto</strong>!</p>
      <div class="tut-example-box">
        <div>⚠️ <strong>Regla clave:</strong> Al aparecer un nuevo mineral en esa perforadora, <strong>el deslizador mantiene su última posición</strong>. Deberás calcular desde ese punto hacia la nueva meta.</div>
      </div>
    `
  }
];

let currentTutStep = 0;
const tutorialModal = document.getElementById("tutorial-modal");

function openTutorial() {
  SoundFX.click();
  currentTutStep = 0;
  renderTutorialStep();
  tutorialModal.classList.remove("hidden");
}

function closeTutorial() {
  SoundFX.click();
  tutorialModal.classList.add("hidden");
}

function renderTutorialStep() {
  const step = TUTORIAL_STEPS[currentTutStep];
  const contentEl = document.getElementById("tutorial-step-content");
  const dotsEl = document.getElementById("tutorial-dots");
  const prevBtn = document.getElementById("btn-tut-prev");
  const nextBtn = document.getElementById("btn-tut-next");

  contentEl.innerHTML = `<h2>${step.title}</h2>${step.body}`;

  dotsEl.innerHTML = TUTORIAL_STEPS.map(
    (_, idx) => `<span class="tut-dot ${idx === currentTutStep ? "active" : ""}"></span>`
  ).join("");

  prevBtn.disabled = currentTutStep === 0;
  prevBtn.style.opacity = currentTutStep === 0 ? "0.4" : "1";

  if (currentTutStep === TUTORIAL_STEPS.length - 1) {
    nextBtn.textContent = "¡Entendido! ✓";
  } else {
    nextBtn.textContent = "Siguiente ➡";
  }
}

document.getElementById("btn-open-tutorial-start").addEventListener("click", openTutorial);
document.getElementById("btn-close-tutorial").addEventListener("click", closeTutorial);

document.getElementById("btn-tut-prev").addEventListener("click", () => {
  if (currentTutStep > 0) {
    SoundFX.click();
    currentTutStep--;
    renderTutorialStep();
  }
});

document.getElementById("btn-tut-next").addEventListener("click", () => {
  if (currentTutStep < TUTORIAL_STEPS.length - 1) {
    SoundFX.click();
    currentTutStep++;
    renderTutorialStep();
  } else {
    closeTutorial();
  }
});
