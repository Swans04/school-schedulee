// ==================== ЛЕНДИНГ ====================
function initLanding() {
    const path = window.location.pathname.replace(/^\/+|\/+$/g, '');
    const landingView = document.getElementById('landingView');
    const appView = document.getElementById('appView');
    if (!landingView || !appView) return;

    const isLanding = !path || path === 'index' || path === 'index.html' || path === 'migrate.html';

    if (isLanding) {
        landingView.style.display = 'block';
        appView.style.display = 'none';
        document.title = 'Школьное Расписание — платформа для школ';
    } else {
        landingView.style.display = 'none';
        appView.style.display = 'block';
    }
}

document.addEventListener('DOMContentLoaded', initLanding);

// --- экспорт для inline-обработчиков и соседних модулей ---
Object.assign(typeof window !== 'undefined' ? window : globalThis, {
    initLanding
});
