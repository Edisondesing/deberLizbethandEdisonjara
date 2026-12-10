/* ============================================================
   ÓRBITA VIVA · Creative Motion Lab
   Universo digital: planetas y meteoritos con Canvas
   ============================================================ */

// ---------- 1. Preparación del lienzo ----------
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

// ---------- 2. Variables globales ----------
const HUES = [185, 265, 315];   // cian, violeta, magenta (paleta del proyecto)
const MAX_PLANETAS = 16;

let planetas = [];     // arreglo de planetas
let meteoritos = [];   // arreglo de meteoritos
let estrellas = [];    // arreglo de estrellas de fondo
let ondas = [];        // arreglo de ondas que aparecen al rebotar
let tiempo = 0;
let pausa = false;
let modoAtraer = true; // true: el cursor atrae, false: repele
let mouse = { x: 0, y: 0, activo: false };

// Número aleatorio entre min y max
function aleatorio(min, max) {
  return Math.random() * (max - min) + min;
}

// ---------- 3. Funciones para crear elementos ----------
function crearPlaneta(x, y) {
  const hue = HUES[Math.floor(Math.random() * HUES.length)] + aleatorio(-15, 15);
  const planeta = {
    x: x,
    y: y,
    vx: aleatorio(-2, 2),
    vy: aleatorio(-2, 2),
    r: aleatorio(18, 42),
    hue: hue,
    fase: aleatorio(0, Math.PI * 2),   // para la pulsación del tamaño
    angulo: aleatorio(0, Math.PI),     // rotación del anillo
    giro: aleatorio(0.004, 0.015),     // velocidad de rotación
    anillo: Math.random() > 0.5,
    nota: notaSegunAltura(y), // más arriba, más aguda
    espera: -1,               // cuadros que faltan para reaccionar
    impulso: 0                // "golpe" visual al sonar
  };
  planetas.push(planeta);
  if (planetas.length > MAX_PLANETAS) {
    planetas.shift(); // elimina el más antiguo
  }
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
  ondas.push({ x: x, y: y, r: radio || 5, alfa: 0.8, hue: hue });
}

// El planeta emite una onda y da un pequeño salto de tamaño
function reaccionar(p) {
  p.impulso = 1;
  crearOnda(p.x, p.y, p.hue, p.r);
}

// El planeta nuevo suena y los demás le responden en cadena
function sonarPlaneta(nuevo) {
  reproducirNota(nuevo);
  reaccionar(nuevo);

  for (let i = 0; i < planetas.length; i++) {
    const p = planetas[i];
    if (p !== nuevo) {
      const dist = Math.hypot(p.x - nuevo.x, p.y - nuevo.y);
      p.espera = Math.round(dist / 18); // los más lejanos tardan más
    }
  }
}

function iniciar() {
  planetas = [];
  meteoritos = [];
  estrellas = [];
  ondas = [];

  for (let i = 0; i < 5; i++) {
    crearPlaneta(aleatorio(80, ancho - 80), aleatorio(80, alto - 80));
  }
  for (let i = 0; i < 6; i++) {
    crearMeteorito();
  }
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

// ---------- 4. Actualización (movimiento y límites) ----------
function actualizar() {
  tiempo++;

  // --- Planetas ---
  for (let i = 0; i < planetas.length; i++) {
    const p = planetas[i];

    // Interacción: el cursor atrae o repele los planetas cercanos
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

    // Limitar la velocidad máxima para que no se descontrole
    const rapidez = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
    if (rapidez > 5) {
      p.vx = (p.vx / rapidez) * 5;
      p.vy = (p.vy / rapidez) * 5;
    }

    // Movimiento en X e Y
    p.x += p.vx;
    p.y += p.vy;

    // Límites del canvas: rebote + cambio de color + onda
    if (p.x - p.r < 0) {
      p.x = p.r;
      p.vx *= -1;
      p.hue += 35;
      crearOnda(0, p.y, p.hue);
    } else if (p.x + p.r > ancho) {
      p.x = ancho - p.r;
      p.vx *= -1;
      p.hue += 35;
      crearOnda(ancho, p.y, p.hue);
    }
    if (p.y - p.r < 0) {
      p.y = p.r;
      p.vy *= -1;
      p.hue += 35;
      crearOnda(p.x, 0, p.hue);
    } else if (p.y + p.r > alto) {
      p.y = alto - p.r;
      p.vy *= -1;
      p.hue += 35;
      crearOnda(p.x, alto, p.hue);
    }

    // Propiedades visuales dinámicas
    p.fase += 0.05;        // pulsación del tamaño
    p.angulo += p.giro;    // rotación del anillo
  }

  // --- Meteoritos ---
  for (let i = 0; i < meteoritos.length; i++) {
    const m = meteoritos[i];
    m.x += m.vx;
    m.y += m.vy;

    if (m.x < 0 || m.x > ancho) {
      m.vx *= -1;
      m.x = Math.max(0, Math.min(ancho, m.x));
    }
    if (m.y < 0 || m.y > alto) {
      m.vy *= -1;
      m.y = Math.max(0, Math.min(alto, m.y));
    }
  }
}

// Ondas y reacciones: siguen activas en pausa porque el sonido también suena
function actualizarOndas() {
  for (let i = 0; i < planetas.length; i++) {
    const p = planetas[i];
    if (p.espera === 0) reaccionar(p);
    if (p.espera >= 0) p.espera--;
    p.impulso *= 0.92; // el salto se apaga poco a poco
  }

  // Las ondas crecen y se desvanecen
  for (let i = ondas.length - 1; i >= 0; i--) {
    ondas[i].r += 2.5;
    ondas[i].alfa -= 0.02;
    if (ondas[i].alfa <= 0) {
      ondas.splice(i, 1); // se elimina cuando ya no se ve
    }
  }
}

// ---------- 5. Dibujo ----------
function dibujarEstrellas() {
  for (let i = 0; i < estrellas.length; i++) {
    const e = estrellas[i];
    // La transparencia oscila: efecto de parpadeo
    const alfa = 0.45 + 0.45 * Math.sin(tiempo * 0.03 + e.fase);
    ctx.fillStyle = "rgba(232, 236, 255, " + alfa + ")";
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function dibujarPlaneta(p) {
  // El radio "respira" con una función seno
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

  // Anillo rotatorio
  if (p.anillo) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angulo);
    ctx.scale(1, 0.32); // aplasta el círculo para parecer una elipse
    ctx.strokeStyle = "hsla(" + (p.hue + 20) + ", 90%, 70%, 0.65)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, radio * 1.75, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function dibujarMeteorito(m) {
  // La cola apunta en dirección contraria al movimiento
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
  // En lugar de borrar todo, pintamos el fondo semitransparente:
  // así los objetos dejan una estela suave.
  ctx.fillStyle = "rgba(7, 8, 22, 0.28)";
  ctx.fillRect(0, 0, ancho, alto);

  dibujarEstrellas();
  for (let i = 0; i < ondas.length; i++) dibujarOnda(ondas[i]);
  for (let i = 0; i < meteoritos.length; i++) dibujarMeteorito(meteoritos[i]);
  for (let i = 0; i < planetas.length; i++) dibujarPlaneta(planetas[i]);
  dibujarCursor();
}

// ---------- 6. Bucle de animación ----------
function animar() {
  if (!pausa) {
    actualizar();
  }
  actualizarOndas();
  dibujar();
  requestAnimationFrame(animar);
}

// ---------- 7. Interfaz e interacción ----------
const info = document.getElementById("info");
const btnModo = document.getElementById("btnModo");
const btnPausa = document.getElementById("btnPausa");
const btnReiniciar = document.getElementById("btnReiniciar");

function actualizarInfo() {
  const modo = modoAtraer ? "atrae" : "repele";
  info.textContent = "Planetas: " + planetas.length + " · Cursor: " + modo;
}

function cambiarModo() {
  modoAtraer = !modoAtraer;
  actualizarInfo();
}

function alternarPausa() {
  pausa = !pausa;
  btnPausa.textContent = pausa ? "Reanudar" : "Pausar";
}

// Mouse y pantalla táctil (pointer events cubren ambos)
canvas.addEventListener("pointermove", function (e) {
  mouse.x = e.clientX;
  mouse.y = e.clientY;
  mouse.activo = true;
});

canvas.addEventListener("pointerleave", function () {
  mouse.activo = false;
});

canvas.addEventListener("pointerdown", function (e) {
  mouse.x = e.clientX;
  mouse.y = e.clientY;
  mouse.activo = true;
  const nuevo = crearPlaneta(e.clientX, e.clientY);
  sonarPlaneta(nuevo);
  actualizarInfo();
});

// Teclado
document.addEventListener("keydown", function (e) {
  // Mientras se usa el menú, las teclas no activan atajos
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
  }
});

// Botones
btnModo.addEventListener("click", cambiarModo);
btnPausa.addEventListener("click", alternarPausa);
btnReiniciar.addEventListener("click", iniciar);

// ---------- 8. Música de fondo (archivo musica.mp3) ----------
const musica = document.getElementById("musica");
const btnMusica = document.getElementById("btnMusica");
let musicaActiva = false;

function alternarMusica() {
  // Los navegadores solo permiten reproducir audio después de una acción
  // del usuario (clic o tecla), por eso la música no arranca sola.
  musicaActiva = !musicaActiva;

  if (musicaActiva) {
    musica.play();
  } else {
    musica.pause();
  }
  btnMusica.textContent = musicaActiva ? "Música: encendida" : "Música: apagada";
}

btnMusica.addEventListener("click", alternarMusica);

// ---------- 9. Melodía: cada toque es una nota ----------
// La altura del toque elige la nota (arriba = aguda, abajo = grave) y la
// posición horizontal decide por qué lado suena (izquierda o derecha).
// Se genera con Web Audio API, con un sonido lento, oscuro, con eco y
// reverberación para acompañar "Funeral" de Rex Mater.
// Ajustado al análisis de la canción: centro tonal en Do y pulso de ~147.5 BPM.
// La escala no usa la tercera, así no choca entre Do mayor y Do menor.
const TONICA = 261.63;                             // Do4
const ESCALA = [0, 2, 5, 7, 10, 12, 14, 17, 19, 22, 24]; // Do Re Fa Sol La#
const PULSO = 60 / 147.5;                          // segundos por pulso

let audioCtx = null;
let salidaSeca = null;     // sonido directo
let salidaReverb = null;   // sonido con eco de sala
let salidaEco = null;      // repeticiones que se van apagando
let volumenEfectos = null; // control general del volumen de los efectos
let nivelEfectos = 0.7;    // 0 = silencio, 1 = máximo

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

    // Reverberación: ruido que se apaga poco a poco durante 3 segundos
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

    // Eco: se repite al ritmo de la canción y cada vez suena más bajo y opaco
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

// Convierte la altura del toque en una nota de la escala
function notaSegunAltura(y) {
  const proporcion = Math.max(0, Math.min(0.999, 1 - y / alto));
  const semitono = ESCALA[Math.floor(proporcion * ESCALA.length)];
  return TONICA * Math.pow(2, semitono / 12);
}

// Efecto elegido en el menú: "rock" o "sinte"
let efectoActual = "rock";

function reproducirNota(p) {
  if (!prepararAudio()) return;
  if (efectoActual === "rock") {
    notaRock(p);
  } else {
    notaSinte(p);
  }
}

// Envía el sonido hacia el lado de la pantalla donde está el planeta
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

// Curva que recorta la señal: produce la distorsión de la guitarra
const CURVA_DISTORSION = new Float32Array(1024);
for (let i = 0; i < 1024; i++) {
  CURVA_DISTORSION[i] = Math.tanh(6 * ((i / 1023) * 2 - 1));
}

// Rock: acorde de quinta (power chord) con distorsión
function notaRock(p) {
  const inicio = audioCtx.currentTime;
  const duracion = PULSO * 4;
  const base = p.nota / 2; // una octava abajo, como una guitarra rítmica

  const entrada = audioCtx.createGain();
  entrada.gain.value = 0.5;

  const distorsion = audioCtx.createWaveShaper();
  distorsion.curve = CURVA_DISTORSION;
  distorsion.oversample = "4x";

  // Los filtros imitan el altavoz de un amplificador
  const graves = audioCtx.createBiquadFilter();
  graves.type = "highpass";
  graves.frequency.value = 90;
  const agudos = audioCtx.createBiquadFilter();
  agudos.type = "lowpass";
  agudos.frequency.value = 3200;

  // Golpe de púa fuerte y luego el acorde sostenido
  const ganancia = audioCtx.createGain();
  ganancia.gain.setValueAtTime(0.0001, inicio);
  ganancia.gain.exponentialRampToValueAtTime(0.5, inicio + 0.008);
  ganancia.gain.exponentialRampToValueAtTime(0.2, inicio + 0.25);
  ganancia.gain.exponentialRampToValueAtTime(0.0001, inicio + duracion);

  // Nota base, quinta y octava
  [1, 1.4983, 2].forEach(function (multiplo, i) {
    const cuerda = audioCtx.createOscillator();
    cuerda.type = "sawtooth";
    cuerda.frequency.value = base * multiplo;
    cuerda.detune.value = (i - 1) * 5;
    cuerda.connect(entrada);
    cuerda.start(inicio);
    cuerda.stop(inicio + duracion);
  });

  entrada.connect(distorsion);
  distorsion.connect(graves);
  graves.connect(agudos);
  agudos.connect(ganancia);
  conectarSalida(ganancia, p.x);
}

// Sintetizador: dos ondas ligeramente desafinadas y un bajo suave
function notaSinte(p) {
  const inicio = audioCtx.currentTime;
  const duracion = PULSO * 6; // seis pulsos de la canción

  const filtro = audioCtx.createBiquadFilter();
  filtro.type = "lowpass";
  filtro.frequency.setValueAtTime(p.nota * 6, inicio);
  filtro.frequency.exponentialRampToValueAtTime(p.nota * 1.5, inicio + duracion);

  const ganancia = audioCtx.createGain();
  ganancia.gain.setValueAtTime(0.0001, inicio);
  ganancia.gain.exponentialRampToValueAtTime(1, inicio + 0.04);
  ganancia.gain.exponentialRampToValueAtTime(0.0001, inicio + duracion);

  // [forma de onda, multiplicador de la nota, desafinación, volumen]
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
    // La afinación cae un poco al final, como una cinta ralentizada
    oscilador.detune.setValueAtTime(voz[2], inicio);
    oscilador.detune.linearRampToValueAtTime(voz[2] - 25, inicio + duracion);
    volumen.gain.value = voz[3];
    oscilador.connect(volumen);
    volumen.connect(filtro);
    oscilador.start(inicio);
    oscilador.stop(inicio + duracion);
  });
  filtro.connect(ganancia);
  conectarSalida(ganancia, p.x);
}

// En pantallas táctiles el audio se habilita al levantar el dedo
canvas.addEventListener("pointerup", prepararAudio);

// ---------- 10. Menú de volumen ----------
const btnVolumen = document.getElementById("btnVolumen");
const menuVolumen = document.getElementById("menuVolumen");
const volMusica = document.getElementById("volMusica");
const volEfectos = document.getElementById("volEfectos");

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

// Aplica los valores iniciales (el navegador puede recordarlos al recargar)
ajustarVolumenMusica();
ajustarVolumenEfectos();

// ---------- 11. Selección de canción y efecto ----------
// Canciones de la carpeta "musica.mp3". El navegador no puede leer la carpeta
// por sí solo: para añadir otra, copia el archivo y agrega una línea aquí.
const CARPETA = "musica.mp3/";
const CANCIONES = [
  { nombre: "Funeral · Rex Mater", archivo: "Funeral_-_Rex_Mater.mp3" },
  { nombre: "Goth (Slowed + Reverb)", archivo: "Goth (Slowed + Reverb).mp3" }
];

const selCancion = document.getElementById("selCancion");
const selEfecto = document.getElementById("selEfecto");

CANCIONES.forEach(function (cancion, i) {
  const opcion = document.createElement("option");
  opcion.value = i;
  opcion.textContent = cancion.nombre;
  selCancion.appendChild(opcion);
});

selCancion.addEventListener("change", function () {
  musica.src = CARPETA + CANCIONES[selCancion.value].archivo;
  if (musicaActiva) {
    musica.play().catch(function () {}); // el error se avisa abajo
  }
});

// Si el archivo no está en la carpeta, se avisa en pantalla
musica.addEventListener("error", function () {
  musicaActiva = false;
  btnMusica.textContent = "Música: apagada";
  info.textContent = "No se encontró la canción en la carpeta " + CARPETA;
});

selEfecto.addEventListener("change", function () {
  efectoActual = selEfecto.value;
  // Nota de muestra para escuchar el efecto elegido
  reproducirNota({ nota: TONICA, x: ancho / 2 });
});
efectoActual = selEfecto.value || "rock";

// ---------- 12. Arranque ----------
iniciar();
animar();