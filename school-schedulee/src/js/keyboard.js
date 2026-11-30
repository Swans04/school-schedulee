// ==================== ГОРЯЧИЕ КЛАВИШИ ====================
function setupKeyboard() {
    document.addEventListener('keydown', (e) => {
        if (typeof trapLoginFocus === 'function') trapLoginFocus(e);
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (typeof closeAdminPanel === 'function') closeAdminPanel();
            closeLoginModal();
            document.getElementById('contextMenu').classList.remove('active');
        }
        if (e.key === 'Enter' && document.getElementById('loginModal').classList.contains('active')) {
            performLogin();
        }
    });
}

// --- экспорт для inline-обработчиков и соседних модулей ---
Object.assign(typeof window !== 'undefined' ? window : globalThis, {
    setupKeyboard
});
