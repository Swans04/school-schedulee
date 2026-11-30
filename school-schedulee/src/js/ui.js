// ==================== ОБЩИЙ UI ====================
// Живёт отдельно от auth.js, чтобы публичная страница не грузила Firebase.

function updateSchoolIdentity() {
    const name = schoolName || 'Школьное Расписание';
    const logo = document.querySelector('.header .logo span');
    if (logo) logo.textContent = name;

    const print = document.getElementById('printSchool');
    if (print) print.textContent = schoolName || '';

    if (schoolName) {
        document.documentElement.style.setProperty('--school-name', JSON.stringify(schoolName));
    } else {
        document.documentElement.style.removeProperty('--school-name');
    }
}

function refreshUI() {
    updateSchoolIdentity();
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
    updateSchoolIdentity, refreshUI, checkAdmin
});
