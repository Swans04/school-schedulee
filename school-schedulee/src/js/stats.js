// ==================== СТАТИСТИКА ====================
function updateStats() {
    document.getElementById('statClasses').textContent = CLASSES.length;
    document.getElementById('statTeachers').textContent = teachersList.length;
    document.getElementById('statLessons').textContent = scheduleData.length;
}

// --- экспорт для inline-обработчиков и соседних модулей ---
Object.assign(typeof window !== 'undefined' ? window : globalThis, {
    updateStats
});
