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

  const limpiarTexto = (txt) => (txt || '').replace(/\s+/g, ' ').trim();

  // Oculta números de teléfono (como +51 948 280 547) y códigos de orden (#ORD-0001)
  const sanitizarTexto = (txt) => {
    let limpio = limpiarTexto(txt);
    limpio = limpio.replace(/\+?\d[\d\s\-().]{6,}\d/g, '');
    limpio = limpio.replace(/#?ORD-\d+/gi, '');
    limpio = limpio.replace(/(?:whatsapp|tel[eé]fono|cel(?:ular)?|orden|c[oó]digo)\s*:?\s*$/i, '');
    return limpio.replace(/\s{2,}/g, ' ').trim();
  };

  const separarParIzqDer = (texto) => {
    const matchMonto = texto.match(/^(.*?)\s+(-?\s*S\/\s*\d+(?:\.\d{1,2})?(?:\s*[×x*]\s*\d+(?:\s*=\s*S\/\s*\d+(?:\.\d{1,2})?)?)?)$/i);
    if (matchMonto && matchMonto[1].trim()) {
      return { izq: matchMonto[1].trim(), der: matchMonto[2].trim() };
    }
    return { izq: texto, der: '' };
  };

  const envolverTexto = (ctx, texto, maxAncho) => {
    const palabras = texto.split(' ').filter(Boolean);
    const lineas = [];
    let actual = '';

    for (const palabra of palabras) {
      const prueba = actual ? `${actual} ${palabra}` : palabra;
      if (ctx.measureText(prueba).width <= maxAncho) {
        actual = prueba;
      } else {
        if (actual) lineas.push(actual);
        actual = palabra;
      }
    }
    if (actual) lineas.push(actual);
    return lineas.length ? lineas : [''];
  };

  const colorDerecha = (izq, der) => {
    if (/precio base/i.test(izq)) return '#EF4444';
    if (/descuento|ahorro/i.test(izq) && !/ahorro total/i.test(izq)) return '#22C55E';
    if (/total a pagar|ahorro total|subtotal/i.test(izq) || /s\//i.test(der)) return '#F2C94C';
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
    clon.style.opacity = '0';
    clon.style.pointerEvents = 'none';
    document.body.appendChild(clon);

    const candidatos = Array.from(
      clon.querySelectorAll('h1, h2, h3, h4, tr, .fila, .item, .detalle-fila, .resumen-fila, .nota, .sorteo, li, p')
    );

    const entradas = [];
    for (const el of candidatos) {
      if (el.closest('button')) continue;
      const raw = sanitizarTexto(el.innerText || el.textContent);
      if (!raw || raw.length > 220) continue;
      if (
        /^boleta de pedido$/i.test(raw) ||
        /^descargar\s*png$/i.test(raw) ||
        /^descargando\.\.\.$/i.test(raw) ||
        /^enviar boleta por whatsapp$/i.test(raw) ||
        /los pedidos se guardan en tu historial/i.test(raw)
      ) {
        continue;
      }
      if (!entradas.includes(raw)) {
        entradas.push(raw);
      }
    }

    const scale = 2;
    const width = 460;
    const outerPad = 14;
    const cardPad = 18;
    const innerX = outerPad + cardPad;
    const innerW = width - (outerPad + cardPad) * 2;

    const medidaCanvas = document.createElement('canvas');
    const mCtx = medidaCanvas.getContext('2d');

    const elementosDibujo = [];
    let yCursor = outerPad + cardPad + 8;

    elementosDibujo.push({ tipo: 'tituloSeccion', texto: 'SERVICIOS Y COMBOS SELECCIONADOS', y: yCursor });
    yCursor += 28;

    let enTarjetaItems = false;
    let tarjetaInicioY = yCursor;

    for (const texto of entradas) {
      if (/^total a pagar$/i.test(texto) || /^total a pagar\s+s\//i.test(texto)) {
        if (enTarjetaItems) {
          elementosDibujo.push({
            tipo: 'cerrarTarjeta',
            x: outerPad,
            y: tarjetaInicioY,
            w: width - outerPad * 2,
            h: yCursor - tarjetaInicioY + 8
          });
          enTarjetaItems = false;
          yCursor += 18;
        }
        elementosDibujo.push({ tipo: 'lineaDorada', x1: outerPad, x2: width - outerPad, y: yCursor });
        yCursor += 20;

        const parTotal = separarParIzqDer(texto);
        elementosDibujo.push({
          tipo: 'totalDestacado',
          izq: parTotal.izq || 'TOTAL A PAGAR',
          der: parTotal.der,
          y: yCursor
        });
        yCursor += 30;
        continue;
      }

      if (/resumen de ahorros/i.test(texto)) {
        elementosDibujo.push({ tipo: 'cajaAhorroInicio', y: yCursor });
        yCursor += 32;
        continue;
      }

      if (/guardar tus boletas es importante|por compras de m[aá]s de s\/\s*50/i.test(texto)) {
        mCtx.font = 'bold 14px sans-serif';
        const lineasNota = envolverTexto(mCtx, texto, innerW - 24);
        const esSubnota = /por compras de m[aá]s de s\/\s*50/i.test(texto);
        elementosDibujo.push({
          tipo: 'notaSorteo',
          lineas: lineasNota,
          esSubnota,
          y: yCursor
        });
        yCursor += lineasNota.length * (esSubnota ? 18 : 20) + (esSubnota ? 12 : 4);
        continue;
      }

      const par = separarParIzqDer(texto);
      if (par.der) {
        if (!enTarjetaItems) {
          enTarjetaItems = true;
          tarjetaInicioY = yCursor - 8;
          yCursor += 10;
        }
        const esSubFila = /precio base|al multiplicar|descuento|subtotal/i.test(par.izq);
        mCtx.font = esSubFila ? 'bold 12px sans-serif' : 'bold 16px sans-serif';
        const lineasIzq = envolverTexto(mCtx, par.izq, innerW * 0.62);
        elementosDibujo.push({
          tipo: 'filaPar',
          izqLineas: lineasIzq,
          der: par.der,
          esSubFila,
          colorDer: colorDerecha(par.izq, par.der),
          y: yCursor
        });
        yCursor += lineasIzq.length * (esSubFila ? 20 : 22) + 6;
      } else {
        if (!enTarjetaItems) {
          enTarjetaItems = true;
          tarjetaInicioY = yCursor - 8;
          yCursor += 10;
        }
        mCtx.font = '14px sans-serif';
        const lineasTexto = envolverTexto(mCtx, texto, innerW - 12);
        elementosDibujo.push({
          tipo: 'textoSecundario',
          lineas: lineasTexto,
          y: yCursor
        });
        yCursor += lineasTexto.length * 19 + 4;
      }
    }

    if (enTarjetaItems) {
      elementosDibujo.push({
        tipo: 'cerrarTarjeta',
        x: outerPad,
        y: tarjetaInicioY,
        w: width - outerPad * 2,
        h: yCursor - tarjetaInicioY + 8
      });
    }

    const totalHeight = Math.max(420, yCursor + outerPad + 20);
    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = totalHeight * scale;

    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);

    // Fondo general oscuro
    ctx.fillStyle = '#0B1120';
    ctx.fillRect(0, 0, width, totalHeight);

    // Dibujar tarjetas primero para que los textos queden encima
    for (const item of elementosDibujo) {
      if (item.tipo === 'cerrarTarjeta') {
        ctx.fillStyle = '#111827';
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 1.5;
        ctx.fillRect(item.x, item.y, item.w, item.h);
        ctx.strokeRect(item.x, item.y, item.w, item.h);
      } else if (item.tipo === 'lineaDorada') {
        ctx.strokeStyle = '#F2C94C';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(item.x1, item.y);
        ctx.lineTo(item.x2, item.y);
        ctx.stroke();
      }
    }

    // Dibujar textos y filas
    for (const item of elementosDibujo) {
      if (item.tipo === 'tituloSeccion') {
        ctx.fillStyle = '#94A3B8';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(item.texto, outerPad, item.y);
      } else if (item.tipo === 'filaPar') {
        ctx.textAlign = 'left';
        ctx.fillStyle = item.esSubFila ? '#94A3B8' : '#F8FAFC';
        ctx.font = item.esSubFila ? 'bold 12px sans-serif' : 'bold 17px sans-serif';
        let yy = item.y;
        for (const l of item.izqLineas) {
          ctx.fillText(l, innerX, yy);
          yy += item.esSubFila ? 20 : 22;
        }

        if (item.der) {
          ctx.textAlign = 'right';
          ctx.fillStyle = item.colorDer;
          ctx.font = item.esSubFila ? 'bold 13px sans-serif' : 'bold 17px sans-serif';
          ctx.fillText(item.der, width - innerX, item.y);
        }
      } else if (item.tipo === 'textoSecundario') {
        ctx.textAlign = 'left';
        ctx.fillStyle = '#94A3B8';
        ctx.font = '14px sans-serif';
        let yy = item.y;
        for (const l of item.lineas) {
          ctx.fillText(l, innerX, yy);
          yy += 19;
        }
      } else if (item.tipo === 'totalDestacado') {
        ctx.textAlign = 'left';
        ctx.fillStyle = '#F2C94C';
        ctx.font = 'bold 18px sans-serif';
        ctx.fillText(item.izq, outerPad + 4, item.y);

        if (item.der) {
          ctx.textAlign = 'right';
          ctx.fillStyle = '#F2C94C';
          ctx.font = 'bold 19px sans-serif';
          ctx.fillText(item.der, width - outerPad - 4, item.y);
        }
      } else if (item.tipo === 'cajaAhorroInicio') {
        ctx.textAlign = 'left';
        ctx.fillStyle = '#F2C94C';
        ctx.font = 'bold 13px sans-serif';
        ctx.fillText('💰 RESUMEN DE AHORROS', innerX, item.y);
      } else if (item.tipo === 'notaSorteo') {
        ctx.textAlign = 'left';
        ctx.fillStyle = item.esSubnota ? '#94A3B8' : '#F8FAFC';
        ctx.font = item.esSubnota ? '13px sans-serif' : 'bold 14px sans-serif';
        let yy = item.y;
        for (const l of item.lineas) {
          ctx.fillText(l, innerX, yy);
          yy += item.esSubnota ? 18 : 20;
        }
      }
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
