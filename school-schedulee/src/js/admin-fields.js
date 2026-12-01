// ==================== ПОЛЕ ПРЕДМЕТА С ВЫПАДАЮЩИМ СПИСКОМ ====================

function subjectOptions() {
    const fromData = (typeof scheduleData !== 'undefined' ? scheduleData : [])
        .map(l => l.subject)
        .filter(Boolean);
    const base = (typeof subjectsList !== 'undefined' ? subjectsList : []);
    return Array.from(new Set([...base, ...fromData]))
        .filter(Boolean)
        .sort((a, b) => String(a).localeCompare(String(b), 'ru'));
}

function renderSubjectOptions(query) {
    const dropdown = document.getElementById('subjectComboDropdown');
    const input = document.getElementById('adminSubject');
    if (!dropdown) return;

    const q = String(query !== undefined ? query : (input ? input.value : '')).trim().toLowerCase();
    const options = subjectOptions().filter(subject => !q || subject.toLowerCase().includes(q));

    dropdown.innerHTML = '';
    options.forEach(subject => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'combo-option';
        button.textContent = subject;
        button.addEventListener('mousedown', (event) => {
            event.preventDefault();
            selectSubjectOption(subject);
        });
        dropdown.appendChild(button);
    });

    if (!options.length) {
        const empty = document.createElement('div');
        empty.className = 'combo-empty';
        empty.textContent = q
            ? 'Своего предмета нет в списке — можно оставить введённый текст.'
            : 'Список предметов пуст.';
        dropdown.appendChild(empty);
    }
}

function renderSubjectCombo() {
    renderSubjectOptions('');
}

function openSubjectCombo() {
    const dropdown = document.getElementById('subjectComboDropdown');
    if (!dropdown) return;
    renderSubjectOptions('');
    dropdown.classList.add('open');
}

function closeSubjectCombo() {
    const dropdown = document.getElementById('subjectComboDropdown');
    if (dropdown) dropdown.classList.remove('open');
}

function toggleSubjectCombo(event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    const dropdown = document.getElementById('subjectComboDropdown');
    if (!dropdown) return;
    if (dropdown.classList.contains('open')) closeSubjectCombo();
    else openSubjectCombo();
}

function onSubjectInput(value) {
    renderSubjectOptions(value);
    const dropdown = document.getElementById('subjectComboDropdown');
    if (dropdown) dropdown.classList.add('open');
}

function onSubjectKeyDown(event) {
    if (event.key === 'Escape') {
        event.stopPropagation();
        closeSubjectCombo();
        return;
    }
    if (event.key !== 'Enter') return;
    // Enter оставляет введённый текст как есть — можно писать свой предмет.
    closeSubjectCombo();
}

function selectSubjectOption(subject) {
    const input = document.getElementById('adminSubject');
    if (input) {
        input.value = subject;
        input.focus();
    }
    closeSubjectCombo();
    if (typeof scheduleAdminDraftSave === 'function') scheduleAdminDraftSave();
}

document.addEventListener('click', (event) => {
    const combo = document.getElementById('subjectCombo');
    if (combo && !combo.contains(event.target)) closeSubjectCombo();
});

// --- экспорт для inline-обработчиков и соседних модулей ---
Object.assign(typeof window !== 'undefined' ? window : globalThis, {
    subjectOptions, renderSubjectCombo, renderSubjectOptions, openSubjectCombo,
    closeSubjectCombo, toggleSubjectCombo, onSubjectInput, onSubjectKeyDown, selectSubjectOption
});
