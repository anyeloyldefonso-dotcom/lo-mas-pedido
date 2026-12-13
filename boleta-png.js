window.app = window.app || {};

app.descargarPNG = function () {
  const boletaEl = document.getElementById('boleta');
  if (!boletaEl) {
    if (typeof this.mostrarToast === 'function') {
      this.mostrarToast('No se encontró la boleta para generar el PNG.', 'error');
    }
    return;
  }

  const btn = document.getElementById('btn-png-boleta');
  const textoOriginal = btn ? btn.textContent.trim() : 'DESCARGAR PNG';
  let clon = null;

  const limpiar = (txt) => (txt || '').replace(/\s+/g, ' ').trim();

  // Quita teléfonos/WhatsApp, códigos de orden (#ORD-...) y fechas/horas
  const limpiarPrivacidad = (txt) => {
    let s = limpiar(txt);
    s = s.replace(/\+?\d[\d\s\-().]{6,}\d/g, '');
    s = s.replace(/#?ORD-\d+/gi, '');
    s = s.replace(/\b\d{1,2}\/\d{1,2}\/\d{2,4}(?:,?\s*\d{1,2}:\d{2}(?::\d{2})?\s*(?:a\.?\s*m\.?|p\.?\s*m\.?)?)?/gi, '');
    s = s.replace(/(?:whatsapp|tel[eé]fono|cel(?:ular)?|orden|c[oó]digo|fecha)\s*:?\s*$/gi, '');
    return s.replace(/\s{2,}/g, ' ').trim();
  };

  // Excluye mensajes promocionales, sorteos, agradecimientos, botones y etiquetas vacías
  const esMensajeOExcluido = (txt) => {
    if (!txt) return true;
    if (
      /^(boleta de pedido|x|nombre\s*\/\s*usuario|correo\s+electr[oó]nico|servicios y combos seleccionados)$/i.test(
        txt
      )
    ) {
      return true;
    }
    if (
      /descargar(\s*png)?|descargando|enviar\s+boleta|por\s+whatsapp|vincular\s+con\s+google/i.test(
        txt
      )
    ) {
      return true;
    }
    if (
      /guardar tus boletas|sorteo|cupones|membres[ií]as|compras de m[aá]s|gracias por tu compra|nuestros clientes son nuestra prioridad|los pedidos se guardan en tu historial|resumen de ahorros/i.test(
        txt
      )
    ) {
      return true;
    }
    return false;
  };

  const esMonto = (txt) =>
    /^-?\s*S\/\s*\d+(?:\.\d{1,2})?(?:\s*[×x*]\s*\d+(?:\s*=\s*S\/\s*\d+(?:\.\d{1,2})?)?)?$/i.test(txt);

  const envolver = (ctx, texto, maxW) => {
    const palabras = limpiar(texto).split(' ').filter(Boolean);
    if (!palabras.length) return [];
    const out = [];
    let cur = '';
    for (const p of palabras) {
      const test = cur ? `${cur} ${p}` : p;
      if (ctx.measureText(test).width <= maxW) {
        cur = test;
      } else {
        if (cur) out.push(cur);
        cur = p;
      }
    }
    if (cur) out.push(cur);
    return out;
  };

  const colorDerecha = (etiqueta, monto) => {
    if (/precio base/i.test(etiqueta)) return '#EF4444';
    if (/descuento|ahorro|apps sueltas/i.test(etiqueta)) return '#22C55E';
    if (/subtotal|total a pagar/i.test(etiqueta) || /s\//i.test(monto)) return '#F2C94C';
    return '#F8FAFC';
  };

  const obtenerDatosUsuario = (root) => {
    const datos = [];
    const inputs = Array.from(root.querySelectorAll('input, textarea'));

    for (const inp of inputs) {
      const val = limpiarPrivacidad(inp.value);
      if (!val || esMensajeOExcluido(val)) continue;
      if (/juan\s*p[eé]rez|juan@correo\.com/i.test(val)) continue;

      const labelText = limpiarPrivacidad(
        inp.getAttribute('aria-label') ||
          inp.getAttribute('placeholder') ||
          (inp.previousElementSibling ? inp.previousElementSibling.textContent : '')
      );

      if (/correo|email|mail/i.test(labelText) || val.includes('@')) {
        datos.push({ etiqueta: 'CORREO', valor: val });
      } else if (/nombre|usuario/i.test(labelText)) {
        datos.push({ etiqueta: 'USUARIO', valor: val });
      } else {
        datos.push({ etiqueta: 'DATO', valor: val });
      }
    }

    return datos;
  };

  try {
    clon = boletaEl.cloneNode(true);
    clon.querySelectorAll('button').forEach((b) => b.remove());

    if (btn) {
      btn.disabled = true;
      btn.textContent = 'DESCARGANDO...';
    }

    clon.style.position = 'fixed';
    clon.style.top = '0';
    clon.style.left = '-99999px';
    clon.style.width = '460px';
    clon.style.height = 'auto';
    clon.style.maxHeight = 'none';
    clon.style.overflow = 'visible';
    clon.style.opacity = '0';
    clon.style.pointerEvents = 'none';
    document.body.appendChild(clon);

    const datosUsuario = obtenerDatosUsuario(clon);

    clon.querySelectorAll('input, textarea').forEach((inp) => {
      const span = document.createElement('span');
      span.textContent = '';
      inp.replaceWith(span);
    });

    const visitados = new Set();
    const elementosCrudos = [];

    const caminar = (el) => {
      if (!el || visitados.has(el)) return;
      if (el.tagName === 'BUTTON') return;

      const hijos = Array.from(el.children).filter((c) => c.tagName !== 'BUTTON');

      if (hijos.length === 2) {
        const t0 = limpiarPrivacidad(hijos[0].innerText || hijos[0].textContent);
        const t1 = limpiarPrivacidad(hijos[1].innerText || hijos[1].textContent);
        const tieneSub0 = hijos[0].children.length > 0;
        const tieneSub1 = hijos[1].children.length > 0;

        if (t0 && t1 && !tieneSub0 && !tieneSub1 && !esMensajeOExcluido(t0) && !esMensajeOExcluido(t1)) {
          visitados.add(el);
          visitados.add(hijos[0]);
          visitados.add(hijos[1]);
          elementosCrudos.push({ tipo: 'par', izq: t0, der: t1 });
          return;
        }
      }

      if (hijos.length === 0) {
        const txt = limpiarPrivacidad(el.innerText || el.textContent);
        if (txt && !esMensajeOExcluido(txt)) {
          visitados.add(el);
          elementosCrudos.push({ tipo: 'texto', texto: txt });
        }
        return;
      }

      for (const h of hijos) {
        caminar(h);
      }
    };

    caminar(clon);

    const filas = [];
    let yaPasoTotal = false;

    for (let i = 0; i < elementosCrudos.length; i++) {
      const actual = elementosCrudos[i];

      // Ignora montos huérfanos que aparecen después del TOTAL A PAGAR
      if (yaPasoTotal && actual.tipo === 'texto' && esMonto(actual.texto)) {
        continue;
      }

      if (actual.tipo === 'par') {
        if (/^total a pagar$/i.test(actual.izq)) yaPasoTotal = true;
        let izqFinal = actual.izq;
        if (/^-$/.test(izqFinal)) {
          izqFinal = 'AHORRO VS APPS SUELTAS';
        } else if (/ahorro.*combo.*sueltas|apps sueltas/i.test(izqFinal)) {
          izqFinal = 'AHORRO VS APPS SUELTAS';
        }
        filas.push({ tipo: 'par', izq: izqFinal, der: actual.der });
        continue;
      }

      if (/^total a pagar$/i.test(actual.texto)) {
        yaPasoTotal = true;
      }

      const sig = elementosCrudos[i + 1];
      if (
        sig &&
        sig.tipo === 'texto' &&
        esMonto(sig.texto) &&
        !esMonto(actual.texto) &&
        actual.texto.length <= 55
      ) {
        let izqFinal = actual.texto;
        if (/^-$/.test(izqFinal) || /ahorro.*combo.*sueltas|apps sueltas/i.test(izqFinal)) {
          izqFinal = 'AHORRO VS APPS SUELTAS';
        }
        filas.push({ tipo: 'par', izq: izqFinal, der: sig.texto });
        i++;
        continue;
      }

      const matchMontoFinal =
        actual.texto.length <= 65
          ? actual.texto.match(
              /^(.*?)\s+(-?\s*S\/\s*\d+(?:\.\d{1,2})?(?:\s*[×x*]\s*\d+(?:\s*=\s*S\/\s*\d+(?:\.\d{1,2})?)?)?)$/i
            )
          : null;

      if (matchMontoFinal && matchMontoFinal[1].trim()) {
        let izqFinal = matchMontoFinal[1].trim();
        if (/^-$/.test(izqFinal) || /ahorro.*combo.*sueltas|apps sueltas/i.test(izqFinal)) {
          izqFinal = 'AHORRO VS APPS SUELTAS';
        }
        filas.push({
          tipo: 'par',
          izq: izqFinal,
          der: matchMontoFinal[2].trim()
        });
      } else if (actual.texto.length <= 70) {
        filas.push(actual);
      }
    }

    const scale = 2;
    const width = 460;
    const outerPad = 14;
    const cardPadX = 16;
    const cardPadY = 14;
    const innerX = outerPad + cardPadX;
    const innerW = width - (outerPad + cardPadX) * 2;

    const medidaCanvas = document.createElement('canvas');
    const mCtx = medidaCanvas.getContext('2d');

    const tarjetas = [];
    const textos = [];
    const divisores = [];

    let tarjetaActual = null;
    let y = outerPad + 16;

    const abrirTarjeta = (dorada = false) => {
      cerrarTarjeta();
      tarjetaActual = {
        x: outerPad,
        y: y - 4,
        w: width - outerPad * 2,
        h: 36,
        dorada
      };
      tarjetas.push(tarjetaActual);
      y += cardPadY;
    };

    const cerrarTarjeta = () => {
      if (!tarjetaActual) return;
      tarjetaActual.h = Math.max(36, y - tarjetaActual.y + cardPadY - 6);
      tarjetaActual = null;
      y += 14;
    };

    textos.push({
      texto: 'LO MÁS PEDIDO',
      x: outerPad,
      y,
      align: 'left',
      color: '#F2C94C',
      font: 'bold 13px sans-serif',
      lineHeight: 20
    });
    y += 24;

    if (datosUsuario.length > 0) {
      abrirTarjeta(false);
      for (const d of datosUsuario) {
        const etiqueta = `${d.etiqueta}: ${d.valor}`;
        mCtx.font = 'bold 13px sans-serif';
        const lineas = envolver(mCtx, etiqueta, innerW);
        for (const l of lineas) {
          textos.push({
            texto: l,
            x: innerX,
            y,
            align: 'left',
            color: '#F8FAFC',
            font: 'bold 13px sans-serif',
            lineHeight: 20
          });
          y += 20;
        }
      }
      cerrarTarjeta();
    }

    for (const f of filas) {
      if (
        (f.tipo === 'par' && /^total a pagar$/i.test(f.izq)) ||
        (f.tipo === 'texto' && /^total a pagar$/i.test(f.texto))
      ) {
        cerrarTarjeta();
        divisores.push({ x1: outerPad, x2: width - outerPad, y });
        y += 24;

        const montoTotal = f.tipo === 'par' ? f.der : '';
        textos.push({
          texto: 'TOTAL A PAGAR',
          x: outerPad + 4,
          y,
          align: 'left',
          color: '#F2C94C',
          font: 'bold 18px sans-serif',
          lineHeight: 24
        });
        if (montoTotal) {
          textos.push({
            texto: montoTotal,
            x: width - outerPad - 4,
            y,
            align: 'right',
            color: '#F2C94C',
            font: 'bold 19px sans-serif',
            lineHeight: 24
          });
        }
        y += 24;
        continue;
      }

      if (!tarjetaActual) {
        abrirTarjeta(false);
      }

      if (f.tipo === 'par') {
        const esSub = /precio base|al multiplicar|descuento|subtotal|apps sueltas/i.test(f.izq);
        const fontIzq = esSub ? 'bold 12px sans-serif' : 'bold 16px sans-serif';
        const lineHeight = esSub ? 20 : 24;
        const maxIzqW = f.der ? innerW * 0.62 : innerW;

        mCtx.font = fontIzq;
        const lineasIzq = envolver(mCtx, f.izq, maxIzqW);

        if (f.der) {
          textos.push({
            texto: f.der,
            x: width - innerX,
            y,
            align: 'right',
            color: colorDerecha(f.izq, f.der),
            font: esSub ? 'bold 13px sans-serif' : 'bold 16px sans-serif',
            lineHeight
          });
        }

        for (const l of lineasIzq) {
          textos.push({
            texto: l,
            x: innerX,
            y,
            align: 'left',
            color: esSub ? '#94A3B8' : '#F8FAFC',
            font: fontIzq,
            lineHeight
          });
          y += lineHeight;
        }
        y += 6;
      } else {
        const esTitulo = f.texto.length <= 36 && !/cuenta individual|sin miembros/i.test(f.texto);
        const font = esTitulo ? 'bold 16px sans-serif' : '13px sans-serif';
        const lineHeight = esTitulo ? 22 : 19;
        mCtx.font = font;
        const lineas = envolver(mCtx, f.texto, innerW);

        for (const l of lineas) {
          textos.push({
            texto: l,
            x: innerX,
            y,
            align: 'left',
            color: esTitulo ? '#F8FAFC' : '#94A3B8',
            font,
            lineHeight
          });
          y += lineHeight;
        }
        y += esTitulo ? 4 : 6;
      }
    }

    cerrarTarjeta();

    const totalHeight = Math.max(220, y + outerPad);
    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = totalHeight * scale;

    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);

    ctx.fillStyle = '#0B1120';
    ctx.fillRect(0, 0, width, totalHeight);

    for (const t of tarjetas) {
      ctx.fillStyle = '#111827';
      ctx.strokeStyle = t.dorada ? '#F2C94C' : '#1E293B';
      ctx.lineWidth = t.dorada ? 2 : 1.5;
      ctx.fillRect(t.x, t.y, t.w, t.h);
      ctx.strokeRect(t.x, t.y, t.w, t.h);
    }

    for (const d of divisores) {
      ctx.strokeStyle = '#F2C94C';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(d.x1, d.y);
      ctx.lineTo(d.x2, d.y);
      ctx.stroke();
    }

    for (const item of textos) {
      ctx.textAlign = item.align || 'left';
      ctx.fillStyle = item.color || '#F8FAFC';
      ctx.font = item.font || '14px sans-serif';
      ctx.fillText(item.texto, item.x, item.y);
    }

    const enlace = document.createElement('a');
    enlace.download = 'boleta-lo-mas-pedido.png';
    enlace.href = canvas.toDataURL('image/png');
    document.body.appendChild(enlace);
    enlace.click();
    document.body.removeChild(enlace);

    if (typeof this.mostrarToast === 'function') {
      this.mostrarToast('Boleta PNG descargada correctamente.', 'success');
    }
  } catch (error) {
    console.error('Error al generar la boleta PNG:', error);
    if (typeof this.mostrarToast === 'function') {
      this.mostrarToast('No se pudo descargar la boleta PNG.', 'error');
    }
  } finally {
    if (clon && clon.parentNode) {
      clon.parentNode.removeChild(clon);
    }
    if (btn) {
      btn.disabled = false;
      btn.textContent = textoOriginal || 'DESCARGAR PNG';
    }
  }
};
