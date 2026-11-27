// ==================== УЧИТЕЛЯ И ПРЕДМЕТЫ ====================

function renderTeachersEditor() {
    const container = document.getElementById('teachersEditorList');
    if (!container) return;
    container.innerHTML = '';
    teachersList.forEach((t, i) => {
        const row = document.createElement('div');
        row.className = 'list-edit-row';
        row.innerHTML =
            '<span class="list-edit-value">' + escapeHtml(t) + '</span>' +
            '<button class="btn btn-danger btn-small" onclick="removeTeacher(' + i + ')">Удалить</button>';
        container.appendChild(row);
    });
}

function renderSubjectsEditor() {
    const container = document.getElementById('subjectsEditorList');
    if (!container) return;
    container.innerHTML = '';
    subjectsList.forEach((s, i) => {
        const row = document.createElement('div');
        row.className = 'list-edit-row';
        row.innerHTML =
            '<span class="list-edit-value">' + escapeHtml(s) + '</span>' +
            '<button class="btn btn-danger btn-small" onclick="removeSubject(' + i + ')">Удалить</button>';
        container.appendChild(row);
    });
}

async function addTeacher() {
    if (!checkAdmin()) return;
    const input = document.getElementById('newTeacherInput');
    const val = input.value.trim();
    if (!val) { showNotification('Введите имя учителя', 'error'); return; }
    if (teachersList.includes(val)) { showNotification('Уже есть в списке', 'error'); return; }
    teachersList.push(val);
    teachersList.sort();
    input.value = '';
    await saveTeachersToFirestore();
    renderTeachersEditor();
    updateFilterOptions();
    showNotification('Учитель добавлен', 'success');
}

async function removeTeacher(index) {
    if (!checkAdmin()) return;
    const name = teachersList[index];
    if (!confirm('Удалить учителя "' + name + '"?')) return;
    teachersList.splice(index, 1);
    await saveTeachersToFirestore();
    renderTeachersEditor();
    updateFilterOptions();
    showNotification('Учитель удалён', 'success');
}

async function addSubject() {
    if (!checkAdmin()) return;
    const input = document.getElementById('newSubjectInput');
    const val = input.value.trim();
    if (!val) { showNotification('Введите название предмета', 'error'); return; }
    if (subjectsList.includes(val)) { showNotification('Уже есть в списке', 'error'); return; }
    subjectsList.push(val);
    subjectsList.sort();
    input.value = '';
    await saveSubjectsToFirestore();
    renderSubjectsEditor();
    updateFilterOptions();
    showNotification('Предмет добавлен', 'success');
}

async function removeSubject(index) {
    if (!checkAdmin()) return;
    const name = subjectsList[index];
    if (!confirm('Удалить предмет "' + name + '"?')) return;
    subjectsList.splice(index, 1);
    await saveSubjectsToFirestore();
    renderSubjectsEditor();
    updateFilterOptions();
    showNotification('Предмет удалён', 'success');
}

// --- экспорт для inline-обработчиков и соседних модулей ---
Object.assign(typeof window !== 'undefined' ? window : globalThis, {
    renderTeachersEditor, renderSubjectsEditor, addTeacher, removeTeacher, addSubject, removeSubject
});
