// ===== CLIENTE DE BASE DE DATOS (lado de la interfaz) =====
// Cargar este archivo ANTES que los demás scripts.
// Cada función le pide los datos al proceso principal (main.js → db.js).

const { ipcRenderer } = require('electron');

function pedirBD(accion, datos) {
  const respuesta = ipcRenderer.sendSync('bd', accion, datos);
  if (!respuesta.ok) {
    console.error(`Error en BD (${accion}):`, respuesta.error);
    throw new Error(respuesta.error);
  }
  return respuesta.datos;
}

window.bd = {
  // Coordinadores
  registrarCoordinador: (usuario, password) => pedirBD('registrarCoordinador', { usuario, password }),
  validarLogin: (usuario, password) => pedirBD('validarLogin', { usuario, password }),

  // Personal
  listarPersonal: () => pedirBD('listarPersonal'),
  agregarPersona: (nombre, tipo, telefono) => pedirBD('agregarPersona', { nombre, tipo, telefono }),

  // Asistencias
  asistenciasDelDia: (fecha) => pedirBD('asistenciasDelDia', { fecha }),
  guardarAsistencia: (registro) => pedirBD('guardarAsistencia', registro),
  guardarObservacion: (fecha, nombre, observaciones) => pedirBD('guardarObservacion', { fecha, nombre, observaciones }),

  // Mapa
  obtenerOcupacion: () => pedirBD('obtenerOcupacion'),
  guardarOcupacion: (ocupacion) => pedirBD('guardarOcupacion', { ocupacion }),
  diasConRegistros: (desde, hasta) => pedirBD('diasConRegistros', { desde, hasta }),

  // Guardias
  guardiasDelDia: (fecha) => pedirBD('guardiasDelDia', { fecha }),
  guardarGuardias: (fecha, asignaciones) => pedirBD('guardarGuardias', { fecha, asignaciones })
};

console.log('bd-cliente.js cargado');
