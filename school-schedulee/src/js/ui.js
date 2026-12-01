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

function refreshClassOptions() {
    const fill = (select, values, placeholder) => {
        if (!select) return;
        const current = select.value;
        select.innerHTML = '';
        if (placeholder) {
            const opt = document.createElement('option');
            opt.value = '';
            opt.textContent = placeholder;
            select.appendChild(opt);
        }
        values.forEach(value => {
            const opt = document.createElement('option');
            opt.value = value;
            opt.textContent = value;
            select.appendChild(opt);
        });
        select.value = values.includes(current) ? current : (placeholder ? '' : (values[0] || ''));
    };

    fill(document.getElementById('adminClass'), CLASSES);
    fill(document.getElementById('overrideClass'), CLASSES);
    fill(document.getElementById('filterClass'), CLASSES, 'Все классы');
    fill(document.getElementById('bellClassSelect'), CLASSES, 'Все классы');

    const mobile = document.getElementById('mobileClassSelect');
    if (mobile) {
        const preferred = mobile.value || getSavedClass();
        fill(mobile, CLASSES);
        if (CLASSES.includes(preferred)) mobile.value = preferred;
    }

    const sticky = document.getElementById('stickyClass');
    if (sticky) {
        const preferred = sticky.value || (mobile ? mobile.value : '');
        fill(sticky, CLASSES);
        if (CLASSES.includes(preferred)) sticky.value = preferred;
    }

    const lesson = document.getElementById('adminLesson');
    if (lesson) {
        const current = lesson.value;
        lesson.innerHTML = '';
        for (let i = 0; i < lessonsPerDay; i++) {
            const opt = document.createElement('option');
            opt.value = i;
            opt.textContent = (i + 1) + ' урок';
            lesson.appendChild(opt);
        }
        if (current !== '' && parseInt(current) < lessonsPerDay) lesson.value = current;
    }
}

function refreshUI() {
    updateSchoolIdentity();
    renderTeachersEditor();
    renderSubjectsEditor();
    renderClassesEditor();
    renderHolidaysEditor();
    updateLessonsCountUI();
    refreshClassOptions();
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
    openAdminPanel, closeAdminPanel, updateSchoolIdentity, refreshClassOptions, refreshUI, checkAdmin
});
