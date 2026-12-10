/* ============================================================
   ÓRBITA VIVA · Creative Motion Lab
   Música en streaming (sin descargar en el dispositivo)
   Planetas + efectos · Compatible móvil / tablet / PC
   ============================================================ */

const canvas = document.getElementById("lienzo");
const ctx = canvas.getContext("2d");

let ancho = window.innerWidth;
let alto = window.innerHeight;

function ajustarLienzo() {
  ancho = window.innerWidth;
  alto = window.innerHeight;
  canvas.width = ancho;
  canvas.height = alto;
}
ajustarLienzo();
window.addEventListener("resize", ajustarLienzo);
window.addEventListener("orientationchange", () => setTimeout(ajustarLienzo, 150));

const HUES = [185, 265, 315];
const MAX_PLANETAS = 16;

let planetas = [];
let meteoritos = [];
let estrellas = [];
let ondas = [];
let tiempo = 0;
let pausa = false;
let modoAtraer = true;
let mouse = { x: 0, y: 0, activo: false };
let notaActiva = null;

function aleatorio(min, max) {
  return Math.random() * (max - min) + min;
}

function crearPlaneta(x, y) {
  const hue = HUES[Math.floor(Math.random() * HUES.length)] + aleatorio(-15, 15);
  const planeta = {
    x, y,
    vx: aleatorio(-2, 2),
    vy: aleatorio(-2, 2),
    r: aleatorio(18, 42),
    hue,
    fase: aleatorio(0, Math.PI * 2),
    angulo: aleatorio(0, Math.PI),
    giro: aleatorio(0.004, 0.015),
    anillo: Math.random() > 0.5,
    nota: notaSegunAltura(y),
    espera: -1,
    impulso: 0
  };
  planetas.push(planeta);
  if (planetas.length > MAX_PLANETAS) planetas.shift();
  return planeta;
}

function crearMeteorito() {
  const velocidad = aleatorio(3, 6);
  const direccion = aleatorio(0, Math.PI * 2);
  meteoritos.push({
    x: aleatorio(0, ancho),
    y: aleatorio(0, alto),
    vx: Math.cos(direccion) * velocidad,
    vy: Math.sin(direccion) * velocidad,
    r: aleatorio(3, 5),
    hue: aleatorio(170, 200)
  });
}

function crearOnda(x, y, hue, radio) {
  ondas.push({ x, y, r: radio || 5, alfa: 0.8, hue });
}

function reaccionar(p) {
  p.impulso = 1;
  crearOnda(p.x, p.y, p.hue, p.r);
}

function sonarPlaneta(nuevo) {
  iniciarNotaSostenida(nuevo);
  reaccionar(nuevo);
  for (let i = 0; i < planetas.length; i++) {
    const p = planetas[i];
    if (p !== nuevo) {
      const dist = Math.hypot(p.x - nuevo.x, p.y - nuevo.y);
      p.espera = Math.round(dist / 18);
    }
  }
}

function iniciar() {
  planetas = [];
  meteoritos = [];
  estrellas = [];
  ondas = [];
  soltarNota();
  for (let i = 0; i < 5; i++) {
    crearPlaneta(aleatorio(80, ancho - 80), aleatorio(80, alto - 80));
  }
  for (let i = 0; i < 6; i++) crearMeteorito();
  for (let i = 0; i < 140; i++) {
    estrellas.push({
      x: aleatorio(0, ancho),
      y: aleatorio(0, alto),
      r: aleatorio(0.4, 1.6),
      fase: aleatorio(0, Math.PI * 2)
    });
  }
  actualizarInfo();
}

function actualizar() {
  tiempo++;
  for (let i = 0; i < planetas.length; i++) {
    const p = planetas[i];
    if (mouse.activo) {
      const dx = mouse.x - p.x;
      const dy = mouse.y - p.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 260 && dist > 1) {
        const fuerza = (1 - dist / 260) * 0.12;
        const signo = modoAtraer ? 1 : -1;
        p.vx += (dx / dist) * fuerza * signo;
        p.vy += (dy / dist) * fuerza * signo;
      }
    }
    const rapidez = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
    if (rapidez > 5) {
      p.vx = (p.vx / rapidez) * 5;
      p.vy = (p.vy / rapidez) * 5;
    }
    p.x += p.vx;
    p.y += p.vy;
    if (p.x - p.r < 0) {
      p.x = p.r; p.vx *= -1; p.hue += 35; crearOnda(0, p.y, p.hue);
    } else if (p.x + p.r > ancho) {
      p.x = ancho - p.r; p.vx *= -1; p.hue += 35; crearOnda(ancho, p.y, p.hue);
    }
    if (p.y - p.r < 0) {
      p.y = p.r; p.vy *= -1; p.hue += 35; crearOnda(p.x, 0, p.hue);
    } else if (p.y + p.r > alto) {
      p.y = alto - p.r; p.vy *= -1; p.hue += 35; crearOnda(p.x, alto, p.hue);
    }
    p.fase += 0.05;
    p.angulo += p.giro;
  }
  for (let i = 0; i < meteoritos.length; i++) {
    const m = meteoritos[i];
    m.x += m.vx;
    m.y += m.vy;
    if (m.x < 0 || m.x > ancho) { m.vx *= -1; m.x = Math.max(0, Math.min(ancho, m.x)); }
    if (m.y < 0 || m.y > alto) { m.vy *= -1; m.y = Math.max(0, Math.min(alto, m.y)); }
  }
}

function actualizarOndas() {
  for (let i = 0; i < planetas.length; i++) {
    const p = planetas[i];
    if (p.espera === 0) reaccionar(p);
    if (p.espera >= 0) p.espera--;
    p.impulso *= 0.92;
  }
  for (let i = ondas.length - 1; i >= 0; i--) {
    ondas[i].r += 2.5;
    ondas[i].alfa -= 0.02;
    if (ondas[i].alfa <= 0) ondas.splice(i, 1);
  }
}

function dibujarEstrellas() {
  for (let i = 0; i < estrellas.length; i++) {
    const e = estrellas[i];
    const alfa = 0.45 + 0.45 * Math.sin(tiempo * 0.03 + e.fase);
    ctx.fillStyle = "rgba(232, 236, 255, " + alfa + ")";
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function dibujarPlaneta(p) {
  const radio = p.r + Math.sin(p.fase) * p.r * 0.08 + p.impulso * p.r * 0.3;
  ctx.save();
  ctx.shadowBlur = 28 + p.impulso * 30;
  ctx.shadowColor = "hsla(" + p.hue + ", 100%, 60%, 0.7)";
  const grad = ctx.createRadialGradient(
    p.x - radio * 0.35, p.y - radio * 0.35, radio * 0.1,
    p.x, p.y, radio
  );
  grad.addColorStop(0, "hsl(" + p.hue + ", 90%, 78%)");
  grad.addColorStop(1, "hsl(" + (p.hue + 40) + ", 80%, 28%)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(p.x, p.y, radio, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (p.anillo) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angulo);
    ctx.scale(1, 0.32);
    ctx.strokeStyle = "hsla(" + (p.hue + 20) + ", 90%, 70%, 0.65)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, radio * 1.75, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function dibujarMeteorito(m) {
  const largo = 14;
  const colaX = m.x - m.vx * largo;
  const colaY = m.y - m.vy * largo;
  const grad = ctx.createLinearGradient(m.x, m.y, colaX, colaY);
  grad.addColorStop(0, "hsla(" + m.hue + ", 100%, 85%, 0.95)");
  grad.addColorStop(1, "hsla(" + m.hue + ", 100%, 60%, 0)");
  ctx.strokeStyle = grad;
  ctx.lineWidth = m.r;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(m.x, m.y);
  ctx.lineTo(colaX, colaY);
  ctx.stroke();
}

function dibujarOnda(o) {
  ctx.strokeStyle = "hsla(" + o.hue + ", 100%, 70%, " + o.alfa + ")";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
  ctx.stroke();
}

function dibujarCursor() {
  if (!mouse.activo) return;
  ctx.strokeStyle = modoAtraer ? "rgba(34, 227, 255, 0.5)" : "rgba(255, 79, 216, 0.5)";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 8]);
  ctx.beginPath();
  ctx.arc(mouse.x, mouse.y, 260, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
}

function dibujar() {
  ctx.fillStyle = "rgba(7, 8, 22, 0.28)";
  ctx.fillRect(0, 0, ancho, alto);
  dibujarEstrellas();
  for (let i = 0; i < ondas.length; i++) dibujarOnda(ondas[i]);
  for (let i = 0; i < meteoritos.length; i++) dibujarMeteorito(meteoritos[i]);
  for (let i = 0; i < planetas.length; i++) dibujarPlaneta(planetas[i]);
  dibujarCursor();
}

function animar() {
  if (!pausa) actualizar();
  actualizarOndas();
  dibujar();
  requestAnimationFrame(animar);
}

const info = document.getElementById("info");
const btnModo = document.getElementById("btnModo");
const btnPausa = document.getElementById("btnPausa");
const btnReiniciar = document.getElementById("btnReiniciar");
const btnToggleUI = document.getElementById("btnToggleUI");
const ui = document.getElementById("ui");
let uiVisible = true;

function actualizarInfo() {
  info.textContent = "Planetas: " + planetas.length + " · Cursor: " + (modoAtraer ? "atrae" : "repele");
}

function cambiarModo() {
  modoAtraer = !modoAtraer;
  actualizarInfo();
}

function alternarPausa() {
  pausa = !pausa;
  btnPausa.textContent = pausa ? "Reanudar" : "Pausar";
}

function alternarUI() {
  uiVisible = !uiVisible;
  if (uiVisible) {
    ui.classList.remove("ui-oculta");
    ui.classList.add("ui-visible");
    btnToggleUI.classList.remove("ui-oculta");
    btnToggleUI.setAttribute("aria-label", "Ocultar menú");
    btnToggleUI.title = "Ocultar menú";
  } else {
    ui.classList.remove("ui-visible");
    ui.classList.add("ui-oculta");
    btnToggleUI.classList.add("ui-oculta");
    btnToggleUI.setAttribute("aria-label", "Mostrar menú");
    btnToggleUI.title = "Mostrar menú";
  }
}

btnToggleUI.addEventListener("click", function (e) {
  e.stopPropagation();
  alternarUI();
});

canvas.addEventListener("pointermove", function (e) {
  mouse.x = e.clientX;
  mouse.y = e.clientY;
  mouse.activo = true;
});

canvas.addEventListener("pointerleave", function () {
  mouse.activo = false;
  soltarNota();
});

canvas.addEventListener("pointerdown", function (e) {
  e.preventDefault();
  canvas.setPointerCapture(e.pointerId);
  prepararAudio();
  mouse.x = e.clientX;
  mouse.y = e.clientY;
  mouse.activo = true;
  const nuevo = crearPlaneta(e.clientX, e.clientY);
  sonarPlaneta(nuevo);
  actualizarInfo();
});

canvas.addEventListener("pointerup", function (e) {
  soltarNota();
  try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
});

canvas.addEventListener("pointercancel", function (e) {
  soltarNota();
  try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
});

document.addEventListener("keydown", function (e) {
  const etiqueta = e.target && e.target.tagName;
  if (etiqueta === "SELECT" || etiqueta === "INPUT") return;
  if (e.code === "Space") {
    e.preventDefault();
    alternarPausa();
  } else if (e.key === "g" || e.key === "G") {
    cambiarModo();
  } else if (e.key === "r" || e.key === "R") {
    iniciar();
  } else if (e.key === "m" || e.key === "M") {
    alternarMusica();
  } else if (e.key === "h" || e.key === "H") {
    alternarUI();
  }
});

btnModo.addEventListener("click", cambiarModo);
btnPausa.addEventListener("click", alternarPausa);
btnReiniciar.addEventListener("click", iniciar);

/* ========== MÚSICA EN STREAMING (internet) ========== */
const musica = document.getElementById("musica");
const btnMusica = document.getElementById("btnMusica");
let musicaActiva = false;

// Ruta base: usa la URL de la página (GitHub Pages) → streaming, no descarga en el dispositivo
function urlMusica(nombreArchivo) {
  // Ruta relativa: funciona en GitHub Pages y en local
  return "musica.mp3/" + encodeURIComponent(nombreArchivo).replace(/%2F/g, "/");
}

const CARPETA = "musica.mp3/";
const CANCIONES = [
  { nombre: "Funeral · Rex Mater", archivo: "Funeral - Rex Mater.mp3" },
  { nombre: "Goth (Slowed + Reverb)", archivo: "Goth (Slowed + Reverb).mp3" },
  { nombre: "Franz Ferdinand · Take Me Out", archivo: "Franz Ferdinand - Take Me Out (Video) (1).mp3" }
];

function cargarCancion(indice) {
  const c = CANCIONES[indice];
  if (!c) return;
  musica.src = urlMusica(c.archivo);
  musica.load(); // fuerza la carga por streaming
}

// Cargar la primera canción al iniciar
cargarCancion(0);

function alternarMusica() {
  prepararAudio();
  musicaActiva = !musicaActiva;

  if (musicaActiva) {
    // Si aún no hay src, cargamos la canción elegida
    if (!musica.src || musica.src === window.location.href) {
      cargarCancion(selCancion ? Number(selCancion.value) : 0);
    }
    const playPromise = musica.play();
    if (playPromise !== undefined) {
      playPromise.then(function () {
        btnMusica.textContent = "Música: encendida";
      }).catch(function () {
        musicaActiva = false;
        btnMusica.textContent = "Música: apagada";
        info.textContent = "Toca la pantalla y vuelve a pulsar Música";
      });
    }
  } else {
    musica.pause();
    btnMusica.textContent = "Música: apagada";
  }
}

btnMusica.addEventListener("click", alternarMusica);

musica.addEventListener("error", function () {
  musicaActiva = false;
  btnMusica.textContent = "Música: apagada";
  info.textContent = "No se pudo cargar la canción por internet. Revisa la carpeta musica.mp3 en GitHub.";
});

musica.addEventListener("playing", function () {
  btnMusica.textContent = "Música: encendida";
});

/* ========== EFECTOS DE SONIDO (Web Audio) ========== */
const TONICA = 261.63;
const ESCALA = [0, 2, 5, 7, 10, 12, 14, 17, 19, 22, 24];
const PULSO = 60 / 147.5;

let audioCtx = null;
let salidaSeca = null;
let salidaReverb = null;
let salidaEco = null;
let volumenEfectos = null;
let nivelEfectos = 0.7;

function prepararAudio() {
  if (!audioCtx) {
    const Contexto = window.AudioContext || window.webkitAudioContext;
    if (!Contexto) return false;
    audioCtx = new Contexto();

    volumenEfectos = audioCtx.createGain();
    volumenEfectos.gain.value = nivelEfectos;
    volumenEfectos.connect(audioCtx.destination);

    salidaSeca = audioCtx.createGain();
    salidaSeca.gain.value = 0.5;
    salidaSeca.connect(volumenEfectos);

    const duracion = audioCtx.sampleRate * 3;
    const impulso = audioCtx.createBuffer(2, duracion, audioCtx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const datos = impulso.getChannelData(c);
      for (let i = 0; i < duracion; i++) {
        datos[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / duracion, 3);
      }
    }
    const reverb = audioCtx.createConvolver();
    reverb.buffer = impulso;
    const volumenReverb = audioCtx.createGain();
    volumenReverb.gain.value = 0.35;
    reverb.connect(volumenReverb);
    volumenReverb.connect(volumenEfectos);

    salidaReverb = audioCtx.createGain();
    salidaReverb.connect(reverb);

    salidaEco = audioCtx.createDelay(1);
    salidaEco.delayTime.value = PULSO;
    const filtroEco = audioCtx.createBiquadFilter();
    filtroEco.type = "lowpass";
    filtroEco.frequency.value = 1400;
    const repeticion = audioCtx.createGain();
    repeticion.gain.value = 0.35;
    salidaEco.connect(filtroEco);
    filtroEco.connect(repeticion);
    repeticion.connect(salidaEco);
    repeticion.connect(salidaSeca);
    repeticion.connect(salidaReverb);
  }
  if (audioCtx.state === "suspended") audioCtx.resume();
  return true;
}

function notaSegunAltura(y) {
  const proporcion = Math.max(0, Math.min(0.999, 1 - y / alto));
  const semitono = ESCALA[Math.floor(proporcion * ESCALA.length)];
  return TONICA * Math.pow(2, semitono / 12);
}

let efectoActual = "rock";

function conectarSalida(nodo, x) {
  let salida = nodo;
  if (audioCtx.createStereoPanner) {
    salida = audioCtx.createStereoPanner();
    salida.pan.value = Math.max(-0.8, Math.min(0.8, (x / ancho) * 2 - 1));
    nodo.connect(salida);
  }
  salida.connect(salidaSeca);
  salida.connect(salidaReverb);
  salida.connect(salidaEco);
}

const CURVA_DISTORSION = new Float32Array(1024);
for (let i = 0; i < 1024; i++) {
  CURVA_DISTORSION[i] = Math.tanh(6 * ((i / 1023) * 2 - 1));
}

function iniciarNotaSostenida(p) {
  if (!prepararAudio()) return;
  soltarNota();

  const inicio = audioCtx.currentTime;
  const osciladores = [];
  let gananciaPrincipal;

  if (efectoActual === "rock") {
    const base = p.nota / 2;
    const entrada = audioCtx.createGain();
    entrada.gain.value = 0.5;
    const distorsion = audioCtx.createWaveShaper();
    distorsion.curve = CURVA_DISTORSION;
    distorsion.oversample = "4x";
    const graves = audioCtx.createBiquadFilter();
    graves.type = "highpass";
    graves.frequency.value = 90;
    const agudos = audioCtx.createBiquadFilter();
    agudos.type = "lowpass";
    agudos.frequency.value = 3200;
    gananciaPrincipal = audioCtx.createGain();
    gananciaPrincipal.gain.setValueAtTime(0.0001, inicio);
    gananciaPrincipal.gain.exponentialRampToValueAtTime(0.45, inicio + 0.01);
    [1, 1.4983, 2].forEach(function (multiplo, i) {
      const cuerda = audioCtx.createOscillator();
      cuerda.type = "sawtooth";
      cuerda.frequency.value = base * multiplo;
      cuerda.detune.value = (i - 1) * 5;
      cuerda.connect(entrada);
      cuerda.start(inicio);
      osciladores.push(cuerda);
    });
    entrada.connect(distorsion);
    distorsion.connect(graves);
    graves.connect(agudos);
    agudos.connect(gananciaPrincipal);
  } else {
    const filtro = audioCtx.createBiquadFilter();
    filtro.type = "lowpass";
    filtro.frequency.setValueAtTime(p.nota * 6, inicio);
    gananciaPrincipal = audioCtx.createGain();
    gananciaPrincipal.gain.setValueAtTime(0.0001, inicio);
    gananciaPrincipal.gain.exponentialRampToValueAtTime(0.9, inicio + 0.05);
    const voces = [
      ["triangle", 1, -7, 0.25],
      ["triangle", 1, 7, 0.25],
      ["sine", 0.5, 0, 0.2]
    ];
    voces.forEach(function (voz) {
      const oscilador = audioCtx.createOscillator();
      const volumen = audioCtx.createGain();
      oscilador.type = voz[0];
      oscilador.frequency.value = p.nota * voz[1];
      oscilador.detune.value = voz[2];
      volumen.gain.value = voz[3];
      oscilador.connect(volumen);
      volumen.connect(filtro);
      oscilador.start(inicio);
      osciladores.push(oscilador);
    });
    filtro.connect(gananciaPrincipal);
  }

  conectarSalida(gananciaPrincipal, p.x);
  notaActiva = { gain: gananciaPrincipal, osciladores, startTime: inicio, planeta: p };
}

function soltarNota() {
  if (!notaActiva || !audioCtx) return;
  const ahora = audioCtx.currentTime;
  const g = notaActiva.gain;
  g.gain.cancelScheduledValues(ahora);
  g.gain.setValueAtTime(Math.max(g.gain.value, 0.0001), ahora);
  g.gain.exponentialRampToValueAtTime(0.0001, ahora + 0.35);
  notaActiva.osciladores.forEach(osc => {
    try { osc.stop(ahora + 0.4); } catch (_) {}
  });
  notaActiva = null;
}

const btnVolumen = document.getElementById("btnVolumen");
const menuVolumen = document.getElementById("menuVolumen");
const volMusica = document.getElementById("volMusica");
const volEfectos = document.getElementById("volEfectos");
const selCancion = document.getElementById("selCancion");
const selEfecto = document.getElementById("selEfecto");

btnVolumen.addEventListener("click", function () {
  menuVolumen.hidden = !menuVolumen.hidden;
  btnVolumen.setAttribute("aria-expanded", String(!menuVolumen.hidden));
});

function ajustarVolumenMusica() {
  musica.volume = volMusica.value / 100;
  document.getElementById("valMusica").textContent = volMusica.value + "%";
}

function ajustarVolumenEfectos() {
  nivelEfectos = volEfectos.value / 100;
  if (volumenEfectos) volumenEfectos.gain.value = nivelEfectos;
  document.getElementById("valEfectos").textContent = volEfectos.value + "%";
}

volMusica.addEventListener("input", ajustarVolumenMusica);
volEfectos.addEventListener("input", ajustarVolumenEfectos);
ajustarVolumenMusica();
ajustarVolumenEfectos();

CANCIONES.forEach(function (cancion, i) {
  const opcion = document.createElement("option");
  opcion.value = i;
  opcion.textContent = cancion.nombre;
  selCancion.appendChild(opcion);
});

selCancion.addEventListener("change", function () {
  cargarCancion(Number(selCancion.value));
  if (musicaActiva) {
    musica.play().catch(function () {});
  }
});

selEfecto.addEventListener("change", function () {
  efectoActual = selEfecto.value;
  if (prepararAudio()) {
    iniciarNotaSostenida({ nota: TONICA, x: ancho / 2 });
    setTimeout(soltarNota, 600);
  }
});
efectoActual = selEfecto.value || "rock";

iniciar();
animar();