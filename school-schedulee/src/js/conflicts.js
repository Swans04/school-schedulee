// ==================== КОНФЛИКТЫ РАСПИСАНИЯ ====================
// Чистая функция: получает уроки одного дня и находит занятых дважды
// учителей и кабинеты. Ничего не знает про DOM и Firestore.

function splitTeachers(value) {
    return String(value || '')
        .split('/')
        .map(s => s.trim())
        .filter(Boolean);
}

function findConflicts(lessons) {
    const byTeacher = {};
    const byRoom = {};

    lessons.forEach(lesson => {
        if (lesson.cancel) return;

        splitTeachers(lesson.teacher).forEach(teacher => {
            const key = lesson.lesson + '|' + teacher;
            if (!byTeacher[key]) byTeacher[key] = { lesson: lesson.lesson, value: teacher, classes: [] };
            byTeacher[key].classes.push(lesson.class);
        });

        if (lesson.room) {
            const key = lesson.lesson + '|' + lesson.room;
            if (!byRoom[key]) byRoom[key] = { lesson: lesson.lesson, value: lesson.room, classes: [] };
            byRoom[key].classes.push(lesson.class);
        }
    });

    const conflicts = [];

    Object.values(byTeacher).forEach(item => {
        const unique = [...new Set(item.classes)];
        if (unique.length > 1) {
            conflicts.push({ type: 'teacher', lesson: item.lesson, value: item.value, classes: unique });
        }
    });

    Object.values(byRoom).forEach(item => {
        const unique = [...new Set(item.classes)];
        if (unique.length > 1) {
            conflicts.push({ type: 'room', lesson: item.lesson, value: item.value, classes: unique });
        }
    });

    return conflicts.sort((a, b) => a.lesson - b.lesson);
}

function conflictText(conflict) {
    const who = conflict.type === 'teacher'
        ? 'Учитель ' + conflict.value
        : 'Кабинет ' + conflict.value;
    return who + ': ' + conflict.classes.join(', ') + ' — урок ' + (conflict.lesson + 1);
}

// --- экспорт для inline-обработчиков и соседних модулей ---
Object.assign(typeof window !== 'undefined' ? window : globalThis, {
    splitTeachers, findConflicts, conflictText
});
