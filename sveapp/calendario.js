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
