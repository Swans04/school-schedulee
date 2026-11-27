// ==================== ЗИМНИЙ СЕЗОН ====================
// Снег живёт с 20 ноября по конец февраля и снимается сам в полночь 1 марта.
// Новогоднее приветствие — только декабрь и до 20 января.
// Принудительно: ?ny=1, выключить: ?ny=0.

function isNewYearSeason(date) {
    const month = date.getMonth();
    const day = date.getDate();
    // Ноябрь с 20-го, декабрь, январь, февраль — до конца зимы.
    return (month === 10 && day >= 20) || month === 11 || month === 0 || month === 1;
}

function isNewYearGreeting(date) {
    const month = date.getMonth();
    const day = date.getDate();
    return (month === 10 && day >= 20) || month === 11 || (month === 0 && day <= 20);
}

function buildSnowLayer() {
    const layer = document.createElement('div');
    layer.className = 'snow-layer';
    layer.setAttribute('aria-hidden', 'true');

    const count = window.innerWidth <= 768 ? 16 : 26;
    for (let i = 0; i < count; i++) {
        const flake = document.createElement('span');
        flake.className = 'snowflake';
        flake.textContent = '❄';
        flake.style.left = (Math.random() * 100).toFixed(2) + 'vw';
        flake.style.fontSize = (8 + Math.random() * 10).toFixed(1) + 'px';
        flake.style.animationDuration = (9 + Math.random() * 11).toFixed(1) + 's';
        flake.style.animationDelay = (-Math.random() * 20).toFixed(1) + 's';
        flake.style.setProperty('--drift', (Math.random() * 8 - 4).toFixed(1) + 'vw');
        flake.style.opacity = (0.35 + Math.random() * 0.45).toFixed(2);
        layer.appendChild(flake);
    }

    return layer;
}

function initSeason() {
    if (typeof document === 'undefined') return;

    const params = new URLSearchParams(window.location.search);
    if (params.get('ny') === '0') return;

    const forced = params.get('ny') === '1';

    function applySeason() {
        const now = new Date();
        const winter = forced || isNewYearSeason(now);
        const greeting = forced || isNewYearGreeting(now);

        if (winter) {
            document.documentElement.setAttribute('data-season', 'ny');
            if (!document.querySelector('.snow-layer')) {
                document.body.appendChild(buildSnowLayer());
            }
        } else {
            document.documentElement.removeAttribute('data-season');
            const layer = document.querySelector('.snow-layer');
            if (layer) layer.remove();
        }

        const landing = document.querySelector('.landing-main');
        const existing = landing ? landing.querySelector('.ny-greeting') : null;

        if (greeting && landing && !existing) {
            const chip = document.createElement('div');
            chip.className = 'ny-greeting';
            chip.innerHTML = '<span aria-hidden="true">❄</span> С наступающим Новым годом';
            landing.prepend(chip);
        } else if (!greeting && existing) {
            existing.remove();
        }
    }

    function scheduleNextCheck() {
        if (forced) return;
        const now = new Date();
        const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 5);
        setTimeout(() => {
            applySeason();
            scheduleNextCheck();
        }, midnight - now);
    }

    applySeason();
    scheduleNextCheck();
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) applySeason();
    });
}

if (typeof document !== 'undefined') {
    initSeason();
}

Object.assign(typeof window !== 'undefined' ? window : globalThis, {
    isNewYearSeason,
    isNewYearGreeting,
    buildSnowLayer,
    initSeason
});
