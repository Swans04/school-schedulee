// ==================== ПЕРЕКЛЮЧАТЕЛЬ ТЕМЫ ====================
function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('theme', next);
    updateThemeButton();
}

function updateThemeButton() {
    const btn = document.getElementById('themeBtn');
    if (!btn) return;
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    btn.textContent = current === 'dark' ? 'Светлая' : 'Тёмная';
}

document.addEventListener('DOMContentLoaded', updateThemeButton);

// --- экспорт для inline-обработчиков и соседних модулей ---
Object.assign(typeof window !== 'undefined' ? window : globalThis, {
    toggleTheme, updateThemeButton
});
