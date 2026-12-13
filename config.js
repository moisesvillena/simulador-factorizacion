/**
 * Configuración del Simulador de Factorización y Productos Notables
 * =================================================================
 * Cuando despliegues tu servidor en Google Apps Script (backend/google-apps-script/Code.gs),
 * pega la URL terminada en "/exec" en backendUrl para activar:
 *  1) Modo seguro anti-F12 (las respuestas nunca viajan al navegador)
 *  2) Guardado automático en Google Sheets
 *  3) Envío automático del informe PDF compilado en LaTeX a mvillenam@udr.edu.ec
 */
window.SIMULADOR_CONFIG = {
  docenteEmail: 'mvillenam@udr.edu.ec',
  institucion: 'Matemática Básica · Factorización y Productos Notables',
  backendType: 'apps_script',
  backendUrl: 'https://script.google.com/macros/s/AKfycbxkjP0agqIIqPadbJ1FVstUd1gJ923QZoZvq_K5Gsy_pwNI3n3Tqrcy3wByxC-rW8cF/exec',
  supabaseAnonKey: '',
  examQuestionCount: 10,
  examDurationMinutes: 25,
  passingScorePercent: 60
};
