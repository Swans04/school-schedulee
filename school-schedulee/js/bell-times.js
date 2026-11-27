// ==================== РЕДАКТОР ЗВОНКОВ ====================
function renderBellTimesEditor() {
    const grid = document.getElementById('bellTimesGrid');
    grid.innerHTML = '';
    for (let i = 0; i < lessonsPerDay; i++) {
        const row = document.createElement('div');
        row.className = 'bell-time-row';
        const time = bellTimes[i] || DEFAULT_BELL_TIMES[i] || '';
        const parts = time.split(' - ');
        row.innerHTML =
            '<label>' + (i + 1) + ' урок:</label>' +
            '<input type="text" id="bellStart' + i + '" value="' + escapeHtml(parts[0] || '') + '" placeholder="08:00">' +
            '<span>—</span>' +
            '<input type="text" id="bellEnd' + i + '" value="' + escapeHtml(parts[1] || '') + '" placeholder="08:40">';
        grid.appendChild(row);
    }
}

async function saveBellTimes() {
    if (!checkAdmin()) return;
    const newTimes = [];
    for (let i = 0; i < lessonsPerDay; i++) {
        const startEl = document.getElementById('bellStart' + i);
        const endEl = document.getElementById('bellEnd' + i);
        if (!startEl || !endEl) continue;
        const start = startEl.value.trim();
        const end = endEl.value.trim();
        if (!start || !end) {
            showNotification('Заполните все интервалы', 'error');
            return;
        }
        newTimes.push(start + ' - ' + end);
    }
    bellTimes = newTimes;
    await saveSettingsToFirestore();
    renderSchedule();
    showNotification('Звонки сохранены', 'success');
}

async function resetBellTimes() {
    if (!checkAdmin()) return;
    if (!confirm('Сбросить звонки по умолчанию?')) return;
    bellTimes = [...DEFAULT_BELL_TIMES];
    await saveSettingsToFirestore();
    renderBellTimesEditor();
    renderSchedule();
    showNotification('Звонки сброшены', 'success');
}