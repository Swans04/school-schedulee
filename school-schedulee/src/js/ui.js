// ==================== ОБЩИЙ UI ====================
// Живёт отдельно от auth.js, чтобы публичная страница не грузила Firebase.

function refreshUI() {
    renderTeachersEditor();
    renderSubjectsEditor();
    renderClassesEditor();
    renderHolidaysEditor();
    updateLessonsCountUI();
    renderBellTimesEditor();
    updateFilterOptions();
    updateScheduleTitles();
    renderSchedule();
    renderMobileSchedule();
    updateConflicts();
    updateStats();
    renderTeacherMultiselect([]);
    initOverrideSelects();

    const overrideDate = document.getElementById('overrideDate');
    if (overrideDate && !overrideDate.value) {
        overrideDate.value = currentDate || todayISO();
    }
}

function checkAdmin() {
    if (!currentUser) {
        showNotification('Необходимо войти в систему', 'error');
        return false;
    }
    return true;
}

Object.assign(typeof window !== 'undefined' ? window : globalThis, {
    refreshUI, checkAdmin
});
