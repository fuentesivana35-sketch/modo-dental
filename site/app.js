(() => {
  const S = window.SITE || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const celular = matchMedia("(max-width: 760px)").matches;
  const raiz = document.documentElement;

  /*  ── Indicador de carga: "revisión dental" ───────────────────────────────  */
  const carga = $(".carga");
  if (carga) {
    const arco = $(".carga-arco", carga);
    const pct = $("[data-carga-pct]", carga);
    const N = 13;
    const dentes = [];
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1);              // 0..1 a lo largo de la sonrisa
      const e = document.createElement("i");
      e.style.left = `calc(${(t * 100).toFixed(2)}% - 4px)`;
      e.style.top = `${((1 - Math.pow(t * 2 - 1, 2)) * 42).toFixed(1)}px`;   // centro abajo: sonrisa
      e.style.transform = `rotate(${((.5 - t) * 26).toFixed(1)}deg)`;
      arco.appendChild(e); dentes.push(e);
    }
    let fin = false;
    const cerrar = () => {
      if (fin) return; fin = true;
      dentes.forEach((d) => d.classList.add("on")); pct.textContent = "100%";
      setTimeout(() => {
        carga.classList.add("fim"); raiz.classList.remove("carregando");
        setTimeout(() => carga.remove(), 1000);
      }, 280);
    };
    if (reduzir) { raiz.classList.remove("carregando"); carga.remove(); }
    else {
      const t0 = performance.now(), minimo = 1400, maximo = 1700;   // con el cierre, máximo 2 s
      let listo = document.readyState === "complete";
      addEventListener("load", () => (listo = true));
      const paso = (ahora) => {
        if (fin) return;
        const dt = ahora - t0;
        const real = Math.min(1, dt / minimo);
        const prog = listo ? real : Math.min(.92, real);
        const n = Math.round(prog * N);
        dentes.forEach((d, i) => d.classList.toggle("on", i < n));
        pct.textContent = String(Math.round(prog * 100)).padStart(2, "0") + "%";
        if ((listo && dt >= minimo) || dt >= maximo) cerrar(); else requestAnimationFrame(paso);
      };
      requestAnimationFrame(paso);
    }
  }

  /*  ── Desplazamiento que reproduce el video ───────────────────────────────  */
  const cine = $(".cine");
  const canvas = cine && $(".cine-canvas", cine);
  if (cine && canvas && S.frames && S.frames.total) {
    const ctx = canvas.getContext("2d");
    const total = S.frames.total;
    const padrao = celular ? S.frames.mobile : S.frames.desktop;
    const src = (i) => padrao.replace("{n}", String(i + 1).padStart(4, "0"));
    const quadros = new Array(total);
    const momentos = $$(".momento", cine);
    let alvo = 0, atual = 0, desenhado = -1;

    const carregar = (i) => {
      if (quadros[i]) return quadros[i];
      const img = new Image();
      img.decoding = "async";
      img.src = src(i);
      img.onload = () => { if (Math.round(atual) === i || desenhado === -1) desenhar(i, true); };
      return (quadros[i] = img);
    };

    carregar(0);
    if (!reduzir) {
      const fila = [];
      for (const passo of [8, 4, 2, 1]) for (let i = 0; i < total; i += passo) if (!fila.includes(i)) fila.push(i);
      let k = 0;
      const lote = () => { for (let n = 0; n < 6 && k < fila.length; n++) carregar(fila[k++]); if (k < fila.length) setTimeout(lote, 40); };
      lote();
    }

    const pronto = (i) => quadros[i] && quadros[i].complete && quadros[i].naturalWidth;
    const maisProximo = (i) => {
      for (let d = 0; d < total; d++) {
        if (pronto(i - d)) return i - d;
        if (pronto(i + d)) return i + d;
      }
      return -1;
    };

    const ajustar = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      desenhado = -1;
      desenhar(Math.round(atual), true);
    };

    function desenhar(i, forcar) {
      const j = maisProximo(i);
      if (j < 0 || (j === desenhado && !forcar)) return;
      const img = quadros[j];
      const cw = canvas.width, ch = canvas.height;
      const escala = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
      const w = img.naturalWidth * escala, h = img.naturalHeight * escala;
      ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
      desenhado = j;
    }

    const progresso = () => {
      const r = cine.getBoundingClientRect();
      const curso = cine.offsetHeight - innerHeight;
      return Math.min(1, Math.max(0, -r.top / (curso || 1)));
    };

    const atualizarMomentos = (p) => {
      for (const m of momentos) {
        const de = parseFloat(m.dataset.de || 0), ate = parseFloat(m.dataset.ate || 1);
        m.classList.toggle("ativo", p >= de && (p < ate || (ate >= 1 && p >= 1)));
      }
      cine.classList.toggle("andou", p > 0.02);
    };

    const quadro = () => {
      alvo = progresso() * (total - 1);
      atual += (alvo - atual) * 0.18;
      if (Math.abs(alvo - atual) < 0.05) atual = alvo;
      desenhar(Math.round(atual));
      atualizarMomentos(atual / (total - 1));
      requestAnimationFrame(quadro);
    };

    addEventListener("resize", ajustar);
    ajustar();
    if (reduzir) atualizarMomentos(0);
    else requestAnimationFrame(quadro);
  }

  /*  ── Parallax leve en las artes de fondo ─────────────────────────────────  */
  const artes = reduzir ? [] : $$(".arte--direita, .arte--esquerda");
  if (artes.length) {
    const mover = () => {
      for (const a of artes) {
        const r = a.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) continue;
        const c = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
        a.style.transform = `translate3d(0, ${(c * -50).toFixed(1)}px, 0) scale(1.06)`;
      }
    };
    addEventListener("scroll", () => requestAnimationFrame(mover), { passive: true });
    mover();
  }

  /*  ── WhatsApp (botón flotante y enlaces) ─────────────────────────────────  */
  const num = String((S.whatsapp && S.whatsapp.numero) || "").replace(/\D/g, "");
  const wa = (txt) => `https://wa.me/${num}?text=${encodeURIComponent(txt || (S.whatsapp && S.whatsapp.mensagem) || "")}`;
  $$("[data-wa]").forEach((a) => (a.href = wa()));
  $$("[data-wa-servico]").forEach((a) => {
    const nombre = a.closest("[data-servico]").dataset.servico;
    a.href = wa(`¡Hola! Quiero información sobre ${nombre} en MODO DENTAL.`);
    a.target = "_blank"; a.rel = "noopener";
  });

  /*  ── Encabezado, botón flotante, revelar y año ───────────────────────────  */
  const whats = $(".whats");
  let formNaTela = false;
  const aoRolar = () => whats && whats.classList.toggle("visivel", scrollY > innerHeight * 0.6 && !formNaTela);
  const formEl = $(".form");
  if (formEl) new IntersectionObserver(([e]) => { formNaTela = e.isIntersecting; aoRolar(); }).observe(formEl);
  addEventListener("scroll", aoRolar, { passive: true });
  aoRolar();

  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("visto"); io.unobserve(e.target); }
  }), { threshold: 0.15 });
  $$(".revelar").forEach((el) => io.observe(el));
  $$("[data-ano]").forEach((el) => (el.textContent = new Date().getFullYear()));

  /*  ── Menú móvil con transición circular ──────────────────────────────────  */
  const botaoMenu = $(".menu-botao"), menuM = $("#menu-movil");
  if (botaoMenu && menuM) {
    const abrir = (v) => {
      botaoMenu.setAttribute("aria-expanded", v);
      botaoMenu.setAttribute("aria-label", v ? "Cerrar menú" : "Abrir menú");
      menuM.classList.toggle("aberto", v);
      menuM.toggleAttribute("inert", !v);
      menuM.setAttribute("aria-hidden", String(!v));
      raiz.classList.toggle("carregando", v);
    };
    botaoMenu.addEventListener("click", () => abrir(botaoMenu.getAttribute("aria-expanded") !== "true"));
    $$("a", menuM).forEach((a) => a.addEventListener("click", () => abrir(false)));
    addEventListener("keydown", (e) => { if (e.key === "Escape" && menuM.classList.contains("aberto")) { abrir(false); botaoMenu.focus(); } });
    matchMedia("(min-width: 981px)").addEventListener("change", (e) => e.matches && abrir(false));
  }

  /*  ── Acordeones (servicios y FAQ) ────────────────────────────────────────  */
  $$("[data-acordeon]").forEach((ac) => {
    const itens = $$(".item", ac);
    const ajustar = (item, v) => {
      item.classList.toggle("aberto", v);
      $(".item-cab", item).setAttribute("aria-expanded", String(v));
    };
    itens.forEach((item) => {
      $(".item-cab", item).addEventListener("click", () => {
        const abrir = !item.classList.contains("aberto");
        if (ac.dataset.acordeon === "exclusivo" && abrir) itens.forEach((o) => o !== item && ajustar(o, false));
        ajustar(item, abrir);
      });
    });
  });

  /*  ── Equipo: ficha activa resalta a la persona en la foto ────────────────  */
  const fichas = $$(".ficha"), aros = $$(".aro");
  if (fichas.length) {
    const ativar = (i) => {
      fichas.forEach((f, k) => f.classList.toggle("ativa", k === i));
      aros.forEach((a, k) => a.classList.toggle("on", k === i));
    };
    fichas.forEach((f, i) => {
      f.addEventListener("mouseenter", () => ativar(i));
      f.addEventListener("focus", () => ativar(i));
      f.addEventListener("click", () => ativar(f.classList.contains("ativa") ? -1 : i));
      f.addEventListener("mouseleave", () => ativar(-1));
      f.addEventListener("blur", () => ativar(-1));
    });
  }

  /*  ── Sonrisa abstracta que se dibuja con el scroll ───────────────────────  */
  const sorriso = $(".sorriso"), arco = sorriso && $(".sorriso-arco");
  if (sorriso && arco) {
    const len = arco.getTotalLength();
    arco.style.strokeDasharray = len;
    const desenhar = () => {
      if (sorriso.dataset.propio) return;   // la controla animaciones.js
      const r = sorriso.getBoundingClientRect();
      const t = reduzir ? 1 : Math.min(1, Math.max(0, (innerHeight * 0.95 - r.top) / (innerHeight * 0.6)));
      arco.style.strokeDashoffset = len * (1 - t);
      sorriso.classList.toggle("completo", t >= 0.98);
    };
    addEventListener("scroll", () => requestAnimationFrame(desenhar), { passive: true });
    addEventListener("resize", desenhar);
    desenhar();
  }

  /*  ── Diálogos legales de demostración ────────────────────────────────────  */
  $$("[data-dialogo]").forEach((b) => b.addEventListener("click", () => {
    const d = $(`#dlg-${b.dataset.dialogo}`);
    if (d && d.showModal) d.showModal();
  }));

  /*  ── Cursor personalizado (solo con mouse) ───────────────────────────────  */
  const cursor = $(".cursor");
  if (cursor && matchMedia("(hover: hover) and (pointer: fine)").matches && !reduzir) {
    raiz.classList.add("cursor-on");
    const etiqueta = $("em", cursor);
    let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y, visto = false;
    // Estado del cursor según lo que hay debajo (también al hacer scroll con el mouse quieto)
    const leer = () => {
      if (!visto) return;
      const t = document.elementFromPoint(x, y);
      const escuro = t && t.closest("[data-tema='escuro'], .painel--cobalto, .painel--tinta, .momento");
      cursor.dataset.modo = escuro ? "escuro" : "claro";
      const rotulo = t && t.closest("[data-cursor]");
      const texto = rotulo && rotulo.dataset.cursor;
      cursor.classList.toggle("texto", !!texto);
      cursor.classList.toggle("link", !texto && !!(t && t.closest("a, button, select, input, textarea")));
      if (texto) etiqueta.textContent = texto;
    };
    addEventListener("mousemove", (e) => { x = e.clientX; y = e.clientY; visto = true; leer(); }, { passive: true });
    addEventListener("scroll", () => requestAnimationFrame(leer), { passive: true });
    const seguir = () => { cx += (x - cx) * .22; cy += (y - cy) * .22; cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`; requestAnimationFrame(seguir); };
    seguir();
  }

  /*  ── Formulario → correo electrónico ─────────────────────────────────────  */
  const form = $(".form");
  if (form && S.contato) {
    const status = $(".form-status", form);
    const botao = $("button[type=submit]", form);
    const avisar = (txt, tipo) => { status.textContent = txt; status.className = `form-status campo--inteiro ${tipo || ""}`; };

    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      if (form.elements._honey.value) return;
      let valido = true;
      $$("[required]", form).forEach((c) => {
        const ok = c.type === "email" ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.value) : c.value.trim().length > 1;
        c.closest(".campo").classList.toggle("erro", !ok);
        if (!ok) valido = false;
      });
      if (!valido) return avisar("Revisa los campos marcados.", "falha");

      const dados = Object.fromEntries(new FormData(form));
      delete dados._honey;
      const assunto = S.contato.assunto || `Nuevo contacto por el sitio web ${S.nome || ""}`;
      let url, corpo;
      if (S.contato.web3formsChave) {
        url = "https://api.web3forms.com/submit";
        corpo = { access_key: S.contato.web3formsChave, subject: assunto, from_name: S.nome, ...dados };
      } else {
        url = `https://formsubmit.co/ajax/${encodeURIComponent(S.contato.email)}`;
        corpo = { _subject: assunto, _template: "table", _captcha: "false", ...dados };
      }

      botao.disabled = true;
      avisar("Enviando…");
      try {
        const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(corpo) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || j.success === false || j.success === "false") throw new Error(j.message || r.status);
        form.reset();
        avisar("Solicitud enviada. Gracias por escribirnos.", "ok");
      } catch (e) {
        console.warn("Fallo en el envío del formulario:", e);
        avisar("No fue posible enviar ahora. Escríbenos por WhatsApp.", "falha");
      } finally {
        botao.disabled = false;
      }
    });
  }
})();
