// ==================== СТАТИСТИКА ====================
function updateStats() {
    document.getElementById('statClasses').textContent = CLASSES.length;
    document.getElementById('statTeachers').textContent = teachersList.length;
    document.getElementById('statLessons').textContent = scheduleData.length;
    const mode = document.getElementById('statMode');
    if (mode) mode.textContent = currentUser ? 'Редактирование' : 'Просмотр';
}

// --- экспорт для inline-обработчиков и соседних модулей ---
Object.assign(typeof window !== 'undefined' ? window : globalThis, {
    updateStats
});
