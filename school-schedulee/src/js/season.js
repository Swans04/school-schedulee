// ==================== ЗИМНИЙ СЕЗОН ====================
// Снег живёт с 20 ноября по конец февраля и снимается сам в полночь 1 марта.
// Приветствие — с 20 ноября по 20 января.
// Принудительно: ?ny=1, выключить: ?ny=0.

function isNewYearSeason(date) {
    const month = date.getMonth();
    const day = date.getDate();
    return (month === 10 && day >= 20) || month === 11 || month === 0 || month === 1;
}

function isNewYearGreeting(date) {
    const month = date.getMonth();
    const day = date.getDate();
    return (month === 10 && day >= 20) || month === 11 || (month === 0 && day <= 20);
}

// ---------- Снег на canvas, как в Flake ----------

function startSnowfall(staticMode) {
    const canvas = document.createElement('canvas');
    canvas.className = 'snow-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    let width = 0;
    let height = 0;
    let particles = [];
    let frame = 0;
    let last = 0;
    let running = true;

    function spawn(randomY) {
        const r = 1.1 + Math.random() * 3.1;
        return {
            x: Math.random() * width,
            y: randomY ? Math.random() * height : -10 - Math.random() * 40,
            r,
            vy: 18 + r * 11,
            phase: Math.random() * Math.PI * 2,
            swing: 6 + Math.random() * 22,
            alpha: 0.35 + Math.random() * 0.55,
            rot: Math.random() * Math.PI * 2,
            vr: (Math.random() - 0.5) * 1.4
        };
    }

    function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        canvas.style.width = width + 'px';
        canvas.style.height = height + 'px';
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const count = Math.max(28, Math.min(110, Math.round((width * height) / 14000)));
        particles = Array.from({ length: count }, () => spawn(true));
    }

    function drawCircle(x, y, r, alpha, light) {
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        if (light) {
            ctx.fillStyle = 'rgba(122, 158, 196, 0.75)';
            ctx.fill();
            ctx.beginPath();
            ctx.arc(x - r * 0.2, y - r * 0.2, r * 0.55, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
            ctx.fill();
        } else {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
            ctx.fill();
        }
    }

    function drawCrystal(x, y, r, rot, alpha, light) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.globalAlpha = alpha;
        ctx.lineCap = 'round';

        for (let pass = 0; pass < 2; pass++) {
            ctx.beginPath();
            for (let arm = 0; arm < 6; arm++) {
                ctx.save();
                ctx.rotate((Math.PI / 3) * arm);
                ctx.moveTo(0, 0);
                ctx.lineTo(0, -r);
                ctx.moveTo(0, -r * 0.62);
                ctx.lineTo(-r * 0.26, -r * 0.8);
                ctx.moveTo(0, -r * 0.62);
                ctx.lineTo(r * 0.26, -r * 0.8);
                ctx.restore();
            }
            if (pass === 0 && light) {
                ctx.strokeStyle = 'rgba(122, 158, 196, 0.7)';
                ctx.lineWidth = Math.max(1.1, r * 0.3);
            } else {
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
                ctx.lineWidth = Math.max(0.6, r * 0.18);
            }
            ctx.stroke();
        }

        ctx.restore();
    }

    function render(now, dt) {
        const light = document.documentElement.getAttribute('data-theme') !== 'dark';
        ctx.clearRect(0, 0, width, height);

        for (const p of particles) {
            p.y += p.vy * dt;
            p.x += Math.sin(now * 0.0007 + p.phase) * p.swing * dt;
            p.rot += p.vr * dt;
            if (p.y > height + 12) {
                Object.assign(p, spawn(false));
                p.x = Math.random() * width;
            }
            if (p.x < -12) p.x = width + 12;
            if (p.x > width + 12) p.x = -12;

            if (p.r > 2.4) {
                drawCrystal(p.x, p.y, p.r * 2.1, p.rot, p.alpha, light);
            } else {
                drawCircle(p.x, p.y, p.r, p.alpha, light);
            }
        }
    }

    function tick(now) {
        if (!running) return;
        const dt = Math.min((now - last) / 1000 || 0.016, 0.05);
        last = now;
        render(now, dt);
        frame = requestAnimationFrame(tick);
    }

    resize();

    if (staticMode) {
        render(performance.now(), 0);
        return function stop() {
            running = false;
            canvas.remove();
        };
    }

    window.addEventListener('resize', resize);
    frame = requestAnimationFrame(tick);

    return function stop() {
        running = false;
        cancelAnimationFrame(frame);
        window.removeEventListener('resize', resize);
        canvas.remove();
    };
}

function initSeason() {
    if (typeof document === 'undefined') return;

    const params = new URLSearchParams(window.location.search);
    if (params.get('ny') === '0') return;

    const forced = params.get('ny') === '1';
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let stopSnow = null;

    function setSnow(active) {
        if (active && !stopSnow) {
            stopSnow = startSnowfall(reduced);
        } else if (!active && stopSnow) {
            stopSnow();
            stopSnow = null;
        }
    }

    function applySeason() {
        const now = new Date();
        const winter = forced || isNewYearSeason(now);
        const greeting = forced || isNewYearGreeting(now);

        if (winter) {
            document.documentElement.setAttribute('data-season', 'ny');
        } else {
            document.documentElement.removeAttribute('data-season');
        }
        setSnow(winter);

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
    startSnowfall,
    initSeason
});
