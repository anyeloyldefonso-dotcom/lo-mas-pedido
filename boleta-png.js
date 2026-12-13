app.descargarPNG = function () {
  const boletaEl = document.getElementById('boleta');
  if (!boletaEl) {
    this.mostrarToast('Error: no se encontró la boleta', 'error');
    return;
  }

  const btn = document.getElementById('btn-png-boleta');
  const textoOriginal = btn.textContent;
  btn.textContent = 'Descargando...';
  btn.disabled = true;

  // Calcular totales y datos desde el estado actual
  let totalBrutoMultiplicado = 0;
  let ahorroGeneral = 0;
  let ahorroTotalApertura = 0;
  let ahorroTotalMeses = 0;
  let ahorroTotalCombo = 0;

  const itemsData = [];
  this.state.cart.forEach(s => {
    const calc = calcularItem(s.anterior, s.meses, s.tipo);
    totalBrutoMultiplicado += calc.subtotalMultiplicado;
    ahorroGeneral += calc.ahorroTotal;
    ahorroTotalApertura += calc.descApertura;
    ahorroTotalMeses += calc.descPorMeses;

    let ahorroCombo = 0;
    if (s.tipo === 'combo') {
      const sumaSueltas = SERVICIOS.filter(sv => s.componentes.split(' + ').includes(sv.nombre))
        .reduce((acc, sv) => acc + Number(sv.anterior), 0);
      ahorroCombo = Math.max(0, Number((sumaSueltas - s.actual).toFixed(2)));
      ahorroTotalCombo = Number((ahorroTotalCombo + ahorroCombo).toFixed(2));
    }

    itemsData.push({
      nombre: s.nombre,
      componentes: s.componentes || null,
      meses: calc.meses,
      precioAnterior: s.anterior,
      precioActual: s.actual,
      subtotalMultiplicado: calc.subtotalMultiplicado,
      descApertura: calc.descApertura,
      descPorMeses: calc.descPorMeses,
      totalFinal: calc.totalFinalItem,
      ahorroCombo: ahorroCombo,
      tipo: s.tipo
    });
  });

  const totalPagarGeneral = Number(Math.max(0, totalBrutoMultiplicado - ahorroGeneral).toFixed(2));

  // Dimensiones del lienzo
  const w = 400;
  const itemHeight = 110;
  const h = 200 + this.state.cart.length * itemHeight + 240;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Fondo oscuro
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, w, h);

  // Encabezado
  ctx.fillStyle = '#F2C94C';
  ctx.font = 'bold 18px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SERVICIOS Y COMBOS SELECCIONADOS', w / 2, 40);

  // Línea divisoria dorada
  ctx.strokeStyle = '#F2C94C';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(20, 55);
  ctx.lineTo(w - 20, 55);
  ctx.stroke();

  let y = 75;

  // Dibujar cada servicio o combo
  this.state.cart.forEach(s => {
    const calc = calcularItem(s.anterior, s.meses, s.tipo);

    // Fondo de la tarjeta
    ctx.fillStyle = '#111827';
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(20, y, w - 40, 100, 8);
    ctx.fill();
    ctx.stroke();

    // Nombre del servicio
    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 14px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(s.nombre, 30, y + 22);

    // Meses
    ctx.fillStyle = '#94A3B8';
    ctx.font = '12px Inter, sans-serif';
    ctx.fillText(calc.meses + ' mes' + (calc.meses > 1 ? 'es' : ''), 30, y + 40);

    // Monto a la derecha
    ctx.fillStyle = '#F2C94C';
    ctx.textAlign = 'right';
    ctx.fillText(moneda(calc.totalFinalItem), w - 30, y + 22);

    // Desglose de precios
    ctx.fillStyle = '#EF4444';
    ctx.font = '12px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('PRECIO BASE: ' + moneda(s.anterior), 30, y + 55);

    ctx.fillStyle = '#94A3B8';
    ctx.fillText('AL MULTIPLICAR: ' + moneda(s.anterior) + ' × ' + calc.meses + ' = ' + moneda(calc.subtotalMultiplicado), 30, y + 70);

    ctx.fillStyle = '#22C55E';
    ctx.fillText('DESCUENTO APERTURA: -' + moneda(calc.descApertura), 30, y + 85);

    if (calc.meses > 1) {
      ctx.fillStyle = '#22C55E';
      ctx.fillText('DESCUENTO POR MESES: -' + moneda(calc.descPorMeses), 170, y + 85);
    }

    if (s.tipo === 'combo' && s.componentes) {
      const sumaSueltas = SERVICIOS.filter(sv => s.componentes.split(' + ').includes(sv.nombre))
        .reduce((acc, sv) => acc + Number(sv.anterior), 0);
      const ahorroC = Math.max(0, Number((sumaSueltas - s.actual).toFixed(2)));
      ctx.fillStyle = '#22C55E';
      ctx.fillText('AHORRO COMBO: -' + moneda(ahorroC), 30, y + 100);
    }

    // Subtotal
    ctx.fillStyle = '#F2C94C';
    ctx.font = 'bold 14px Inter, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('SUBTOTAL: ' + moneda(calc.totalFinalItem), w - 30, y + 85);

    y += 105;
  });

  // Separador dorado
  ctx.strokeStyle = '#F2C94C';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(20, y);
  ctx.lineTo(w - 20, y);
  ctx.stroke();
  y += 25;

  // TOTAL A PAGAR
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 18px Inter, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TOTAL A PAGAR:', 20, y + 25);
  ctx.fillStyle = '#F2C94C';
  ctx.textAlign = 'right';
  ctx.fillText(moneda(totalPagarGeneral), w - 30, y + 25);
  y += 60;

  // Caja de ahorros
  ctx.fillStyle = 'rgba(242,201,76,0.08)';
  ctx.strokeStyle = '#F2C94C';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(20, y, w - 40, 70, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F2C94C';
  ctx.font = 'bold 14px Inter, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('💰 RESUMEN DE AHORROS', 30, y + 22);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '13px Inter, sans-serif';
  ctx.fillText('AHORRO TOTAL: ' + moneda(ahorroGeneral), 30, y + 45);

  y += 60;

  // Tarjeta de sorteo
  ctx.fillStyle = 'rgba(242,201,76,0.08)';
  ctx.strokeStyle = '#F2C94C';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(20, y, w - 40, 40, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F2C94C';
  ctx.font = 'bold 13px Inter, sans-serif';
  ctx.fillText('⚠️ por compras de más de S/ 50.00', 30, y + 22);

  // Descargar PNG
  canvas.toBlob(blob => {
    const link = document.createElement('a');
    link.download = 'boleta-lo-mas-pedido-' + document.getElementById('boleta-id').textContent.replace('#', '') + '.png';
    link.href = URL.createObjectURL(blob);
    link.click();
    btn.textContent = textoOriginal;
    btn.disabled = false;
    this.mostrarToast('Boleta descargada como PNG', 'success');
  }, 'image/png');
};
