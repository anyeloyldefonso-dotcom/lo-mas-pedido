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

  const extraerLineas = (contenedor) => {
    if (!contenedor) return [];
    const filas = Array.from(contenedor.querySelectorAll('tr, .fila, .item, .detalle-fila, .resumen-fila, li, p'));
    const resultado = [];

    filas.forEach((el) => {
      if (el.closest('button')) return;
      const texto = limpiarTexto(el.innerText || el.textContent);
      if (!texto || texto.length > 180) return;
      if (!resultado.includes(texto)) {
        resultado.push(texto);
      }
    });

    if (resultado.length === 0) {
      const crudo = (contenedor.innerText || '')
        .split('\n')
        .map((l) => limpiarTexto(l))
        .filter(Boolean);
      return crudo.slice(0, 28);
    }

    return resultado.slice(0, 28);
  };

  const envolverTexto = (ctx, texto, maxAncho) => {
    const palabras = texto.split(' ');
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
    return lineas;
  };

  try {
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'DESCARGANDO...';
    }

    // Clon oculto fuera de pantalla para leer textos completos sin alterar la vista visible
    clon = boletaEl.cloneNode(true);
    clon.style.position = 'fixed';
    clon.style.top = '0';
    clon.style.left = '-99999px';
    clon.style.opacity = '0';
    clon.style.pointerEvents = 'none';
    document.body.appendChild(clon);

    const todoElTexto = limpiarTexto(clon.innerText || boletaEl.innerText || '');
    const matchOrden = todoElTexto.match(/#?ORD-\d+/i);
    const codigoOrden = matchOrden ? matchOrden[0].replace(/^#/, '#').toUpperCase() : 'BOLETA';

    const lineasBoleta = extraerLineas(clon);
    const lineasFiltradas = lineasBoleta.filter(
      (linea) =>
        !/^boleta de pedido$/i.test(linea) &&
        !/^descargar\s*png$/i.test(linea) &&
        !/^descargando\.\.\.$/i.test(linea) &&
        !/^enviar boleta por whatsapp$/i.test(linea)
    );

    const scale = 2;
    const width = 540;
    const paddingX = 28;
    const contentWidth = width - paddingX * 2;

    // Medimos alto dinámico según la cantidad de líneas
    const tempCanvas = document.createElement('canvas');
    const tempCtx = tempCanvas.getContext('2d');
    tempCtx.font = '15px sans-serif';

    let altoContenido = 155;
    const bloques = [];

    for (const linea of lineasFiltradas) {
      const envueltas = envolverTexto(tempCtx, linea, contentWidth - 20);
      const esDestacada = /total a pagar|ahorro total|subtotal|descuento|sorteo|s\/\s*\d/i.test(linea);
      const altoLinea = esDestacada ? 23 : 20;
      bloques.push({
        lineas: envueltas,
        destacada: esDestacada,
        alto: envueltas.length * altoLinea + 8
      });
      altoContenido += envueltas.length * altoLinea + 8;
    }

    const height = Math.max(520, altoContenido + 90);
    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = height * scale;

    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);

    // Fondo oscuro principal
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, width, height);

    // Tarjeta interior con borde dorado
    const cardX = 16;
    const cardY = 16;
    const cardW = width - 32;
    const cardH = height - 32;

    ctx.fillStyle = '#111827';
    ctx.strokeStyle = '#F2C94C';
    ctx.lineWidth = 2;
    ctx.fillRect(cardX, cardY, cardW, cardH);
    ctx.strokeRect(cardX, cardY, cardW, cardH);

    // Encabezado
    ctx.fillStyle = '#F2C94C';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('LO MÁS PEDIDO', paddingX, 56);

    ctx.fillStyle = '#94A3B8';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('BOLETA DE PEDIDO • PRECIOS EN SOLES (S/)', paddingX, 78);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(codigoOrden, paddingX, 102);

    // Línea divisoria dorada
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(paddingX, 118);
    ctx.lineTo(width - paddingX, 118);
    ctx.stroke();

    // Detalle de la boleta
    let y = 144;
    for (const bloque of bloques) {
      if (bloque.destacada) {
        ctx.fillStyle = '#161E30';
        ctx.fillRect(paddingX - 4, y - 15, contentWidth + 8, bloque.alto);
      }

      ctx.fillStyle = bloque.destacada ? '#F2C94C' : '#F8FAFC';
      ctx.font = bloque.destacada ? 'bold 14px sans-serif' : '14px sans-serif';

      for (const sublinea of bloque.lineas) {
        ctx.fillText(sublinea, paddingX, y);
        y += bloque.destacada ? 22 : 20;
      }
      y += 4;
    }

    // Pie de boleta
    const pieY = height - 36;
    ctx.fillStyle = '#94A3B8';
    ctx.font = '12px sans-serif';
    ctx.fillText('WhatsApp: +51 948 280 547 • Lo Más Pedido', paddingX, pieY);

    const enlace = document.createElement('a');
    const nombreArchivo = `${codigoOrden.toLowerCase().replace(/[^a-z0-9-]+/g, '-')}-lo-mas-pedido.png`;
    enlace.download = nombreArchivo;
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
