/**
 * Lógica del Panel de Administración (Desktop/Tablet)
 */
(() => {
  const state = {
    adminKey: '',
    serverDate: '',
    colaboradores: [],
    registros: [],
    filteredRegistros: [],
    rankingData: [],
  };

  // DOM Login
  const adminLoginView = document.getElementById('adminLoginView');
  const adminDashboardView = document.getElementById('adminDashboardView');
  const adminLoginForm = document.getElementById('adminLoginForm');
  const adminKeyInput = document.getElementById('adminKeyInput');
  const adminLoginBtn = document.getElementById('adminLoginBtn');
  const adminLoginError = document.getElementById('adminLoginError');

  // DOM Topbar & KPIs
  const refreshAdminBtn = document.getElementById('refreshAdminBtn');
  const adminLogoutBtn = document.getElementById('adminLogoutBtn');
  const newIncidenciaBtn = document.getElementById('newIncidenciaBtn');
  const kpiAsistencia = document.getElementById('kpiAsistencia');
  const kpiPuntualidad = document.getElementById('kpiPuntualidad');
  const kpiPendientes = document.getElementById('kpiPendientes');
  const kpiPendientesCard = document.getElementById('kpiPendientesCard');
  const pendientesPopover = document.getElementById('pendientesPopover');
  const kpiModalidad = document.getElementById('kpiModalidad');

  // DOM Filtros
  const filterPreset = document.getElementById('filterPreset');
  const customDateFromWrap = document.getElementById('customDateFromWrap');
  const customDateToWrap = document.getElementById('customDateToWrap');
  const filterDateFrom = document.getElementById('filterDateFrom');
  const filterDateTo = document.getElementById('filterDateTo');
  const filterAsesor = document.getElementById('filterAsesor');
  const filterModalidad = document.getElementById('filterModalidad');
  const filterEstado = document.getElementById('filterEstado');

  // DOM Tabs & Tables
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabBitacora = document.getElementById('tabBitacora');
  const tabRanking = document.getElementById('tabRanking');
  const bitacoraBody = document.getElementById('bitacoraBody');
  const rankingBody = document.getElementById('rankingBody');
  const exportCsvBtn = document.getElementById('exportCsvBtn');

  // DOM Modal
  const incidenciaModal = document.getElementById('incidenciaModal');
  const closeModalBtn = document.getElementById('closeModalBtn');
  const cancelModalBtn = document.getElementById('cancelModalBtn');
  const incidenciaForm = document.getElementById('incidenciaForm');
  const modalError = document.getElementById('modalError');
  const modalAsesor = document.getElementById('modalAsesor');
  const modalFecha = document.getElementById('modalFecha');
  const modalTipo = document.getElementById('modalTipo');
  const regularizacionFields = document.getElementById('regularizacionFields');
  const modalHoraIngreso = document.getElementById('modalHoraIngreso');
  const modalHoraSalida = document.getElementById('modalHoraSalida');
  const modalModalidad = document.getElementById('modalModalidad');
  const modalObservacion = document.getElementById('modalObservacion');
  const saveModalBtn = document.getElementById('saveModalBtn');

  function init() {
    bindEvents();
    const savedKey = sessionStorage.getItem(APP_CONFIG.STORAGE_KEYS.ADMIN_KEY);
    if (savedKey) {
      state.adminKey = savedKey;
      loadAdminData();
    }
  }

  function bindEvents() {
    adminLoginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      adminLoginError.classList.add('hidden');
      const clave = adminKeyInput.value.trim();
      if (!clave) return;

      adminLoginBtn.disabled = true;
      adminLoginBtn.innerHTML = '<span class="spinner"></span> Verificando...';

      try {
        await ApiClient.get('adminLogin', { clave });
        state.adminKey = clave;
        sessionStorage.setItem(APP_CONFIG.STORAGE_KEYS.ADMIN_KEY, clave);
        await loadAdminData();
      } catch (err) {
        adminLoginError.textContent = err.message || 'Clave incorrecta.';
        adminLoginError.classList.remove('hidden');
      } finally {
        adminLoginBtn.disabled = false;
        adminLoginBtn.textContent = 'Ingresar al Panel';
      }
    });

    adminLogoutBtn.addEventListener('click', () => {
      sessionStorage.removeItem(APP_CONFIG.STORAGE_KEYS.ADMIN_KEY);
      state.adminKey = '';
      adminDashboardView.classList.add('hidden');
      adminLoginView.classList.remove('hidden');
      adminKeyInput.value = '';
    });

    refreshAdminBtn.addEventListener('click', loadAdminData);

    kpiPendientesCard.addEventListener('click', (e) => {
      e.stopPropagation();
      pendientesPopover.classList.toggle('hidden');
    });

    document.addEventListener('click', () => {
      pendientesPopover.classList.add('hidden');
    });

    filterPreset.addEventListener('change', () => {
      const isCustom = filterPreset.value === 'personalizado';
      customDateFromWrap.classList.toggle('hidden', !isCustom);
      customDateToWrap.classList.toggle('hidden', !isCustom);
      applyFiltersAndRender();
    });

    [filterDateFrom, filterDateTo, filterAsesor, filterModalidad, filterEstado].forEach((el) => {
      el.addEventListener('change', applyFiltersAndRender);
    });

    tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        tabBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const isBitacora = btn.dataset.tab === 'bitacora';
        tabBitacora.classList.toggle('hidden', !isBitacora);
        tabRanking.classList.toggle('hidden', isBitacora);
      });
    });

    exportCsvBtn.addEventListener('click', exportRankingCsv);

    newIncidenciaBtn.addEventListener('click', () => openModal());
    closeModalBtn.addEventListener('click', closeModal);
    cancelModalBtn.addEventListener('click', closeModal);

    modalTipo.addEventListener('change', () => {
      regularizacionFields.classList.toggle('hidden', modalTipo.value !== 'Regularizacion');
    });

    incidenciaForm.addEventListener('submit', handleSaveIncidencia);
  }

  async function loadAdminData() {
    refreshAdminBtn.disabled = true;
    refreshAdminBtn.innerHTML = '<span class="spinner spinner-dark"></span> Cargando...';

    try {
      const res = await ApiClient.get('adminData', { clave: state.adminKey });
      state.serverDate = res.serverDate;
      state.colaboradores = res.colaboradores || [];
      state.registros = res.registros || [];

      populateAsesorSelects();
      adminLoginView.classList.add('hidden');
      adminDashboardView.classList.remove('hidden');

      applyFiltersAndRender();
    } catch (err) {
      sessionStorage.removeItem(APP_CONFIG.STORAGE_KEYS.ADMIN_KEY);
      adminDashboardView.classList.add('hidden');
      adminLoginView.classList.remove('hidden');
      adminLoginError.textContent = err.message || 'Sesión expirada.';
      adminLoginError.classList.remove('hidden');
    } finally {
      refreshAdminBtn.disabled = false;
      refreshAdminBtn.textContent = 'Actualizar';
    }
  }

  function populateAsesorSelects() {
    const activeOptions = state.colaboradores
      .map((c) => `<option value="${escapeHtml(c.dni)}">${escapeHtml(c.nombre)} (${escapeHtml(c.dni)})</option>`)
      .join('');

    filterAsesor.innerHTML = '<option value="">Todos</option>' + activeOptions;
    modalAsesor.innerHTML = activeOptions;
  }

  function getDateRange() {
    const hoy = state.serverDate || new Date().toISOString().slice(0, 10);
    const preset = filterPreset.value;

    if (preset === 'hoy') {
      return { from: hoy, to: hoy };
    }
    if (preset === 'semana') {
      const d = new Date(hoy + 'T00:00:00');
      const day = d.getDay() || 7; // Lunes = 1
      d.setDate(d.getDate() - (day - 1));
      return { from: d.toISOString().slice(0, 10), to: hoy };
    }
    if (preset === 'mes') {
      return { from: hoy.slice(0, 8) + '01', to: hoy };
    }
    return {
      from: filterDateFrom.value || hoy,
      to: filterDateTo.value || hoy,
    };
  }

  function applyFiltersAndRender() {
    const { from, to } = getDateRange();
    const dniFilter = filterAsesor.value;
    const modFilter = filterModalidad.value;
    const estFilter = filterEstado.value;

    state.filteredRegistros = state.registros.filter((r) => {
      if (r.fecha < from || r.fecha > to) return false;
      if (dniFilter && r.dni !== dniFilter) return false;
      if (modFilter && r.modalidad !== modFilter) return false;
      if (estFilter && r.estado !== estFilter) return false;
      return true;
    });

    renderKpis(to);
    renderBitacora();
    renderRanking();
  }

  function renderKpis(targetDate) {
    const activos = state.colaboradores.filter((c) => c.activo);
    const regsDia = state.registros.filter((r) => r.fecha === targetDate);

    const presentesDnis = new Set(
      regsDia.filter((r) => r.estado !== 'Falta' && r.horaIngreso).map((r) => r.dni)
    );
    const totalActivos = activos.length;
    const presentesCount = presentesDnis.size;
    const pct = totalActivos > 0 ? Math.round((presentesCount / totalActivos) * 100) : 0;

    kpiAsistencia.textContent = `${presentesCount} / ${totalActivos} (${pct}%)`;

    const puntuales = regsDia.filter((r) => r.estado === 'Puntual' || r.estado === 'Justificado').length;
    const tardanzas = regsDia.filter((r) => r.estado === 'Tardanza').length;
    kpiPuntualidad.textContent = `${puntuales} / ${tardanzas}`;

    const pendientes = activos.filter((c) => !presentesDnis.has(c.dni));
    kpiPendientes.textContent = String(pendientes.length);
    if (pendientes.length === 0) {
      pendientesPopover.innerHTML = '<div class="meta">Todo el equipo activo ha marcado ingreso.</div>';
    } else {
      pendientesPopover.innerHTML = pendientes
        .map(
          (p) =>
            `<div style="padding: 4px 0; border-bottom: 1px solid #E2E8F0; font-size: 0.8125rem;">
              <strong>${escapeHtml(p.nombre)}</strong> <span class="meta">(${escapeHtml(p.dni)})</span>
            </div>`
        )
        .join('');
    }

    const ofi = regsDia.filter((r) => r.modalidad === 'Oficina').length;
    const pv = regsDia.filter((r) => r.modalidad === 'Punto de Venta').length;
    const cam = regsDia.filter((r) => r.modalidad === 'Campo').length;
    kpiModalidad.textContent = `Of: ${ofi} · PV: ${pv} · Cam: ${cam}`;
  }

  function renderBitacora() {
    if (state.filteredRegistros.length === 0) {
      bitacoraBody.innerHTML =
        '<tr><td colspan="9" class="meta" style="text-align: center;">No hay registros para los filtros seleccionados.</td></tr>';
      return;
    }

    bitacoraBody.innerHTML = state.filteredRegistros
      .slice()
      .sort((a, b) => (a.fecha < b.fecha ? 1 : -1))
      .map((r) => {
        const badgeClass = getStatusBadgeClass(r.estado);
        const mapsLink =
          r.latitud && r.longitud
            ? `<a href="https://www.google.com/maps?q=${r.latitud},${r.longitud}" target="_blank" rel="noopener" class="link-maps">Ver en Maps</a>`
            : '';
        const fotoLink = r.fotoIngreso
          ? `<a href="${escapeHtml(r.fotoIngreso)}" target="_blank" rel="noopener" class="link-maps" style="margin-left: 8px;">Ver foto</a>`
          : '';
        const tardanzaText = r.minutosTardanza > 0 ? `+${r.minutosTardanza} min` : '0 min';

        return `
          <tr>
            <td class="tabular">${escapeHtml(r.fecha)}</td>
            <td>
              <div style="font-weight: 600;">${escapeHtml(r.nombre)}</div>
              <div class="meta tabular">${escapeHtml(r.dni)}</div>
            </td>
            <td>${escapeHtml(r.modalidad)}</td>
            <td class="tabular">${escapeHtml(r.horaIngreso || '—')}</td>
            <td class="tabular">${escapeHtml(r.horaSalida || '—')}</td>
            <td class="tabular">${tardanzaText}</td>
            <td>
              <div style="font-size: 0.8125rem;">${escapeHtml(r.validacionGps || '—')}</div>
              ${mapsLink}${fotoLink}
            </td>
            <td><span class="badge ${badgeClass}">${escapeHtml(r.estado)}</span></td>
            <td>
              <button type="button" class="btn btn-outline btn-sm" onclick="window.__openGestionModal('${escapeHtml(r.dni)}', '${escapeHtml(r.fecha)}')">
                Gestionar
              </button>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  function renderRanking() {
    const map = new Map();
    state.colaboradores.forEach((c) => {
      map.set(c.dni, {
        dni: c.dni,
        nombre: c.nombre,
        asistidos: 0,
        faltas: 0,
        tardanzas: 0,
        minTardanza: 0,
        puntuales: 0,
      });
    });

    state.filteredRegistros.forEach((r) => {
      if (!map.has(r.dni)) {
        map.set(r.dni, {
          dni: r.dni,
          nombre: r.nombre,
          asistidos: 0,
          faltas: 0,
          tardanzas: 0,
          minTardanza: 0,
          puntuales: 0,
        });
      }
      const item = map.get(r.dni);
      if (r.estado === 'Falta') {
        item.faltas += 1;
      } else {
        item.asistidos += 1;
        if (r.estado === 'Tardanza') {
          item.tardanzas += 1;
          item.minTardanza += Number(r.minutosTardanza || 0);
        } else if (r.estado === 'Puntual' || r.estado === 'Justificado') {
          item.puntuales += 1;
        }
      }
    });

    state.rankingData = Array.from(map.values()).map((item) => {
      const total = item.asistidos + item.faltas;
      const pct = total > 0 ? Math.round((item.puntuales / total) * 100) : 0;
      return { ...item, pctPuntualidad: pct };
    });

    rankingBody.innerHTML = state.rankingData
      .map(
        (item) => `
        <tr>
          <td>
            <div style="font-weight: 600;">${escapeHtml(item.nombre)}</div>
            <div class="meta tabular">${escapeHtml(item.dni)}</div>
          </td>
          <td class="tabular">${item.asistidos}</td>
          <td class="tabular">${item.faltas}</td>
          <td class="tabular">${item.tardanzas}</td>
          <td class="tabular">${item.minTardanza} min</td>
          <td class="tabular"><strong>${item.pctPuntualidad}%</strong></td>
        </tr>
      `
      )
      .join('');
  }

  function exportRankingCsv() {
    const headers = ['DNI', 'Asesor', 'Dias_Asistidos', 'Faltas', 'Tardanzas', 'Min_Tardanza_Acumulados', 'Pct_Puntualidad'];
    const rows = state.rankingData.map((r) => [
      r.dni,
      `"${r.nombre.replace(/"/g, '""')}"`,
      r.asistidos,
      r.faltas,
      r.tardanzas,
      r.minTardanza,
      `${r.pctPuntualidad}%`,
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ranking_asistencia_fonbienes_${state.serverDate || 'reporte'}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  window.__openGestionModal = (dni, fecha) => {
    openModal(dni, fecha);
  };

  function openModal(dni = '', fecha = '') {
    modalError.classList.add('hidden');
    if (dni) modalAsesor.value = dni;
    modalFecha.value = fecha || state.serverDate || new Date().toISOString().slice(0, 10);
    modalTipo.value = dni ? 'JustificarExistente' : 'Justificado';
    regularizacionFields.classList.add('hidden');
    modalObservacion.value = '';
    incidenciaModal.classList.remove('hidden');
  }

  function closeModal() {
    incidenciaModal.classList.add('hidden');
  }

  async function handleSaveIncidencia(e) {
    e.preventDefault();
    modalError.classList.add('hidden');
    saveModalBtn.disabled = true;
    saveModalBtn.innerHTML = '<span class="spinner"></span> Guardando...';

    try {
      const tipo = modalTipo.value;
      if (tipo === 'JustificarExistente') {
        await ApiClient.post('adminJustificar', {
          clave: state.adminKey,
          dni: modalAsesor.value,
          fecha: modalFecha.value,
          observacion: modalObservacion.value.trim(),
        });
      } else {
        await ApiClient.post('adminIncidencia', {
          clave: state.adminKey,
          dni: modalAsesor.value,
          fecha: modalFecha.value,
          tipo,
          horaIngreso: modalHoraIngreso.value,
          horaSalida: modalHoraSalida.value,
          modalidad: modalModalidad.value,
          observacion: modalObservacion.value.trim(),
        });
      }
      closeModal();
      await loadAdminData();
    } catch (err) {
      modalError.textContent = err.message || 'Error al guardar incidencia.';
      modalError.classList.remove('hidden');
    } finally {
      saveModalBtn.disabled = false;
      saveModalBtn.textContent = 'Guardar cambios';
    }
  }

  function getStatusBadgeClass(estado) {
    if (estado === 'Puntual' || estado === 'Justificado') return 'badge-ok';
    if (estado === 'Tardanza') return 'badge-warn';
    if (estado === 'Falta') return 'badge-err';
    return 'badge-neutral';
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  init();
})();
