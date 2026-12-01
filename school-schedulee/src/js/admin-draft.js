// ==================== ЧЕРНОВИК УРОКА ====================
// Автосохранение незавершённой формы урока в localStorage.
// В расписание ничего не пишется, пока администратор не нажмёт «Сохранить урок».

const ADMIN_DRAFT_PREFIX = 'schedule.adminDraft.';
let adminDraftRestoreAllowed = true;

function adminDraftKey() {
    if (!currentSchoolId) return null;
    const uid = currentUser && currentUser.uid ? currentUser.uid : 'anon';
    return ADMIN_DRAFT_PREFIX + currentSchoolId + '.' + uid;
}

function readAdminDraft() {
    const key = adminDraftKey();
    if (!key) return null;
    try {
        const raw = localStorage.getItem(key);
        if (!raw) return null;
        const data = JSON.parse(raw);
        if (!data || !Number.isInteger(data.day) || !Number.isInteger(data.lesson)) return null;
        if (typeof data.class !== 'string' || !data.class) return null;
        return data;
    } catch (e) {
        return null;
    }
}

function adminDraftData() {
    const subjectEl = document.getElementById('adminSubject');
    const roomEl = document.getElementById('adminRoom');
    const day = parseInt(document.getElementById('adminDay')?.value, 10);
    const lesson = parseInt(document.getElementById('adminLesson')?.value, 10);
    const cls = document.getElementById('adminClass')?.value || '';
    if (!Number.isInteger(day) || day < 0 || day > 4) return null;
    if (!Number.isInteger(lesson) || lesson < 0) return null;
    if (!cls) return null;

    return {
        day,
        lesson,
        class: cls,
        subject: subjectEl ? subjectEl.value.trim() : '',
        room: roomEl ? roomEl.value.trim() : '',
        teachers: typeof getSelectedTeachers === 'function' ? getSelectedTeachers() : [],
        savedAt: new Date().toISOString()
    };
}

function renderAdminDraftBar(savedAt) {
    const bar = document.getElementById('adminDraftBar');
    if (!bar) return;

    if (!savedAt) {
        bar.style.display = 'none';
        bar.innerHTML = '';
        return;
    }

    const date = new Date(savedAt);
    const time = isNaN(date.getTime())
        ? 'Черновик сохранён'
        : 'Черновик сохранён в ' + date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });

    bar.style.display = 'flex';
    bar.innerHTML =
        '<span>' + escapeHtml(time) + ' · сохраняется автоматически</span>' +
        '<button type="button" class="btn btn-secondary btn-small" onclick="clearAdminDraft({ notify: true })">Очистить</button>';
}

function scheduleAdminDraftSave() {
    if (!currentUser) return;
    const data = adminDraftData();
    if (!data || data.lesson >= (typeof lessonsPerDay !== 'undefined' ? lessonsPerDay : 99)) return;

    const key = adminDraftKey();
    if (!key) return;

    try {
        localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
        return;
    }
    renderAdminDraftBar(data.savedAt);
}

function clearAdminDraft(options) {
    const key = adminDraftKey();
    if (key) {
        try { localStorage.removeItem(key); } catch (e) { /* приватный режим */ }
    }
    renderAdminDraftBar(null);
    if (options && options.notify) showNotification('Черновик очищен', 'success');
}

function resetAdminDraftSession() {
    adminDraftRestoreAllowed = true;
}

function restoreAdminDraft() {
    if (!adminDraftRestoreAllowed || !currentUser) return false;
    adminDraftRestoreAllowed = false;

    const draft = readAdminDraft();
    if (!draft) {
        renderAdminDraftBar(null);
        return false;
    }

    const daySel = document.getElementById('adminDay');
    const lessonSel = document.getElementById('adminLesson');
    const classSel = document.getElementById('adminClass');
    if (!daySel || !lessonSel || !classSel) return false;

    if (!CLASSES.includes(draft.class)) {
        clearAdminDraft();
        return false;
    }

    daySel.value = String(draft.day);
    lessonSel.value = String(Math.min(draft.lesson, Math.max(0, lessonsPerDay - 1)));
    classSel.value = draft.class;

    const subjectEl = document.getElementById('adminSubject');
    const roomEl = document.getElementById('adminRoom');
    if (subjectEl) subjectEl.value = draft.subject || '';
    if (roomEl) roomEl.value = draft.room || '';

    if (typeof setSelectedTeachers === 'function') {
        setSelectedTeachers(Array.isArray(draft.teachers) ? draft.teachers : []);
    }
    if (typeof updateAdminContext === 'function') updateAdminContext();

    renderAdminDraftBar(draft.savedAt);
    showNotification('Восстановлен черновик урока. Можно продолжить.', 'success');
    return true;
}

function initAdminDraftAutosave() {
    ['adminDay', 'adminLesson', 'adminClass', 'adminSubject', 'adminRoom'].forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener('input', scheduleAdminDraftSave);
        el.addEventListener('change', scheduleAdminDraftSave);
    });
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAdminDraftAutosave);
} else {
    initAdminDraftAutosave();
}

// --- экспорт для inline-обработчиков и соседних модулей ---
Object.assign(typeof window !== 'undefined' ? window : globalThis, {
    adminDraftKey, readAdminDraft, scheduleAdminDraftSave, clearAdminDraft,
    restoreAdminDraft, resetAdminDraftSession
});
