// ==================== ИНИЦИАЛИЗАЦИЯ ====================
document.addEventListener('DOMContentLoaded', () => {
    initAdminSelects();
    initMobileClassSelect();
    initFilters();
    setupContextMenu();
    setupKeyboard();
});

function initAdminSelects() {
    const daySel = document.getElementById('adminDay');
    daySel.innerHTML = '';
    DAYS.forEach((d, i) => {
        const opt = document.createElement('option');
        opt.value = i; opt.textContent = d;
        daySel.appendChild(opt);
    });

    renderAdminLessonSelect();

    const classSel = document.getElementById('adminClass');
    classSel.innerHTML = '';
    CLASSES.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c; opt.textContent = c;
        classSel.appendChild(opt);
    });
}