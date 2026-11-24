// ===== GUARDIAS =====
const ZONAS_GUARDIA = {
    banos: { nombre: 'Baños', elementoId: 'guardia-banos', selectId: 'select-banos', asignados: [], max: 2 },
    escaleras: { nombre: 'Escaleras', elementoId: 'guardia-escaleras', selectId: 'select-escaleras', asignados: [], max: 2 },
    balla: { nombre: 'Valla', elementoId: 'guardia-balla', selectId: 'select-balla', asignados: [], max: 2 },
    receso: { nombre: 'Receso', elementoId: 'guardia-receso', selectId: 'select-receso', asignados: [], max: 2 }
};

function cargarGuardiasGuardadas() {
    const hoy = new Date().toISOString().split('T')[0];
    const guardado = localStorage.getItem(`guardias_${hoy}`);
    if (guardado) {
        const asignaciones = JSON.parse(guardado);
        for (const [zona, asignados] of Object.entries(asignaciones)) {
            if (ZONAS_GUARDIA[zona]) ZONAS_GUARDIA[zona].asignados = asignados;
        }
    }
    actualizarInterfazGuardias();
}

function guardarGuardias() {
    const hoy = new Date().toISOString().split('T')[0];
    const asignaciones = {};
    for (const [zona, data] of Object.entries(ZONAS_GUARDIA)) {
        if (data.asignados.length > 0) asignaciones[zona] = data.asignados;
    }
    localStorage.setItem(`guardias_${hoy}`, JSON.stringify(asignaciones));
    alert('Guardias guardadas');
    actualizarResumenGuardias();
}

function obtenerAsistentesDisponibles() {
    if (!window.asistenciaCheckin) return [];
    // Todos los asistentes que marcaron asistencia Y NO están asignados a ninguna guardia
    const todosAsignados = [];
    for (const data of Object.values(ZONAS_GUARDIA)) {
        todosAsignados.push(...data.asignados);
    }
    return TODOS_ASISTENTES.filter(a => 
        window.asistenciaCheckin.estaDisponible(a) && !todosAsignados.includes(a)
    );
}

function actualizarSelectsGuardias() {
    const disponibles = obtenerAsistentesDisponibles();
    for (const [zona, data] of Object.entries(ZONAS_GUARDIA)) {
        const select = document.getElementById(data.selectId);
        if (select) {
            const actual = select.value;
            select.innerHTML = '<option value="">Seleccionar...</option>';
            disponibles.forEach(a => {
                const opt = document.createElement('option');
                opt.value = a;
                opt.textContent = a;
                select.appendChild(opt);
            });
            if (actual && disponibles.includes(actual)) select.value = actual;
            else select.value = '';
        }
    }
}

function asignarGuardia(zonaId) {
    const zona = ZONAS_GUARDIA[zonaId];
    const select = document.getElementById(zona.selectId);
    const asistente = select.value;
    if (!asistente) { alert('Selecciona un Teacher Aide'); return; }
    if (!window.asistenciaCheckin?.estaDisponible(asistente)) { alert(`${asistente} no marcó asistencia`); return; }
    
    // Verificar si ya está en otra zona
    for (const [otra, datos] of Object.entries(ZONAS_GUARDIA)) {
        if (datos.asignados.includes(asistente) && otra !== zonaId) {
            if (!confirm(`${asistente} ya está en ${datos.nombre}. ¿Reasignar?`)) {
                select.value = '';
                return;
            }
            // Remover de la zona anterior
            const idx = datos.asignados.indexOf(asistente);
            if (idx !== -1) datos.asignados.splice(idx, 1);
            break;
        }
    }
    
    // Verificar límite máximo
    if (zona.asignados.length >= zona.max) {
        alert(`⚠️ ${zona.nombre} ya tiene ${zona.max} Teacher Aides asignados. Máximo alcanzado.`);
        select.value = '';
        return;
    }
    
    zona.asignados.push(asistente);
    actualizarInterfazGuardias();
    actualizarResumenGuardias();
    alert(`${asistente} asignado a ${zona.nombre} (${zona.asignados.length}/${zona.max})`);
}

function quitarGuardia(zonaId, asistente) {
    const zona = ZONAS_GUARDIA[zonaId];
    const idx = zona.asignados.indexOf(asistente);
    if (idx !== -1) zona.asignados.splice(idx, 1);
    actualizarInterfazGuardias();
    actualizarResumenGuardias();
    alert(`${asistente} removido de ${zona.nombre}`);
}

function actualizarInterfazGuardias() {
    for (const [zona, data] of Object.entries(ZONAS_GUARDIA)) {
        const el = document.getElementById(data.elementoId);
        if (el) {
            if (data.asignados.length === 0) {
                el.innerHTML = 'No asignado';
                el.style.color = '#999';
            } else {
                el.innerHTML = data.asignados.map(a => 
                    `<span style="display:inline-block;background:#e8f4fd;padding:4px 8px;margin:2px;border-radius:12px;font-size:12px;">
                        ${a} <button onclick="quitarGuardia('${zona}', '${a}')" style="background:#dc3545;color:white;border:none;border-radius:50%;width:18px;height:18px;cursor:pointer;margin-left:6px;">✕</button>
                    </span>`
                ).join('');
                el.style.color = '#333';
            }
        }
        const select = document.getElementById(data.selectId);
        if (select) {
            if (data.asignados.length >= data.max) {
                select.disabled = true;
                select.style.opacity = '0.5';
            } else {
                select.disabled = false;
                select.style.opacity = '1';
            }
        }
    }
    actualizarSelectsGuardias();
}

function actualizarResumenGuardias() {
    const hoy = new Date().toISOString().split('T')[0];
    document.getElementById('guardia-fecha').innerText = hoy;
    const disponibles = obtenerAsistentesDisponibles();
    document.getElementById('total-asistentes-disponibles').innerText = disponibles.length;
    let asignados = 0;
    for (const data of Object.values(ZONAS_GUARDIA)) asignados += data.asignados.length;
    document.getElementById('total-guardias-asignados').innerText = asignados;
    let cuposRestantes = 0;
    for (const data of Object.values(ZONAS_GUARDIA)) cuposRestantes += (data.max - data.asignados.length);
    document.getElementById('total-guardias-pendientes').innerText = cuposRestantes;
}

function exportarGuardiasExcel() {
    const hoy = new Date().toISOString().split('T')[0];
    const datos = [];
    for (const [id, data] of Object.entries(ZONAS_GUARDIA)) {
        if (data.asignados.length > 0) {
            data.asignados.forEach(a => {
                datos.push({ 'Zona': data.nombre, 'Teacher Aide Asignado': a, 'Fecha': hoy });
            });
        } else {
            datos.push({ 'Zona': data.nombre, 'Teacher Aide Asignado': 'No asignado', 'Fecha': hoy });
        }
    }
    const headers = ['Zona', 'Teacher Aide Asignado', 'Fecha'];
    const rows = datos.map(d => headers.map(h => `"${String(d[h]).replace(/"/g, '""')}"`).join(','));
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `guardias_${hoy}.csv`;
    link.click();
    alert(`Guardias exportadas: guardias_${hoy}.csv`);
}

function refrescarGuardias() {
    actualizarSelectsGuardias();
    actualizarResumenGuardias();
}

document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        cargarGuardiasGuardadas();
        actualizarSelectsGuardias();
        actualizarInterfazGuardias();
        actualizarResumenGuardias();
        document.getElementById('btn-guardar-guardias')?.addEventListener('click', guardarGuardias);
        document.getElementById('btn-exportar-guardias')?.addEventListener('click', exportarGuardiasExcel);
    }, 500);
});

window.asignarGuardia = asignarGuardia;
window.quitarGuardia = quitarGuardia;
window.refrescarGuardias = refrescarGuardias;

console.log('✅ guardias.js cargado');