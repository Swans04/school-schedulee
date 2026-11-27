// ==================== УВЕДОМЛЕНИЯ ====================
let notificationTimer = null;

function hideNotification() {
    const notif = document.getElementById('notification');
    if (!notif) return;
    notif.classList.remove('show');
    notif.classList.remove('has-action');
}

function showNotification(message, type, action) {
    const notif = document.getElementById('notification');
    if (!notif) return;

    if (notificationTimer) clearTimeout(notificationTimer);
    notif.className = 'notification show ' + (type || '');

    if (action && typeof action.onClick === 'function') {
        notif.classList.add('has-action');
        notif.innerHTML = '<span>' + escapeHtml(message) + '</span>' +
            '<button type="button" class="notification-action">' + escapeHtml(action.label || 'Вернуть') + '</button>';
        const btn = notif.querySelector('.notification-action');
        btn.addEventListener('click', () => {
            hideNotification();
            action.onClick();
        }, { once: true });
        notificationTimer = setTimeout(hideNotification, 8000);
    } else {
        notif.textContent = message;
        notificationTimer = setTimeout(hideNotification, 3000);
    }
}

// --- экспорт для inline-обработчиков и соседних модулей ---
Object.assign(typeof window !== 'undefined' ? window : globalThis, {
    showNotification, hideNotification
});
