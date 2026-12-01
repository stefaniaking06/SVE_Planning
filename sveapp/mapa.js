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
}

// Las personas usadas se calculan a partir de la ocupación guardada en la base de datos
function cargarPersonasUsadas() {
    window.personasUsadas = { teachers: [], asistentes: [] };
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
            listTeachers.innerHTML = '<li class="asig-vacio">No hay teachers disponibles</li>';
        } else {
            listTeachers.innerHTML = '';
            teachersDisponibles.forEach(teacher => {
                const li = document.createElement('li');
                li.textContent = teacher;
                li.onclick = () => window.asignar(teacher, 'teacher');
                li.className = 'asig-persona';
                listTeachers.appendChild(li);
            });
        }
    }
    
    if (listAsistentes) {
        if (asistentesDisponibles.length === 0) {
            listAsistentes.innerHTML = '<li class="asig-vacio">No hay teacher aides disponibles</li>';
        } else {
            listAsistentes.innerHTML = '';
            asistentesDisponibles.forEach(asistente => {
                const li = document.createElement('li');
                li.textContent = asistente;
                li.onclick = () => window.asignar(asistente, 'asistente');
                li.className = 'asig-persona';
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
            infoDiv.className = 'asig-chip';
            const firstH3 = panel.querySelector('h3');
            if (firstH3) panel.insertBefore(infoDiv, firstH3.nextSibling);
        }
        infoDiv.innerHTML = `<i class="fas fa-users"></i> Disponibles: ${totalDisponibles} / ${totalTodos}`;
    }
}

// ----- Reglas de los puestos -----
// Cada salón tiene 3 puntos: el puesto 1 es para el Teacher
// y los puestos 2 y 3 son para Teacher Aides. Un punto = una persona.
function rolDelPuesto(lugar) {
    return lugar.endsWith('-1') ? 'teacher' : 'asistente';
}

function salonDelPuesto(lugar) {
    return lugar.slice(0, lugar.lastIndexOf('-'));   // "call-lab-2" -> "call-lab"
}

function numeroDelPuesto(lugar) {
    return lugar.slice(lugar.lastIndexOf('-') + 1);
}

// Quién está en un punto (o null)
function personaEnPuesto(lugar) {
    const data = window.ocupacion[lugar];
    if (!data) return null;
    return data.teacher || (data.asistentes && data.asistentes[0]) || null;
}

// Convierte datos viejos (varias personas en un punto) a la regla nueva
function normalizarOcupacion() {
    let cambio = false;
    for (const [lugar, data] of Object.entries(window.ocupacion)) {
        const limpio = rolDelPuesto(lugar) === 'teacher'
            ? { teacher: data.teacher || null, asistentes: [] }
            : { teacher: null, asistentes: (data.asistentes || []).slice(0, 1) };
        if (!limpio.teacher && !limpio.asistentes.length) {
            delete window.ocupacion[lugar];
            cambio = true;
        } else if (JSON.stringify(limpio) !== JSON.stringify(data)) {
            window.ocupacion[lugar] = limpio;
            cambio = true;
        }
    }
    return cambio;
}

function cargarAsignacionesGuardadas() {
    window.ocupacion = window.bd.obtenerOcupacion();
    if (normalizarOcupacion()) window.bd.guardarOcupacion(window.ocupacion);
    sincronizarPersonasUsadas();
    actualizarIndicadoresMapa();
}

function guardarAsignaciones() {
    window.bd.guardarOcupacion(window.ocupacion);
    sincronizarPersonasUsadas();
}

// Pinta cada punto: amarillo = Teacher, rosa = Teacher Aide (claro si está libre)
function actualizarIndicadoresMapa() {
    document.querySelectorAll('.circulo').forEach(el => {
        const lugar = el.id;
        el.style.backgroundColor = '';
        el.style.boxShadow = '';
        el.classList.toggle('puesto-teacher', rolDelPuesto(lugar) === 'teacher');
        el.classList.toggle('puesto-aide', rolDelPuesto(lugar) !== 'teacher');
        el.classList.toggle('ocupado', !!personaEnPuesto(lugar));
        el.classList.toggle('seleccionado', lugar === window.lugarSeleccionado);
    });
}

// Atenúa la lista que no corresponde al puesto seleccionado
function actualizarListasSegunPuesto() {
    const rol = window.lugarSeleccionado ? rolDelPuesto(window.lugarSeleccionado) : null;
    document.getElementById('lista-teachers')?.classList.toggle('asig-bloqueada', rol === 'asistente');
    document.getElementById('lista-asistentes')?.classList.toggle('asig-bloqueada', rol === 'teacher');
}

function mostrarInfoLugar() {
    const infoLugar = document.getElementById('infoLugar');
    if (!infoLugar) return;
    const lugar = window.lugarSeleccionado;
    if (!lugar) {
        infoLugar.innerText = 'Selecciona un lugar';
        return;
    }
    const esTeacher = rolDelPuesto(lugar) === 'teacher';
    const persona = personaEnPuesto(lugar);
    infoLugar.innerHTML = `<strong>Salón ${salonDelPuesto(lugar)}</strong> · Puesto ${numeroDelPuesto(lugar)}
        <span class="asig-rol ${esTeacher ? 'teacher' : 'aide'}">${esTeacher ? 'Teacher' : 'Teacher Aide'}</span>
        ${persona
            ? `<span class="asig-ocupante">Ocupado por <strong>${persona}</strong>
                 <button class="asig-quitar" onclick="quitarAsignacion('${lugar}')"><i class="fas fa-times"></i> Quitar</button></span>`
            : `<span class="asig-ocupante libre">Libre: elige un ${esTeacher ? 'Teacher' : 'Teacher Aide'} de la lista</span>`}`;
}

function limpiarSeleccion() {
    window.lugarSeleccionado = null;
    mostrarInfoLugar();
    actualizarListasSegunPuesto();
    actualizarIndicadoresMapa();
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
    actualizarIndicadoresMapa();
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
    mostrarInfoLugar();
    actualizarListasSegunPuesto();
    actualizarIndicadoresMapa();
}

function asignar(nombre, tipo) {
    const lugar = window.lugarSeleccionado;
    if (!lugar) {
        alert('Primero selecciona un punto del salón en el mapa');
        return;
    }

    const rol = rolDelPuesto(lugar);
    if (tipo !== rol) {
        alert(rol === 'teacher'
            ? 'El puesto 1 (amarillo) es solo para el Teacher.'
            : `Los puestos 2 y 3 (rosa) son solo para Teacher Aides.`);
        return;
    }

    if (!window.asistenciaCheckin) {
        alert('Error: Módulo de asistencia no disponible');
        return;
    }

    if (!window.asistenciaCheckin.estaDisponible(nombre)) {
        alert(`${nombre} no ha marcado asistencia. Ve a "Listas de Asistencias" primero.`);
        return;
    }

    if (estaUsada(nombre, tipo)) {
        alert(`${nombre} ya está asignado a otro puesto`);
        return;
    }

    // Si el punto ya tiene a alguien, se reemplaza (esa persona queda libre)
    const anterior = personaEnPuesto(lugar);
    if (anterior && !confirm(`El puesto ya lo tiene ${anterior}. ¿Cambiarlo por ${nombre}?`)) return;

    window.ocupacion[lugar] = tipo === 'teacher'
        ? { teacher: nombre, asistentes: [] }
        : { teacher: null, asistentes: [nombre] };

    guardarAsignaciones();
    refrescarMapaConDisponibles();
    limpiarSeleccion();
}

function quitarAsignacion(lugar) {
    const persona = personaEnPuesto(lugar);
    if (!persona) return;
    if (!confirm(`¿Quitar a ${persona} del salón ${salonDelPuesto(lugar)}?`)) return;
    delete window.ocupacion[lugar];
    guardarAsignaciones();
    refrescarMapaConDisponibles();
    mostrarInfoLugar();
    actualizarIndicadoresMapa();
}

function configurarTooltips() {
    const tooltip = document.getElementById('tooltip');
    if (!tooltip) return;

    document.querySelectorAll('.circulo').forEach(c => {
        if (c.dataset.tooltip) return;          // no repetir los eventos
        c.dataset.tooltip = '1';
        c.addEventListener('mousemove', (e) => {
            const lugar = e.target.id;
            const salon = salonDelPuesto(lugar);
            const puestos = [1, 2, 3].map(n => personaEnPuesto(`${salon}-${n}`));
            const aides = puestos.slice(1).filter(Boolean).length;
            tooltip.innerHTML = `<b>Salón ${salon}</b><br>
                Teacher: ${puestos[0] || '<i>falta</i>'}<br>
                Aides (${aides}/2): ${puestos.slice(1).filter(Boolean).join(', ') || '<i>ninguno</i>'}`;
            tooltip.style.display = 'block';
            tooltip.style.left = (e.pageX + 10) + 'px';
            tooltip.style.top = (e.pageY + 10) + 'px';
        });
        c.addEventListener('mouseleave', () => tooltip.style.display = 'none');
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
window.quitarAsignacion = quitarAsignacion;
window.refrescarMapaConDisponibles = refrescarMapaConDisponibles;

console.log('mapa.js cargado');