// ==================== ОБЩИЙ UI ====================
// Живёт отдельно от auth.js, чтобы публичная страница не грузила Firebase.

function openAdminPanel() {
    if (!currentUser) return;
    const panel = document.getElementById('adminPanel');
    const backdrop = document.getElementById('adminBackdrop');
    if (!panel) return;
    panel.style.display = 'block';
    panel.classList.add('open');
    document.body.classList.add('admin-open');
    if (backdrop) backdrop.classList.add('show');
    const first = panel.querySelector('button, select, input');
    if (first) first.focus({ preventScroll: true });
}

function closeAdminPanel() {
    const panel = document.getElementById('adminPanel');
    const backdrop = document.getElementById('adminBackdrop');
    if (panel) panel.classList.remove('open');
    document.body.classList.remove('admin-open');
    if (backdrop) backdrop.classList.remove('show');
    const toggle = document.getElementById('adminToggle');
    if (toggle) toggle.focus({ preventScroll: true });
}

function updateSchoolIdentity() {
    const name = schoolName || 'Школьное Расписание';
    const logo = document.querySelector('.header .logo span');
    if (logo) logo.textContent = name;

    const print = document.getElementById('printSchool');
    if (print) {
        const filterClass = document.getElementById('filterClass');
        const cls = filterClass && filterClass.value;
        print.textContent = [schoolName, cls].filter(Boolean).join(' · ');
    }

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
    openAdminPanel, closeAdminPanel, updateSchoolIdentity, refreshUI, checkAdmin
});
