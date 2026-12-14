/**
 * Configuración global — Control de Asistencia Comercial Fonbienes Perú
 * Reemplazar GAS_WEB_APP_URL con la URL de implementación de Google Apps Script.
 */
const APP_CONFIG = {
  GAS_WEB_APP_URL: 'https://script.google.com/macros/s/AKfycbyVZcNFF_ZJXyHFc8CbQcdwoIsLareFYCCD9Mr_lsdZkNoeBOBYW_lulzKl90zqsvDwXw/exec',
  SEDE: {
    nombre: 'Oficina Fonbienes — Av. Nicolás Arriola 225, La Victoria',
    lat: -12.088342,
    lng: -77.016820,
    radioMetros: 120,
  },
  HORARIO: {
    ingreso: '09:00:00',
    toleranciaMin: 10,
  },
  STORAGE_KEYS: {
    WORKER_DNI: 'fb_worker_dni',
    WORKER_NAME: 'fb_worker_name',
    ADMIN_KEY: 'fb_admin_key',
  },
};
