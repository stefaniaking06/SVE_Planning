// ===== LISTAS DE ASISTENCIAS =====
// Los registros se leen y guardan en la base de datos (tabla "asistencias").
let filasActuales = [];

function cargarAsignacionesDelDia(fecha) {
    const registros = {};
    window.bd.asistenciasDelDia(fecha).forEach(r => registros[r.nombre] = r);
    const asignaciones = [];
    TODOS_TEACHERS.forEach(t => asignaciones.push({ nombre: t, tipo: 'teacher' }));
    TODOS_ASISTENTES.forEach(a => asignaciones.push({ nombre: a, tipo: 'asistente' }));
    asignaciones.forEach(a => {
        const r = registros[a.nombre];
        a.salon = 'Por asignar';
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
    
    document.getElementById('total-asignaciones').innerText = (tipo === 'todos' ? TODOS_TEACHERS.length + TODOS_ASISTENTES.length : asignaciones.length);
    document.getElementById('total-teachers').innerText = asignaciones.filter(a => a.tipo === 'teacher').length;
    document.getElementById('total-asistentes').innerText = asignaciones.filter(a => a.tipo === 'asistente').length;
    document.getElementById('total-presentes').innerText = asignaciones.filter(a => a.asistencia === true).length;
    document.getElementById('total-ausentes').innerText = asignaciones.filter(a => a.asistencia === false).length;
    
    filasActuales = asignaciones;
    const tbody = document.getElementById('tabla-asistencia-body');
    if (!asignaciones.length) { tbody.innerHTML = '<table><td colspan="6">No hay datos</td></td>'; return; }
    
    let html = '';
    asignaciones.forEach((a, i) => {
        html += `<tr>
            <td style="padding:12px">${i+1}</td>
            <td style="padding:12px">${a.tipo === 'teacher' ? '👩‍🏫' : '👥'} ${escapeHtml(a.nombre)}</td>
            <td style="padding:12px">${a.tipo === 'teacher' ? 'Teacher' : 'Teacher Aide'}</td>
            <td style="padding:12px">${a.salon}</td>
            <td style="padding:12px;text-align:center">
                <div style="display:flex;gap:20px;justify-content:center">
                    <label style="cursor:pointer"><input type="radio" name="asistencia-${i}" value="presente" ${a.asistencia === true ? 'checked' : ''} onchange="actualizarAsistencia(${i}, true)"> ✅ Presente</label>
                    <label style="cursor:pointer"><input type="radio" name="asistencia-${i}" value="ausente" ${a.asistencia === false ? 'checked' : ''} onchange="actualizarAsistencia(${i}, false)"> ❌ Ausente</label>
                </div>
            </td>
            <td style="padding:12px"><input type="text" placeholder="Observacion" value="${escapeHtml(a.observaciones || '')}" style="width:100%;padding:8px;border-radius:6px;border:1px solid #ddd" onchange="actualizarObservacion(${i}, this.value)"></td>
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

document.addEventListener('DOMContentLoaded', () => {
    const hoy = new Date().toISOString().split('T')[0];
    document.getElementById('asistencia-fecha').value = hoy;
    document.getElementById('btn-filtrar-asistencia')?.addEventListener('click', renderizarTablaAsistencia);
    document.getElementById('btn-exportar-excel')?.addEventListener('click', exportarAExcel);
    document.getElementById('btn-guardar-asistencia')?.addEventListener('click', guardarAsistencia);
    document.getElementById('btn-marcar-todos')?.addEventListener('click', marcarTodosPresentes);
    document.getElementById('asistencia-fecha')?.addEventListener('change', renderizarTablaAsistencia);
    document.getElementById('asistencia-tipo')?.addEventListener('change', renderizarTablaAsistencia);
    renderizarTablaAsistencia();
});

console.log('✅ lista.js cargado');