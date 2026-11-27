// ==================== УВЕДОМЛЕНИЯ ====================
function showNotification(message, type) {
    const notif = document.getElementById('notification');
    if (!notif) return;
    notif.textContent = message;
    notif.className = 'notification show ' + (type || '');
    setTimeout(() => notif.classList.remove('show'), 3000);
}