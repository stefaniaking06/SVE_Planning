// ===== CALENDARIO Y RELOJ DEL INICIO =====
// Muestra el mes, marca los días con registros de asistencia
// y, al seleccionar un día, enseña sus asistencias y guardias.

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

const NOMBRES_ZONAS = { banos: 'Baños', escaleras: 'Escaleras', balla: 'Valla', receso: 'Receso' };

let mesVisible = new Date().getMonth();
let anioVisible = new Date().getFullYear();
let fechaSeleccionada = fechaATexto(new Date());

// Convierte un Date a "AAAA-MM-DD" usando la hora local (no UTC)
function fechaATexto(d) {
    const mes = String(d.getMonth() + 1).padStart(2, '0');
    const dia = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mes}-${dia}`;
}

function textoAFecha(texto) {
    const [a, m, d] = texto.split('-').map(Number);
    return new Date(a, m - 1, d);
}

function escaparHtml(texto) {
    return String(texto ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// ----- Calendario -----
function renderizarCalendario() {
    document.getElementById('cal-titulo').innerText = `${MESES[mesVisible]} ${anioVisible}`;

    const primerDiaSemana = new Date(anioVisible, mesVisible, 1).getDay();      // 0 = domingo
    const diasDelMes = new Date(anioVisible, mesVisible + 1, 0).getDate();
    const diasMesAnterior = new Date(anioVisible, mesVisible, 0).getDate();

    // Días con registros (para los puntitos)
    const desde = fechaATexto(new Date(anioVisible, mesVisible, 1));
    const hasta = fechaATexto(new Date(anioVisible, mesVisible, diasDelMes));
    const conRegistros = new Set(window.bd.diasConRegistros(desde, hasta));
    const hoy = fechaATexto(new Date());

    const contenedor = document.getElementById('cal-dias');
    contenedor.innerHTML = '';

    // 6 semanas x 7 días = 42 casillas
    for (let i = 0; i < 42; i++) {
        const numero = i - primerDiaSemana + 1;
        const fecha = new Date(anioVisible, mesVisible, numero);
        const texto = fechaATexto(fecha);
        const esOtroMes = numero < 1 || numero > diasDelMes;

        const dia = document.createElement('div');
        dia.className = 'cal-dia';
        dia.innerText = esOtroMes ? (numero < 1 ? diasMesAnterior + numero : numero - diasDelMes) : numero;

        if (esOtroMes) dia.classList.add('otro-mes');
        if (texto === hoy) dia.classList.add('hoy');
        if (texto === fechaSeleccionada) dia.classList.add('seleccionado');
        if (conRegistros.has(texto)) dia.classList.add('con-eventos');

        dia.addEventListener('click', () => seleccionarDia(texto));
        contenedor.appendChild(dia);
    }
}

function seleccionarDia(texto) {
    fechaSeleccionada = texto;
    const fecha = textoAFecha(texto);
    // Si el día es de otro mes, cambiar a ese mes
    mesVisible = fecha.getMonth();
    anioVisible = fecha.getFullYear();
    renderizarCalendario();
    mostrarEventos(texto);
}

function cambiarMes(cantidad) {
    mesVisible += cantidad;
    if (mesVisible < 0) { mesVisible = 11; anioVisible--; }
    if (mesVisible > 11) { mesVisible = 0; anioVisible++; }
    renderizarCalendario();
}

// ----- Panel de eventos del día -----
function mostrarEventos(texto) {
    const fecha = textoAFecha(texto);
    let titulo = fecha.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    titulo = titulo.charAt(0).toUpperCase() + titulo.slice(1);
    document.getElementById('cal-dia-seleccionado').innerText = titulo;

    const asistencias = window.bd.asistenciasDelDia(texto).filter(a => a.estado);
    const guardias = window.bd.guardiasDelDia(texto);
    const lista = document.getElementById('cal-eventos');

    let html = '';
    asistencias
        .sort((a, b) => a.nombre.localeCompare(b.nombre))
        .forEach(a => {
            const presente = a.estado === 'presente';
            html += `<div class="cal-evento">
                <span class="cal-punto ${presente ? '' : 'ausente'}"></span>
                <span class="cal-evento-hora">${presente ? escaparHtml(a.hora || '--:--') : 'Ausente'}</span>
                <span class="cal-evento-texto">${escaparHtml(a.nombre)}${!presente && a.justificacion ? ` <small>(${escaparHtml(a.justificacion)})</small>` : ''}</span>
            </div>`;
        });

    for (const [zona, nombres] of Object.entries(guardias)) {
        html += `<div class="cal-evento">
            <span class="cal-punto guardia"></span>
            <span class="cal-evento-hora">Guardia</span>
            <span class="cal-evento-texto">${escaparHtml(NOMBRES_ZONAS[zona] || zona)}: ${nombres.map(escaparHtml).join(', ')}</span>
        </div>`;
    }

    lista.innerHTML = html || '<p class="cal-vacio">Sin registros este día</p>';
}

// ----- Reloj, fecha y saludo -----
function actualizarReloj() {
    const ahora = new Date();
    document.getElementById('reloj').innerText = ahora.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

    let fecha = ahora.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
    document.getElementById('inicio-fecha').innerText = fecha.charAt(0).toUpperCase() + fecha.slice(1);

    const hora = ahora.getHours();
    const saludo = hora < 12 ? 'Buenos días' : (hora < 19 ? 'Buenas tardes' : 'Buenas noches');
    let usuario = '';
    try { usuario = localStorage.getItem('usuarioActual') || ''; } catch (e) { }
    document.getElementById('inicio-saludo').innerText = usuario ? `${saludo}, ${usuario}` : saludo;
}

// ----- Números del Inicio (siempre del día de hoy) -----
function actualizarDashboard() {
    const hoy = fechaATexto(new Date());
    const todos = [...TODOS_TEACHERS, ...TODOS_ASISTENTES];
    const registros = window.bd.asistenciasDelDia(hoy);
    const presentes = registros.filter(r => r.estado === 'presente').length;
    const ausentes = registros.filter(r => r.estado === 'ausente').length;
    const guardias = Object.values(window.bd.guardiasDelDia(hoy)).reduce((total, nombres) => total + nombres.length, 0);

    document.getElementById('total-personas-dash').innerText = presentes;
    document.getElementById('total-ausentes-dash').innerText = ausentes;
    document.getElementById('total-pendientes-dash').innerText = Math.max(todos.length - presentes - ausentes, 0);
    document.getElementById('total-guardias-dash').innerText = guardias;
}

// Para que otras pantallas puedan refrescar el calendario
window.refrescarCalendario = () => {
    renderizarCalendario();
    mostrarEventos(fechaSeleccionada);
    actualizarDashboard();
};

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('cal-anterior').addEventListener('click', () => cambiarMes(-1));
    document.getElementById('cal-siguiente').addEventListener('click', () => cambiarMes(1));
    document.getElementById('cal-hoy').addEventListener('click', () => seleccionarDia(fechaATexto(new Date())));

    // Al volver al Inicio desde el menú, refrescar con los datos nuevos
    document.querySelector('.menu a[data-section="dashboard"]')?.addEventListener('click', window.refrescarCalendario);

    seleccionarDia(fechaSeleccionada);
    actualizarDashboard();
    actualizarReloj();
    setInterval(actualizarReloj, 1000);
});

console.log('calendario.js cargado');