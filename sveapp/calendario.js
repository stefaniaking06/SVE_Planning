// ===== CALENDARIO Y RELOJ DEL INICIO =====
// Muestra el mes, marca los días con registros de asistencia
// y, al seleccionar un día, enseña sus asistencias y guardias.

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

const NOMBRES_ZONAS = { banos: 'Baños', escaleras: 'Escaleras', balla: 'Valla', receso: 'Receso' };

let mesVisible = new Date().getMonth();
let anioVisible = new Date().getFullYear();
let fechaSeleccionada = fechaATexto(new Date());
