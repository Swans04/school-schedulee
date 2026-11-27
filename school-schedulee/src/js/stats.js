// ==================== СТАТИСТИКА ====================
function updateStats() {
    document.getElementById('statClasses').textContent = CLASSES.length;

    const teachers = new Set();
    scheduleData.forEach(l => {
        String(l.teacher || '')
            .split('/')
            .map(s => s.trim())
            .filter(Boolean)
            .forEach(t => teachers.add(t));
    });

    document.getElementById('statTeachers').textContent = teachers.size;
    document.getElementById('statLessons').textContent = scheduleData.length;
}

// --- экспорт для inline-обработчиков и соседних модулей ---
Object.assign(typeof window !== 'undefined' ? window : globalThis, {
    updateStats
});
