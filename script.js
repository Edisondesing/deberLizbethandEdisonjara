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
    anillo: Math.random() > 0.5
  };
  planetas.push(planeta);
  if (planetas.length > MAX_PLANETAS) {
    planetas.shift(); // elimina el más antiguo
  }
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

function crearOnda(x, y, hue) {
  ondas.push({ x: x, y: y, r: 5, alfa: 0.8, hue: hue });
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

  // --- Ondas: crecen y se desvanecen ---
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
  const radio = p.r + Math.sin(p.fase) * p.r * 0.08;

  ctx.save();
  ctx.shadowBlur = 28;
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
  crearPlaneta(e.clientX, e.clientY);
  actualizarInfo();
});

// Teclado
document.addEventListener("keydown", function (e) {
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
    musica.volume = 0.5;
    musica.play();
  } else {
    musica.pause();
  }
  btnMusica.textContent = musicaActiva ? "Música: encendida" : "Música: apagada";
}

btnMusica.addEventListener("click", alternarMusica);

// ---------- 9. Arranque ----------
iniciar();
animar();
