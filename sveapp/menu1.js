document.addEventListener('DOMContentLoaded', () => {
    const menuLinks = document.querySelectorAll('.menu a[data-section]');
    const sections = document.querySelectorAll('.section');
    
    function cambiarSeccion(sectionId) {
        sections.forEach(s => s.classList.remove('active'));
        const activa = document.getElementById(sectionId);
        if (activa) activa.classList.add('active');
        menuLinks.forEach(link => {
            link.classList.remove('active');
            if (link.dataset.section === sectionId) link.classList.add('active');
        });
    }
    
    menuLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            if (link.dataset.section) cambiarSeccion(link.dataset.section);
        });
    });
    
    document.getElementById('logout-btn')?.addEventListener('click', () => window.location.href = 'index.html');
    
    const dashboard = document.getElementById('dashboard');
    if (dashboard && !dashboard.classList.contains('active')) {
        sections.forEach(s => s.classList.remove('active'));
        dashboard.classList.add('active');
    }
});