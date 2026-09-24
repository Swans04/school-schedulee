// ==================== СТАТИСТИКА ====================
function updateStats() {
    document.getElementById('statClasses').textContent = CLASSES.length;
    document.getElementById('statTeachers').textContent = new Set(scheduleData.map(l => l.teacher)).size;
    document.getElementById('statLessons').textContent = scheduleData.length;
}