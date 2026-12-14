/**
 * Lógica del Portal del Asesor (Mobile-First)
 */
(() => {
  const state = {
    worker: null,
    pin: '',
    selectedModality: 'Oficina',
    todayRecord: null,
    isProcessing: false,
    fotoBase64: '',
  };

  // Elementos DOM
  const loginView = document.getElementById('loginView');
  const portalView = document.getElementById('portalView');
  const loginForm = document.getElementById('loginForm');
  const loginError = document.getElementById('loginError');
  const loginBtn = document.getElementById('loginBtn');
  const savedUserBanner = document.getElementById('savedUserBanner');
  const savedUserName = document.getElementById('savedUserName');
  const savedUserDni = document.getElementById('savedUserDni');
  const changeUserBtn = document.getElementById('changeUserBtn');
  const dniGroup = document.getElementById('dniGroup');
  const dniInput = document.getElementById('dniInput');
  const pinInput = document.getElementById('pinInput');

  const workerName = document.getElementById('workerName');
  const workerRole = document.getElementById('workerRole');
  const logoutBtn = document.getElementById('logoutBtn');
  const currentDateText = document.getElementById('currentDateText');
  const liveClock = document.getElementById('liveClock');
  const gpsAlert = document.getElementById('gpsAlert');
  const portalError = document.getElementById('portalError');

  const modalitySection = document.getElementById('modalitySection');
  const modalityHint = document.getElementById('modalityHint');
  const photoSection = document.getElementById('photoSection');
  const fotoInput = document.getElementById('fotoInput');
  const attachPhotoBtn = document.getElementById('attachPhotoBtn');
  const photoPreviewWrap = document.getElementById('photoPreviewWrap');
  const photoPreviewImg = document.getElementById('photoPreviewImg');
  const removePhotoBtn = document.getElementById('removePhotoBtn');
  const segmentedBtns = document.querySelectorAll('.segmented-btn');
  const ingresoBadgeWrap = document.getElementById('ingresoBadgeWrap');
  const ingresoTimeBadge = document.getElementById('ingresoTimeBadge');
  const markBtn = document.getElementById('markBtn');
  const completedBox = document.getElementById('completedBox');
  const completedSummary = document.getElementById('completedSummary');

  const receiptCard = document.getElementById('receiptCard');
  const receiptBadge = document.getElementById('receiptBadge');
  const receiptTime = document.getElementById('receiptTime');
  const receiptModality = document.getElementById('receiptModality');
  const receiptGps = document.getElementById('receiptGps');
  const recentTableBody = document.getElementById('recentTableBody');

  function init() {
    loadSavedUser();
    startClock();
    bindEvents();
  }

  function loadSavedUser() {
    const savedDni = localStorage.getItem(APP_CONFIG.STORAGE_KEYS.WORKER_DNI);
    const savedName = localStorage.getItem(APP_CONFIG.STORAGE_KEYS.WORKER_NAME);

    if (savedDni && savedName) {
      dniInput.value = savedDni;
      savedUserName.textContent = savedName;
      savedUserDni.textContent = `DNI: ${savedDni}`;
      savedUserBanner.classList.remove('hidden');
      dniGroup.classList.add('hidden');
      pinInput.focus();
    } else {
      savedUserBanner.classList.add('hidden');
      dniGroup.classList.remove('hidden');
    }
  }

  function bindEvents() {
    changeUserBtn.addEventListener('click', () => {
      localStorage.removeItem(APP_CONFIG.STORAGE_KEYS.WORKER_DNI);
      localStorage.removeItem(APP_CONFIG.STORAGE_KEYS.WORKER_NAME);
      dniInput.value = '';
      pinInput.value = '';
      loadSavedUser();
      dniInput.focus();
    });

    loginForm.addEventListener('submit', handleLogin);

    logoutBtn.addEventListener('click', () => {
      state.worker = null;
      state.pin = '';
      pinInput.value = '';
      receiptCard.classList.add('hidden');
      portalView.classList.add('hidden');
      loginView.classList.remove('hidden');
      loadSavedUser();
    });

    const MODALITY_HINTS = {
      Oficina: 'Valida geocerca de 120 m respecto a Sede La Victoria (Av. Nicolás Arriola 225).',
      'Punto de Venta': 'Registra su ubicación GPS exacta y precisión en metros en el punto asignado.',
      Campo: 'Registra su ubicación GPS exacta y precisión en metros durante ruta comercial.',
    };

    segmentedBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        segmentedBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.selectedModality = btn.dataset.modality;
        if (modalityHint) {
          modalityHint.textContent = MODALITY_HINTS[state.selectedModality] || '';
        }
      });
    });

    markBtn.addEventListener('click', handleMark);

    attachPhotoBtn.addEventListener('click', () => fotoInput.click());
    fotoInput.addEventListener('change', handlePhotoSelect);
    removePhotoBtn.addEventListener('click', clearPhoto);
  }

  function clearPhoto() {
    state.fotoBase64 = '';
    fotoInput.value = '';
    photoPreviewWrap.classList.add('hidden');
  }

  function handlePhotoSelect(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const maxW = 800;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        state.fotoBase64 = canvas.toDataURL('image/jpeg', 0.7);
        photoPreviewImg.src = state.fotoBase64;
        photoPreviewWrap.classList.remove('hidden');
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  function startClock() {
    const update = () => {
      const now = new Date();
      liveClock.textContent = now.toLocaleTimeString('es-PE', {
        timeZone: 'America/Lima',
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
      currentDateText.textContent = now.toLocaleDateString('es-PE', {
        timeZone: 'America/Lima',
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
    };
    update();
    setInterval(update, 1000);
  }

  async function handleLogin(e) {
    e.preventDefault();
    loginError.classList.add('hidden');

    const dni = dniInput.value.trim();
    const pin = pinInput.value.trim();

    if (!dni || pin.length !== 4) {
      showError(loginError, 'Ingrese su DNI y PIN de 4 dígitos.');
      return;
    }

    loginBtn.disabled = true;
    loginBtn.innerHTML = '<span class="spinner"></span> Verificando...';

    try {
      const res = await ApiClient.post('loginWorker', { dni, pin });
      state.worker = res.worker;
      state.pin = pin;
      state.todayRecord = res.today;

      localStorage.setItem(APP_CONFIG.STORAGE_KEYS.WORKER_DNI, res.worker.dni);
      localStorage.setItem(APP_CONFIG.STORAGE_KEYS.WORKER_NAME, res.worker.nombre);

      renderPortal(res.recent || []);
      loginView.classList.add('hidden');
      portalView.classList.remove('hidden');
    } catch (err) {
      showError(loginError, err.message || 'No se pudo iniciar sesión.');
    } finally {
      loginBtn.disabled = false;
      loginBtn.textContent = 'Continuar';
    }
  }

  function renderPortal(recentList) {
    workerName.textContent = state.worker.nombre;
    workerRole.textContent = state.worker.cargo || 'Asesor Comercial';
    portalError.classList.add('hidden');
    gpsAlert.classList.add('hidden');

    const rec = state.todayRecord;
    if (!rec) {
      // Sin marcación hoy
      modalitySection.classList.remove('hidden');
      photoSection.classList.remove('hidden');
      ingresoBadgeWrap.classList.add('hidden');
      markBtn.classList.remove('hidden');
      markBtn.textContent = 'Registrar Ingreso';
      completedBox.classList.add('hidden');
    } else if (rec.horaIngreso && !rec.horaSalida) {
      // Con ingreso hoy, falta salida
      modalitySection.classList.add('hidden');
      photoSection.classList.add('hidden');
      clearPhoto();
      ingresoBadgeWrap.classList.remove('hidden');
      ingresoTimeBadge.textContent = rec.horaIngreso;
      markBtn.classList.remove('hidden');
      markBtn.textContent = 'Registrar Salida';
      completedBox.classList.add('hidden');
    } else {
      // Jornada completada
      modalitySection.classList.add('hidden');
      photoSection.classList.add('hidden');
      clearPhoto();
      ingresoBadgeWrap.classList.add('hidden');
      markBtn.classList.add('hidden');
      completedBox.classList.remove('hidden');
      completedSummary.textContent = `Ingreso: ${rec.horaIngreso || '—'} · Salida: ${rec.horaSalida || '—'} · ${rec.modalidad}`;
    }

    renderRecentTable(recentList);
  }

  async function handleMark() {
    if (state.isProcessing) return;
    portalError.classList.add('hidden');
    gpsAlert.classList.add('hidden');

    state.isProcessing = true;
    markBtn.disabled = true;
    const originalText = markBtn.textContent;
    markBtn.innerHTML = '<span class="spinner"></span> Obteniendo ubicación GPS...';

    try {
      const coords = await getCurrentPosition();
      markBtn.innerHTML = '<span class="spinner"></span> Registrando en servidor...';

      const modalidadToSend =
        state.todayRecord && state.todayRecord.modalidad
          ? state.todayRecord.modalidad
          : state.selectedModality;

      const res = await ApiClient.post('marcar', {
        dni: state.worker.dni,
        pin: state.pin,
        modalidad: modalidadToSend,
        lat: coords.latitude,
        lng: coords.longitude,
        accuracy: coords.accuracy,
        fotoBase64: state.fotoBase64 || '',
      });

      state.todayRecord = res.registro;
      renderPortal(res.recent || []);
      renderReceipt(res.tipo, res.registro);
    } catch (err) {
      if (err.isGpsError) {
        showError(gpsAlert, err.message);
      } else {
        showError(portalError, err.message || 'Error al registrar marcación.');
      }
    } finally {
      state.isProcessing = false;
      markBtn.disabled = false;
      if (!markBtn.classList.contains('hidden')) {
        markBtn.textContent = state.todayRecord && state.todayRecord.horaIngreso && !state.todayRecord.horaSalida
          ? 'Registrar Salida'
          : originalText;
      }
    }
  }

  function getCurrentPosition() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        const err = new Error('Su navegador no soporta geolocalización. Active el GPS e intente nuevamente.');
        err.isGpsError = true;
        reject(err);
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (pos) => resolve(pos.coords),
        (geoErr) => {
          let msg = 'Active los permisos de ubicación (GPS) en su navegador para poder marcar asistencia.';
          if (geoErr.code === geoErr.TIMEOUT) {
            msg = 'Tiempo de espera agotado al obtener GPS. Verifique su señal e intente nuevamente.';
          }
          const err = new Error(msg);
          err.isGpsError = true;
          reject(err);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        }
      );
    });
  }

  function renderReceipt(tipo, reg) {
    receiptCard.classList.remove('hidden');
    receiptTime.textContent = tipo === 'INGRESO' ? reg.horaIngreso : reg.horaSalida;
    receiptModality.textContent = reg.modalidad;
    receiptGps.textContent = reg.validacionGps || 'GPS registrado';

    receiptBadge.className = 'badge';
    if (reg.estado === 'Tardanza') {
      receiptBadge.classList.add('badge-warn');
      receiptBadge.textContent = `Tardanza +${reg.minutosTardanza} min`;
    } else {
      receiptBadge.classList.add('badge-ok');
      receiptBadge.textContent = reg.estado || 'Puntual';
    }
  }

  function renderRecentTable(list) {
    if (!list || list.length === 0) {
      recentTableBody.innerHTML =
        '<tr><td colspan="5" class="meta" style="text-align: center;">Sin registros recientes</td></tr>';
      return;
    }

    recentTableBody.innerHTML = list
      .map((r) => {
        const badgeClass = getStatusBadgeClass(r.estado);
        const estadoLabel =
          r.estado === 'Tardanza' && r.minutosTardanza > 0
            ? `Tardanza +${r.minutosTardanza}m`
            : r.estado;
        return `
          <tr>
            <td class="tabular">${escapeHtml(r.fecha)}</td>
            <td>${escapeHtml(r.modalidad)}</td>
            <td class="tabular">${escapeHtml(r.horaIngreso || '—')}</td>
            <td class="tabular">${escapeHtml(r.horaSalida || '—')}</td>
            <td><span class="badge ${badgeClass}">${escapeHtml(estadoLabel)}</span></td>
          </tr>
        `;
      })
      .join('');
  }

  function getStatusBadgeClass(estado) {
    if (estado === 'Puntual' || estado === 'Justificado') return 'badge-ok';
    if (estado === 'Tardanza') return 'badge-warn';
    if (estado === 'Falta') return 'badge-err';
    return 'badge-neutral';
  }

  function showError(el, msg) {
    el.textContent = msg;
    el.classList.remove('hidden');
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
