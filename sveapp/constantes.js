// ===== CONSTANTES GLOBALES =====
// Ahora el personal viene de la base de datos (tabla "personal").

let TODOS_TEACHERS = [];
let TODOS_ASISTENTES = [];

function recargarPersonal() {
    const personal = window.bd.listarPersonal();
    TODOS_TEACHERS = personal.filter(p => p.tipo === 'teacher').map(p => p.nombre);
    TODOS_ASISTENTES = personal.filter(p => p.tipo === 'asistente').map(p => p.nombre);
}

recargarPersonal();
window.recargarPersonal = recargarPersonal;

console.log('✅ constantes.js cargado');
