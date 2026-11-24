// ===== LISTAS DE ASISTENCIAS =====
let asistenciasRegistradas = {};

function cargarAsignacionesDelDia(fecha) {
    const asignaciones = [];
    TODOS_TEACHERS.forEach(t => {
        asignaciones.push({ id: `teacher-${t.replace(/ /g, '_')}`, nombre: t, tipo: 'teacher', salon: 'Por asignar', asistencia: null, observaciones: '' });
    });
    TODOS_ASISTENTES.forEach(a => {
        asignaciones.push({ id: `asistente-${a.replace(/ /g, '_')}`, nombre: a, tipo: 'asistente', salon: 'Por asignar', asistencia: null, observaciones: '' });
    });
    if (asistenciasRegistradas[fecha]) {
        asignaciones.forEach(a => {
            const g = asistenciasRegistradas[fecha].find(x => x.id === a.id);
            if (g) { a.asistencia = g.asistencia; a.observaciones = g.observaciones; }
        });
    }
    return asignaciones;
}

function escapeHtml(text) { return text ? text.replace(/[&<>]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m])) : ''; }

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
    
    const tbody = document.getElementById('tabla-asistencia-body');
    if (!asignaciones.length) { tbody.innerHTML = '<table><td colspan="6">No hay datos</td></td>'; return; }
    
    let html = '';
    asignaciones.forEach((a, i) => {
        html += `<tr>
            <td style="padding:12px">${i+1}</td>
            <td style="padding:12px">${a.tipo === 'teacher' ? '👩‍🏫' : '👥'} ${a.nombre}</td>
            <td style="padding:12px">${a.tipo === 'teacher' ? 'Teacher' : 'Teacher Aide'}</td>
            <td style="padding:12px">${a.salon}</td>
            <td style="padding:12px;text-align:center">
                <div style="display:flex;gap:20px;justify-content:center">
                    <label style="cursor:pointer"><input type="radio" name="asistencia-${a.id}" value="presente" ${a.asistencia === true ? 'checked' : ''} onchange="actualizarAsistencia('${a.id}', true)"> ✅ Presente</label>
                    <label style="cursor:pointer"><input type="radio" name="asistencia-${a.id}" value="ausente" ${a.asistencia === false ? 'checked' : ''} onchange="actualizarAsistencia('${a.id}', false)"> ❌ Ausente</label>
                </div>
            </td>
            <td style="padding:12px"><input type="text" placeholder="Observacion" value="${escapeHtml(a.observaciones || '')}" style="width:100%;padding:8px;border-radius:6px;border:1px solid #ddd" onchange="actualizarObservacion('${a.id}', this.value)"></td>
        </tr>`;
    });
    tbody.innerHTML = html;
}

function actualizarAsistencia(id, valor) {
    const fecha = document.getElementById('asistencia-fecha').value;
    if (!fecha) return;
    
    if (!asistenciasRegistradas[fecha]) {
        asistenciasRegistradas[fecha] = [];
    }
    
    let registro = asistenciasRegistradas[fecha].find(r => r.id === id);
    const partes = id.split('-');
    const nombre = partes[1].replace(/_/g, ' ');
    const tipo = partes[0];
    
    if (registro) {
        registro.asistencia = valor;
    } else {
        asistenciasRegistradas[fecha].push({
            id: id,
            nombre: nombre,
            tipo: tipo,
            salon: 'Por asignar',
            asistencia: valor,
            observaciones: ''
        });
        registro = asistenciasRegistradas[fecha].find(r => r.id === id);
    }
    
    // ===== SINCRONIZAR CON asistencia-checkin.js =====
    if (window.asistenciaCheckin) {
        if (valor === true) {
            window.asistenciaCheckin.marcarAsistencia(nombre, tipo);
            console.log(`✅ Sincronizado: ${nombre} marcó asistencia`);
        } else if (valor === false) {
            window.asistenciaCheckin.reportarAusencia(nombre, tipo, 'Marcado desde lista');
            console.log(`❌ Sincronizado: ${nombre} marcó ausencia`);
        }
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

function actualizarObservacion(id, obs) {
    const fecha = document.getElementById('asistencia-fecha').value;
    if (!fecha) return;
    if (!asistenciasRegistradas[fecha]) asistenciasRegistradas[fecha] = [];
    const reg = asistenciasRegistradas[fecha].find(r => r.id === id);
    if (reg) reg.observaciones = obs;
}

function marcarTodosPresentes() {
    const fecha = document.getElementById('asistencia-fecha').value;
    if (!fecha) { alert('Selecciona fecha'); return; }
    const asignaciones = cargarAsignacionesDelDia(fecha);
    if (!asistenciasRegistradas[fecha]) asistenciasRegistradas[fecha] = [];
    asignaciones.forEach(a => {
        let reg = asistenciasRegistradas[fecha].find(r => r.id === a.id);
        if (reg) reg.asistencia = true;
        else asistenciasRegistradas[fecha].push({ ...a, asistencia: true });
        if (window.asistenciaCheckin) window.asistenciaCheckin.marcarAsistencia(a.nombre, a.tipo);
    });
    renderizarTablaAsistencia();
    alert('Todos marcados como presentes');
}

function guardarAsistencia() {
    const fecha = document.getElementById('asistencia-fecha').value;
    if (!fecha) { alert('Selecciona fecha'); return; }
    if (window.refrescarMapaConDisponibles) window.refrescarMapaConDisponibles();
    if (window.refrescarGuardias) window.refrescarGuardias();
    alert(`Asistencia del ${fecha} guardada`);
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