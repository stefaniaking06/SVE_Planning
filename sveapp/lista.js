// ===== LISTAS DE ASISTENCIAS =====
// Los registros se leen y guardan en la base de datos (tabla "asistencias").
let filasActuales = [];

// Busca en el mapa (window.ocupacion) el salón donde está asignada una persona
function salonDe(nombre) {
    for (const [lugar, datos] of Object.entries(window.ocupacion || {})) {
        if (datos.teacher === nombre || (datos.asistentes || []).includes(nombre)) return lugar.slice(0, lugar.lastIndexOf('-'));
    }
    return null;
}

function cargarAsignacionesDelDia(fecha) {
    const registros = {};
    window.bd.asistenciasDelDia(fecha).forEach(r => registros[r.nombre] = r);
    const asignaciones = [];
    TODOS_TEACHERS.forEach(t => asignaciones.push({ nombre: t, tipo: 'teacher' }));
    TODOS_ASISTENTES.forEach(a => asignaciones.push({ nombre: a, tipo: 'asistente' }));
    asignaciones.forEach(a => {
        const r = registros[a.nombre];
        a.salon = salonDe(a.nombre) || 'Por asignar';
        a.asistencia = r?.estado === 'presente' ? true : (r?.estado === 'ausente' ? false : null);
        a.observaciones = r?.observaciones || '';
    });
    return asignaciones;
}

function escapeHtml(text) { return text ? String(text).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])) : ''; }

function renderizarTablaAsistencia() {
    const fecha = document.getElementById('asistencia-fecha').value;
    if (!fecha) return;
    let asignaciones = cargarAsignacionesDelDia(fecha);
    const tipo = document.getElementById('asistencia-tipo').value;
    if (tipo !== 'todos') asignaciones = asignaciones.filter(a => a.tipo === tipo);
    asignaciones.sort((a,b) => a.tipo !== b.tipo ? (a.tipo === 'teacher' ? -1 : 1) : a.nombre.localeCompare(b.nombre));

    const presentes = asignaciones.filter(a => a.asistencia === true).length;
    const ausentes = asignaciones.filter(a => a.asistencia === false).length;
    document.getElementById('total-asignaciones').innerText = asignaciones.length;
    document.getElementById('total-teachers').innerText = asignaciones.filter(a => a.tipo === 'teacher').length;
    document.getElementById('total-asistentes').innerText = asignaciones.filter(a => a.tipo === 'asistente').length;
    document.getElementById('total-presentes').innerText = presentes;
    document.getElementById('total-ausentes').innerText = ausentes;
    document.getElementById('total-pendientes-lista').innerText = asignaciones.length - presentes - ausentes;

    filasActuales = asignaciones;
    const tbody = document.getElementById('tabla-asistencia-body');
    if (!asignaciones.length) { tbody.innerHTML = '<tr><td colspan="6" class="lista-vacia">No hay datos</td></tr>'; return; }

    let html = '';
    asignaciones.forEach((a, i) => {
        const estado = a.asistencia === true ? 'presente' : (a.asistencia === false ? 'ausente' : 'pendiente');
        const esTeacher = a.tipo === 'teacher';
        html += `<tr class="fila-${estado}">
            <td>${i + 1}</td>
            <td class="lista-nombre">${escapeHtml(a.nombre)}</td>
            <td><span class="badge-tipo ${esTeacher ? 'teacher' : 'aide'}"><i class="fas ${esTeacher ? 'fa-chalkboard-teacher' : 'fa-hands-helping'}"></i> ${esTeacher ? 'Teacher' : 'Teacher Aide'}</span></td>
            <td class="${a.salon === 'Por asignar' ? 'lista-sin-salon' : 'lista-salon'}">${escapeHtml(a.salon)}</td>
            <td>
                <div class="opciones-asistencia">
                    <label class="opcion presente"><input type="radio" name="asistencia-${i}" value="presente" ${a.asistencia === true ? 'checked' : ''} onchange="actualizarAsistencia(${i}, true)"><i class="fas fa-check"></i> Presente</label>
                    <label class="opcion ausente"><input type="radio" name="asistencia-${i}" value="ausente" ${a.asistencia === false ? 'checked' : ''} onchange="actualizarAsistencia(${i}, false)"><i class="fas fa-times"></i> Ausente</label>
                </div>
            </td>
            <td><input type="text" class="lista-observacion" placeholder="Observación" value="${escapeHtml(a.observaciones || '')}" onchange="actualizarObservacion(${i}, this.value)"></td>
        </tr>`;
    });
    tbody.innerHTML = html;
}

function actualizarAsistencia(indice, valor) {
    const fecha = document.getElementById('asistencia-fecha').value;
    const fila = filasActuales[indice];
    if (!fecha || !fila) return;

    if (window.asistenciaCheckin) {
        if (valor === true) {
            window.asistenciaCheckin.marcarAsistencia(fila.nombre, fila.tipo, fecha);
        } else {
            window.asistenciaCheckin.reportarAusencia(fila.nombre, fila.tipo, 'Marcado desde lista', fecha);
        }
    } else {
        window.bd.guardarAsistencia({ fecha, nombre: fila.nombre, estado: valor ? 'presente' : 'ausente' });
    }

    renderizarTablaAsistencia();

    // Refrescar mapa y guardias
    setTimeout(() => {
        if (typeof refrescarMapaConDisponibles === 'function') {
            refrescarMapaConDisponibles();
        }
        if (typeof refrescarGuardias === 'function') {
            refrescarGuardias();
        }
    }, 100);
}

function actualizarObservacion(indice, obs) {
    const fecha = document.getElementById('asistencia-fecha').value;
    const fila = filasActuales[indice];
    if (!fecha || !fila) return;
    window.bd.guardarObservacion(fecha, fila.nombre, obs);
    fila.observaciones = obs;
}

function marcarTodosPresentes() {
    const fecha = document.getElementById('asistencia-fecha').value;
    if (!fecha) { alert('Selecciona fecha'); return; }
    cargarAsignacionesDelDia(fecha).forEach(a => {
        if (window.asistenciaCheckin) window.asistenciaCheckin.marcarAsistencia(a.nombre, a.tipo, fecha);
        else window.bd.guardarAsistencia({ fecha, nombre: a.nombre, estado: 'presente' });
    });
    renderizarTablaAsistencia();
    alert('Todos marcados como presentes');
}

function guardarAsistencia() {
    const fecha = document.getElementById('asistencia-fecha').value;
    if (!fecha) { alert('Selecciona fecha'); return; }
    if (window.refrescarMapaConDisponibles) window.refrescarMapaConDisponibles();
    if (window.refrescarGuardias) window.refrescarGuardias();
    alert(`Asistencia del ${fecha} guardada en la base de datos`);
}

function exportarAExcel() {
    const fecha = document.getElementById('asistencia-fecha').value;
    if (!fecha) { alert('Selecciona fecha'); return; }
    const asignaciones = cargarAsignacionesDelDia(fecha);
    const datos = asignaciones.map((a,i) => ({
        '#': i+1, 'Nombre': a.nombre, 'Tipo': a.tipo === 'teacher' ? 'Teacher' : 'Teacher Aide',
        'Salon Asignado': a.salon, 'Estado Asistencia': a.asistencia === true ? 'Presente' : (a.asistencia === false ? 'Ausente' : 'Sin registrar'),
        'Observaciones': a.observaciones || '', 'Fecha': fecha
    }));
    const headers = ['#','Nombre','Tipo','Salon Asignado','Estado Asistencia','Observaciones','Fecha'];
    const rows = datos.map(d => headers.map(h => `"${String(d[h]).replace(/"/g, '""')}"`).join(','));
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `asistencia_${fecha}.csv`;
    link.click();
    alert(`Exportado: asistencia_${fecha}.csv`);
}

function exportarListaPDF() {
    const fecha = document.getElementById('asistencia-fecha').value;
    if (!fecha) { alert('Selecciona fecha'); return; }
    renderizarTablaAsistencia();
    const filas = filasActuales.map((a, i) => {
        const estado = a.asistencia === true ? 'presente' : (a.asistencia === false ? 'ausente' : 'pendiente');
        return {
            estado,
            celdas: [i + 1, a.nombre, a.tipo === 'teacher' ? 'Teacher' : 'Teacher Aide', a.salon,
                     estado === 'presente' ? 'Presente' : (estado === 'ausente' ? 'Ausente' : 'Sin registrar'),
                     a.observaciones || '']
        };
    });
    const contar = e => filas.filter(f => f.estado === e).length;
    window.exportarPDF({
        titulo: 'Lista de Asistencia',
        subtitulo: `Fecha: ${fecha}`,
        resumen: [['Personas', filas.length], ['Presentes', contar('presente')], ['Ausentes', contar('ausente')], ['Sin registrar', contar('pendiente')]],
        columnas: ['#', 'Nombre', 'Tipo', 'Salón', 'Asistencia', 'Observaciones'],
        filas
    }, `asistencia_${fecha}.pdf`);
}

document.addEventListener('DOMContentLoaded', () => {
    const hoy = fechaLocal();
    document.getElementById('asistencia-fecha').value = hoy;
    document.getElementById('btn-filtrar-asistencia')?.addEventListener('click', renderizarTablaAsistencia);
    document.getElementById('btn-exportar-excel')?.addEventListener('click', exportarAExcel);
    document.getElementById('btn-exportar-pdf')?.addEventListener('click', exportarListaPDF);
    document.getElementById('btn-guardar-asistencia')?.addEventListener('click', guardarAsistencia);
    document.getElementById('btn-marcar-todos')?.addEventListener('click', marcarTodosPresentes);
    document.getElementById('asistencia-fecha')?.addEventListener('change', renderizarTablaAsistencia);
    document.getElementById('asistencia-tipo')?.addEventListener('change', renderizarTablaAsistencia);
    // Al entrar a la sección, refrescar (por si cambió algo en el mapa o en el Inicio)
    document.querySelector('.menu a[data-section="listas"]')?.addEventListener('click', renderizarTablaAsistencia);
    renderizarTablaAsistencia();
});

console.log('lista.js cargado');