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