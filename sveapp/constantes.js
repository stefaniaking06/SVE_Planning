// ===== CONSTANTES GLOBALES =====
// Ahora el personal viene de la base de datos (tabla "personal").

// Fecha de hoy como "AAAA-MM-DD" en la hora local de la computadora.
// (No usar toISOString(): usa la hora UTC y después de las 5-6 pm da el día siguiente.)
function fechaLocal(d = new Date()) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

let TODOS_TEACHERS = [];
let TODOS_ASISTENTES = [];

function recargarPersonal() {
    const personal = window.bd.listarPersonal();
    TODOS_TEACHERS = personal.filter(p => p.tipo === 'teacher').map(p => p.nombre);
    TODOS_ASISTENTES = personal.filter(p => p.tipo === 'asistente').map(p => p.nombre);
}

recargarPersonal();
window.recargarPersonal = recargarPersonal;

console.log('constantes.js cargado');
