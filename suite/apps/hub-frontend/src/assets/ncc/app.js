if(matchMedia('(display-mode: standalone)').matches || navigator.standalone)document.querySelector('nav a[href="/"]')?.remove();
const gamePath = "/nomi-cose-citta";
if (location.pathname !== gamePath) history.replaceState(null, "", gamePath + location.search);
const render = document.querySelector('meta[name="albi-socket-origin"]')?.content;
const dev = location.port === "4200" && ["127.0.0.1", "localhost"].includes(location.hostname);
const api = dev ? "http://" + location.hostname + ":8080" : "";
const $ = (id) => document.getElementById(id),
  socket = io((render || api || location.origin) + "/ncc");
let state,
  offset = 0,
  previous = "",
  session;
try {
  session = JSON.parse(localStorage.getItem("albi.ncc"));
} catch {}
function screen(which) {
  $("choices").hidden = !!which;
  $("back").hidden = !which;
  $("setup").hidden = which !== "setup";
  $("access").hidden = which !== "access";
  $("home").classList.toggle("editing", !!which);
  $("notice").textContent = "";
  window.scrollTo(0, 0);
}
$("new").onclick = () => screen("setup");
$("enter").onclick = () => screen("access");
$("back").onclick = () => screen("");
let muted = false,
  light = false,
  ctx,
  lastBeat = "";
try {
  muted = localStorage.nccMuted === "1";
  const palette=localStorage.getItem('albi.theme')||'dark';
  light=['light','green','yellow','orange'].includes(palette);
  if(palette==='system')light=!matchMedia('(prefers-color-scheme: dark)').matches;
  if(palette==='custom'){
    const color=localStorage.getItem('albi.color');
    if(/^#[0-9a-f]{6}$/i.test(color||'')){
      const [r,g,b]=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
      light=.2126*r+.7152*g+.0722*b>=.179;
      document.body.style.background=color;
    }
  }
  document.body.dataset.palette=palette;
} catch {}
function prefs() {
  document.body.classList.toggle("light", light);

  $("sound").textContent = muted ? "Suoni no" : "Suoni sì";
  $("sound").setAttribute("aria-pressed", String(!muted));
  try {
    localStorage.nccMuted = muted ? "1" : "0";
  
  } catch {}
}
prefs();
function unlock() {
  if (muted) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
  } catch {}
}
document.addEventListener("pointerdown", unlock);
document.addEventListener("keydown", unlock);
function pulse(hz, duration = 0.11, vibrate = false) {
  if (muted || document.hidden) return;
  if (vibrate) navigator.vibrate?.(45);
  if (ctx?.state !== "running") return;
  const osc = ctx.createOscillator(),
    gain = ctx.createGain(),
    now = ctx.currentTime;
  osc.frequency.value = hz;
  gain.gain.setValueAtTime(0.075, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(now + duration);
}
$("sound").onclick = () => {
  muted = !muted;
  prefs();
  unlock();
  pulse(600);
};

function avatar(p) {
  return `<i class="avatar" aria-hidden="true" style="--h:${parseInt(p.id.slice(0, 5), 16) % 360}">${esc([...p.name][0].toUpperCase())}</i>`;
}
function podium(s) {
  const order = [...s.players].sort((a, b) => b.score - a.score);
  const leaders = order.filter(
    (p) => order.findIndex((q) => q.score === p.score) < 3,
  );
  return `<div class="podium">${leaders
    .map((p) => {
      const rank = 1 + order.findIndex((q) => q.score === p.score);
      return `<div style="--rank:${rank}">${avatar(p)}<b>${esc(p.name)}</b><strong>${rank}°</strong></div>`;
    })
    .join("")}</div>`;
}
function celebrate() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (let i = 0; i < 60; i++) {
    const bit = document.createElement("i");
    bit.className = "bit";
    bit.style.left = Math.random() * 96 + "%";
    bit.style.background = ["#ffc95c", "#77efce", "#a78bfa", "#ff82aa"][i % 4];
    bit.style.animationDelay = Math.random() * 0.75 + "s";
    document.body.append(bit);
    setTimeout(() => bit.remove(), 3400);
  }
}
function progress() {
  if (!$("meter")) return;
  const count = [...document.querySelectorAll("#fields input")].filter((el) =>
    el.value.trim(),
  ).length;
  $("meter").value = count;
  $("total").textContent = count + " / " + state.settings.categories.length;
  const skip = $("skip");
  if (skip) {
    skip.hidden =
      !!state.first || !!state.skipped || state.settings.letters.length < 2;
    skip.textContent =
      (state.skips.includes(state.me) ? "Ritira voto" : "Cambia lettera") +
      " · " +
      state.skips.length +
      "/" +
      (Math.floor(state.players.filter((p) => !p.waiting).length / 2) + 1);
  }
  if (state.players.find((p) => p.id === state.me).done)
    $("alert").textContent = "Consegnato! Attendi gli altri.";
}

const italian = "ABCDEFGHILMNOPQRSTUVZ",
  alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
function choose(pool) {
  $("letters").innerHTML = [...alphabet]
    .map((x) => `<button aria-pressed="${pool.includes(x)}">${x}</button>`)
    .join("");
  selected();
}
function selected() {
  const letters = [...document.querySelectorAll("#letters [aria-pressed=true]")]
    .map((b) => b.textContent)
    .join("");
  $("selected").textContent = letters.length + " su 26";
  return letters;
}
$("letters").onclick = (e) => {
  if (e.target.tagName === "BUTTON") {
    e.target.setAttribute(
      "aria-pressed",
      String(e.target.getAttribute("aria-pressed") !== "true"),
    );
    selected();
  }
};
$("italian").onclick = () => choose(italian);
$("all").onclick = () => choose(alphabet);
$("none").onclick = () => choose("");
choose(italian);
const labels = {
  solo: "Solo tu hai risposto correttamente",
  unique: "Più risposte valide, la tua è originale",
  shared: "Condivisa",
  invalid: "Non valida o vuota",
};
function values() {
  const points = Object.fromEntries(
    Object.keys(labels).map((k) => [k, Number($(k).value)]),
  );
  $("values").textContent = Object.values(points).join(" / ");
  return points;
}
function preset(numbers) {
  $("rules").innerHTML = Object.entries(labels)
    .map(
      ([k, label], i) =>
        `<label>${label}<input type="number" min="0" max="100" id="${k}" value="${numbers[i]}"></label>`,
    )
    .join("");
  values();
}
$("rules").oninput = values;
$("classic").onclick = () => preset([10, 10, 5, 0]);
$("bonus").onclick = () => preset([20, 10, 5, 0]);
$("classic").onclick();
const teamNames = ["Menta", "Viola"];
function group(p) {
  return p.team == null
    ? ""
    : `<small class="team${p.team}"> · ${teamNames[p.team]}</small>`;
}
function teams(s) {
  return teamNames.map((name, i) => ({
    name,
    id: i ? "a721e" : "b0121",
    score: s.teamScores[i],
  }));
}
function roster(s) {
  const host = s.host === s.me;
  return s.players
    .map(
      (p) =>
        `<div class="row member"><b>${avatar(p)}${esc(p.name)}${group(p)}<small>${p.waiting ? " · In attesa" : p.online ? "" : " · Offline"}</small></b><div>${host && s.settings.teams && s.phase === "lobby" ? `<button data-team="${p.id}">Sposta</button>` : ""}${host && p.id !== s.me ? `<button data-kick="${p.id}">Espelli</button>` : ""}</div></div>`,
    )
    .join("");
}
function manage(s) {
  if (s.phase === "final" || s.phase === "lobby" || s.phase === "draw") return;
  $("members").innerHTML =
    `<summary>Giocatori · ${s.players.length} · Stanza ${esc(s.code)}</summary>` +
    roster(s);
}
$("cancelRoom").onclick = () => {
  if (
    confirm(
      "Cancellare la partita per tutti? La stanza verrà chiusa e i punteggi andranno persi.",
    )
  )
    socket.emit("cancelRoom");
};
socket.on("roomClosed", () => {
  try {
    sessionStorage.removeItem("nccRoom");
    if (JSON.parse(localStorage.getItem("albi.ncc"))?.code === state?.code)
      localStorage.removeItem("albi.ncc");
  } catch {}
  location.replace(gamePath + "?closed=1");
});
if (location.search === "?closed=1") {
  $("notice").textContent = "Partita cancellata. La stanza è stata chiusa.";
  history.replaceState(null, "", gamePath);
  setTimeout(() => {
    if ($("notice").textContent.startsWith("Partita cancellata"))
      $("notice").textContent = "";
  }, 3500);
}
socket.on("removed", () => {
  try {
    sessionStorage.removeItem("nccRoom");
    localStorage.removeItem("albi.ncc");
  } catch {}
  location.replace(gamePath + "?removed=1");
});
if (location.search === "?removed=1")
  $("notice").textContent = "Sei stato escluso dalla stanza.";

const invited = new URLSearchParams(location.search).get("room")?.toUpperCase();
if (invited && /^[A-F0-9]{6}$/.test(invited)) {
  $("code").value = invited;
  screen("access");
  $("join").textContent = "Entra nella stanza " + invited;
  $("create").parentElement.hidden = true;
}
if (session && (!invited || invited === session.code)) {
  $("resume").hidden = false;
  $("resume").textContent = "Rientra nella stanza " + session.code;
  $("resume").onclick = () => socket.emit("join", session);
}
let autoResume = false;
try {
  autoResume =
    sessionStorage.getItem("nccRoom") === session?.code &&
    (!invited || session.code === invited);
} catch {}
const packs = {
  Classiche: ["Nomi", "Cose", "Città", "Animali", "Mestieri"],
  Bambini: ["Nomi", "Animali", "Colori", "Giochi", "Cibi", "Cartoni animati"],
  Cinema: ["Film", "Attori e attrici", "Registi", "Personaggi", "Serie TV"],
  Calcio: [
    "Calciatori e calciatrici",
    "Squadre",
    "Allenatori",
    "Stadi",
    "Nazionali",
  ],
  "Tra amici": [
    "Scuse per fare tardi",
    "Regali improbabili",
    "Soprannomi",
    "Cose da portare su Marte",
    "Gaffe",
  ],
  Adulti: [
    "Cocktail",
    "Frasi da rimorchio",
    "Motivi per lasciarsi",
    "Appuntamenti disastrosi",
    "Segreti inconfessabili",
  ],
  Personalizzate: [],
};
for (const label in packs) $("pack").add(new Option(label, label));
$("pack").onchange = () => {
  $("categories").value = packs[$("pack").value].join("\n");
  $("categories").focus();
};
$("categories").oninput = () => ($("pack").value = "Personalizzate");
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
socket.on("disconnect", () => {
  $("notice").textContent = "Connessione interrotta. Lascia aperta la scheda.";
});
const connecting =
  "Connessione al server di gioco… Il primo avvio può richiedere circa un minuto.";
function connectionStatus() {
  $("connection").hidden = socket.connected;
  $("connection").textContent = connecting;
  $("join").disabled = !socket.connected;
  $("resume").disabled = !socket.connected;
  validateTimers();
}
connectionStatus();
socket.on("connect_error", connectionStatus);
socket.on("disconnect", connectionStatus);
socket.on("connect", () => {
  connectionStatus();
  if (!state && $("notice").textContent.startsWith("Connessione interrotta"))
    $("notice").textContent = "";
  if (session && autoResume) socket.emit("join", session);
});
socket.on("session", (d) => {
  session = d;
  autoResume = true;
  try {
    localStorage.setItem("albi.ncc", JSON.stringify(d));
    sessionStorage.setItem("nccRoom", d.code);
  } catch {}
  history.replaceState(null, "", gamePath);
});
socket.on("notice", (m) => {
  if (["Stanza non trovata", "Accesso scaduto"].includes(m)) {
    autoResume = false;
    $("resume").hidden = true;
    screen("");
    $("game").hidden = true;
    $("home").hidden = false;
    $("cancelRoom").hidden = true;
    previous = "";
  }
  $("notice").textContent = m;
  setTimeout(() => {
    if ($("notice").textContent === m) $("notice").textContent = "";
  }, 4000);
});
function validateTimers() {
  const duration = $("limit").valueAsNumber,
    after = $("seconds").valueAsNumber;
  const error =
    !Number.isInteger(after) || after < 5 || after > 120
      ? "Scegli da 5 a 120 secondi dopo la prima conclusione."
      : !Number.isInteger(duration) || duration < 0 || duration > 3600
        ? "Imposta il tempo totale da 0 a 3600 secondi."
        : duration !== 0 && duration <= after
          ? "Il tempo totale deve essere di almeno " +
            (after + 1) +
            " secondi, oppure 0 per giocare senza limite."
          : "";
  $("timing").textContent =
    error || "La prima conclusione può solo ridurre il tempo rimasto.";
  $("timing").classList.toggle("error", !!error);
  $("create").disabled = !!error || !socket.connected;
  return !error;
}
$("limit").oninput = $("seconds").oninput = validateTimers;
validateTimers();
$("create").onclick = () =>
  validateTimers() &&
  socket.emit("create", {
    name: $("name").value,
    letters: selected(),
    points: values(),
    teams: $("teams").value === "yes",
    late: $("late").checked,
    limit: $("limit").value,
    categories: $("categories").value.split("\n"),
    seconds: $("seconds").value,
    rounds: $("rounds").value,
    mode: $("mode").value,
  });
$("join").onclick = () =>
  socket.emit("join", { name: $("name").value, code: $("code").value });
const button = (label, action) =>
  `<button data-action="${action}">${label}</button>`;
function tick() {
  if ($("draw") && state) {
    const ms = Math.max(0, state.startsAt - Date.now() - offset);
    const second = Math.ceil(ms / 1000);
    $("count").textContent = second || "Via!";
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      $("roll").textContent =
        state.settings.letters[
          Math.floor(ms / 120) % state.settings.letters.length
        ];
    if (lastBeat !== second) {
      lastBeat = second;
      pulse(440);
    }
  }
  let t = $("timer");
  if (t && state) {
    t.style.setProperty(
      "--time",
      Math.max(
        0,
        Math.min(
          1,
          (state.deadline - Date.now() - offset) /
            (1000 *
              (state.shortened
                ? state.settings.seconds
                : state.settings.limit || 1)),
        ),
      ) *
        360 +
        "deg",
    );
    const left = Math.ceil((state.deadline - Date.now() - offset) / 1000);
    t.classList.toggle("urgent", left > 0 && left <= 5);
    if (left > 0 && left <= 5 && lastBeat !== left) {
      lastBeat = left;
      pulse(780, 0.1, true);
    }
    if (state.first && !state.players.find((p) => p.id === state.me).done) {
      const msg =
        state.first +
        " ha terminato! Hai ancora " +
        Math.max(0, left) +
        (left === 1 ? " secondo" : " secondi");
      if ($("alert").textContent !== msg) $("alert").textContent = msg;
    }
    t.textContent = state.deadline
      ? Math.max(0, Math.ceil((state.deadline - Date.now() - offset) / 1000)) +
        " s"
      : "∞";
  }
}
setInterval(tick, 150);
socket.on("state", (s) => {
  state = s;
  $("cancelRoom").hidden = s.me !== s.host;
  offset = s.now - Date.now();
  $("home").hidden = true;
  $("game").hidden = false;
  $("notice").textContent = "";
  const host = s.me === s.host,
    me = s.players.find((p) => p.id === s.me),
    key = s.phase + s.round;
  if (previous !== key) {
    lastBeat = "";
    if (s.phase === "play") pulse(930, 0.25);
    if (s.phase === "review") pulse(320, 0.28);
    if (s.phase === "final") {
      celebrate();
      pulse(1080, 0.4);
    }
  } else if (s.phase === "play" && s.first && !$("alert")?.textContent)
    pulse(550, 0.28, true);
  let html = `<div class="row"><b>Stanza ${esc(s.code)}</b><button class="secondary" data-action="copy" style="width:auto;margin:0">Copia codice</button></div>`;
  html +=
    "<small>Guida la stanza · " +
    esc(s.players.find((x) => x.id === s.host)?.name) +
    "</small>";
  if (s.phase === "lobby") {
    html +=
      '<div class="panel invite"><div><h2>Invita gli amici</h2><p id="hint">Scansiona il QR per entrare</p><a id="wa" target="_blank" rel="noopener noreferrer">Invita su WhatsApp</a><button class="secondary" id="nativeShare" hidden>Condividi invito</button><button class="secondary" id="link">Copia link</button></div><img id="qr" alt="QR per entrare nella stanza" width="160" height="160"></div>';

    html += `<div class="panel"><h2>In attesa di giocatori</h2>${roster(s)}<p>${s.settings.limit ? s.settings.limit + " s per manche" : "Nessun limite iniziale"} · ${esc(s.settings.letters)}<br>Punti · ${Object.values(s.settings.points).join(" / ")}</p><p>${s.settings.categories.length} categorie · ${s.settings.rounds} manche · ${s.settings.seconds} secondi</p>${host ? button("Inizia partita", "start") : "Attendi chi guida la stanza"}</div>`;
  } else if (
    me.waiting &&
    (s.phase === "draw" ||
      s.phase === "play" ||
      (s.phase === "review" && !host))
  ) {
    html += `<div class="panel"><h2>Sei nella stanza!</h2><p>Giocherai dalla manche ${s.round + 1}. Tieni aperta questa pagina.</p>${group(me)}</div>`;
  } else if (s.phase === "draw") {
    html = `<section id="draw"><b>Manche ${s.round} · ${s.skipped ? "Nuova lettera" : "Estrazione"}</b><div id="roll" aria-hidden="true">?</div><h2 id="count" aria-live="polite"></h2></section>`;
  } else if (s.phase === "play") {
    if (previous === key && $("fields")) {
      $("finish").disabled = me.done;
      $("finish").textContent = me.done ? "Risposte consegnate" : "Concludi";
      document
        .querySelectorAll("#fields input")
        .forEach((x) => (x.disabled = me.done));
      manage(s);
      progress();
      tick();
      return;
    }
    html = `<div class="sticky"><div>Manche ${s.round}/${s.settings.rounds}<div class="letter">${s.letter}</div></div><div class="progress"><b id="total"></b><progress id="meter" aria-label="Risposte compilate" max="${s.settings.categories.length}"></progress></div><div class="timer" id="timer"></div><div id="alert" role="status"></div></div><button id="skip" data-action="skip"></button><div class="fields" id="fields">${s.settings.categories.map((c, i) => `<label>${esc(c)}<input data-i="${i}" maxlength="120" autocomplete="off" enterkeyhint="next" value="${esc(s.answers[s.me]?.[i])}" ${me.done ? "disabled" : ""}></label>`).join("")}</div><div class="bottom"><button id="finish" data-action="finish" ${me.done ? "disabled" : ""}>${me.done ? "Risposte consegnate" : "Concludi"}</button></div>`;
  } else if (s.phase === "review") {
    html +=
      `<h2>Controllo risposte · ${esc(s.letter)}</h2><p>Le parole devono iniziare con ${esc(s.letter)}. Segnala solo le risposte non valide. ` +
      (s.settings.mode === "online"
        ? "Decide la maggioranza degli altri giocatori."
        : "Decide chi guida la stanza.") +
      "</p>";
    for (let i = 0; i < s.settings.categories.length; i++) {
      html += `<div class="panel"><h3>${esc(s.settings.categories[i])}</h3>`;
      for (const p of s.players.filter((p) => !p.waiting)) {
        let v = s.votes[p.id + ":" + i] || {};
        let can = s.settings.mode === "presence" ? host : p.id !== s.me;
        html += `<div class="row"><div>${esc(p.name)}<br><b>${esc(s.answers[p.id]?.[i] || "—")}</b></div>${can ? `<button style="width:auto" class="${v.mine ? "flag" : "vote"}" data-vote="${p.id}:${i}">${v.mine ? "Annulla" : "Segnala"} (${v.count || 0})</button>` : ""}</div>`;
      }
      html += "</div>";
    }
    html += host
      ? button("Conferma punteggi", "score")
      : "Attendi la conferma di chi guida";
  } else {
    if (s.phase === "final")
      html += podium(s.settings.teams ? { players: teams(s) } : s);
    if (s.settings.teams)
      html += `<section class="teamtable">${teams(s)
        .map(
          (t, i) =>
            `<div class="team${i}">${t.name}<strong>${t.score} pt</strong></div>`,
        )
        .join("")}</section>`;
    html += `<div class="panel"><h2>${s.phase === "final" ? "🏆 Classifica finale" : "Classifica parziale"}</h2>${[
      ...s.players.filter((p) => !p.waiting),
    ]
      .sort((a, b) => b.score - a.score)
      .map(
        (p, i, ranking) =>
          `<div class="row"><b>${ranking.findIndex((x) => x.score === p.score) + 1}. ${avatar(p)}${esc(p.name)}${group(p)}</b><span>${p.score} pt (+${s.results.find((x) => x.id === p.id)?.points || 0})</span></div>`,
      )
      .join("")}</div>`;
    html += `<details class="panel"><summary>Dettaglio punti · Lettera ${esc(s.letter)}</summary>`;
    s.settings.categories.forEach((category, i) => {
      html += `<h3>${esc(category)}</h3>`;
      for (const row of s.results) {
        html += `<div class="row"><div>${esc(row.name)} · <b>${esc(s.answers[row.id]?.[i] || "—")}</b><br><small>${esc(row.reasons?.[i])}</small></div><b style="flex:none">${row.cells[i]} pt</b></div>`;
      }
    });
    html += "</details>";
    if (host && s.phase === "scores")
      html += button("Prossima manche", "start");
    if (s.phase === "final") {
      html +=
        '<div class="panel"><h2>La serata · ' +
        s.games +
        (s.games === 1 ? " partita" : " partite") +
        "</h2><small>Vittorie · Punti · Risposte uniche</small>" +
        [...s.players]
          .sort((a, b) => b.wins - a.wins || b.total - a.total)
          .map(
            (x) =>
              '<div class="row"><b>' +
              esc(x.name) +
              "</b><span>" +
              x.wins +
              " · " +
              x.total +
              " · " +
              x.unique +
              "</span></div>",
          )
          .join("") +
        "</div>";
      if (s.highlights.length)
        html +=
          '<div class="panel"><h2>Ultime risposte uniche</h2>' +
          s.highlights
            .map(
              (x) =>
                "<p><b>" +
                esc(x.word) +
                "</b> · " +
                esc(x.category) +
                "<br>" +
                esc(x.name) +
                "</p>",
            )
            .join("") +
          "</div>";
      html += host
        ? button("Rivincita", "rematch")
        : "Chi guida può avviare la rivincita.";
      if (!host)
        html +=
          '<button class="secondary" data-action="leave">Torna alla home</button>';
    }
  }
  $("game").innerHTML = html + '<details id="members"></details>';
  manage(s);
  progress();
  if (
    previous !== key &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    $("game").animate(
      [
        { opacity: 0, translate: "0 8px" },
        { opacity: 1, translate: "0 0" },
      ],
      { duration: 220 },
    );
  if (s.phase === "lobby") invite(s.code);
  if (previous !== key) window.scrollTo(0, 0);
  previous = key;
  tick();
});
$("game").addEventListener("input", (e) => {
  progress();
  if (e.target.dataset.i !== undefined)
    socket.emit("answer", {
      i: Number(e.target.dataset.i),
      value: e.target.value,
    });
});
$("game").addEventListener("keydown", (e) => {
  if (e.key === "Enter" && e.target.dataset.i !== undefined) {
    e.preventDefault();
    document
      .querySelector(`[data-i="${Number(e.target.dataset.i) + 1}"]`)
      ?.focus();
  }
});
$("game").addEventListener("click", (e) => {
  let b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.team) return socket.emit("team", b.dataset.team);
  if (b.dataset.kick) {
    const player = state.players.find((p) => p.id === b.dataset.kick);
    if (player && confirm("Espellere " + player.name + " dalla stanza?"))
      socket.emit("kick", player.id);
    return;
  }
  if (b.dataset.vote) {
    let [id, i] = b.dataset.vote.split(":");
    socket.emit("vote", { id, i: Number(i) });
    return;
  }
  let a = b.dataset.action;
  if (a === "skip") return socket.emit("skip", state.letter);
  if (a === "copy") {
    const fallback = () => prompt("Copia il codice della stanza", state.code);
    if (navigator.clipboard)
      navigator.clipboard
        .writeText(state.code)
        .then(() => (b.textContent = "Copiato!"), fallback);
    else fallback();
    return;
  }
  if (a === "leave") {
    sessionStorage.removeItem("nccRoom");
    localStorage.removeItem("albi.ncc");
    location.reload();
    return;
  }
  if (a === "finish") {
    socket.emit("finish", {
      round: state.round,
      answers: Array.from(
        document.querySelectorAll("#fields input"),
        (el) => el.value,
      ),
    });
    return;
  }
  if (a) socket.emit(a);
});
async function invite(code) {
  const img = $("qr"),
    url = new URL(gamePath, location.origin);
  url.searchParams.set("room", code);
  if (["localhost","127.0.0.1","[::1]"].includes(url.hostname))
    $("hint").textContent = "Prova locale · Apri il link in un altro profilo di questo computer.";
  img.crossOrigin = "anonymous";
  img.src =
    api + "/api/gioco/invite.png?" +
    new URLSearchParams({ code, url: url.href });
  $("wa").href =
    "https://wa.me/?text=" +
    encodeURIComponent(
      "Giochiamo a Nomi Cose Città! Entra nella stanza " +
        code +
        " " +
        url.href,
    );
  if(navigator.share){
    $("nativeShare").hidden=false;
    $("nativeShare").onclick=async()=>{try{await navigator.share({title:"Nomi, Cose, Città!",text:"Entra nella stanza "+code,url:url.href})}catch(err){if(err.name!=="AbortError")prompt("Copia invito",url.href)}};
  }
  $("link").onclick = async (e) => {
    const b = e.currentTarget;
    try {
      await navigator.clipboard.writeText(url.href);
      b.textContent = "Link copiato!";
    } catch {
      prompt("Copia il link", url.href);
    }
  };
}
if (!window.isSecureContext)
  $("instructions").textContent =
    "Per installare il gioco aprilo in HTTPS. Puoi già giocare dal browser sulla rete Wi-Fi.";
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});

async function nickname() {
  let token = sessionStorage.getItem("access_token_v1");
  if (!token) {
    const refresh=await fetch(api+"/api/auth/refresh",{method:"POST",credentials:"include",headers:{"Content-Type":"application/json"},body:"{}"});
    if(!refresh.ok)return;
    const session=await refresh.json();
    token=session.accessToken;
    sessionStorage.setItem("user_v1",JSON.stringify(session.user));
    sessionStorage.setItem("access_token_v1",token);
  }
  const headers = { Authorization: "Bearer " + token, "Content-Type": "application/json" };
  const path = api + "/api/gioco/profilo";
  const response = await fetch(path, { headers });
  if (!response.ok) return;
  const { name } = await response.json();
  const field = $("name"), button = $("alias");
  if (!field.value && name) field.value = name;
  button.hidden = false;
  if (name) button.textContent = "Aggiorna nome su ALBI";
  button.onclick = async () => {
    const value = field.value.trim();
    if (!value || value.includes("@")) {
      $("notice").textContent = "Scegli un soprannome senza indirizzo email.";
      return;
    }
    button.disabled = true;
    try {
      const result = await fetch(path, { method: "PUT", headers, body: JSON.stringify({ name: value }) });
      if (!result.ok) throw Error();
      button.textContent = "Aggiorna nome su ALBI";
      $("notice").textContent = "Soprannome salvato sul tuo profilo ALBI.";
    } catch {
      $("notice").textContent = "Salvataggio non riuscito. Puoi comunque giocare come ospite.";
    } finally { button.disabled = false; }
  };
}
nickname().catch(() => {});

if (render) {
  // Register the filter before the first pageview, including on invitation links.
  window.va = window.va || function (...args) { (window.vaq ||= []).push(args); };
  window.va("beforeSend", event => ({ ...event, url: location.origin + gamePath }));
  const script = document.createElement("script");
  script.src = "/_vercel/insights/script.js";
  document.head.appendChild(script);
}
function showInstall(){
  $("install").hidden=!window.albiInstallEvent;
}
window.addEventListener("albi-install-ready",showInstall);
window.addEventListener("appinstalled",showInstall);
$("install").onclick=async()=>{
  const event=window.albiInstallEvent;
  if(!event)return;
  window.albiInstallEvent=undefined;
  showInstall();
  try{await event.prompt()}catch{$("help").open=true}
};
showInstall();
