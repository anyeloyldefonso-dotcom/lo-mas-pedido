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

  // Quita números de teléfono/WhatsApp, códigos de orden (#ORD-...) y fechas/horas
  const limpiarPrivacidad = (txt) => {
    let s = limpiar(txt);
    s = s.replace(/\+?\d[\d\s\-().]{6,}\d/g, '');
    s = s.replace(/#?ORD-\d+/gi, '');
    s = s.replace(/\b\d{1,2}\/\d{1,2}\/\d{2,4}(?:,?\s*\d{1,2}:\d{2}(?::\d{2})?\s*(?:a\.?\s*m\.?|p\.?\s*m\.?)?)?/gi, '');
    s = s.replace(/(?:whatsapp|tel[eé]fono|cel(?:ular)?|orden|c[oó]digo|fecha)\s*:?\s*$/gi, '');
    return s.replace(/\s{2,}/g, ' ').trim();
  };

  const esRuido = (txt) => {
    if (!txt) return true;
    if (/^(boleta de pedido|descargar\s*png|descargando\.\.\.|enviar boleta por whatsapp|x)$/i.test(txt)) return true;
    if (/los pedidos se guardan en tu historial/i.test(txt)) return true;
    if (/^servicios y combos seleccionados$/i.test(txt)) return true;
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
    if (/descuento|ahorro/i.test(etiqueta) && !/ahorro total/i.test(etiqueta)) return '#22C55E';
    if (/total a pagar|ahorro total|subtotal/i.test(etiqueta) || /s\//i.test(monto)) return '#F2C94C';
    return '#F8FAFC';
  };

  try {
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'DESCARGANDO...';
    }

    clon = boletaEl.cloneNode(true);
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

    // Recorre en orden visual sin duplicar nodos padres ni hijos ya procesados
    const visitados = new Set();
    const elementosCrudos = [];

    const caminar = (el) => {
      if (!el || visitados.has(el)) return;
      if (el.tagName === 'BUTTON' || el.closest('button')) return;

      const hijos = Array.from(el.children).filter(
        (c) => c.tagName !== 'BUTTON' && !c.closest('button')
      );

      // Fila de 2 columnas (ej. etiqueta izquierda y precio/valor derecha)
      if (hijos.length === 2) {
        const t0 = limpiarPrivacidad(hijos[0].innerText || hijos[0].textContent);
        const t1 = limpiarPrivacidad(hijos[1].innerText || hijos[1].textContent);
        const tieneSubhijos0 = hijos[0].children.length > 0;
        const tieneSubhijos1 = hijos[1].children.length > 0;

        if (t0 && t1 && !tieneSubhijos0 && !tieneSubhijos1 && !esRuido(t0) && !esRuido(t1)) {
          visitados.add(el);
          visitados.add(hijos[0]);
          visitados.add(hijos[1]);
          elementosCrudos.push({ tipo: 'par', izq: t0, der: t1 });
          return;
        }
      }

      // Nodo hoja sin hijos visibles
      if (hijos.length === 0) {
        const txt = limpiarPrivacidad(el.innerText || el.textContent);
        if (txt && !esRuido(txt)) {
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

    // Empareja etiqueta + monto consecutivos si vienen en nodos separados
    const filas = [];
    for (let i = 0; i < elementosCrudos.length; i++) {
      const actual = elementosCrudos[i];
      if (actual.tipo === 'par') {
        filas.push(actual);
        continue;
      }

      const sig = elementosCrudos[i + 1];
      if (
        sig &&
        sig.tipo === 'texto' &&
        esMonto(sig.texto) &&
        !esMonto(actual.texto) &&
        !/resumen de ahorros/i.test(actual.texto)
      ) {
        filas.push({ tipo: 'par', izq: actual.texto, der: sig.texto });
        i++;
        continue;
      }

      const matchMontoFinal = actual.texto.match(
        /^(.*?)\s+(-?\s*S\/\s*\d+(?:\.\d{1,2})?(?:\s*[×x*]\s*\d+(?:\s*=\s*S\/\s*\d+(?:\.\d{1,2})?)?)?)$/i
      );
      if (
        matchMontoFinal &&
        matchMontoFinal[1].trim() &&
        !/sorteo|cupones|boletas|membres[ií]as/i.test(matchMontoFinal[1])
      ) {
        filas.push({
          tipo: 'par',
          izq: matchMontoFinal[1].trim(),
          der: matchMontoFinal[2].trim()
        });
      } else {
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

    // Título superior
    textos.push({
      texto: 'SERVICIOS Y COMBOS SELECCIONADOS',
      x: outerPad,
      y,
      align: 'left',
      color: '#94A3B8',
      font: 'bold 12px sans-serif',
      lineHeight: 18
    });
    y += 24;

    let enAhorros = false;

    for (const f of filas) {
      // Total a pagar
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
        y += 30;
        enAhorros = false;
        continue;
      }

      // Resumen de ahorros
      if (f.tipo === 'texto' && /resumen de ahorros/i.test(f.texto)) {
        cerrarTarjeta();
        abrirTarjeta(false);
        enAhorros = true;
        textos.push({
          texto: '💰 RESUMEN DE AHORROS',
          x: innerX,
          y,
          align: 'left',
          color: '#F2C94C',
          font: 'bold 13px sans-serif',
          lineHeight: 20
        });
        y += 26;
        continue;
      }

      // Nota de sorteo / compras mayores a S/ 50.00
      if (
        f.tipo === 'texto' &&
        /guardar tus boletas es importante|por compras de m[aá]s de s\/\s*50/i.test(f.texto)
      ) {
        if (!tarjetaActual || !tarjetaActual.esNota) {
          cerrarTarjeta();
          abrirTarjeta(false);
          tarjetaActual.esNota = true;
        }
        const esSub = /por compras de m[aá]s de s\/\s*50/i.test(f.texto);
        const font = esSub ? '13px sans-serif' : 'bold 14px sans-serif';
        const lineHeight = esSub ? 19 : 21;
        mCtx.font = font;
        const lineas = envolver(mCtx, f.texto, innerW);

        for (const l of lineas) {
          textos.push({
            texto: l,
            x: innerX,
            y,
            align: 'left',
            color: esSub ? '#94A3B8' : '#F8FAFC',
            font,
            lineHeight
          });
          y += lineHeight;
        }
        y += esSub ? 4 : 6;
        continue;
      }

      if (!tarjetaActual) {
        abrirTarjeta(false);
      }

      if (f.tipo === 'par') {
        const esSub = /precio base|al multiplicar|descuento|subtotal/i.test(f.izq);
        const esAhorroTotal = /ahorro total/i.test(f.izq);
        const fontIzq = esSub ? 'bold 12px sans-serif' : 'bold 16px sans-serif';
        const lineHeight = esSub ? 20 : 24;
        const maxIzqW = f.der ? innerW * 0.60 : innerW;

        mCtx.font = fontIzq;
        const lineasIzq = envolver(mCtx, f.izq, maxIzqW);

        // Si hay monto a la derecha, se dibuja en la primera línea sin tocar el texto envuelto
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
            color: esAhorroTotal ? '#F8FAFC' : esSub ? '#94A3B8' : '#F8FAFC',
            font: fontIzq,
            lineHeight
          });
          y += lineHeight;
        }
        y += 6;
      } else {
        const esTitulo =
          !enAhorros && f.texto.length <= 36 && !/cuenta individual|sin miembros/i.test(f.texto);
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

    const totalHeight = Math.max(320, y + outerPad);
    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = totalHeight * scale;

    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);

    // Fondo principal oscuro
    ctx.fillStyle = '#0B1120';
    ctx.fillRect(0, 0, width, totalHeight);

    // 1. Tarjetas con bordes
    for (const t of tarjetas) {
      ctx.fillStyle = '#111827';
      ctx.strokeStyle = t.dorada ? '#F2C94C' : '#1E293B';
      ctx.lineWidth = t.dorada ? 2 : 1.5;
      ctx.fillRect(t.x, t.y, t.w, t.h);
      ctx.strokeRect(t.x, t.y, t.w, t.h);
    }

    // 2. Línea divisoria dorada
    for (const d of divisores) {
      ctx.strokeStyle = '#F2C94C';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(d.x1, d.y);
      ctx.lineTo(d.x2, d.y);
      ctx.stroke();
    }

    // 3. Textos alineados sin superposiciones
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
