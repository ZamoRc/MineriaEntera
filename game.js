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

const SLIDER_MIN = -12;
const SLIDER_MAX = 12;

const PLAYER_COLORS = [
  { name: "Ámbar", hex: "#f59e0b", bg: "rgba(245, 158, 11, 0.18)" },   // Jugador 1
  { name: "Cian", hex: "#06b6d4", bg: "rgba(6, 182, 212, 0.18)" },     // Jugador 2
  { name: "Esmeralda", hex: "#10b981", bg: "rgba(16, 185, 129, 0.18)" }, // Jugador 3
  { name: "Fucsia", hex: "#ec4899", bg: "rgba(236, 72, 153, 0.18)" },  // Jugador 4
  { name: "Violeta", hex: "#a855f7", bg: "rgba(168, 85, 247, 0.18)" }, // Jugador 5
  { name: "Coral", hex: "#f43f5e", bg: "rgba(244, 63, 94, 0.18)" }     // Jugador 6
];

// Estado global de la partida
const state = {
  mode: "solo", // "solo" | "multi"
  players: [],
  currentPlayerIdx: 0,
  turnNumber: 1,
  deck: [],
  drills: [], // 4 perforadoras
  currentRoll: null,
  hasRolled: false,
  isAnimating: false
};

// Referencias DOM
const startScreen = document.getElementById("start-screen");
const gameScreen = document.getElementById("game-screen");
const endModal = document.getElementById("end-modal");

// Selección de modo en pantalla de inicio
document.querySelectorAll(".mode-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".mode-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.mode = btn.dataset.mode;

    document.getElementById("solo-config").classList.toggle("hidden", state.mode !== "solo");
    document.getElementById("multi-config").classList.toggle("hidden", state.mode !== "multi");
  });
});

document.getElementById("btn-start-game").addEventListener("click", initGame);
document.getElementById("btn-back-menu").addEventListener("click", () => {
  gameScreen.classList.remove("active");
  startScreen.classList.add("active");
});
document.getElementById("btn-restart").addEventListener("click", () => {
  endModal.classList.add("hidden");
  gameScreen.classList.remove("active");
  startScreen.classList.add("active");
});

document.getElementById("btn-roll").addEventListener("click", rollAdjustment);

// Formatear número con signo explícito (+3, -2, 0)
function formatSigned(num) {
  if (num > 0) return `+${num}`;
  return `${num}`;
}

// Crear mazo mezclado de tarjetas de minerales con valores objetivos entre -10 y +10
function buildDeck(totalCards) {
  const deck = [];
  for (let i = 0; i < totalCards; i++) {
    const mineral = MINERAL_TYPES[i % MINERAL_TYPES.length];
    // Generar objetivo aleatorio entre -10 y 10 (evitando 0 inicial para que requiera ajuste)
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
  // Mezclar (Fisher-Yates)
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
  state.hasRolled = false;
  state.isAnimating = false;

  // Inicializar las 4 perforadoras en posición 0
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
  state.hasRolled = false;
  const rollBtn = document.getElementById("btn-roll");
  const rollDisplay = document.getElementById("roll-display");
  const instruction = document.getElementById("instruction-text");

  rollBtn.disabled = false;
  rollDisplay.textContent = "?";
  rollDisplay.className = "roll-display neutral";
  instruction.textContent = "Presiona el botón para generar un impulso entre -3 y +3.";
}

// Verifica si existe al menos una perforadora activa que pueda aplicar el impulso sin salirse del rango
function hasValidMove(rollValue) {
  if (rollValue === 0) return false;

  return state.drills.some((drill) => {
    if (!drill.card) return false;
    const nextPos = drill.position + rollValue;
    return nextPos >= SLIDER_MIN && nextPos <= SLIDER_MAX;
  });
}

function rollAdjustment() {
  if (state.hasRolled || state.isAnimating) return;

  // Aleatorio entero entre -3 y +3
  const value = Math.floor(Math.random() * 7) - 3;
  state.currentRoll = value;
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

  // Caso 1: El impulso es 0
  if (value === 0) {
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

  // Caso 2: Ninguna perforadora puede aplicar el impulso sin salirse de -10 a +10
  if (!hasValidMove(value)) {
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

  // Caso 3: Hay al menos una jugada válida
  if (value > 0) {
    instruction.textContent = `Impulso positivo (${formatSigned(value)}): elige una perforadora para avanzar a la derecha.`;
  } else {
    instruction.textContent = `Impulso negativo (${formatSigned(value)}): elige una perforadora para retroceder a la izquierda.`;
  }

  renderDrills();
}

function applyAdjustmentToDrill(drillIndex) {
  if (!state.hasRolled || state.isAnimating || state.currentRoll === 0) return;

  const drill = state.drills[drillIndex];
  if (!drill || !drill.card) return;

  const prevPos = drill.position;
  const nextPos = prevPos + state.currentRoll;

  // Validar que no salga de los límites del deslizador (-12 a +12)
  if (nextPos < SLIDER_MIN || nextPos > SLIDER_MAX) {
    updateLog(`⚠️ Fuera de rango: Perforadora ${drill.id} superaría el límite (${SLIDER_MIN} a +${SLIDER_MAX}).`);
    return;
  }

  drill.position = nextPos;
  const player = getCurrentPlayer();

  // Verificar si alcanzó el equilibrio exacto con la veta del mineral
  if (drill.position === drill.card.target) {
    state.isAnimating = true;
    player.score += 1;
    const extractedMineral = drill.card.mineral.name;

    updateLog(
      `✅ ¡VETA EXTRAÍDA! ${player.name} calibró Perforadora ${drill.id} (${formatSigned(prevPos)} ${formatSigned(state.currentRoll)} = ${formatSigned(nextPos)}) y extrajo ${extractedMineral}.`
    );

    renderAll(drillIndex);

    setTimeout(() => {
      // Reemplazar tarjeta manteniendo la posición actual del deslizador (regla original)
      drill.card = state.deck.pop() || null;

      // Caso borde: si la nueva tarjeta coincide justo con la posición actual, ajustar target +1/-1
      if (drill.card && drill.card.target === drill.position) {
        drill.card.target = drill.position >= 10 ? drill.position - 1 : drill.position + 1;
      }

      state.isAnimating = false;
      if (checkGameOver()) return;
      nextTurn();
    }, 1500);
  } else {
    updateLog(
      `🔧 ${player.name} ajustó Perforadora ${drill.id}: de ${formatSigned(prevPos)} a ${formatSigned(nextPos)} (Meta: ${formatSigned(drill.card.target)}).`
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
      subtitleEl.textContent = `${winners.map((w) => w.name).join(" y ")} empataron con ${topScore} minerales.`;
    } else {
      titleEl.textContent = `🏆 ¡Ganó ${winners[0].name}!`;
      subtitleEl.textContent = `Lideró la extracción con ${topScore} minerales calibrados.`;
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
        <span>⛏️ ${p.score} minerales</span>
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

  // Contadores superiores
  const activeCardsCount = state.drills.filter((d) => d.card !== null).length;
  document.getElementById("deck-counter").textContent = `Vetas en juego/mazo: ${state.deck.length + activeCardsCount}`;
  document.getElementById("turn-counter").textContent = `Turno: ${state.turnNumber}`;

  // Nombre y color del jugador en turno
  const playerNameEl = document.getElementById("active-player-name");
  playerNameEl.textContent = activePlayer.name;
  playerNameEl.style.color = activePlayer.color.hex;

  // Borde dinámico de la bitácora según el jugador en turno
  document.getElementById("action-log").style.borderLeftColor = activePlayer.color.hex;

  // Marcador de jugadores con su color individual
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
      const predictedPos = canApply ? drill.position + state.currentRoll : drill.position;
      const outOfBounds = predictedPos < SLIDER_MIN || predictedPos > SLIDER_MAX;

      // Construir escala visual de -12 a +12
      let ticksHTML = "";
      for (let n = SLIDER_MIN; n <= SLIDER_MAX; n++) {
        const classes = ["tick"];
        if (n === 0) classes.push("zero-tick");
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
          btnClass += state.currentRoll > 0 ? " ready-pos" : " ready-neg";
          btnLabel = `Aplicar ${formatSigned(state.currentRoll)} → Ir a ${formatSigned(predictedPos)}`;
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
            <div class="target-box">
              <span class="lbl">Cota Meta</span>
              <span class="val">${formatSigned(drill.card.target)}</span>
            </div>
          </div>

          <div class="slider-section">
            <div class="slider-readout">
              <span>Deslizador de Calibración:</span>
              <span class="current-pos">Posición actual: ${formatSigned(drill.position)}</span>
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
