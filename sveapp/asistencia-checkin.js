// ===== ASISTENCIA CHECK-IN =====
console.log('asistencia-checkin.js - INICIO');

let asistenciasHoy = {};

function fechaHoy() {
    return new Date().toISOString().split('T')[0];
}

// Carga las asistencias de hoy desde la base de datos (tabla "asistencias")
function cargarAsistenciasGuardadas() {
    asistenciasHoy = {};
    window.bd.asistenciasDelDia(fechaHoy()).forEach(r => {
        if (r.estado) {
            asistenciasHoy[r.nombre] = { estado: r.estado, hora: r.hora, justificacion: r.justificacion, tipo: r.tipo };
        }
    });
    return asistenciasHoy;
}

function estaDisponible(nombre) {
    return asistenciasHoy[nombre] && asistenciasHoy[nombre].estado === 'presente';
}

function getEstadoAsistencia(nombre) {
    return asistenciasHoy[nombre] || { estado: 'pendiente', justificacion: null };
}

function marcarAsistencia(nombre, tipo, fecha = fechaHoy()) {
    window.bd.guardarAsistencia({ fecha, nombre, estado: 'presente', hora: new Date().toLocaleTimeString() });
    cargarAsistenciasGuardadas();
    console.log(`${nombre} marcó asistencia`);
    
    if (typeof window.refrescarMapaConDisponibles === 'function') {
        window.refrescarMapaConDisponibles();
    }
    if (typeof refrescarGuardias === 'function') {
        refrescarGuardias();
    }
    if (typeof renderizarTablaAsistencia === 'function') {
        renderizarTablaAsistencia();
    }
    return true;
}

function reportarAusencia(nombre, tipo, justificacion, fecha = fechaHoy()) {
    window.bd.guardarAsistencia({ fecha, nombre, estado: 'ausente', justificacion });
    cargarAsistenciasGuardadas();
    console.log(`${nombre} reportó ausencia`);
    
    if (typeof window.refrescarMapaConDisponibles === 'function') {
        window.refrescarMapaConDisponibles();
    }
    if (typeof refrescarGuardias === 'function') {
        refrescarGuardias();
    }
    return true;
}

function mostrarModalAusencia(nombre, tipo) {
    let modal = document.getElementById('modal-ausencia');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'modal-ausencia';
        modal.style.cssText = `position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(57, 88, 134, 0.5);display:flex;justify-content:center;align-items:center;z-index:10001;`;
        modal.innerHTML = `<div style="background:white;border-radius:16px;padding:25px;width:400px;max-width:90%;">
            <h3>Reportar Ausencia</h3>
            <p id="modal-nombre" style="margin:10px 0;"></p>
            <textarea id="modal-justificacion" placeholder="Escribe la justificacion..." style="width:100%;height:100px;padding:10px;border-radius:8px;margin-bottom:20px;"></textarea>
            <div style="display:flex;gap:10px;justify-content:flex-end;">
                <button id="modal-cancelar" style="padding:8px 20px;background:var(--azul-100);color:var(--azul-500);border:none;border-radius:6px;">Cancelar</button>
                <button id="modal-confirmar" style="padding:8px 20px;background:var(--color-peligro);color:white;border:none;border-radius:6px;">Reportar</button>
            </div>
        </div>`;
        document.body.appendChild(modal);
    }
    document.getElementById('modal-nombre').innerText = `${nombre} (${tipo === 'teacher' ? 'Teacher' : 'Asistente'})`;
    document.getElementById('modal-justificacion').value = '';
    modal.style.display = 'flex';
    document.getElementById('modal-cancelar').onclick = () => modal.style.display = 'none';
    document.getElementById('modal-confirmar').onclick = () => {
        const justif = document.getElementById('modal-justificacion').value;
        if (!justif) { alert('Escribe una justificacion'); return; }
        reportarAusencia(nombre, tipo, justif);
        modal.style.display = 'none';
    };
}

cargarAsistenciasGuardadas();

window.asistenciaCheckin = {
    marcarAsistencia, reportarAusencia, estaDisponible, getEstadoAsistencia, mostrarModalAusencia
};

console.log('asistencia-checkin.js cargado');