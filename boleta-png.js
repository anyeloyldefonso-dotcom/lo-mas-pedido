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

  const clon = boletaEl.cloneNode(true);
  clon.id = 'clon-boleta-png';
  const anchoReal = boletaEl.clientWidth || 420;
  clon.style.position = 'fixed';
  clon.style.top = '0';
  clon.style.left = '0';
  clon.style.zIndex = '-1';
  clon.style.opacity = '1';
  clon.style.width = anchoReal + 'px';
  clon.style.height = 'auto';
  clon.style.maxHeight = 'none';
  clon.style.overflow = 'visible';
  clon.style.background = '#0F172A';
  document.body.appendChild(clon);

  const clonBody = clon.querySelector('.boleta-body');
  if (clonBody) {
    clonBody.style.overflow = 'visible';
    clonBody.style.height = 'auto';
    clonBody.style.maxHeight = 'none';
  }

  void clon.offsetHeight;
  const altoReal = clon.scrollHeight;
  clon.style.height = altoReal + 'px';

  requestAnimationFrame(() => {
    html2canvas(clon, {
      width: anchoReal,
      height: clon.scrollHeight,
      windowWidth: anchoReal,
      windowHeight: clon.scrollHeight,
      scale: 2,
      backgroundColor: '#0F172A',
      useCORS: true,
      scrollX: 0,
      scrollY: 0,
      logging: false,
      allowTaint: false
    }).then(canvas => {
      if (!canvas || canvas.width <= 0 || canvas.height <= 0) {
        throw new Error('Canvas vacío');
      }
      if (clon.parentNode) document.body.removeChild(clon);

      const link = document.createElement('a');
      link.download = `boleta-lo-mas-pedido-${document.getElementById('boleta-id').textContent.replace('#', '')}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      btn.textContent = textoOriginal;
      btn.disabled = false;
      this.mostrarToast('Boleta descargada como PNG', 'success');
    }).catch(() => {
      if (clon.parentNode) document.body.removeChild(clon);
      this.descargarPNGFallback(boletaEl);
    }).finally(() => {
      btn.textContent = textoOriginal;
      btn.disabled = false;
    });
  });
};

app.descargarPNGFallback = function (boletaEl = null) {
  if (!boletaEl) boletaEl = document.getElementById('boleta');
  if (!boletaEl) {
    this.mostrarToast('Error: no se encontró la boleta', 'error');
    return;
  }

  const clon = boletaEl.cloneNode(true);
  clon.style.position = 'fixed';
  clon.style.top = '0';
  clon.style.left = '-9999px';
  clon.style.visibility = 'hidden';
  clon.style.width = '400px';
  clon.style.overflow = 'visible';
  clon.style.height = 'auto';
  clon.style.maxHeight = 'none';
  document.body.appendChild(clon);

  void clon.offsetHeight;
  const w = 400;
  const h = Math.max(clon.scrollHeight || 900, 400);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 18px Inter, sans-serif';
  ctx.fillText('LO MAS PEDIDO', 20, 40);

  ctx.font = '14px Inter, sans-serif';
  ctx.fillStyle = '#94A3B8';
  ctx.fillText('Boleta de Pedido - Streamings en Soles', 20, 70);
  ctx.fillText('ID: ' + document.getElementById('boleta-id').textContent, 20, 95);
  ctx.fillText('Fecha: ' + document.getElementById('boleta-fecha').textContent, 20, 120);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 16px Inter, sans-serif';
  ctx.fillText('Servicios y combos:', 20, 150);

  let y = 180;
  this.state.cart.forEach(s => {
    const calc = calcularItem(s.anterior, s.meses, s.tipo);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '13px Inter, sans-serif';
    ctx.fillText(s.nombre + ' (' + calc.meses + ' mes' + (calc.meses > 1 ? 'es' : '') + ')', 20, y);
    ctx.fillStyle = '#F2C94C';
    ctx.fillText(moneda(calc.totalFinalItem), 300, y);
    y += 30;
  });

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 16px Inter, sans-serif';
  ctx.fillText('TOTAL A PAGAR: ' + moneda(totalBrutoMultiplicado - ahorroGeneral), 20, y + 30);

  canvas.toBlob(blob => {
    if (clon.parentNode) document.body.removeChild(clon);
    const link = document.createElement('a');
    link.download = 'boleta-lo-mas-pedido-' + document.getElementById('boleta-id').textContent.replace('#', '') + '.png';
    link.href = URL.createObjectURL(blob);
    link.click();
    const btn = document.getElementById('btn-png-boleta');
    btn.textContent = 'Descargar PNG';
    btn.disabled = false;
    this.mostrarToast('Boleta descargada como PNG', 'success');
  }, 'image/png');
};