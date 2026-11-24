// ===== MAPA =====
window.lugarSeleccionado = null;
window.pisoActual = null;
window.ocupacion = window.ocupacion || {};

function sincronizarPersonasUsadas() {
    const teachersUsados = [];
    const asistentesUsados = [];
    
    for (const [lugar, data] of Object.entries(window.ocupacion)) {
        if (data.teacher && !teachersUsados.includes(data.teacher)) {
            teachersUsados.push(data.teacher);
        }
        if (data.asistentes && data.asistentes.length > 0) {
            data.asistentes.forEach(a => {
                if (!asistentesUsados.includes(a)) asistentesUsados.push(a);
            });
        }
    }
    
    window.personasUsadas = { teachers: teachersUsados, asistentes: asistentesUsados };
    guardarPersonasUsadas();
}

function cargarPersonasUsadas() {
    const guardado = localStorage.getItem('personas_usadas');
    if (guardado) {
        window.personasUsadas = JSON.parse(guardado);
    } else {
        window.personasUsadas = { teachers: [], asistentes: [] };
    }
}

function guardarPersonasUsadas() {
    localStorage.setItem('personas_usadas', JSON.stringify(window.personasUsadas));
}

function estaUsada(nombre, tipo) {
    if (tipo === 'teacher') {
        return window.personasUsadas.teachers.includes(nombre);
    } else {
        return window.personasUsadas.asistentes.includes(nombre);
    }
}

function marcarPersonaUsada(nombre, tipo) {
    if (tipo === 'teacher') {
        if (!window.personasUsadas.teachers.includes(nombre)) {
            window.personasUsadas.teachers.push(nombre);
        }
    } else {
        if (!window.personasUsadas.asistentes.includes(nombre)) {
            window.personasUsadas.asistentes.push(nombre);
        }
    }
    guardarPersonasUsadas();
}

function refrescarMapaConDisponibles(intentos = 0) {
    console.log('Refrescando mapa - intento', intentos + 1);
    
    if (!window.asistenciaCheckin) {
        if (intentos < 10) {
            setTimeout(() => refrescarMapaConDisponibles(intentos + 1), 500);
        }
        return;
    }
    
    sincronizarPersonasUsadas();
    
    const teachersDisponibles = TODOS_TEACHERS.filter(teacher => {
        const disponible = window.asistenciaCheckin.estaDisponible(teacher);
        const usada = estaUsada(teacher, 'teacher');
        return disponible && !usada;
    });
    
    const asistentesDisponibles = TODOS_ASISTENTES.filter(asistente => {
        const disponible = window.asistenciaCheckin.estaDisponible(asistente);
        const usada = estaUsada(asistente, 'asistente');
        return disponible && !usada;
    });
    
    console.log('Teachers disponibles:', teachersDisponibles);
    console.log('Asistentes disponibles:', asistentesDisponibles);
    console.log('Teachers usados:', window.personasUsadas.teachers);
    console.log('Asistentes usados:', window.personasUsadas.asistentes);
    
    const listTeachers = document.getElementById('lista-teachers');
    const listAsistentes = document.getElementById('lista-asistentes');
    
    if (listTeachers) {
        if (teachersDisponibles.length === 0) {
            listTeachers.innerHTML = '<li style="color: #999; text-align: center;">❌ No hay teachers disponibles</li>';
        } else {
            listTeachers.innerHTML = '';
            teachersDisponibles.forEach(teacher => {
                const li = document.createElement('li');
                li.textContent = teacher;
                li.onclick = () => window.asignar(teacher, 'teacher');
                li.style.cssText = 'padding:8px 12px;margin:4px 0;border-radius:6px;cursor:pointer;background:#e8f4fd;border:1px solid #b8d4f0';
                listTeachers.appendChild(li);
            });
        }
    }
    
    if (listAsistentes) {
        if (asistentesDisponibles.length === 0) {
            listAsistentes.innerHTML = '<li style="color: #999; text-align: center;"> No hay teacher aides disponibles</li>';
        } else {
            listAsistentes.innerHTML = '';
            asistentesDisponibles.forEach(asistente => {
                const li = document.createElement('li');
                li.textContent = asistente;
                li.onclick = () => window.asignar(asistente, 'asistente');
                li.style.cssText = 'padding:8px 12px;margin:4px 0;border-radius:6px;cursor:pointer;background:#e8f4fd;border:1px solid #b8d4f0';
                listAsistentes.appendChild(li);
            });
        }
    }
    
    const totalDisponibles = teachersDisponibles.length + asistentesDisponibles.length;
    const totalTodos = TODOS_TEACHERS.length + TODOS_ASISTENTES.length;
    
    const panel = document.querySelector('.mapa-panel');
    if (panel) {
        let infoDiv = document.getElementById('info-disponibles-mapa');
        if (!infoDiv) {
            infoDiv = document.createElement('div');
            infoDiv.id = 'info-disponibles-mapa';
            infoDiv.style.cssText = 'background:#e8f4fd;padding:10px;border-radius:8px;margin-bottom:15px;font-size:12px;color:#1e5799;text-align:center';
            const firstH3 = panel.querySelector('h3');
            if (firstH3) panel.insertBefore(infoDiv, firstH3.nextSibling);
        }
        infoDiv.innerHTML = `<i class="fas fa-users"></i> Disponibles: ${totalDisponibles} / ${totalTodos}`;
    }
}

function cargarAsignacionesGuardadas() {
    const guardado = localStorage.getItem('ocupacion_mapa');
    if (guardado) {
        window.ocupacion = JSON.parse(guardado);
        sincronizarPersonasUsadas();
        actualizarIndicadoresMapa();
    }
}

function guardarAsignaciones() {
    localStorage.setItem('ocupacion_mapa', JSON.stringify(window.ocupacion));
    sincronizarPersonasUsadas();
}

function actualizarIndicadoresMapa() {
    for (const [lugar, data] of Object.entries(window.ocupacion)) {
        const el = document.getElementById(lugar);
        if (el) {
            if (data.teacher && data.asistentes.length > 0) {
                el.style.backgroundColor = '#28a745';
                el.style.boxShadow = '0 0 8px #28a745';
            } else if (data.teacher) {
                el.style.backgroundColor = '#ffc107';
                el.style.boxShadow = '0 0 8px #ffc107';
            } else if (data.asistentes.length > 0) {
                el.style.backgroundColor = '#17a2b8';
                el.style.boxShadow = '0 0 8px #17a2b8';
            } else {
                el.style.backgroundColor = '#ffc107';
                el.style.boxShadow = 'none';
            }
        }
    }
}

function iniciarMapa() {
    const contenedor = document.getElementById('contenedor');
    const overlay = document.getElementById('overlayMapa');
    if (contenedor && overlay) {
        contenedor.addEventListener('click', (e) => {
            if (!e.target.classList?.contains('circulo') && !e.target.closest?.('.overlayMapa')) {
                overlay.style.display = 'flex';
            }
        });
    }
    configurarTooltips();
}

function cambiarPiso(piso) {
    const mapaImg = document.getElementById('mapa-img');
    if (mapaImg) mapaImg.src = piso + '.png';
    
    const piso1 = document.getElementById('piso1');
    const piso2 = document.getElementById('piso2');
    const piso3 = document.getElementById('piso3');
    
    if (piso1) piso1.style.display = 'none';
    if (piso2) piso2.style.display = 'none';
    if (piso3) piso3.style.display = 'none';
    
    const pisoSeleccionado = document.getElementById('piso' + piso);
    if (pisoSeleccionado) pisoSeleccionado.style.display = 'block';
    
    const overlay = document.getElementById('overlayMapa');
    if (overlay) overlay.style.display = 'none';
    
    setTimeout(configurarTooltips, 100);
}

function mostrar(salon, numero) {
    window.lugarSeleccionado = salon + '-' + numero;
    const infoLugar = document.getElementById('infoLugar');
    if (infoLugar) {
        infoLugar.innerHTML = `<strong>Seleccionado:</strong> Salón ${salon} (Puesto ${numero})`;
    }
}

function asignar(nombre, tipo) {
    console.log('asignar llamado:', nombre, tipo, 'lugar:', window.lugarSeleccionado);
    
    if (!window.lugarSeleccionado) {
        alert(' Primero selecciona un salón en el mapa');
        return;
    }
    
    if (!window.asistenciaCheckin) {
        alert('Error: Módulo de asistencia no disponible');
        return;
    }
    
    if (!window.asistenciaCheckin.estaDisponible(nombre)) {
        alert(` ${nombre} no ha marcado asistencia. Ve a "Listas de Asistencias" primero.`);
        return;
    }
    
    if (estaUsada(nombre, tipo)) {
        alert(`${nombre} ya está asignado a otro salón`);
        return;
    }
    
    if (!window.ocupacion[window.lugarSeleccionado]) {
        window.ocupacion[window.lugarSeleccionado] = { teacher: null, asistentes: [] };
    }
    
    if (tipo === 'teacher') {
        const anterior = window.ocupacion[window.lugarSeleccionado].teacher;
        if (anterior) {
            const idx = window.personasUsadas.teachers.indexOf(anterior);
            if (idx !== -1) window.personasUsadas.teachers.splice(idx, 1);
        }
        window.ocupacion[window.lugarSeleccionado].teacher = nombre;
        alert(` ${nombre} asignado como TEACHER`);
    } else {
        if (window.ocupacion[window.lugarSeleccionado].asistentes.length >= 2) {
            alert('Máximo 2 Teacher Aides por salón');
            return;
        }
        window.ocupacion[window.lugarSeleccionado].asistentes.push(nombre);
        alert(`${nombre} asignado como TEACHER AIDE`);
    }
    
    marcarPersonaUsada(nombre, tipo);
    guardarAsignaciones();
    actualizarIndicadoresMapa();
    refrescarMapaConDisponibles();
    
    window.lugarSeleccionado = null;
    const infoLugar = document.getElementById('infoLugar');
    if (infoLugar) infoLugar.innerText = 'Selecciona un lugar';
}

function configurarTooltips() {
    const tooltip = document.getElementById('tooltip');
    if (!tooltip) return;
    
    document.querySelectorAll('.circulo').forEach(c => {
        const move = (e) => {
            const data = window.ocupacion[e.target.id];
            let text = `<b>${e.target.id}</b><br>`;
            if (!data || (!data.teacher && (!data.asistentes || data.asistentes.length === 0))) {
                text += '📌 Libre';
            } else {
                if (data.teacher) text += `Teacher: ${data.teacher}<br>`;
                if (data.asistentes && data.asistentes.length > 0) text += `👥 Aides: ${data.asistentes.join(', ')}`;
            }
            tooltip.innerHTML = text;
            tooltip.style.display = 'block';
            tooltip.style.left = (e.pageX + 10) + 'px';
            tooltip.style.top = (e.pageY + 10) + 'px';
        };
        const leave = () => tooltip.style.display = 'none';
        c.removeEventListener('mousemove', move);
        c.removeEventListener('mouseleave', leave);
        c.addEventListener('mousemove', move);
        c.addEventListener('mouseleave', leave);
    });
}


cargarPersonasUsadas();
cargarAsignacionesGuardadas();

document.addEventListener('DOMContentLoaded', () => {
    iniciarMapa();
    setTimeout(() => {
        if (window.asistenciaCheckin) {
            refrescarMapaConDisponibles();
        } else {
            setTimeout(() => refrescarMapaConDisponibles(), 1000);
        }
    }, 500);
});

window.mostrarOverlay = () => document.getElementById('overlayMapa').style.display = 'flex';
window.ocultarOverlay = () => document.getElementById('overlayMapa').style.display = 'none';
window.cambiarPiso = cambiarPiso;
window.mostrar = mostrar;
window.asignar = asignar;
window.refrescarMapaConDisponibles = refrescarMapaConDisponibles;

console.log('mapa.js cargado');