// Efeitos: ondinha nos botões, sonzinhos (gerados no navegador) e "plim"/"plum" ao abrir/fechar janelas
(function () {
  const reduz = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  let mudo = false;
  try { mudo = localStorage.getItem("apex-som") === "off"; } catch (e) {}
  let ctx = null;
  let ultimoModal = -1; // hora do último plim/plum (evita tocar o som de clique junto)

  function audio() {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  // sequência de notas curtinhas (clique e "plim")
  function tocar(notas) {
    if (mudo) return;
    try {
      const c = audio(), t0 = c.currentTime;
      notas.forEach((freq, i) => {
        const ini = t0 + i * 0.07, o = c.createOscillator(), g = c.createGain();
        o.type = "triangle";
        o.frequency.setValueAtTime(freq, ini);
        g.gain.setValueAtTime(0.0001, ini);
        g.gain.exponentialRampToValueAtTime(0.12, ini + 0.01); // volume baixinho
        g.gain.exponentialRampToValueAtTime(0.0001, ini + 0.18);
        o.connect(g).connect(c.destination);
        o.start(ini); o.stop(ini + 0.2);
      });
    } catch (e) {}
  }
  const plim = () => tocar([880, 1318.51]);             // abrir: duas notas subindo, brilhante

  function plum() {                                      // fechar: uma nota grave que desce
    if (mudo) return;
    try {
      const c = audio(), t0 = c.currentTime, o = c.createOscillator(), g = c.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(392, t0);
      o.frequency.exponentialRampToValueAtTime(196, t0 + 0.2);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.16, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.24);
      o.connect(g).connect(c.destination);
      o.start(t0); o.stop(t0 + 0.26);
    } catch (e) {}
  }

  // ondinha no ponto do clique
  document.addEventListener("pointerdown", e => {
    if (reduz) return;
    const b = e.target.closest(".b1,.b2,.ed,.x");
    if (!b || b.disabled) return;
    const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2;
    const s = document.createElement("span");
    s.className = "ripple";
    s.style.cssText = "width:" + d + "px;height:" + d + "px;left:" + (e.clientX - r.left - d / 2) + "px;top:" + (e.clientY - r.top - d / 2) + "px";
    b.appendChild(s);
    setTimeout(() => s.remove(), 600);
  });

  // som de clique nos botões e no menu (a não ser que o clique tenha aberto/fechado uma janela: aí toca plim/plum)
  document.addEventListener("click", e => {
    const b = e.target.closest("button,.nav a");
    if (!b || b.disabled || b.classList.contains("som")) return;
    const t = performance.now();
    setTimeout(() => { if (ultimoModal < t) tocar([659.25, 880]); }, 0);
  });
  // som mais curto ao marcar uma alternativa do formulário
  document.addEventListener("change", e => { if (e.target.closest(".opt")) tocar([784]); });

  // janelas: observa quando abrem/fecham
  const estado = new WeakMap();
  const obs = new MutationObserver(muts => {
    let abriu = false, fechou = false;
    muts.forEach(m => {
      const aberto = m.target.classList.contains("open");
      if (estado.get(m.target) === aberto) return;
      estado.set(m.target, aberto);
      if (aberto) abriu = true; else fechou = true;
    });
    if (abriu) { ultimoModal = performance.now(); plim(); }
    else if (fechou) { ultimoModal = performance.now(); plum(); }
  });
  document.querySelectorAll(".overlay").forEach(o => {
    estado.set(o, o.classList.contains("open"));
    obs.observe(o, { attributes: true, attributeFilter: ["class"] });
  });

  // botão para ligar/desligar os sons
  const som = document.createElement("button");
  som.type = "button"; som.className = "b1 som";
  function atualiza() {
    som.textContent = mudo ? "🔇" : "🔊";
    som.setAttribute("aria-label", mudo ? "Ligar sons" : "Desligar sons");
    som.title = mudo ? "Sons desligados" : "Sons ligados";
    som.setAttribute("aria-pressed", String(!mudo));
  }
  som.addEventListener("click", () => {
    mudo = !mudo;
    try { localStorage.setItem("apex-som", mudo ? "off" : "on"); } catch (e) {}
    atualiza(); tocar([659.25, 880]);
  });
  atualiza();
  document.body.appendChild(som);
})();
