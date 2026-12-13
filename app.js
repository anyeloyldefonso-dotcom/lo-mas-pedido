const NUMERO_WHATSAPP = "51948280547";
const LS_PROFILE = 'stream_profile_final_v9';
const LS_ORDERS = 'stream_orders_final_v9';
const LS_COUNTER = 'stream_counter_final_v9';
const LS_EMAILS = 'stream_emails_final_v9';

const SERVICIOS = [
  { id: 'netflix', nombre: 'Netflix', anterior: 23.90, actual: 18.90, detalle: 'Cuenta individual • Sin miembros extra', opcional: false, tipo: 'servicio', clase: 'netflix' },
  { id: 'prime', nombre: 'Prime Video', anterior: 25.90, actual: 20.90, detalle: 'Cuenta individual • Sin miembros extra', opcional: false, tipo: 'servicio', clase: 'prime' },
  { id: 'disney', nombre: 'Disney Plus', anterior: 44.90, actual: 39.90, detalle: 'Cuenta individual • Sin miembros extra', opcional: false, tipo: 'servicio', clase: 'disney' },
  { id: 'youtube', nombre: 'YouTube Premium', anterior: 15.90, actual: 10.90, detalle: 'Cuenta individual • Sin miembros extra', opcional: false, tipo: 'servicio', clase: 'youtube' },
  { id: 'crunchyroll', nombre: 'Crunchyroll', anterior: 18.90, actual: 13.90, detalle: 'Cuenta individual • Sin miembros extra', opcional: true, tipo: 'servicio', clase: 'crunchyroll' }
];

const COMBOS = [
  { id: 'combo-duo', nombre: 'Combo Dúo Clásico', componentes: 'Netflix + YouTube Premium', anterior: 36.90, actual: 31.90, detalle: 'Cuentas individuales • Sin miembros extra', opcional: false, tipo: 'combo', clase: 'combo-duo' },
  { id: 'combo-cine', nombre: 'Combo Cine & Series', componentes: 'Netflix + Prime Video', anterior: 45.90, actual: 40.90, detalle: 'Cuentas individuales • Sin miembros extra', opcional: false, tipo: 'combo', clase: 'combo-cine' },
  { id: 'combo-anime', nombre: 'Combo Anime & Video', componentes: 'Crunchyroll + YouTube Premium', anterior: 31.90, actual: 26.90, detalle: 'Cuentas individuales • Sin miembros extra', opcional: false, tipo: 'combo', clase: 'combo-anime' },
  { id: 'combo-familiar', nombre: 'Combo Familiar Completo', componentes: 'Netflix + Disney Plus + Prime Video', anterior: 86.90, actual: 81.90, detalle: 'Cuentas individuales • Sin miembros extra', opcional: false, tipo: 'combo', clase: 'combo-familiar' },
  { id: 'combo-full', nombre: 'Combo Full Lo Más Pedido', componentes: 'Netflix + Prime Video + Disney Plus + YouTube Premium + Crunchyroll', anterior: 114.90, actual: 109.90, detalle: 'Cuentas individuales • Sin miembros extra', opcional: false, tipo: 'combo', clase: 'combo-full' }
];

const MESES = [1, 2, 3, 6, 12];

const AVATARES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const COLORES = [
  'linear-gradient(135deg, #C81E1E, #1D4ED8)',
  'linear-gradient(135deg, #1D4ED8, #F2C94C)',
  'linear-gradient(135deg, #F2C94C, #C81E1E)',
  'linear-gradient(135deg, #7C3AED, #2563EB)',
  'linear-gradient(135deg, #059669, #0891B2)',
  'linear-gradient(135deg, #DB2777, #F59E0B)'
];

function moneda(n) {
  const v = Number(n) || 0;
  return 'S/ ' + v.toFixed(2);
}

function calcularItem(precioAnterior, meses, tipo) {
  const precioBase = Number(precioAnterior) || 0;
  const mesesNum = Math.max(1, parseInt(meses, 10) || 1);
  const subtotalMultiplicado = Number((precioBase * mesesNum).toFixed(2));

  let descApertura = 0;
  if (tipo === 'servicio') descApertura = 5.00;
  else descApertura = 2.00;

  let descPorMeses = 0;
  if (mesesNum > 1) {
    descPorMeses = Number((2.00 * mesesNum).toFixed(2));
  }

  const ahorroTotal = Number((descApertura + descPorMeses).toFixed(2));
  const totalFinalItem = Number(Math.max(0, subtotalMultiplicado - ahorroTotal).toFixed(2));
  const esValido = totalFinalItem <= subtotalMultiplicado || ahorroTotal === 0;

  return {
    precioBase: precioBase,
    meses: mesesNum,
    subtotalMultiplicado: subtotalMultiplicado,
    descApertura: descApertura,
    descPorMeses: descPorMeses,
    ahorroTotal: ahorroTotal,
    totalFinalItem: totalFinalItem,
    esValido: esValido
  };
}

const app = {
  state: {
    perfil: { nombre: '', correo: '', clienteId: '', avatar: 'A', colorIdx: 0 },
    orders: [],
    counter: 0,
    cart: [],
    filtro: 'todos',
    catalogo: 'servicios',
    emails: [],
    boletaOpen: false,
    profileOpen: false,
    sugerenciasOpen: false
  },

  init() {
    const p = localStorage.getItem(LS_PROFILE);
    if (p) this.state.perfil = JSON.parse(p);
    const o = localStorage.getItem(LS_ORDERS);
    if (o) this.state.orders = JSON.parse(o);
    const c = localStorage.getItem(LS_COUNTER);
    if (c) this.state.counter = parseInt(c, 10);
    const e = localStorage.getItem(LS_EMAILS);
    if (e) this.state.emails = JSON.parse(e);

    if (!this.state.perfil.clienteId) {
      this.state.perfil.clienteId = '#USR-' + String(1000 + Math.floor(Math.random() * 9000));
      this.state.perfil.avatar = AVATARES[Math.floor(Math.random() * AVATARES.length)];
      this.state.perfil.colorIdx = Math.floor(Math.random() * COLORES.length);
    }

    this.bindSearch();
    this.render();
  },

  bindSearch() {
    document.getElementById('inp-search').addEventListener('input', () => this.renderCatalog());
  },

  render() {
    this.renderCatalog();
    this.updatePayBar();
    this.updateBottomProfile();
  },

  updatePayBar() {
    const bar = document.getElementById('pay-bar');
    const totalEl = document.getElementById('pay-total');
    let total = 0;
    this.state.cart.forEach(i => {
      const calc = calcularItem(i.anterior, i.meses, i.tipo);
      total += calc.totalFinalItem;
    });
    totalEl.textContent = moneda(total);
    if (this.state.cart.length > 0) {
      bar.classList.add('visible');
    } else {
      bar.classList.remove('visible');
      if (this.state.boletaOpen) this.cerrarBoleta();
    }
  },

  updateBottomProfile() {
    const p = this.state.perfil;
    document.getElementById('bottom-avatar').textContent = p.avatar || 'A';
    document.getElementById('bottom-avatar').style.background = COLORES[p.colorIdx || 0];
    document.getElementById('bottom-name').textContent = p.nombre || 'Invitado';
    document.getElementById('bottom-id').textContent = p.clienteId || '#USR-0000';
  },

  setCatalogo(tipo) {
    this.state.catalogo = tipo;
    document.getElementById('tab-servicios').classList.toggle('active', tipo === 'servicios');
    document.getElementById('tab-combos').classList.toggle('active', tipo === 'combos');
    this.renderCatalog();
    this.actualizarPromoWelcome();
  },

  actualizarPromoWelcome() {
    const esCombos = this.state.catalogo === 'combos';
    const m1 = document.getElementById('promo-monto1');
    const m2 = document.getElementById('promo-monto2');
    const m3 = document.getElementById('promo-monto3');
    const m4 = document.getElementById('promo-monto4');
    if (esCombos) {
      m1.textContent = 'S/ 2.00';
      m3.textContent = 'S/ 2.00';
    } else {
      m1.textContent = 'S/ 5.00';
      m3.textContent = 'S/ 5.00';
    }
    m2.textContent = 'S/ 10.00';
    m4.textContent = 'S/ 10.00';
  },

  filtrar() {
    this.renderCatalog();
  },

  renderCatalog() {
    const grid = document.getElementById('catalog');
    const filtersBox = document.getElementById('filters');
    grid.innerHTML = '';
    filtersBox.innerHTML = '';

    const items = this.state.catalogo === 'servicios' ? SERVICIOS : COMBOS;

    const filtros = [
      { clave: 'todos', texto: 'Todos' },
      { clave: 'opcional', texto: 'Opcional' }
    ];

    filtros.forEach(f => {
      const btn = document.createElement('button');
      btn.className = 'filter-btn ' + (this.state.filtro === f.clave ? 'active' : '');
      btn.textContent = f.texto;
      btn.onclick = () => { this.state.filtro = f.clave; this.renderCatalog(); };
      filtersBox.appendChild(btn);
    });

    const q = document.getElementById('inp-search').value.toLowerCase();
    const filtrados = items.filter(s => {
      const texto = (s.nombre + ' ' + (s.componentes || '') + ' ' + s.detalle).toLowerCase();
      if (!texto.includes(q)) return false;
      if (this.state.filtro === 'opcional') return s.opcional;
      return true;
    });

    filtrados.forEach(serv => {
      const existe = this.state.cart.find(c => c.id === serv.id);
      const mesesSel = existe ? (Number(existe.meses) || 1) : 1;
      const precioActualLine = moneda(serv.actual);

      const card = document.createElement('div');
      card.className = 'card ' + serv.clase + ' ' + (existe ? 'selected' : '') + (serv.tipo === 'combo' ? ' combo' : '');

      const chk = document.createElement('input');
      chk.type = 'checkbox';
      chk.className = 'card-check';
      chk.checked = !!existe;
      chk.onchange = () => this.toggleServicio(serv);
      chk.onclick = (e) => e.stopPropagation();
      chk.onmousedown = (e) => e.stopPropagation();

      const bgWrap = document.createElement('div');
      bgWrap.className = 'card-bg-wrap';

      const nombre = document.createElement('div');
      nombre.className = 'card-name';
      const span = document.createElement('span');
      span.textContent = serv.nombre;
      if (serv.opcional) {
        const tag = document.createElement('span');
        tag.className = 'tag-optional';
        tag.textContent = 'Opcional';
        nombre.appendChild(span);
        nombre.appendChild(tag);
      } else {
        nombre.appendChild(span);
      }

      if (serv.componentes) {
        const comp = document.createElement('div');
        comp.className = 'card-components';
        const apps = serv.componentes.split(' + ');
        apps.forEach(appName => {
          const chip = document.createElement('span');
          chip.className = 'combo-app';
          chip.textContent = appName;
          comp.appendChild(chip);
        });
        card.appendChild(bgWrap);
        card.appendChild(chk);
        card.appendChild(nombre);
        card.appendChild(comp);
      } else {
        const detalle = document.createElement('div');
        detalle.className = 'card-detail';
        detalle.textContent = serv.detalle;
        card.appendChild(bgWrap);
        card.appendChild(chk);
        card.appendChild(nombre);
        card.appendChild(detalle);
      }

      const sel = document.createElement('select');
      sel.className = 'plan-select';
      MESES.forEach(m => {
        const op = document.createElement('option');
        op.value = m;
        op.textContent = m + ' mes' + (m > 1 ? 'es' : '');
        sel.appendChild(op);
      });
      sel.value = mesesSel;
      sel.onchange = (e) => this.cambiarMeses(serv.id, parseInt(e.target.value, 10));
      sel.onclick = (e) => e.stopPropagation();
      sel.onmousedown = (e) => e.stopPropagation();

      const pb = document.createElement('div');
      pb.className = 'price-block';
      pb.innerHTML = `
        <div class="price-line old"><span>${moneda(serv.anterior)}</span></div>
        <div class="price-line new">${precioActualLine}</div>
      `;

      card.appendChild(sel);
      card.appendChild(pb);

      grid.appendChild(card);
    });
  },

  toggleServicio(serv) {
    const idx = this.state.cart.findIndex(c => c.id === serv.id);
    if (idx !== -1) {
      this.state.cart.splice(idx, 1);
    } else {
      this.state.cart.push({
        id: serv.id,
        nombre: serv.nombre,
        tipo: serv.tipo,
        componentes: serv.componentes || null,
        anterior: serv.anterior,
        actual: serv.actual,
        meses: 1,
        detalle: serv.detalle,
        opcional: serv.opcional,
        clase: serv.clase
      });
      this.mostrarGlobo();
    }
    this.render();
  },

  cambiarMeses(idServ, meses) {
    const item = this.state.cart.find(c => c.id === idServ);
    if (!item) return;
    item.meses = Number(meses) || 1;
    this.updatePayBar();
    if (this.state.boletaOpen) this.abrirBoleta();
  },

  toggleProfilePanel() {
    this.state.profileOpen = !this.state.profileOpen;
    const panel = document.getElementById('profile-panel');
    if (this.state.profileOpen) {
      panel.classList.add('open');
      document.getElementById('inp-profile-nombre').value = this.state.perfil.nombre;
      document.getElementById('inp-profile-correo').value = this.state.perfil.correo;
      document.getElementById('profile-cliente-id').textContent = this.state.perfil.clienteId;
      this.renderProfileOrders();
    } else {
      panel.classList.remove('open');
    }
  },

  guardarPerfil() {
    this.state.perfil.nombre = document.getElementById('inp-profile-nombre').value.trim();
    this.state.perfil.correo = document.getElementById('inp-profile-correo').value.trim();
    if (this.state.perfil.correo && !this.state.emails.includes(this.state.perfil.correo)) {
      this.state.emails.push(this.state.perfil.correo);
      localStorage.setItem(LS_EMAILS, JSON.stringify(this.state.emails));
    }
    localStorage.setItem(LS_PROFILE, JSON.stringify(this.state.perfil));
    this.updateBottomProfile();
    this.toggleProfilePanel();
    this.mostrarToast('Perfil guardado', 'success');
  },

  copiarID() {
    const id = this.state.perfil.clienteId;
    navigator.clipboard.writeText(id).then(() => this.mostrarToast('ID copiado: ' + id, 'success'));
  },

  renderProfileOrders() {
    const lista = document.getElementById('profile-orders');
    lista.innerHTML = '';
    if (this.state.orders.length === 0) {
      lista.innerHTML = '<div class="empty">No hay pedidos registrados.</div>';
      return;
    }
    this.state.orders.forEach(o => {
      const div = document.createElement('div');
      div.className = 'order-item';
      const txt = o.items.map(i => {
        let pt = (Number(i.meses) || 1) + ' mes' + ((Number(i.meses) || 1) > 1 ? 'es' : '');
        return i.nombre + ' (' + pt + ')';
      }).join(', ');
      div.innerHTML = `
        <div class="order-info">
          <div class="order-title">${o.id} <span class="order-badge">Solicitud enviada</span></div>
          <div class="order-services">${txt}</div>
          <div class="order-date">${new Date(o.fecha).toLocaleString('es-PE', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</div>
        </div>
        <div class="order-total">${moneda(o.total)}</div>
      `;
      lista.appendChild(div);
    });
  },

  vincularGoogle() {
    const sug = document.getElementById('email-suggestions');
    const input = document.getElementById('boleta-correo');
    const emails = [];
    if (this.state.perfil.correo) emails.push(this.state.perfil.correo);
    this.state.emails.forEach(e => { if (!emails.includes(e)) emails.push(e); });
    sug.innerHTML = '';
    if (emails.length === 0) {
      const item = document.createElement('div');
      item.className = 'sug-item';
      item.textContent = 'No hay correos guardados';
      item.style.color = 'var(--muted)';
      item.style.cursor = 'default';
      sug.appendChild(item);
    } else {
      emails.forEach(email => {
        const item = document.createElement('div');
        item.className = 'sug-item';
        item.textContent = email;
        item.onclick = () => {
          input.value = email;
          this.cerrarSugerencias();
          input.focus();
        };
        sug.appendChild(item);
      });
    }
    sug.classList.toggle('open', !sug.classList.contains('open'));
    this.state.sugerenciasOpen = sug.classList.contains('open');
  },

  cerrarSugerencias() {
    const sug = document.getElementById('email-suggestions');
    sug.classList.remove('open');
    this.state.sugerenciasOpen = false;
  },

  guardarEmailLS(email) {
    if (!email) return;
    if (!this.state.emails.includes(email)) {
      this.state.emails.push(email);
      localStorage.setItem(LS_EMAILS, JSON.stringify(this.state.emails));
    }
  },

  abrirBoleta() {
    if (this.state.cart.length === 0) return;
    this.state.boletaOpen = true;
    document.getElementById('overlay').classList.add('open');
    document.getElementById('boleta').classList.add('open');

    const id = '#ORD-' + String(this.state.counter + 1).padStart(4, '0');
    const ahora = new Date();
    document.getElementById('boleta-id').textContent = id;
    document.getElementById('boleta-fecha').textContent = ahora.toLocaleString('es-PE');
    document.getElementById('boleta-nombre').value = this.state.perfil.nombre || '';
    document.getElementById('boleta-correo').value = this.state.perfil.correo || '';
    document.getElementById('boleta-error').textContent = '';
    document.getElementById('boleta-error-msg').textContent = '';

    const itemsBox = document.getElementById('boleta-items');
    itemsBox.innerHTML = '';
    let totalBrutoMultiplicado = 0;
    let ahorroGeneral = 0;
    let ahorroTotalApertura = 0;
    let ahorroTotalMeses = 0;
    let ahorroTotalCombo = 0;

    if (this.state.cart.length === 0) {
      itemsBox.innerHTML = '<div class="boleta-empty">Sin servicios ni combos</div>';
    } else {
      this.state.cart.forEach(s => {
        const calc = calcularItem(s.anterior, s.meses, s.tipo);
        totalBrutoMultiplicado += calc.subtotalMultiplicado;
        ahorroGeneral += calc.ahorroTotal;
        ahorroTotalApertura += calc.descApertura;
        ahorroTotalMeses += calc.descPorMeses;

        let pt = (calc.meses) + ' mes' + (calc.meses > 1 ? 'es' : '');

        let ahorroCombo = 0;
        let componentesHTML = '';
        if (s.componentes) {
          componentesHTML = `<div class="boleta-item-components">${s.componentes}</div>`;
          const sumaSueltas = SERVICIOS.filter(sv => s.componentes.split(' + ').includes(sv.nombre))
            .reduce((acc, sv) => acc + Number(sv.anterior), 0);
          ahorroCombo = Math.max(0, Number((sumaSueltas - s.actual).toFixed(2)));
          ahorroTotalCombo = Number((ahorroTotalCombo + ahorroCombo).toFixed(2));
        }

        ahorroGeneral = Number((ahorroGeneral + ahorroCombo).toFixed(2));

        const div = document.createElement('div');
        div.className = 'boleta-item';

        let filasCalc = `
          <div class="boleta-item-calc-row">
            <span class="label">Precio base</span>
            <span class="valor base">${moneda(s.anterior)}</span>
          </div>
          <div class="boleta-item-calc-row">
            <span class="label">Al multiplicar</span>
            <span class="valor">${moneda(s.anterior)} × ${calc.meses} = ${moneda(calc.subtotalMultiplicado)}</span>
          </div>
          <div class="boleta-item-calc-row">
            <span class="label">Descuento apertura</span>
            <span class="valor discount">- ${moneda(calc.descApertura)}</span>
          </div>
        `;

        if (calc.meses > 1) {
          filasCalc += `
            <div class="boleta-item-calc-row">
              <span class="label">Descuento por meses</span>
              <span class="valor discount">- ${moneda(calc.descPorMeses)}</span>
            </div>
          `;
        }

        if (s.tipo === 'combo' && ahorroCombo > 0) {
          filasCalc += `
            <div class="boleta-item-calc-row">
              <span class="label">Ahorro del combo</span>
              <span class="valor discount">- ${moneda(ahorroCombo)}</span>
            </div>
          `;
        }

        filasCalc += `
          <div class="boleta-item-calc-row">
            <span class="label">Subtotal</span>
            <span class="valor final">${moneda(calc.totalFinalItem)}</span>
          </div>
        `;

        div.innerHTML = `
          <div class="boleta-item-header">
            <div>
              <div class="boleta-item-nombre">${s.nombre}</div>
              <div class="boleta-item-meses">${pt}</div>
              ${componentesHTML}
            </div>
            <div class="boleta-item-subtotal">${moneda(calc.totalFinalItem)}</div>
          </div>
          <div class="boleta-item-calc">
            ${filasCalc}
          </div>
        `;
        itemsBox.appendChild(div);
      });
    }

    const totalPagarGeneral = Number(Math.max(0, totalBrutoMultiplicado - ahorroGeneral).toFixed(2));

    document.getElementById('boleta-total').textContent = moneda(totalPagarGeneral);
    document.getElementById('boleta-ahorro-apertura').textContent = moneda(ahorroTotalApertura);
    document.getElementById('boleta-ahorro-meses').textContent = moneda(ahorroTotalMeses);
    document.getElementById('boleta-ahorro-combo').textContent = moneda(ahorroTotalCombo);
    document.getElementById('boleta-ahorro-total').textContent = moneda(ahorroGeneral);
  },

  cerrarBoleta() {
    this.state.boletaOpen = false;
    document.getElementById('overlay').classList.remove('open');
    document.getElementById('boleta').classList.remove('open');
    this.cerrarSugerencias();
  },

  validarEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  },

  enviarWhatsApp() {
    const nombre = document.getElementById('boleta-nombre').value.trim();
    const correo = document.getElementById('boleta-correo').value.trim();
    const errorEl = document.getElementById('boleta-error');
    const errorMsg = document.getElementById('boleta-error-msg');

    if (!nombre) {
      errorEl.textContent = 'Ingresa tu nombre de usuario';
      document.getElementById('boleta-nombre').classList.add('error');
      document.getElementById('boleta-nombre').focus();
      return;
    }
    if (!correo || !this.validarEmail(correo)) {
      errorEl.textContent = 'Ingresa un correo válido';
      document.getElementById('boleta-correo').classList.add('error');
      document.getElementById('boleta-correo').focus();
      return;
    }

    errorEl.textContent = '';
    errorMsg.textContent = '';
    document.getElementById('boleta-nombre').classList.remove('error');
    document.getElementById('boleta-correo').classList.remove('error');

    const id = '#ORD-' + String(this.state.counter + 1).padStart(4, '0');
    const ahora = new Date();
    let totalBrutoMultiplicado = 0;
    let ahorroGeneral = 0;
    let ahorroTotalApertura = 0;
    let ahorroTotalMeses = 0;
    let ahorroTotalCombo = 0;

    this.state.cart.forEach(s => {
      const calc = calcularItem(s.anterior, s.meses, s.tipo);
      totalBrutoMultiplicado += calc.subtotalMultiplicado;
      ahorroGeneral += calc.ahorroTotal;
      ahorroTotalApertura += calc.descApertura;
      ahorroTotalMeses += calc.descPorMeses;

      if (s.tipo === 'combo') {
        const sumaSueltas = SERVICIOS.filter(sv => s.componentes.split(' + ').includes(sv.nombre))
          .reduce((acc, sv) => acc + Number(sv.anterior), 0);
        const ahorroC = Math.max(0, Number((sumaSueltas - s.actual).toFixed(2)));
        ahorroTotalCombo = Number((ahorroTotalCombo + ahorroC).toFixed(2));
        ahorroGeneral = Number((ahorroGeneral + ahorroC).toFixed(2));
      }
    });

    const totalPagarGeneral = Number(Math.max(0, totalBrutoMultiplicado - ahorroGeneral).toFixed(2));

    let mensaje = `*NUEVO PEDIDO - LO MÁS PEDIDO*\n\n`;
    mensaje += `🧾 ID: ${id}\n`;
    mensaje += `📅 Fecha: ${ahora.toLocaleString('es-PE')}\n`;
    mensaje += `👤 Usuario: ${nombre}\n`;
    mensaje += `📧 Correo: ${correo}\n`;
    if (this.state.perfil.clienteId) mensaje += `🪪 ID Cliente: ${this.state.perfil.clienteId}\n`;
    mensaje += `\n📦 SERVICIOS Y COMBOS:\n`;
    this.state.cart.forEach(s => {
      const calc = calcularItem(s.anterior, s.meses, s.tipo);
      let pt = calc.meses + ' mes' + (calc.meses > 1 ? 'es' : '');
      mensaje += `• ${s.nombre}${s.componentes ? ' (' + s.componentes + ')' : ''} — ${pt}\n`;
      mensaje += `   Precio base: ${moneda(s.anterior)}\n`;
      mensaje += `   Al multiplicar: ${moneda(s.anterior)} × ${calc.meses} = ${moneda(calc.subtotalMultiplicado)}\n`;
      mensaje += `   Descuento apertura: -${moneda(calc.descApertura)}\n`;
      if (calc.meses > 1) {
        mensaje += `   Descuento por meses: -${moneda(calc.descPorMeses)}\n`;
      }
      if (s.tipo === 'combo') {
        const sumaSueltas = SERVICIOS.filter(sv => s.componentes.split(' + ').includes(sv.nombre))
          .reduce((acc, sv) => acc + Number(sv.anterior), 0);
        const ahorroC = Math.max(0, Number((sumaSueltas - s.actual).toFixed(2)));
        mensaje += `   Ahorro del combo vs apps sueltas: -${moneda(ahorroC)}\n`;
      }
      mensaje += `   Subtotal: ${moneda(calc.totalFinalItem)}\n\n`;
    });
    mensaje += `💰 AHORRO TOTAL:\n`;
    mensaje += `   Apertura: ${moneda(ahorroTotalApertura)}\n`;
    mensaje += `   Meses: ${moneda(ahorroTotalMeses)}\n`;
    mensaje += `   Combos: ${moneda(ahorroTotalCombo)}\n`;
    mensaje += `   Total ahorrado: ${moneda(ahorroGeneral)}\n\n`;
    mensaje += `💵 TOTAL A PAGAR: ${moneda(totalPagarGeneral)}\n`;
    mensaje += `📋 AVISO IMPORTANTE:\n`;
    mensaje += `Guardar tus boletas es importante para tu próxima compra si quieres ganar cupones o participar en sorteo donde regalaremos membresías de 1 mes hasta un año entero.\n`;
    mensaje += `por compras de más de S/ 50.00\n\n`;
    mensaje += `📊 Estado: Solicitud enviada\n\n¡Quedo atento a tu confirmación!`;

    const url = `https://wa.me/${NUMERO_WHATSAPP}?text=${encodeURIComponent(mensaje)}`;
    window.open(url, '_blank');

    const order = {
      id: id,
      fecha: ahora.toISOString(),
      perfil: { nombre, correo, clienteId: this.state.perfil.clienteId },
      items: this.state.cart.map(x => ({ ...x })),
      total: totalPagarGeneral,
      estado: 'Solicitud enviada'
    };

    this.state.orders.unshift(order);
    this.state.counter++;
    this.guardarEmailLS(correo);
    localStorage.setItem(LS_ORDERS, JSON.stringify(this.state.orders));
    localStorage.setItem(LS_COUNTER, String(this.state.counter));

    this.state.cart = [];
    this.render();
    this.cerrarBoleta();
    this.mostrarToast('Pedido enviado por WhatsApp', 'success');
  },

  descargarPNG() {
    const boletaEl = document.getElementById('boleta');
    if (!boletaEl) {
      this.mostrarToast('Error: no se encontró la boleta', 'error');
      return;
    }

    const tieneContenido = boletaEl.querySelector('.boleta-items') && boletaEl.querySelector('.boleta-items').children.length > 0;
    if (!tieneContenido && boletaEl.querySelector('.boleta-empty')) {
      this.mostrarToast('No hay servicios en la boleta para descargar', 'error');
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
  },

  descargarPNGFallback(boletaEl = null) {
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
  },

  mostrarGlobo() {
    const yaMostrado = sessionStorage.getItem('promoGloboVisto') === 'true';
    if (yaMostrado) return;
    const globo = document.getElementById('globo-texto');
    const overlay = document.getElementById('overlay-globo');
    if (!globo || !overlay) return;
    globo.classList.add('mostrar');
    overlay.classList.add('mostrar');
    sessionStorage.setItem('promoGloboVisto', 'true');
  },

  ocultarGlobo() {
    const globo = document.getElementById('globo-texto');
    const overlay = document.getElementById('overlay-globo');
    if (globo) globo.classList.remove('mostrar');
    if (overlay) overlay.classList.remove('mostrar');
  },

  mostrarToast(msg, tipo = 'success') {
    const toast = document.getElementById('toast');
    document.getElementById('toast-msg').textContent = msg;
    toast.className = 'toast ' + (tipo === 'success' ? 'success' : 'error') + ' show';
    setTimeout(() => { toast.classList.remove('show'); }, 3000);
  }
};

app.init();