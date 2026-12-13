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

  // Quita números telefónicos (ej. +51 948 280 547) y códigos de orden (#ORD-0001)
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

  const esMonto = (txt) => /^-?\s*S\/\s*\d+(?:\.\d{1,2})?(?:\s*[×x*]\s*\d+(?:\s*=\s*S\/\s*\d+(?:\.\d{1,2})?)?)?$/i.test(txt);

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

  const colorMonto = (etiqueta, monto) => {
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

    // Extrae nodos hoja o pares de hijos para no perder montos sueltos en <div> o <span>
    const nodos = Array.from(clon.querySelectorAll('*')).filter((el) => {
      if (el.closest('button')) return false;
      const hijosElemento = Array.from(el.children).filter((c) => !c.closest('button'));
      if (hijosElemento.length === 0) {
        return Boolean(limpiarPrivacidad(el.innerText || el.textContent));
      }
      // Si tiene 2 hijos directos (ej. etiqueta a la izquierda y monto a la derecha)
      if (hijosElemento.length === 2) {
        const t0 = limpiarPrivacidad(hijosElemento[0].innerText || hijosElemento[0].textContent);
        const t1 = limpiarPrivacidad(hijosElemento[1].innerText || hijosElemento[1].textContent);
        return Boolean(t0 && t1 && !t0.includes('\n') && !t1.includes('\n'));
      }
      return false;
    });

    const filasCrud = [];
    for (const el of nodos) {
      const hijosElemento = Array.from(el.children).filter((c) => !c.closest('button'));
      if (hijosElemento.length === 2) {
        const izq = limpiarPrivacidad(hijosElemento[0].innerText || hijosElemento[0].textContent);
        const der = limpiarPrivacidad(hijosElemento[1].innerText || hijosElemento[1].textContent);
        if (!esRuido(izq) && !esRuido(der)) {
          filasCrud.push({ tipo: 'par', izq, der });
        }
      } else {
        const txt = limpiarPrivacidad(el.innerText || el.textContent);
        if (!esRuido(txt)) {
          filasCrud.push({ tipo: 'texto', texto: txt });
        }
      }
    }

    // Combina filas consecutivas donde una es etiqueta y la siguiente es un monto S/...
    const filasLimpias = [];
    for (let i = 0; i < filasCrud.length; i++) {
      const actual = filasCrud[i];
      if (actual.tipo === 'par') {
        filasLimpias.push(actual);
        continue;
      }

      const siguiente = filasCrud[i + 1];
      if (
        siguiente &&
        siguiente.tipo === 'texto' &&
        esMonto(siguiente.texto) &&
        !esMonto(actual.texto) &&
        !/resumen de ahorros/i.test(actual.texto)
      ) {
        filasLimpias.push({ tipo: 'par', izq: actual.texto, der: siguiente.texto });
        i++;
        continue;
      }

      // Si un texto trae "Etiqueta S/ 18.90" pegado en una sola línea
      const matchPegado = actual.texto.match(
        /^(.*?)\s+(-?\s*S\/\s*\d+(?:\.\d{1,2})?(?:\s*[×x*]\s*\d+(?:\s*=\s*S\/\s*\d+(?:\.\d{1,2})?)?)?)$/i
      );
      if (matchPegado && matchPegado[1].trim() && !/sorteo|cupones|boletas/i.test(matchPegado[1])) {
        filasLimpias.push({ tipo: 'par', izq: matchPegado[1].trim(), der: matchPegado[2].trim() });
      } else {
        filasLimpias.push(actual);
      }
    }

    const scale = 2;
    const width = 460;
    const outerPad = 14;
    const cardPad = 18;
    const innerX = outerPad + cardPad;
    const innerW = width - (outerPad + cardPad) * 2;

    const medida = document.createElement('canvas');
    const mCtx = medida.getContext('2d');

    const drawOps = [];
    let y = outerPad + 24;

    drawOps.push({ tipo: 'tituloSeccion', texto: 'SERVICIOS Y COMBOS SELECCIONADOS', y });
    y += 22;

    let tarjetaActiva = null;
    let seccionAhorros = false;

    const abrirTarjeta = (inicioY, conBordeDorado = false) => {
      if (tarjetaActiva) cerrarTarjeta(inicioY - 8);
      tarjetaActiva = {
        x: outerPad,
        y: inicioY,
        w: width - outerPad * 2,
        h: 40,
        dorado: conBordeDorado
      };
      drawOps.push({ tipo: 'tarjeta', ref: tarjetaActiva });
    };

    const cerrarTarjeta = (finY) => {
      if (!tarjetaActiva) return;
      tarjetaActiva.h = Math.max(36, finY - tarjetaActiva.y);
      tarjetaActiva = null;
    };

    for (const f of filasLimpias) {
      if (f.tipo === 'par' && /^total a pagar$/i.test(f.izq)) {
        cerrarTarjeta(y - 6);
        y += 12;
        drawOps.push({ tipo: 'lineaDorada', x1: outerPad, x2: width - outerPad, y });
        y += 22;
        drawOps.push({ tipo: 'total', izq: 'TOTAL A PAGAR', der: f.der, y });
        y += 30;
        seccionAhorros = false;
        continue;
      }

      if (f.tipo === 'texto' && /^total a pagar$/i.test(f.texto)) {
        cerrarTarjeta(y - 6);
        y += 12;
        drawOps.push({ tipo: 'lineaDorada', x1: outerPad, x2: width - outerPad, y });
        y += 22;
        drawOps.push({ tipo: 'total', izq: 'TOTAL A PAGAR', der: '', y });
        y += 28;
        seccionAhorros = false;
        continue;
      }

      if (f.tipo === 'texto' && /resumen de ahorros/i.test(f.texto)) {
        cerrarTarjeta(y - 6);
        y += 10;
        abrirTarjeta(y - 12, false);
        seccionAhorros = true;
        drawOps.push({ tipo: 'subtituloAhorro', texto: '💰 RESUMEN DE AHORROS', y });
        y += 26;
        continue;
      }

      if (f.tipo === 'texto' && /guardar tus boletas es importante|por compras de m[aá]s de s\/\s*50/i.test(f.texto)) {
        cerrarTarjeta(y - 6);
        y += 10;
        abrirTarjeta(y - 12, false);
        const esSub = /por compras de m[aá]s de s\/\s*50/i.test(f.texto);
        mCtx.font = esSub ? '13px sans-serif' : 'bold 14px sans-serif';
        const lineas = envolver(mCtx, f.texto, innerW - 12);
        drawOps.push({ tipo: 'nota', lineas, esSub, y });
        y += lineas.length * (esSub ? 18 : 20) + 12;
        cerrarTarjeta(y - 4);
        y += 10;
        continue;
      }

      if (!tarjetaActiva) {
        abrirTarjeta(y - 12, false);
      }

      if (f.tipo === 'par') {
        const esSub = /precio base|al multiplicar|descuento|subtotal|ahorro/i.test(f.izq);
        const esTotalAhorro = /ahorro total/i.test(f.izq);
        mCtx.font = esSub && !esTotalAhorro ? 'bold 12px sans-serif' : 'bold 16px sans-serif';
        const izqLineas = envolver(mCtx, f.izq, innerW * 0.62);
        drawOps.push({
          tipo: 'par',
          izqLineas,
          der: f.der,
          esSub: esSub && !esTotalAhorro,
          esTotalAhorro,
          colorDer: colorMonto(f.izq, f.der),
          y
        });
        y += izqLineas.length * (esSub && !esTotalAhorro ? 20 : 23) + 6;
      } else {
        const esTituloServicio = !seccionAhorros && f.texto.length <= 36 && !/cuenta individual|sin miembros/i.test(f.texto);
        mCtx.font = esTituloServicio ? 'bold 16px sans-serif' : '13px sans-serif';
        const lineas = envolver(mCtx, f.texto, innerW - 12);
        drawOps.push({
          tipo: 'texto',
          lineas,
          esTituloServicio,
          y
        });
        y += lineas.length * (esTituloServicio ? 22 : 18) + 4;
      }
    }

    if (tarjetaActiva) {
      cerrarTarjeta(y + 4);
    }

    const totalHeight = Math.max(360, y + outerPad + 16);
    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = totalHeight * scale;

    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);

    ctx.fillStyle = '#0B1120';
    ctx.fillRect(0, 0, width, totalHeight);

    for (const op of drawOps) {
      if (op.tipo === 'tarjeta') {
        const t = op.ref;
        ctx.fillStyle = '#111827';
        ctx.strokeStyle = t.dorado ? '#F2C94C' : '#1E293B';
        ctx.lineWidth = t.dorado ? 2 : 1.5;
        ctx.fillRect(t.x, t.y, t.w, t.h);
        ctx.strokeRect(t.x, t.y, t.w, t.h);
      } else if (op.tipo === 'lineaDorada') {
        ctx.strokeStyle = '#F2C94C';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(op.x1, op.y);
        ctx.lineTo(op.x2, op.y);
        ctx.stroke();
      }
    }

    for (const op of drawOps) {
      ctx.textAlign = 'left';
      if (op.tipo === 'tituloSeccion') {
        ctx.fillStyle = '#94A3B8';
        ctx.font = 'bold 12px sans-serif';
        ctx.fillText(op.texto, outerPad, op.y);
      } else if (op.tipo === 'subtituloAhorro') {
        ctx.fillStyle = '#F2C94C';
        ctx.font = 'bold 13px sans-serif';
        ctx.fillText(op.texto, innerX, op.y);
      } else if (op.tipo === 'par') {
        ctx.fillStyle = op.esSub ? '#94A3B8' : '#F8FAFC';
        ctx.font = op.esSub ? 'bold 12px sans-serif' : 'bold 16px sans-serif';
        let yy = op.y;
        for (const l of op.izqLineas) {
          ctx.fillText(l, innerX, yy);
          yy += op.esSub ? 20 : 23;
        }
        if (op.der) {
          ctx.textAlign = 'right';
          ctx.fillStyle = op.colorDer;
          ctx.font = op.esSub ? 'bold 13px sans-serif' : 'bold 16px sans-serif';
          ctx.fillText(op.der, width - innerX, op.y);
        }
      } else if (op.tipo === 'texto') {
        ctx.fillStyle = op.esTituloServicio ? '#F8FAFC' : '#94A3B8';
        ctx.font = op.esTituloServicio ? 'bold 16px sans-serif' : '13px sans-serif';
        let yy = op.y;
        for (const l of op.lineas) {
          ctx.fillText(l, innerX, yy);
          yy += op.esTituloServicio ? 22 : 18;
        }
      } else if (op.tipo === 'total') {
        ctx.fillStyle = '#F2C94C';
        ctx.font = 'bold 18px sans-serif';
        ctx.fillText(op.izq, outerPad + 4, op.y);
        if (op.der) {
          ctx.textAlign = 'right';
          ctx.fillStyle = '#F2C94C';
          ctx.font = 'bold 19px sans-serif';
          ctx.fillText(op.der, width - outerPad - 4, op.y);
        }
      } else if (op.tipo === 'nota') {
        ctx.fillStyle = op.esSub ? '#94A3B8' : '#F8FAFC';
        ctx.font = op.esSub ? '13px sans-serif' : 'bold 14px sans-serif';
        let yy = op.y;
        for (const l of op.lineas) {
          ctx.fillText(l, innerX, yy);
          yy += op.esSub ? 18 : 20;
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
