// ==================== ЛЕНИВАЯ ЗАГРУЗКА АДМИНКИ ====================
// Гость не качает Firebase. SDK и auth.js подключаются только при входе
// или если в браузере осталась админская сессия.

let adminPromise = null;

function adminSessionHint() {
    try {
        return localStorage.getItem('schedule.admin') === '1';
    } catch (e) {
        return false;
    }
}

function loadAdmin() {
    if (window.__adminLoaded) return Promise.resolve();
    if (!adminPromise) {
        adminPromise = (async () => {
            await import('./firebase-init.js');
            await import('./auth.js');
            window.__adminLoaded = true;
        })().catch(error => {
            adminPromise = null;
            throw error;
        });
    }
    return adminPromise;
}

async function openLoginModal() {
    const loader = openLoginModal;
    try {
        await loadAdmin();
        if (window.openLoginModal !== loader) {
            window.openLoginModal();
        }
    } catch (error) {
        console.error('Не удалось загрузить вход:', error);
        showNotification('Не удалось загрузить вход. Проверьте сеть.', 'error');
    }
}

if (adminSessionHint()) {
    const restore = () => loadAdmin().catch(error => console.error('Сессия не восстановлена:', error));
    if ('requestIdleCallback' in window) requestIdleCallback(restore, { timeout: 2500 });
    else setTimeout(restore, 1200);
}

Object.assign(typeof window !== 'undefined' ? window : globalThis, {
    loadAdmin, openLoginModal
});
