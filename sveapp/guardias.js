// ===== GUARDIAS =====
const ZONAS_GUARDIA = {
    banos: { nombre: 'Baños', elementoId: 'guardia-banos', selectId: 'select-banos', asignados: [], max: 2 },
    escaleras: { nombre: 'Escaleras', elementoId: 'guardia-escaleras', selectId: 'select-escaleras', asignados: [], max: 2 },
    balla: { nombre: 'Valla', elementoId: 'guardia-balla', selectId: 'select-balla', asignados: [], max: 2 },
    receso: { nombre: 'Receso', elementoId: 'guardia-receso', selectId: 'select-receso', asignados: [], max: 2 }
};

function cargarGuardiasGuardadas() {
    const hoy = fechaLocal();
    const asignaciones = window.bd.guardiasDelDia(hoy);
    for (const [zona, asignados] of Object.entries(asignaciones)) {
        if (ZONAS_GUARDIA[zona]) ZONAS_GUARDIA[zona].asignados = asignados;
    }
    actualizarInterfazGuardias();
}

function guardarGuardias() {
    const hoy = fechaLocal();
    const asignaciones = {};
    for (const [zona, data] of Object.entries(ZONAS_GUARDIA)) {
        if (data.asignados.length > 0) asignaciones[zona] = data.asignados;
    }
    window.bd.guardarGuardias(hoy, asignaciones);
    alert('Guardias guardadas en la base de datos');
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
        alert(`${zona.nombre} ya tiene ${zona.max} Teacher Aides asignados. Máximo alcanzado.`);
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
                el.style.color = 'var(--azul-400)';
            } else {
                el.innerHTML = data.asignados.map(a => 
                    `<span style="display:inline-block;background:var(--azul-50);padding:4px 8px;margin:2px;border-radius:12px;font-size:12px;">
                        ${a} <button onclick="quitarGuardia('${zona}', '${a}')" style="background:var(--color-peligro);color:white;border:none;border-radius:50%;width:18px;height:18px;cursor:pointer;margin-left:6px;">✕</button>
                    </span>`
                ).join('');
                el.style.color = 'var(--azul-500)';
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
    const hoy = fechaLocal();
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
    const hoy = fechaLocal();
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

function exportarGuardiasPDF() {
    const hoy = fechaLocal();
    const filas = [];
    for (const data of Object.values(ZONAS_GUARDIA)) {
        if (data.asignados.length) {
            data.asignados.forEach(a => filas.push({ estado: 'presente', celdas: [data.nombre, a] }));
        } else {
            filas.push({ estado: 'pendiente', celdas: [data.nombre, 'No asignado'] });
        }
    }
    let asignados = 0, cupos = 0;
    for (const data of Object.values(ZONAS_GUARDIA)) { asignados += data.asignados.length; cupos += data.max - data.asignados.length; }
    window.exportarPDF({
        titulo: 'Guardias del día',
        subtitulo: `Fecha: ${hoy}`,
        resumen: [['Asignados', asignados], ['Cupos restantes', cupos]],
        columnas: ['Zona', 'Teacher Aide asignado'],
        filas
    }, `guardias_${hoy}.pdf`);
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
        document.getElementById('btn-exportar-guardias-pdf')?.addEventListener('click', exportarGuardiasPDF);
    }, 500);
});

window.asignarGuardia = asignarGuardia;
window.quitarGuardia = quitarGuardia;
window.refrescarGuardias = refrescarGuardias;

console.log('guardias.js cargado');