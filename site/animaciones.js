/*  MODO DENTAL · las 13 rayitas: dientes abstractos que se alinean, brillan, caminan y sonríen.
    Cada bloque es independiente: si uno falla, esa parte de la página queda como estaba.  */
(() => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!("IntersectionObserver" in window) || !Element.prototype.animate) return;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const celular = matchMedia("(max-width: 760px)").matches;
  const k = celular ? 0.75 : 1;                       // en celular son más cortas
  const limitar = (v) => Math.min(1, Math.max(0, v));
  const EASE = "cubic-bezier(.2,.7,.1,1)";
  const crear = (tag, clase, padre) => {
    const e = document.createElement(tag);
    if (clase) e.className = clase;
    if (padre) padre.appendChild(e);
    return e;
  };
  document.documentElement.classList.add("anim");

  const bloque = (nombre, fn) => { try { fn(); } catch (e) { console.warn("Animación desactivada:", nombre, e); } };

  // Ejecuta fn una sola vez cuando el elemento se ve
  const alVer = (el, fn, umbral = 0.4) => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); fn(); } }, { threshold: umbral });
    io.observe(el);
  };
  // Un solo cálculo por cuadro al desplazarse
  const alDesplazar = (fn) => {
    let pendiente = false;
    const pedir = () => { if (pendiente) return; pendiente = true; requestAnimationFrame(() => { pendiente = false; fn(); }); };
    addEventListener("scroll", pedir, { passive: true });
    addEventListener("resize", pedir);
    fn();
  };

  /* Fila de 13 rayitas en forma de sonrisa */
  const fila = (clase, padre, curva = 8) => {
    const caja = crear("div", `dientes ${clase || ""}`, padre);
    caja.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 13; i++) {
      const t = i / 12, d = crear("i", "", caja);
      d.style.translate = `0 ${((1 - (2 * t - 1) ** 2) * curva).toFixed(1)}px`;
      d.style.rotate = `${((0.5 - t) * 24).toFixed(1)}deg`;
    }
    crear("span", "dientes-brillo", caja);
    return caja;
  };

  /* Capa que sigue a una foto de fondo (misma caja, mismo movimiento) y ubica puntos de la imagen */
  const capaSobre = (img, colocar) => {
    const capa = crear("div", "capa");
    capa.setAttribute("aria-hidden", "true");
    img.after(capa);
    const medir = () => {
      if (!img.naturalWidth) return;
      const W = img.offsetWidth, H = img.offsetHeight;
      Object.assign(capa.style, { left: img.offsetLeft + "px", top: img.offsetTop + "px", width: W + "px", height: H + "px" });
      const s = Math.max(W / img.naturalWidth, H / img.naturalHeight), w = img.naturalWidth * s, h = img.naturalHeight * s;
      const [ox, oy] = getComputedStyle(img).objectPosition.split(" ").map((v) => parseFloat(v) / 100);
      colocar({ x: (f) => (W - w) * ox + f * w, y: (f) => (H - h) * oy + f * h, w, h });
      capa.style.transform = img.style.transform;
    };
    new MutationObserver(() => (capa.style.transform = img.style.transform)).observe(img, { attributes: true, attributeFilter: ["style"] });
    new ResizeObserver(medir).observe(img);
    img.addEventListener("load", medir);
    addEventListener("resize", medir);
    medir();
    return { capa, medir };
  };

  /* ── Pausar lo que no se ve ── */
  bloque("pausa", () => {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("fuera", !e.isIntersecting)));
    $$(".cine, .fita, #proceso, #experiencia, #contacto").forEach((s) => io.observe(s));
  });

  /* ── Portada: la luz de la lámpara cubre la pantalla y abre Nosotros ── */
  bloque("portada", () => {
    const cine = $(".cine"), palco = $(".cine-palco"), canvas = $(".cine-canvas"), fita = $(".fita");
    const brillo = crear("div", "luz-brillo"), velo = crear("div", "luz-velo");
    canvas.after(brillo, velo);
    const sobreFita = crear("div", "luz-fita", fita);
    alDesplazar(() => {
      const r = cine.getBoundingClientRect(), vh = innerHeight;
      if (r.bottom > -vh) {
        const p = limitar(-r.top / (cine.offsetHeight - vh || 1));
        const cw = palco.clientWidth, ch = palco.clientHeight, s = Math.max(cw / 16, ch / 9);
        palco.style.setProperty("--lx", `${(cw - 16 * s) / 2 + 0.53 * 16 * s}px`);
        palco.style.setProperty("--ly", `${(ch - 9 * s) / 2 + 0.267 * 9 * s}px`);
        brillo.style.opacity = limitar((p - 0.9) / 0.1) * 0.8;
        velo.style.opacity = limitar((vh - r.bottom) / (vh * 0.55));
      }
      const f = fita.getBoundingClientRect();
      sobreFita.style.opacity = limitar(1 - Math.abs(f.top + f.height / 2 - vh * 0.55) / (vh * 0.45)) * 0.75;
    });
  });

  /* ── Nosotros: reflejo en el espejo → tarjetas 01, 02, 03 ── */
  bloque("nosotros", () => {
    const seccion = $("#nosotros"), img = $(".arte", seccion), tarjetas = $$(".conceito", seccion);
    let reflejo, punto;
    const { capa } = capaSobre(img, (m) => {
      reflejo = reflejo || crear("div", "reflejo", $(".capa", seccion));
      const d = m.w * 0.031;
      punto = { x: m.x(0.5255), y: m.y(0.46) };
      Object.assign(reflejo.style, { width: d + "px", height: d + "px", left: punto.x - d / 2 + "px", top: punto.y - d / 2 + "px" });
    });
    const destello = () => { if (!reflejo) return; reflejo.classList.remove("pasa"); void reflejo.offsetWidth; reflejo.classList.add("pasa"); };
    const encender = () => tarjetas.forEach((t, i) => setTimeout(() => t.classList.add("encendida"), i * 260 * k));
    alVer($(".conceitos", seccion), () => {
      destello();
      const a = capa.getBoundingClientRect(), s = seccion.getBoundingClientRect(), b = tarjetas[0].getBoundingClientRect();
      const origen = punto && { x: a.left - s.left + punto.x, y: a.top - s.top + punto.y };
      const enPantalla = origen && origen.y + s.top > 0 && origen.y + s.top < innerHeight;
      if (!enPantalla) return void setTimeout(encender, 200);
      const chispa = crear("i", "chispa", seccion);
      chispa.animate([
        { transform: `translate(${origen.x}px, ${origen.y}px)`, opacity: 0 },
        { opacity: 1, offset: 0.2 },
        { transform: `translate(${b.left - s.left + 40}px, ${b.top - s.top}px)`, opacity: 1 },
      ], { duration: 650 * k, delay: 450 * k, easing: EASE, fill: "both" }).onfinish = () => { chispa.remove(); encender(); };
    }, 0.5);
    // en celular el espejo queda arriba: brilla cuando se ve
    if (celular) alVer(img, destello, 0.5);
  });

  /* ── Servicios (protagonista): selector + 13 rayitas por especialidad ── */
  bloque("servicios", () => {
    const items = $$(".servico");
    const filas = items.map((item) => {
      const img = $(".arte--servico", item), media = crear("div", "servico-media");
      img.before(media);
      media.appendChild(img);
      return fila("", media);
    });

    /* Selector: los círculos giran y la aguja apunta al servicio abierto */
    const svg = $(".servicos-aneis"), NS = "http://www.w3.org/2000/svg";
    const el = (tag, at, padre) => { const e = document.createElementNS(NS, tag); for (const a in at) e.setAttribute(a, at[a]); padre.appendChild(e); return e; };
    const anillos = $("g", svg);
    for (let i = 0; i < 6; i++) el("line", { x1: 150, y1: 2, x2: 150, y2: 24, stroke: "#17191F", "stroke-width": 6, transform: `rotate(${i * 60} 150 150)` }, svg);
    const aguja = el("g", { class: "aguja" }, svg);
    el("line", { x1: 150, y1: 150, x2: 150, y2: 34, stroke: "#17191F", "stroke-width": 9, "stroke-linecap": "round" }, aguja);
    el("circle", { cx: 150, cy: 150, r: 14, fill: "#17191F" }, aguja);
    let angulo = 0;
    const apuntar = (i) => {
      angulo += ((((i * 60 - angulo) % 360) + 540) % 360) - 180;   // camino corto
      aguja.style.transform = anillos.style.transform = `rotate(${angulo}deg)`;
    };

    /* Una coreografía por especialidad (todas < 2 s) */
    const anim = (d, cuadros, op) => d.animate(cuadros, { fill: "backwards", easing: EASE, ...op, duration: op.duration * k, delay: (op.delay || 0) * k });
    const coreo = [
      // Odontología general: una luz las revisa una por una
      (ds) => ds.forEach((d, i) => {
        anim(d, [{ transform: "scaleY(1)" }, { transform: "scaleY(1.45)" }, { transform: "scaleY(1)" }], { duration: 340, delay: i * 112 });
        d.animate([{ opacity: 0 }, { opacity: 1 }, { opacity: 0 }], { duration: 340 * k, delay: i * 112 * k, pseudoElement: "::after" });
      }),
      // Ortodoncia: empiezan desalineadas y se acomodan con suavidad
      (ds) => {
        const desorden = [[6, -18], [-5, 14], [4, 22], [-6, -12], [7, 16], [-3, -24], [5, 10], [-6, 20], [6, -16], [-4, 13], [7, -20], [-5, 18], [4, -14]];
        ds.forEach((d, i) => anim(d, [{ transform: `translateY(${desorden[i][0]}px) rotate(${desorden[i][1]}deg)` }, { transform: "none" }], { duration: 1150, delay: 350 + i * 28, easing: "cubic-bezier(.45,0,.2,1)" }));
      },
      // Estética dental: un brillo las recorre de lado a lado
      (ds, caja) => {
        $(".dientes-brillo", caja).animate([{ transform: "translateX(-60px) skewX(-18deg)" }, { transform: `translateX(${caja.offsetWidth + 40}px) skewX(-18deg)` }], { duration: 1400 * k, easing: "ease-in-out", pseudoElement: "::before" });
        ds.forEach((d, i) => d.animate([{ opacity: 0 }, { opacity: 0.85 }, { opacity: 0 }], { duration: 420 * k, delay: (150 + i * 78) * k, pseudoElement: "::after" }));
      },
      // Endodoncia: una se ilumina desde dentro y vuelve a su color
      (ds) => {
        ds[6].animate([{ opacity: 0, transform: "scale(.2,.2)" }, { opacity: 1, transform: "scale(.6,.7)", offset: 0.35 }, { opacity: 1, transform: "scale(1)", offset: 0.65 }, { opacity: 0, transform: "scale(1)" }], { duration: 1800 * k, easing: "ease-in-out", pseudoElement: "::after" });
        anim(ds[6], [{ transform: "scale(1)" }, { transform: "scale(1.35)" }, { transform: "scale(1)" }], { duration: 1800, easing: "ease-in-out" });
      },
      // Cirugía oral: avanzan en orden, paso a paso
      (ds) => ds.forEach((d, i) => anim(d, [{ transform: "translate(-7px,-5px)", opacity: 0.2 }, { transform: "translate(-7px,0)", opacity: 0.7, offset: 0.5 }, { transform: "none", opacity: 1 }], { duration: 300, delay: i * 122, easing: "steps(3,end)" })),
      // Implantología: falta una; la nueva entra, se ajusta y completa la fila
      (ds) => {
        anim(ds[8], [{ transform: "translateY(-30px)", opacity: 0 }, { transform: "translateY(-30px)", opacity: 0, offset: 0.3 }, { transform: "translateY(4px) rotate(9deg)", opacity: 1, offset: 0.65 }, { transform: "translateY(-1px) rotate(-4deg)", offset: 0.82 }, { transform: "none", opacity: 1 }], { duration: 1500 });
        ds.forEach((d, i) => d.animate([{ opacity: 0 }, { opacity: 0.7 }, { opacity: 0 }], { duration: 300 * k, delay: (1500 + i * 12) * k, pseudoElement: "::after" }));
      },
    ];
    const tocar = (i) => {
      const ds = $$("i", filas[i]);
      ds.forEach((d) => d.getAnimations({ subtree: true }).forEach((a) => a.cancel()));
      coreo[i](ds, filas[i]);
    };

    /* Al cambiar de panel, las rayitas viajan al siguiente */
    const viajar = (origen, i) => {
      const destino = filas[i], v = destino.cloneNode(true), t0 = performance.now(), dur = 520 * k;
      v.classList.add("viajera");
      document.body.appendChild(v);
      destino.style.visibility = "hidden";
      const paso = (ahora) => {
        const p = limitar((ahora - t0) / dur), e = 1 - (1 - p) ** 3, b = destino.getBoundingClientRect();
        v.style.left = origen.left + (b.left - origen.left) * e + "px";
        v.style.top = origen.top + (b.top - origen.top) * e + "px";
        if (p < 1) return requestAnimationFrame(paso);
        v.remove();
        destino.style.visibility = "";
        if (items[i].classList.contains("aberto")) tocar(i);
      };
      paso(t0);
    };

    let origen = null, abierto = items.findIndex((it) => it.classList.contains("aberto"));
    // se anota dónde estaban antes de que el acordeón se mueva
    $(".servicos-lista").addEventListener("click", () => {
      const j = items.findIndex((it) => it.classList.contains("aberto"));
      const r = j >= 0 && filas[j].getBoundingClientRect();
      origen = r && r.bottom > 0 && r.top < innerHeight ? r : null;
    }, true);
    items.forEach((item, i) => new MutationObserver(() => {
      const si = item.classList.contains("aberto");
      if (si && abierto !== i) {
        abierto = i;
        apuntar(i);
        origen ? viajar(origen, i) : tocar(i);
        origen = null;
      } else if (!si && abierto === i) abierto = -1;
    }).observe(item, { attributes: true, attributeFilter: ["class"] }));
    if (abierto >= 0) { apuntar(abierto); const inicial = abierto; alVer(filas[inicial], () => abierto === inicial && tocar(inicial), 0.9); }
  });

  /* ── Equipo: la luz se concentra en la persona elegida y una línea la une con su ficha ── */
  bloque("equipo", () => {
    const seccion = $("#equipo"), foto = $(".equipo-foto"), img = $("img", foto), lista = $(".fichas");
    const fichas = $$(".ficha"), aros = $$(".aro");
    // posición de cada persona en la foto actual: centro, alto de la cabeza, izquierda, derecha
    const P = [[30.6, 34, 19.6, 35.5, 22], [44, 31, 35.5, 51, 18], [57.2, 40, 51, 63.5, 28], [68.3, 29, 63.5, 80, 16]];
    const velo = crear("div", "foco-velo"), persona = img.cloneNode();
    persona.className = "foco-persona";
    persona.alt = "";
    persona.setAttribute("aria-hidden", "true");
    img.after(velo, persona);
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg"), linea = document.createElementNS(NS, "path");
    svg.setAttribute("class", "union");
    svg.setAttribute("aria-hidden", "true");
    svg.appendChild(linea);
    seccion.appendChild(svg);

    let actual = -1;
    const trazar = () => {
      if (actual < 0) return void linea.removeAttribute("d");
      const s = seccion.getBoundingClientRect(), f = foto.getBoundingClientRect(), c = fichas[actual].getBoundingClientRect(), l = lista.getBoundingClientRect();
      const x = f.left - s.left + (f.width * P[actual][0]) / 100;
      let d;
      if (c.top - l.top < 8) {                                   // ficha en la primera fila: bajada directa
        const y = f.top - s.top + f.height * 0.72, x2 = c.left - s.left + c.width / 2, y2 = c.top - s.top + 4;
        d = `M${x} ${y} C${x} ${(y + y2) / 2} ${x2} ${(y + y2) / 2} ${x2} ${y2}`;
      } else {                                                    // apiladas: por el margen, sin cruzar textos
        const m = Math.max(6, (l.left - s.left) / 2), y = f.bottom - s.top - f.height * 0.06, y2 = c.top - s.top + 34;
        d = `M${x} ${y - f.height * 0.1} V${y} H${m} V${y2} H${c.left - s.left + 8}`;
      }
      linea.setAttribute("d", d);
      const len = linea.getTotalLength();
      linea.getAnimations().forEach((a) => a.cancel());
      linea.animate([{ strokeDasharray: len, strokeDashoffset: len }, { strokeDasharray: len, strokeDashoffset: 0 }], { duration: 550 * k, easing: EASE });
    };
    let espera;
    const enfocar = () => {
      const i = fichas.findIndex((f) => f.classList.contains("ativa"));
      if (i === actual) return;
      actual = i;
      foto.classList.toggle("enfocada", i >= 0);
      if (i >= 0) { foto.style.setProperty("--cx", P[i][0] + "%"); foto.style.setProperty("--cab", P[i][1] + "%"); }
      clearTimeout(espera);
      linea.removeAttribute("d");
      if (i >= 0) espera = setTimeout(trazar, 420);              // cuando la ficha terminó de abrirse
    };
    fichas.forEach((f) => new MutationObserver(enfocar).observe(f, { attributes: true, attributeFilter: ["class"] }));
    addEventListener("resize", trazar);

    let fijo = -1;
    const elegir = (i) => {
      fijo = fijo === i && actual === i ? -1 : i;
      fichas.forEach((f, n) => f.classList.toggle("ativa", n === fijo));
      aros.forEach((a, n) => a.classList.toggle("on", n === fijo));
    };
    // al tocar, la ficha queda elegida (antes el toque la encendía y apagaba a la vez)
    let tocado = -1;
    lista.addEventListener("pointerdown", (e) => { const f = e.target.closest(".ficha"); tocado = f && e.pointerType !== "mouse" ? fichas.indexOf(f) : -1; }, true);
    lista.addEventListener("click", (e) => {
      const f = e.target.closest(".ficha");
      if (!f) return;
      e.stopPropagation();
      const i = fichas.indexOf(f);
      if (tocado === i && fijo !== i) actual = -2;                // primer toque: elegir, no alternar
      elegir(i);
      if (actual === -2) { actual = -1; enfocar(); }
    }, true);
    P.forEach(([, , izq, der, arriba], i) => {
      const b = crear("button", "persona", foto);
      b.type = "button";
      b.setAttribute("aria-label", `Ver el perfil de ${$("h3", fichas[i]).textContent}`);
      Object.assign(b.style, { left: izq + "%", width: der - izq + "%", top: arriba + "%", height: 88 - arriba + "%" });
      b.addEventListener("click", () => elegir(i));
    });
  });

  /* ── Experiencia: lámpara, figura del monitor y luz en cada punto ── */
  bloque("experiencia", () => {
    const seccion = $("#experiencia"), img = $(".arte", seccion), filas = $$(".detalhes > div", seccion);
    let partes;
    const crearPartes = (capa) => {
      const lampara = crear("i", "lampara", capa), senal = crear("i", "senal", capa);
      const fondo = crear("img", "", capa), figura = crear("img", "figura-giro", capa);
      fondo.src = "assets/img/monitor-fondo.webp";
      figura.src = "assets/img/monitor-figura.webp";
      fondo.alt = figura.alt = "";
      return { capa, lampara, senal, fondo, figura };
    };
    // parte de la foto que corresponde a cada punto (null: la foto no la muestra)
    const Z = [[0.215, 0.72, 0.19], null, null, [0.415, 0.565, 0.13]];
    let medidas, zona = null;
    const situar = () => {
      if (!zona || !medidas) return void partes.capa.classList.remove("senala");
      Object.assign(partes.senal.style, { left: medidas.x(zona[0]) + "px", top: medidas.y(zona[1]) + "px", width: medidas.w * zona[2] + "px" });
      partes.capa.classList.add("senala");
    };
    capaSobre(img, (m) => {
      partes = partes || crearPartes($(".capa", seccion));
      medidas = m;
      partes.lampara.style.left = m.x(0.2735) + "px";
      partes.lampara.style.top = m.y(0.283) + "px";
      for (const e of [partes.fondo, partes.figura]) Object.assign(e.style, { left: m.x(915 / 2400) + "px", top: m.y(838 / 1610) + "px", width: (m.w * 145) / 2400 + "px", height: (m.h * 157) / 1610 + "px" });
      situar();
    });
    alVer(seccion, () => setTimeout(() => $(".capa", seccion)?.classList.add("encendida"), 300), 0.35);
    let sobre = -1, activo = -1;
    const marcar = (i) => {
      if (i === activo || !partes) return;
      activo = i;
      filas.forEach((f, n) => f.classList.toggle("senalado", n === i));
      zona = Z[i] || null;
      situar();
    };
    const leer = () => {
      let i = -1;
      filas.forEach((f, n) => { if (f.getBoundingClientRect().top < innerHeight * 0.66) i = n; });
      if (seccion.getBoundingClientRect().bottom < innerHeight * 0.25) i = -1;
      marcar(sobre >= 0 ? sobre : i);
    };
    filas.forEach((f, n) => {
      f.addEventListener("pointerenter", () => { sobre = n; marcar(n); });
      f.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { sobre = -1; leer(); } });
    });
    alDesplazar(() => { if (celular) sobre = -1; leer(); });
  });

  /* ── Proceso: las rayitas bajan como escalones y terminan sonriendo ── */
  bloque("proceso", () => {
    const lista = $(".passos"), pasos = $$(".passo", lista);
    const grupo = fila("escalera", null, 3);
    lista.appendChild(grupo);
    const arriba = (p) => [p.offsetLeft + p.offsetWidth / 2 - grupo.offsetWidth / 2, p.offsetTop - grupo.offsetHeight - 2];
    const abajo = () => { const p = pasos[3]; return [p.offsetLeft + p.offsetWidth / 2 - grupo.offsetWidth / 2, p.offsetTop + p.offsetHeight + 12]; };
    let listo = false;
    const sonreir = (animar) => {
      const [x, y] = abajo();
      grupo.style.transform = `translate(${x}px, ${y}px)`;
      $$("i", grupo).forEach((d, i) => {
        const t = i / 12, curva = (1 - (2 * t - 1) ** 2) * (celular ? 8 : 16);
        const antes = d.style.translate;
        d.style.translate = `0 ${curva.toFixed(1)}px`;
        if (animar) d.animate([{ translate: antes }, { translate: d.style.translate }], { duration: 320 * k, easing: EASE });
      });
    };
    alVer(lista, () => {
      grupo.style.opacity = 1;
      const puntos = pasos.map(arriba);
      const cuadros = [];
      puntos.forEach(([x, y], i) => {
        if (i) cuadros.push({ transform: `translate(${(x + puntos[i - 1][0]) / 2}px, ${Math.min(y, puntos[i - 1][1]) - 6}px)` });
        cuadros.push({ transform: `translate(${x}px, ${y}px)` });
      });
      cuadros.push({ transform: `translate(${abajo()[0]}px, ${abajo()[1]}px)` });
      pasos.forEach((p, i) => setTimeout(() => p.classList.add("encendida"), i * 380 * k));
      grupo.animate(cuadros, { duration: 1600 * k, easing: "linear", fill: "backwards" }).onfinish = () => { listo = true; sonreir(true); };
      grupo.style.transform = `translate(${abajo()[0]}px, ${abajo()[1]}px)`;
    }, celular ? 0.15 : 0.6);
    addEventListener("resize", () => listo && sonreir(false));
  });

  /* ── Contacto (protagonista): arrastrar la línea hasta que sonría ── */
  bloque("contacto", () => {
    const caja = $(".sorriso"), svg = $("svg", caja), arco = $(".sorriso-arco", caja), viejo = $(".sorriso-sello", caja);
    const circulos = $$("circle", svg), whats = $("#contacto .botao--grande");
    const NS = "http://www.w3.org/2000/svg";
    const dientes = Array.from({ length: 13 }, () => {
      const r = document.createElementNS(NS, "rect");
      for (const [a, v] of Object.entries({ x: -6, y: -15, width: 12, height: 30, rx: 3, fill: "#C8F45A", opacity: 0 })) r.setAttribute(a, v);
      svg.appendChild(r);
      return r;
    });
    const sello = crear("button", "sorriso-sello");
    sello.type = "button";
    sello.setAttribute("role", "slider");
    sello.setAttribute("aria-label", "Smile check: arrastra hacia abajo, usa las flechas o pulsa Enter para completar la sonrisa");
    sello.setAttribute("aria-valuemin", "0");
    sello.setAttribute("aria-valuemax", "100");

    let meta = 0, v = 0, vel = 0, tocado = false, arrastre = null, completo = false, corriendo = false;
    const pintar = () => {
      const c = 60 + v * 210;                                     // punto de control: casi recta → sonrisa
      arco.setAttribute("d", `M70 50 Q500 ${c.toFixed(1)} 930 50`);
      const visibles = Math.round(limitar(v) * 13);
      dientes.forEach((d, i) => {
        const t = 0.11 + (i / 12) * 0.78, u = 1 - t;
        const x = u * u * 70 + 2 * u * t * 500 + t * t * 930, y = u * u * 50 + 2 * u * t * c + t * t * 50;
        const giro = Math.atan2(2 * u * (c - 50) + 2 * t * (50 - c), 860);
        d.setAttribute("transform", `translate(${(x + Math.sin(giro) * 28).toFixed(1)} ${(y - Math.cos(giro) * 28).toFixed(1)}) rotate(${((giro * 180) / Math.PI).toFixed(1)})`);
        d.setAttribute("opacity", i < visibles ? 1 : 0);
      });
      caja.style.setProperty("--sello", `${((25 + c / 2) / 200) * 100}%`);
    };
    const estado = () => {
      const si = meta >= 0.98, pct = si ? 100 : Math.round(meta * 100);
      sello.textContent = si ? "SMILE CHECK ✓" : `SMILE CHECK ${pct}% ↓`;
      sello.setAttribute("aria-valuenow", pct);
      if (si === completo) return;
      completo = si;
      caja.classList.toggle("completo", si);
      whats.classList.toggle("encendido", si);
      if (si) circulos.forEach((o) => {
        o.style.transformBox = "fill-box";
        o.style.transformOrigin = "center";
        o.animate([{ transform: "scaleY(1)" }, { transform: "scaleY(.08)" }, { transform: "scaleY(1)" }], { duration: 420, delay: 250, easing: "ease-in-out" });
      });
    };
    // resorte suave: la curva es elástica
    const mover = () => {
      vel = (vel + (meta - v) * 0.16) * 0.74;
      v += vel;
      if (Math.abs(meta - v) < 0.001 && Math.abs(vel) < 0.001) { v = meta; corriendo = false; }
      pintar();
      if (corriendo) requestAnimationFrame(mover);
    };
    const ir = (m) => {
      meta = limitar(m);
      estado();
      if (!corriendo) { corriendo = true; requestAnimationFrame(mover); }
    };

    sello.addEventListener("pointerdown", (e) => {
      arrastre = { y: e.clientY, v: meta, movido: false };
      sello.setPointerCapture(e.pointerId);
    });
    sello.addEventListener("pointermove", (e) => {
      if (!arrastre) return;
      const dy = e.clientY - arrastre.y;
      if (Math.abs(dy) > 4) arrastre.movido = tocado = true;
      if (arrastre.movido) ir(arrastre.v + dy / Math.max(svg.clientHeight * 0.52, 90));
    });
    const soltar = () => { if (arrastre && arrastre.movido && meta > 0.9) ir(1); };
    sello.addEventListener("pointerup", soltar);
    sello.addEventListener("pointercancel", () => (arrastre = null));
    sello.addEventListener("click", () => {                       // toque o Enter sin arrastrar: completar
      if (!arrastre || !arrastre.movido) { tocado = true; ir(1); }
      arrastre = null;
    });
    sello.addEventListener("keydown", (e) => {
      const paso = { ArrowDown: 0.1, ArrowRight: 0.1, ArrowUp: -0.1, ArrowLeft: -0.1, End: 1, Home: -1 }[e.key];
      if (paso === undefined) return;
      e.preventDefault();
      tocado = true;
      ir(meta + paso);
    });

    // a partir de aquí la sonrisa es de este bloque (app.js deja de dibujarla)
    caja.dataset.propio = "1";
    caja.removeAttribute("aria-hidden");
    svg.setAttribute("aria-hidden", "true");
    arco.style.strokeDasharray = "none";
    arco.style.strokeDashoffset = "0";
    viejo.replaceWith(sello);
    caja.classList.remove("completo");
    estado();
    pintar();
    // sin interactuar, se completa sola con el scroll, como antes
    alDesplazar(() => {
      if (tocado) return;
      const r = caja.getBoundingClientRect();
      const t = limitar((innerHeight * 0.95 - r.top) / (innerHeight * 0.6));
      if (t !== meta) ir(t);
    });
  });

  /* ── Formulario enviado con éxito: las rayitas sonríen una vez ── */
  bloque("formulario", () => {
    const estado = $(".form-status");
    new MutationObserver(() => {
      const previa = $(".sonrisa-final");
      if (!estado.classList.contains("ok")) return void (previa && previa.remove());
      if (previa) return;
      const caja = fila("sonrisa-final campo--inteiro", null, 10);
      estado.after(caja);
      $$("i", caja).forEach((d, i) => d.animate(
        [{ transform: `translateY(${-parseFloat(d.style.translate.split(" ")[1] || 0)}px)`, opacity: 0.3 }, { transform: "none", opacity: 1 }],
        { duration: 700 * k, delay: (150 + i * 25) * k, easing: "cubic-bezier(.34,1.5,.64,1)", fill: "backwards" }));
    }).observe(estado, { attributes: true, attributeFilter: ["class"] });
  });
})();
