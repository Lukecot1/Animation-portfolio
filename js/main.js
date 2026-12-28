// ── Morphing cursor ──────────────────────────────────────────────────────────
const cursorEl    = document.getElementById('cursor');
const cursorShape = document.getElementById('cursor-shape');

// 12-point shapes in viewBox -4..4 (clockwise from top)
const CURSOR_CIRCLE = [
    [0,-3.5],[1.75,-3.03],[3.03,-1.75],[3.5,0],
    [3.03,1.75],[1.75,3.03],[0,3.5],[-1.75,3.03],
    [-3.03,1.75],[-3.5,0],[-3.03,-1.75],[-1.75,-3.03]
];

let cursorPts    = CURSOR_CIRCLE.map(p => [...p]);
let cursorTarget = CURSOR_CIRCLE;
let cursorHover  = false;
let cursorLastT  = null;

function cursorLerpPt(a, b, t) { return [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t]; }

window.addEventListener('mousemove', e => {
    cursorEl.style.left = e.clientX + 'px';
    cursorEl.style.top  = e.clientY + 'px';
});

document.addEventListener('mouseover', e => {
    const hit = !!e.target.closest('a, button, .panel:not(.expanded)');
    cursorHover = hit;
    cursorEl.classList.toggle('cursor--hover', hit);
});

function cursorTick(now) {
    const dt = cursorLastT ? Math.min((now - cursorLastT) / 1000, 0.05) : 0.016;
    cursorLastT = now;

    const speed = 1 - Math.exp(-10 * dt); // smooth return to circle
    cursorPts = cursorPts.map((cp, i) => cursorLerpPt(cp, cursorTarget[i], speed));

    if (cursorShape) {
        cursorShape.setAttribute('points',
            cursorPts.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ')
        );
    }
    requestAnimationFrame(cursorTick);
}
requestAnimationFrame(cursorTick);
// ─────────────────────────────────────────────────────────────────────────────

const panels = Array.from(document.querySelectorAll('.panel'));
const pageTitle = document.getElementById('page-title');

let hoveredPanelIndex = -1;


const CLOSED_W    = 20;
const CLOSED_H    = 20;
const CLOSED_H_PHONE = 14; // slim, but still easy to tap
const SCROLL_SCALE = 400;
const LERP_FACTOR  = 14;
const SNAP_DELAY   = 240;

let visualPos        = 0.0;
let targetPos        = 0.0;
let rafId            = null;
let lastTime         = null;
let snapTimer        = null;
let position         = 0;
let lastSnappedPanel = 0;
let mythLockEl       = null;
let mythDismissed    = false;
let mythVideos          = [];
let expandedPanelIndex  = -1;
let showreelVideoEl  = null;
let showreelPlayBool = null;
let explainerVideoEl = null;
let cookiesVideoEl   = null;
let cookiesPlayBool  = null;
let ryeVideoEl          = null;
let ryePlayBool         = null;
let pixelsVideoEl       = null;
let pixelsPlayBool      = null;
let divingboardVideoEl  = null;
let divingboardPlayBool = null;
let cyclingVideoEl      = null;
let cyclingPlayBool     = null;
let jellycatVideoEl     = null;
let jellycatPlayBool    = null;
let bolt6VideoEl        = null;
let bolt6PlayBool       = null;
let chinatownVideoEl    = null;
let chinatownPlayBool   = null;

const panelTitles = [
    'Showreel',                  // 0
    'Explainer Video',           // 1
    'Do you accept cookies?',    // 2
    'JellyCat',                  // 3
    '44 Pixels',                 // 4
    'Bolt 6',                    // 5
    'China Town',                // 6
    'Myth Studio',               // 7
    'Rye Lane Bagels',           // 8
    'Diving Board',              // 9
    'Present Model Management',  // 10
];

// Shareable address for each project, e.g. lukecottrell.co.uk/#jellycat
const panelSlugs = panelTitles.map(t => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));

// Every closed tab is a real button, named for screen readers but not on screen
panels.forEach((panel, i) => {
    const btn = document.createElement('button');
    btn.className = 'tab-label';
    btn.setAttribute('aria-label', panelTitles[i]);
    panel.prepend(btn);
});

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function typewriteTitle(text, el) {
    el = el || pageTitle;
    if (text === undefined || text === null) text = '';
    el.setAttribute('aria-label', text);
    el.innerHTML = '';
    let charIndex = 0;
    text.split(' ').forEach((word, wi) => {
        if (wi > 0) {
            const space = document.createElement('span');
            space.className = 'title-letter';
            space.textContent = '\u00A0';
            space.style.animationDelay = (charIndex * 45) + 'ms';
            el.appendChild(space);
            charIndex++;
        }
        const wordSpan = document.createElement('span');
        wordSpan.style.whiteSpace = 'nowrap';
        word.split('').forEach(char => {
            const span = document.createElement('span');
            span.className = 'title-letter';
            span.textContent = char;
            span.style.animationDelay = (charIndex * 45) + 'ms';
            wordSpan.appendChild(span);
            charIndex++;
        });
        el.appendChild(wordSpan);
    });
}

function isPortrait() {
    return window.innerWidth <= 768 || window.innerHeight > window.innerWidth;
}

function isPhone() {
    return window.innerWidth <= 430;
}

function renderWidths(fromIdx, toIdx, progress) {
    if (expandedPanelIndex >= 0) return;
    const portrait  = isPortrait();
    const closed    = isPhone() ? CLOSED_H_PHONE : portrait ? CLOSED_H : CLOSED_W;

    panels.forEach((panel, i) => {
        let grow, basis, radius;

        if (i === fromIdx) {
            grow   = 1 - progress;
            basis  = progress >= 1 ? closed : 0;
            radius = 24;
        } else if (toIdx >= 0 && i === toIdx) {
            grow   = progress;
            basis  = 0;
            radius = 24;
        } else {
            grow   = 0;
            basis  = closed + (i === hoveredPanelIndex ? 24 : 0);
            radius = 24;
        }

        panel.style.flexGrow     = grow;
        panel.style.flexShrink   = '0';
        panel.style.borderRadius = radius.toFixed(1) + 'px';
        panel.style.flexBasis    = basis + 'px';
        if (portrait) panel.style.width = '100%';
        else          panel.style.width = '';
    });

    panels.forEach(p => p.classList.remove('active'));
    const activeIdx = progress >= 1 ? toIdx : fromIdx;
    if (activeIdx >= 0) panels[activeIdx].classList.add('active');
}

function renderAt(prog) {
    const clamped = Math.max(0, Math.min(panels.length - 1, prog));
    const fromIdx = Math.floor(clamped);
    const t = clamped - fromIdx;
    if (t < 0.0001) renderWidths(fromIdx, -1, 0);
    else             renderWidths(fromIdx, fromIdx + 1, t);

    // Content opacity (+ scale on landscape only) driven by scroll position
    const portrait = isPortrait();
    panels.forEach((panel, i) => {
        const inner = panel.querySelector('.panel-inner:not(.myth-content-inner)');
        if (!inner) return;
        const p = Math.max(0, 1 - Math.abs(clamped - i));
        inner.style.opacity   = p;
        inner.style.transform = portrait ? '' : `scale(${0.88 + 0.12 * p})`;
    });

    if (showreelVideoEl && clamped > 0) {
        if (!showreelVideoEl.paused) showreelVideoEl.pause();
        if (!showreelVideoEl.muted) {
            showreelVideoEl.muted = true;
            const vb = document.getElementById('showreel-vol');
            if (vb) vb.classList.remove('unmuted');
        }
    }

    if (explainerVideoEl && Math.abs(clamped - 1) > 0) {
        if (!explainerVideoEl.paused) explainerVideoEl.pause();
        if (!explainerVideoEl.muted) {
            explainerVideoEl.muted = true;
            const vb = document.getElementById('explainer-vol');
            if (vb) vb.classList.remove('unmuted');
        }
    }

    if (cookiesVideoEl && Math.abs(clamped - 2) > 0) {
        if (!cookiesVideoEl.paused) cookiesVideoEl.pause();
        if (!cookiesVideoEl.muted) {
            cookiesVideoEl.muted = true;
            const vb = document.getElementById('cookies-vol');
            if (vb) vb.classList.remove('unmuted');
        }
    }

    if (jellycatVideoEl && Math.abs(clamped - 3) > 0) {
        if (!jellycatVideoEl.paused) jellycatVideoEl.pause();
        if (!jellycatVideoEl.muted) { jellycatVideoEl.muted = true; const vb = document.getElementById('jellycat-vol'); if (vb) vb.classList.remove('unmuted'); }
    }

    if (bolt6VideoEl && Math.abs(clamped - 5) > 0) {
        if (!bolt6VideoEl.paused) bolt6VideoEl.pause();
        if (!bolt6VideoEl.muted) { bolt6VideoEl.muted = true; const vb = document.getElementById('bolt6-vol'); if (vb) vb.classList.remove('unmuted'); }
    }

    if (chinatownVideoEl && Math.abs(clamped - 6) > 0) {
        if (!chinatownVideoEl.paused) chinatownVideoEl.pause();
        if (!chinatownVideoEl.muted) {
            chinatownVideoEl.muted = true;
            const vb = document.getElementById('chinatown-vol');
            if (vb) vb.classList.remove('unmuted');
        }
    }

    if (pixelsVideoEl && Math.abs(clamped - 4) > 0) {
        if (!pixelsVideoEl.paused) pixelsVideoEl.pause();
        if (!pixelsVideoEl.muted) { pixelsVideoEl.muted = true; const vb = document.getElementById('pixels-vol'); if (vb) vb.classList.remove('unmuted'); }
    }

    if (divingboardVideoEl && Math.abs(clamped - 9) > 0) {
        if (!divingboardVideoEl.paused) divingboardVideoEl.pause();
        if (!divingboardVideoEl.muted) { divingboardVideoEl.muted = true; const vb = document.getElementById('divingboard-vol'); if (vb) vb.classList.remove('unmuted'); }
    }

    if (cyclingVideoEl && Math.abs(clamped - 8) > 0) {
        if (!cyclingVideoEl.paused) cyclingVideoEl.pause();
        if (!cyclingVideoEl.muted) { cyclingVideoEl.muted = true; const vb = document.getElementById('cycling-vol'); if (vb) vb.classList.remove('unmuted'); }
    }

    if (ryeVideoEl && Math.abs(clamped - 8) > 0) {
        if (!ryeVideoEl.paused) ryeVideoEl.pause();
        if (!ryeVideoEl.muted) {
            ryeVideoEl.muted = true;
            const vb = document.getElementById('rye-vol');
            if (vb) vb.classList.remove('unmuted');
        }
    }

    if (Math.abs(clamped - 7) > 0 && mythVideos.length > 0 && mythVideos.some(v => !v.paused)) {
        stopAllMythVideos();
    }

    if (mythLockEl) {
        if (mythDismissed) {
            mythLockEl.style.opacity = 0;
            mythLockEl.style.pointerEvents = 'none';
        } else {
            mythLockEl.style.transition = '';
            const dist = Math.abs(clamped - 7);
            const p = Math.max(0, 1 - dist);
            mythLockEl.style.opacity = p;
            mythLockEl.style.transform = `scale(${0.88 + 0.12 * p})`;
            mythLockEl.style.pointerEvents = p > 0.5 ? 'auto' : 'none';
        }
    }
}

// ── Video loading ────────────────────────────────────────────────────────────
// Browsers only open about six connections to the video host at once, so loading
// every project together leaves the one on screen waiting. The project on screen
// loads first, then its neighbours; anything further away gives its connection back.
const PANEL_VIDEOS = {
    0: ['showreel-video'],  1: ['explainer-video'], 2: ['cookies-video'],   3: ['jellycat-video'],
    4: ['pixels-video'],    5: ['bolt6-video'],     6: ['chinatown-video'], 8: ['rye-video', 'cycling-video'],
    9: ['divingboard-video'],
};
const MYTH = 7;

function videosIn(idx) {
    if (idx === MYTH) return Array.from(document.querySelectorAll('.myth-video'));
    return (PANEL_VIDEOS[idx] || []).map(id => document.getElementById(id));
}

function loadVideo(v, preload = 'auto') {
    if (preload === 'auto' || v.dataset.src) v.preload = preload;
    if (v.dataset.src) { v.src = v.dataset.src; delete v.dataset.src; v.load(); }
}

function releaseVideo(v) {
    if (!v.getAttribute('src')) return;
    const b = v.buffered;
    const complete = v.duration && b.length === 1 && b.end(0) >= v.duration - 0.1;
    if (complete) return; // fully downloaded, costs nothing to keep
    v.dataset.src = v.getAttribute('src');
    v.pause();
    v.removeAttribute('src');
    v.load();
}

function releaseOthers(idx) {
    panels.forEach((_, i) => {
        const near = i === idx || (idx !== MYTH && i !== MYTH && Math.abs(i - idx) === 1);
        if (!near) videosIn(i).forEach(releaseVideo);
    });
}

// Once the project on screen can play, get the ones either side ready
let neighbourTimer = null;
function warmNeighbours(idx) {
    clearTimeout(neighbourTimer);
    // Not on touch devices (mobile data), nor beside Myth Studio, which needs five connections
    if (idx === MYTH || window.matchMedia('(pointer: coarse)').matches) return;
    neighbourTimer = setTimeout(function check() {
        if (videosIn(idx).some(v => v.readyState < 4)) { neighbourTimer = setTimeout(check, 400); return; }
        [idx + 1, idx - 1].forEach(i => {
            if (i >= 0 && i < panels.length && i !== MYTH) preloadPanel(i, 'metadata');
        });
    }, 400);
}

function preloadPanel(idx, preload = 'auto') {
    if (idx < 0 || idx >= panels.length) return;
    // Myth Studio is locked, so only fetch the file headers until someone starts on the password
    videosIn(idx).forEach(v => loadVideo(v, idx === MYTH ? 'metadata' : preload));
    if (idx === 10) {
        const iframe = document.getElementById('present-iframe');
        if (iframe && iframe.dataset.src) { iframe.src = iframe.dataset.src; delete iframe.dataset.src; }
    }
    panels[idx].querySelectorAll('img[data-src]').forEach(img => {
        img.src = img.dataset.src;
        delete img.dataset.src;
    });
}

// --- Lerp animation loop ---

function animTick(now) {
    const dt   = lastTime !== null ? Math.min((now - lastTime) / 1000, 0.05) : 1 / 60;
    lastTime   = now;

    const diff = targetPos - visualPos;

    if (Math.abs(diff) < 0.0006) {
        visualPos = targetPos;
        renderAt(visualPos);
        onSettled();
        rafId    = null;
        lastTime = null;
        return;
    }

    // Frame-rate-independent exponential lerp
    visualPos += diff * (1 - Math.exp(-LERP_FACTOR * dt));
    renderAt(visualPos);
    rafId = requestAnimationFrame(animTick);
}

function onSettled() {
    const snapped = Math.round(visualPos);
    if (snapped !== lastSnappedPanel) {
        typewriteTitle(panelTitles[snapped]);
        history.replaceState(null, '', snapped === 0 ? location.pathname + location.search : '#' + panelSlugs[snapped]);


        if (lastSnappedPanel === 7 && snapped !== 7) {
            if (mythLockEl) {
                mythLockEl.classList.remove('unlocked');
                mythLockEl.style.transition = '';
            }
            mythDismissed = false;
            document.getElementById('myth-content').classList.remove('revealed');
            const input = document.getElementById('myth-input');
            if (input) input.value = '';
            sessionStorage.removeItem('myth-unlocked');
        }

        const tryPause = v => { if (v && !v.paused) v.pause(); };
        const tryPlay = v => {
            if (!v) return;
            loadVideo(v);
            if (v.error) v.load();
            v.play().catch(() => {}); // starts as soon as enough has arrived
        };
        releaseOthers(snapped); // free the connections before asking for this one

        if (snapped === 0) tryPlay(showreelVideoEl);  else tryPause(showreelVideoEl);
        if (snapped === 1) tryPlay(explainerVideoEl); else tryPause(explainerVideoEl);
        if (snapped === 2) tryPlay(cookiesVideoEl);   else tryPause(cookiesVideoEl);
        if (snapped === 3) tryPlay(jellycatVideoEl);  else tryPause(jellycatVideoEl);
        if (snapped === 4) tryPlay(pixelsVideoEl);    else tryPause(pixelsVideoEl);
        if (snapped === 5) tryPlay(bolt6VideoEl);     else tryPause(bolt6VideoEl);
        if (snapped === 6) tryPlay(chinatownVideoEl); else tryPause(chinatownVideoEl);
        if (snapped === 8) { tryPlay(ryeVideoEl); tryPlay(cyclingVideoEl); }
        else { tryPause(ryeVideoEl); tryPause(cyclingVideoEl); }
        if (snapped === 9) tryPlay(divingboardVideoEl); else tryPause(divingboardVideoEl);

        const presentIframe = document.getElementById('present-iframe');
        if (snapped === 10 && presentIframe && presentIframe.dataset.src) {
            presentIframe.src = presentIframe.dataset.src;
            delete presentIframe.dataset.src;
        }

        const panelVideoMap = {
            0: showreelVideoEl,  1: explainerVideoEl, 2: cookiesVideoEl,
            3: jellycatVideoEl,  4: pixelsVideoEl,    5: bolt6VideoEl,
            6: chinatownVideoEl, 8: ryeVideoEl,       9: divingboardVideoEl,
        };
        trackVideoLoading(panelVideoMap[snapped] || null);

        lastSnappedPanel = snapped;
        position = snapped;

        preloadPanel(snapped);
        warmNeighbours(snapped);
    }
}

function startAnim() {
    if (!rafId) {
        lastTime = null;
        rafId = requestAnimationFrame(animTick);
    }
}

function moveTo(target) {
    targetPos = Math.max(0, Math.min(panels.length - 1, target));
    if (reducedMotion.matches) visualPos = targetPos;
    startAnim();
}

// --- Scroll ---

window.addEventListener('wheel', onWheel, { passive: false, capture: true });

function onWheel(e) {
    if (expandedPanelIndex >= 0) return;
    if (mobileMenu.classList.contains('open')) return;
    // The tabs run left to right, so a sideways trackpad swipe should move them too
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(delta) < 2) return;
    e.preventDefault();
    e.stopImmediatePropagation();

    targetPos = Math.max(0, Math.min(panels.length - 1, targetPos + delta / SCROLL_SCALE));
    startAnim();

    clearTimeout(snapTimer);
    snapTimer = setTimeout(() => moveTo(Math.round(targetPos)), SNAP_DELAY);
}

// --- Touch scroll (iOS / iPad) ---
let touchStartY = 0;
let touchStartTarget = 0;
let touchScrolled = false; // true when finger moved enough to be a scroll, not a tap

window.addEventListener('touchstart', (e) => {
    touchStartY = e.touches[0].clientY;
    touchStartTarget = targetPos;
    touchScrolled = false;
}, { passive: true });

window.addEventListener('touchmove', (e) => {
    if (expandedPanelIndex >= 0 || mobileMenu.classList.contains('open')) return;
    e.preventDefault();
    const deltaY = touchStartY - e.touches[0].clientY;
    if (Math.abs(deltaY) > 10) touchScrolled = true;
    targetPos = Math.max(0, Math.min(panels.length - 1,
        touchStartTarget + deltaY / (window.innerHeight * 0.3)));
    startAnim();
}, { passive: false });

window.addEventListener('touchend', (e) => {
    if (expandedPanelIndex >= 0 || mobileMenu.classList.contains('open')) return;
    clearTimeout(snapTimer);
    const snapped = Math.round(targetPos);
    moveTo(snapped);
    // Reset after click fires so the panel click handler can read the flag first
    setTimeout(() => { touchScrolled = false; }, 50);
    if (!e.target.closest('button, a')) {
        // Call play() directly here while we still have user-activation context
        const safePlay = v => {
            if (!v) return;
            if (v.dataset.src) {
                v.src = v.dataset.src;
                delete v.dataset.src;
                v.load();
                v.addEventListener('canplay', () => v.play().catch(() => {}), { once: true });
                return;
            }
            if (v.readyState < 3) {
                v.addEventListener('canplay', () => v.play().catch(() => {}), { once: true });
            } else {
                v.play().catch(() => {});
            }
        };
        const videosByPanel = {
            0: [showreelVideoEl],
            1: [explainerVideoEl],
            2: [cookiesVideoEl],
            3: [jellycatVideoEl],
            4: [pixelsVideoEl],
            5: [bolt6VideoEl],
            6: [chinatownVideoEl],
            9: [divingboardVideoEl],
        };
        (videosByPanel[snapped] || []).forEach(safePlay);
    }
});

// --- Click & Nav ---

function goTo(next) {
    if (next < 0 || next >= panels.length) return;
    moveTo(next);
}

panels.forEach((panel, i) => {
    panel.addEventListener('click', (e) => {
        if (touchScrolled) return; // Twitter/X in-app browser fires click after scroll
        if (panel.classList.contains('active')) {
            if (panel.classList.contains('expanded')) return;
            if (e.target.closest('button, a, input, video, canvas, iframe')) return;
            const expandBtn = panel.querySelector('.expand-btn');
            if (expandBtn) expandBtn.click();
            return;
        }
        panelSprings[i].target = 0;
        startSpring();
        preloadPanel(i);
        goTo(i);
    });
});

document.addEventListener('click', (e) => {
    if (expandedPanelIndex < 0) return;
    if (e.target.closest('.panel.expanded')) return;
    collapsePanel();
});

const navNameEl = document.querySelector('.nav-name');
function goHome() {
    if (expandedPanelIndex >= 0) collapsePanel(() => moveTo(0));
    else moveTo(0);
}
navNameEl.addEventListener('click', goHome);
navNameEl.addEventListener('touchend', (e) => { e.preventDefault(); goHome(); });

// Burger menu
const burgerBtn    = document.getElementById('burger-btn');
const mobileMenu   = document.getElementById('mobile-menu');
const mobileClose  = document.getElementById('mobile-menu-close');

function openMobileMenu() {
    mobileMenu.classList.add('open');
    burgerBtn.classList.add('open');
    burgerBtn.setAttribute('aria-expanded', 'true');
    mobileClose.focus({ preventScroll: true });
}
function closeMobileMenu() {
    mobileMenu.classList.remove('open');
    burgerBtn.classList.remove('open');
    burgerBtn.setAttribute('aria-expanded', 'false');
}

burgerBtn.addEventListener('click', () => burgerBtn.classList.contains('open') ? closeMobileMenu() : openMobileMenu());
mobileClose.addEventListener('click', () => { closeMobileMenu(); burgerBtn.focus({ preventScroll: true }); });
mobileMenu.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMobileMenu));

// Go to a project from anywhere, closing an open one first
function showProject(i) {
    if (i < 0 || i >= panels.length) return;
    preloadPanel(i);
    if (expandedPanelIndex >= 0) {
        if (i === expandedPanelIndex) return;
        collapsePanel(() => goTo(i));
    } else {
        goTo(i);
    }
}

// Keyboard: arrows browse, Escape closes, Space plays or pauses
document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Escape') {
        if (mobileMenu.classList.contains('open')) { closeMobileMenu(); burgerBtn.focus(); }
        else if (expandedPanelIndex >= 0) collapsePanel();
        return;
    }
    if (mobileMenu.classList.contains('open') || e.target.closest('input')) return;
    const here = Math.round(targetPos);
    if (e.key === 'ArrowRight') { e.preventDefault(); showProject(here + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); showProject(here - 1); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (expandedPanelIndex >= 0) {
            panels[expandedPanelIndex].querySelector('.panel-inner').scrollBy({ top: e.key === 'ArrowDown' ? 120 : -120, behavior: 'smooth' });
            return;
        }
        showProject(here + (e.key === 'ArrowDown' ? 1 : -1));
    } else if (e.key === ' ' && !e.target.closest('button, a, [role="link"]')) {
        const btn = panels[here].querySelector('.play-btn');
        if (btn) { e.preventDefault(); btn.click(); }
    }
});

navNameEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') goHome(); });

window.addEventListener('hashchange', () => {
    const i = location.hash ? panelSlugs.indexOf(location.hash.slice(1)) : 0;
    if (i >= 0 && i !== Math.round(targetPos)) showProject(i);
});

// Panel hover spring
const panelSprings = panels.map(() => ({ y: 0, vy: 0, target: 0 }));
const SPRING_K = 180;
const SPRING_D = 34;
let hoverRafId = null;
let hoverLastTime = null;

function springTick(now) {
    const dt = hoverLastTime !== null ? Math.min((now - hoverLastTime) / 1000, 0.05) : 1 / 60;
    hoverLastTime = now;

    let anyActive = false;
    panels.forEach((panel, i) => {
        const s = panelSprings[i];
        if (panel.classList.contains('active')) s.target = 0;
        const diff = s.target - s.y;
        if (Math.abs(diff) < 0.05 && Math.abs(s.vy) < 0.05) {
            s.y = s.target;
            s.vy = 0;
            panel.style.transform = s.y === 0 ? '' : `translateY(${s.y}px)`;
            return;
        }
        const force = SPRING_K * diff - SPRING_D * s.vy;
        s.vy += force * dt;
        s.y  += s.vy * dt;
        panel.style.transform = `translateY(${s.y.toFixed(3)}px)`;
        anyActive = true;
    });

    if (anyActive) {
        hoverRafId = requestAnimationFrame(springTick);
    } else {
        hoverRafId = null;
        hoverLastTime = null;
    }
}

function startSpring() {
    if (!hoverRafId) {
        hoverLastTime = null;
        hoverRafId = requestAnimationFrame(springTick);
    }
}

if (!window.matchMedia('(pointer: coarse)').matches) {
    const tabRow = document.querySelector('.tab-row');
    let tabRowLeaveTimer = null;

    panels.forEach((panel, i) => {
        panel.addEventListener('mouseenter', () => {
            if (isPortrait()) return;
            clearTimeout(tabRowLeaveTimer);
            hoveredPanelIndex = i;
            renderAt(visualPos);
            if (panel.classList.contains('active')) return;
            panelSprings[i].target = -10;
            startSpring();
        });
        panel.addEventListener('mouseleave', () => {
            panelSprings[i].target = 0;
            startSpring();
        });
    });

    tabRow.addEventListener('mouseleave', () => {
        tabRowLeaveTimer = setTimeout(() => {
            hoveredPanelIndex = -1;
            renderAt(visualPos);
        }, 80);
    });
}

// "View project" / "Close" text on the expand buttons
const expandBtns = panels.map(panel => {
    const btn = panel.querySelector('.expand-btn');
    const label = document.createElement('span');
    label.className = 'expand-label';
    btn.prepend(label);
    return btn;
});
function updateExpandBtns() {
    expandBtns.forEach((btn, i) => {
        const open = i === expandedPanelIndex;
        btn.querySelector('.expand-label').textContent = open ? 'Close' : i === 0 ? 'About me' : 'View project';
        btn.setAttribute('aria-label', open ? 'Close ' + panelTitles[i] : i === 0 ? 'About me' : 'View project: ' + panelTitles[i]);
        btn.setAttribute('aria-expanded', open);
    });
}
updateExpandBtns();

// Init, opening on the linked project if the address names one
const startPanel = Math.max(0, panelSlugs.indexOf(location.hash.slice(1)));
visualPos = targetPos = startPanel;
renderAt(visualPos);
typewriteTitle(panelTitles[startPanel]);
if (startPanel > 0) preloadPanel(startPanel);
window.addEventListener('resize', () => renderAt(visualPos));

// Responsive Rive font size
function getRiveFontSize() {
    if (isPhone()) return 16;
    if (isPortrait()) return 20;
    return 24;
}

let navFontSizeProp = null;

function updateRiveFontSizes() {
    const size = getRiveFontSize();
    if (navFontSizeProp) navFontSizeProp.value = size;
}

// Nav name Rive
const navNameCanvas = document.getElementById('nav-name-canvas');
const _dpr = window.devicePixelRatio || 1;
navNameCanvas.width  = Math.round((navNameCanvas.offsetWidth  || 147) * _dpr);
navNameCanvas.height = Math.round((navNameCanvas.offsetHeight || 40)  * _dpr);
const navNameRive = new rive.Rive({
    src: 'Rive/LukeCottrell[Text].riv',
    canvas: navNameCanvas,
    artboard: 'LukeCottrell',
    stateMachines: 'State Machine 1',
    autoplay: true,
    autoBind: true,
    layout: new rive.Layout({ fit: rive.Fit.Layout }),
});
navNameRive.on(rive.EventType.Load, () => {
    navFontSizeProp = navNameRive.viewModelInstance.number('fontsize');
    navFontSizeProp.value = getRiveFontSize();
    navNameRive.resizeDrawingSurfaceToCanvas();
});
window.addEventListener('resize', () => {
    navNameRive.resizeDrawingSurfaceToCanvas();
    updateRiveFontSizes();
});

// Loader
const loaderEl = document.getElementById('loader');

const loaderRive = new rive.Rive({
    src: 'Rive/Luket.riv',
    canvas: document.getElementById('loader-canvas'),
    artboard: 'Avatar',
    stateMachines: 'State Machine 1',
    autoplay: true,
    onLoad() {
        loaderRive.resizeDrawingSurfaceToCanvas();
        requestAnimationFrame(() => requestAnimationFrame(() => {
            try {
                const src = document.getElementById('loader-canvas');
                const tmp = document.createElement('canvas');
                tmp.width  = 64;
                tmp.height = 64;
                const ctx  = tmp.getContext('2d');
                const scale = 65 / 64;
                const shift = 12;
                ctx.drawImage(src,
                    -(tmp.width  * (scale - 1)) / 2,
                    -(tmp.height * (scale - 1)) / 2 + shift,
                    tmp.width  * scale,
                    tmp.height * scale
                );
                document.getElementById('favicon').href = tmp.toDataURL('image/png');
            } catch(e) {}
        }));
    },
});

// A stalled video can hold back the load event, so never keep visitors on the loader past 4s
const pageLoaded = new Promise(res => {
    window.addEventListener('load', res);
    setTimeout(res, 4000);
});
const minDelay   = new Promise(res => setTimeout(res, 900));

const loaderCanvas = document.getElementById('loader-canvas');

Promise.all([pageLoaded, minDelay]).then(() => {
    loaderCanvas.classList.add('shrink');
    loaderCanvas.addEventListener('transitionend', () => {
        loaderEl.style.display = 'none';
        loaderRive.cleanup();
        if (Math.round(visualPos) > 0) {
            onSettled(); // arrived on a project link
        } else if (showreelVideoEl) {
            showreelVideoEl.play().catch(() => {});
        }
        // Stagger-reveal panels left→right (desktop) / top→bottom (portrait)
        panels.forEach((panel, i) => {
            panel.style.setProperty('--reveal-delay', (i * 75) + 'ms');
            panel.classList.add('reveal');
        });

        if (startPanel === 0 && lastSnappedPanel === 0) warmNeighbours(0);
    }, { once: true });
});

// --- Play/pause buttons ---
function setupPlayBtn(videoEl, btnEl, wrapEl) {
    if (!videoEl || !btnEl) return;
    let fadeTimer = null;
    const isTouch = window.matchMedia('(pointer: coarse)').matches;

    function showBtn() {
        clearTimeout(fadeTimer);
        btnEl.classList.remove('faded');
        const vol = wrapEl ? wrapEl.querySelector('.vol-btn') : null;
        if (vol) vol.classList.remove('faded');
    }
    function hideBtn() {
        btnEl.classList.add('faded');
        const vol = wrapEl ? wrapEl.querySelector('.vol-btn') : null;
        if (vol) vol.classList.add('faded');
    }
    function scheduleHide() {
        clearTimeout(fadeTimer);
        fadeTimer = setTimeout(hideBtn, isTouch ? 1500 : 800);
    }

    // Only update the icon — never show/hide from programmatic play/pause
    videoEl.addEventListener('play',  () => { btnEl.classList.add('playing');    scheduleHide(); });
    videoEl.addEventListener('pause', () => { btnEl.classList.remove('playing'); });

    btnEl.addEventListener('click', (e) => {
        e.stopPropagation();
        if (videoEl.paused) {
            videoEl.play().catch(() => {});
        } else {
            videoEl.pause();
            showBtn(); // user paused — show play icon so they can resume
        }
    });

    if (wrapEl) {
        if (!isTouch) {
            wrapEl.addEventListener('mouseenter', showBtn);
            wrapEl.addEventListener('mouseleave', scheduleHide);
        } else {
            wrapEl.addEventListener('click', () => {
                showBtn();
                if (!videoEl.paused) scheduleHide();
            });
        }
    }
    // Start hidden — shows on hover (desktop) or tap (touch)
    hideBtn();
}


showreelVideoEl = document.getElementById('showreel-video');
explainerVideoEl    = document.getElementById('explainer-video');
cookiesVideoEl      = document.getElementById('cookies-video');
jellycatVideoEl     = document.getElementById('jellycat-video');
bolt6VideoEl        = document.getElementById('bolt6-video');
chinatownVideoEl    = document.getElementById('chinatown-video');
pixelsVideoEl       = document.getElementById('pixels-video');

divingboardVideoEl  = document.getElementById('divingboard-video');
cyclingVideoEl      = document.getElementById('cycling-video');
ryeVideoEl          = document.getElementById('rye-video');

// Wire up all play/pause buttons
const videoWraps = Array.from(document.querySelectorAll('.showreel-video-wrap'));
setupPlayBtn(showreelVideoEl,    document.getElementById('showreel-play-btn'),   videoWraps[0]);
setupPlayBtn(explainerVideoEl,   document.getElementById('explainer-play-btn'),  videoWraps[1]);
setupPlayBtn(cookiesVideoEl,     document.getElementById('cookies-play-btn'),    videoWraps[2]);
setupPlayBtn(jellycatVideoEl,    document.getElementById('jellycat-play-btn'),   videoWraps[3]);
setupPlayBtn(pixelsVideoEl,      document.getElementById('pixels-play-btn'),     videoWraps[4]);
setupPlayBtn(chinatownVideoEl,   document.getElementById('chinatown-play-btn'),  videoWraps[6]);
setupPlayBtn(bolt6VideoEl,       document.getElementById('bolt6-play-btn'),      videoWraps[5]);
setupPlayBtn(ryeVideoEl,         document.getElementById('rye-play-btn'),        videoWraps[7]);
setupPlayBtn(cyclingVideoEl,     document.getElementById('cycling-play-btn'),    videoWraps[8]);
setupPlayBtn(divingboardVideoEl, document.getElementById('divingboard-play-btn'),videoWraps[9]);

const showreelVolBtn    = document.getElementById('showreel-vol');
const explainerVolBtn   = document.getElementById('explainer-vol');
const cookiesVolBtn     = document.getElementById('cookies-vol');
const jellycatVolBtn    = document.getElementById('jellycat-vol');
const bolt6VolBtn       = document.getElementById('bolt6-vol');
const pixelsVolBtn      = document.getElementById('pixels-vol');
const divingboardVolBtn = document.getElementById('divingboard-vol');
const cyclingVolBtn     = document.getElementById('cycling-vol');
const ryeVolBtn         = document.getElementById('rye-vol');

[[showreelVolBtn, () => showreelVideoEl], [explainerVolBtn, () => explainerVideoEl],
 [cookiesVolBtn, () => cookiesVideoEl],
 [jellycatVolBtn, () => jellycatVideoEl], [bolt6VolBtn, () => bolt6VideoEl],
 [pixelsVolBtn, () => pixelsVideoEl],
 [divingboardVolBtn, () => divingboardVideoEl], [cyclingVolBtn, () => cyclingVideoEl],
 [ryeVolBtn, () => ryeVideoEl]].forEach(([btn, getVid]) => {
    if (!btn) return;
    btn.addEventListener('click', () => {
        const v = getVid();
        if (!v) return;
        v.muted = !v.muted;
        btn.classList.toggle('unmuted', !v.muted);
    });
});

// Vimeo overlay — intercepts scroll, lets click through to player
const vimeoOverlay = document.getElementById('vimeo-overlay');
const vimeoWrap    = document.querySelector('.vimeo-wrap');

vimeoOverlay.addEventListener('wheel', (e) => {
    if (vimeoOverlay.closest('.panel.expanded')) return; // opened: let the tab scroll
    e.preventDefault();
    onWheel(e);
}, { passive: false });

vimeoOverlay.addEventListener('click', () => {
    vimeoOverlay.style.display = 'none';
});

vimeoWrap.addEventListener('mouseleave', () => {
    vimeoOverlay.style.display = '';
});

// Video timelines
function setupTimeline(video, timelineEl, progressEl) {
    video.addEventListener('timeupdate', () => {
        if (!video.duration) return;
        progressEl.style.width = (video.currentTime / video.duration * 100) + '%';
    });
    timelineEl.addEventListener('click', (e) => {
        if (!video.duration) return;
        const rect = timelineEl.getBoundingClientRect();
        video.currentTime = ((e.clientX - rect.left) / rect.width) * video.duration;
    });
    let dragging = false;
    timelineEl.addEventListener('mousedown', () => dragging = true);
    window.addEventListener('mouseup', () => dragging = false);
    window.addEventListener('mousemove', (e) => {
        if (!dragging || !video.duration) return;
        const rect = timelineEl.getBoundingClientRect();
        const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        video.currentTime = pct * video.duration;
    });
}

// Every project video gets a scrub bar, added here if the page has none
['showreel', 'explainer', 'cookies', 'jellycat', 'pixels', 'bolt6', 'chinatown', 'rye', 'cycling', 'divingboard'].forEach(name => {
    const video = document.getElementById(name + '-video');
    let bar = document.getElementById(name + '-timeline');
    if (!bar) {
        bar = document.createElement('div');
        bar.className = 'video-timeline';
        bar.innerHTML = '<div class="timeline-progress"></div>';
        video.parentElement.appendChild(bar);
    }
    setupTimeline(video, bar, bar.firstElementChild);
});

// Myth Studio videos
mythVideos = Array.from(document.querySelectorAll('.myth-video'));

function stopAllMythVideos() {
    mythVideos.forEach(video => {
        video.pause();
        video.muted = true;
    });
}

// Panel fullscreen expand/collapse
const tabRow = document.querySelector('.tab-row');

// Opened tabs: flat edge where there is more to scroll to, rounded where the content ends
let edgesReady = false;
function updateEdges() {
    if (expandedPanelIndex < 0 || !edgesReady) return;
    const panel = panels[expandedPanelIndex];
    const inner = panel.querySelector('.panel-inner');
    const total = inner.scrollHeight - inner.clientHeight;
    const more  = total > 24; // anything less is only the empty margin under the content
    panel.classList.toggle('more-above', more && inner.scrollTop > 6);
    panel.classList.toggle('more-below', more && total - inner.scrollTop > 6);
}
function clearEdges() {
    edgesReady = false;
    edgeWatcher.disconnect();
    panels.forEach(p => p.classList.remove('more-above', 'more-below'));
}
const edgeWatcher = new ResizeObserver(updateEdges);
panels.forEach(p => p.querySelector('.panel-inner').addEventListener('scroll', updateEdges, { passive: true }));

// --- Opening and closing a project ---
// The open layout is applied in one go, then everything is animated from where it was in the
// closed layout using transforms and clip-path only, so the browser never re-lays out mid-move.
// Closing plays the same move backwards and swaps the layout at the end.
const OPEN_MS   = 620;
const CLOSE_MS  = 480;
const MOVE_EASE = 'cubic-bezier(0.32, 0, 0.12, 1)';
const SHAPES    = { 3: 1, 5: 2750 / 1758, 6: 1, 7: 9 / 16, 8: 9 / 16 }; // used until a video has loaded
let move = null; // the animation in progress

function applyOpenLayout(index) {
    expandedPanelIndex = index;
    panels[index].classList.add('expanded');
    tabRow.classList.add('has-expanded');
    tabRow.style.gap = '0';
    panels.forEach((p, i) => {
        p.style.flexGrow  = i === index ? '1' : '0';
        p.style.flexBasis = '0';
        p.style.minWidth  = '0';
        p.style.minHeight = '0';
    });
}

function applyClosedLayout() {
    panels[expandedPanelIndex].classList.remove('expanded');
    expandedPanelIndex = -1;
    tabRow.classList.remove('has-expanded');
    tabRow.style.gap = '';
    panels.forEach(p => { p.style.minWidth = ''; p.style.minHeight = ''; });
    renderAt(visualPos);
}

// Where everything sits right now
function measureLayout(index) {
    const panel = panels[index];
    const media = [...panel.querySelectorAll('.showreel-video-wrap, .myth-video-wrap')].map(el => {
        const box = el.getBoundingClientRect();
        const vid = el.querySelector('video');
        const ratio = vid && vid.videoWidth ? vid.videoWidth / vid.videoHeight : SHAPES[index] || 16 / 9;
        // Size of the picture itself, which can be larger (cropped) or smaller than its box
        const contain = vid && getComputedStyle(vid).objectFit === 'contain';
        const width = (contain ? Math.min : Math.max)(box.width, box.height * ratio);
        return { el, box, width, height: width / ratio };
    });
    return {
        panel: panel.getBoundingClientRect(),
        media,
        btn: panel.querySelector('.expand-btn').getBoundingClientRect(),
        title: pageTitle.getBoundingClientRect(),
    };
}

// Stand-ins for the tabs and heading, which the open layout hides
function measureBars(index) {
    return [...panels].map((p, i) => i === index ? null : { box: p.getBoundingClientRect(), colour: getComputedStyle(p).backgroundColor }).filter(Boolean);
}
function addGhosts(closed, bars) {
    const ghosts = bars.map(({ box, colour }) => {
        const el = document.createElement('div');
        el.style.background = colour;
        el.style.borderRadius = '24px';
        return [el, box];
    });
    const title = document.createElement('div');
    const cs = getComputedStyle(pageTitle);
    ['fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'lineHeight', 'color', 'padding'].forEach(k => { title.style[k] = cs[k]; });
    title.textContent = pageTitle.textContent;
    title.style.whiteSpace = 'nowrap';
    ghosts.push([title, closed.title]);
    ghosts.forEach(([el, box]) => {
        el.className = 'move-ghost';
        el.setAttribute('aria-hidden', 'true');
        Object.assign(el.style, { left: box.left + 'px', top: box.top + 'px', width: box.width + 'px', height: box.height + 'px' });
        tabRow.prepend(el);
    });
    return { title, remove: () => ghosts.forEach(([el]) => el.remove()) };
}

function playMove(index, closed, bars, opening, done) {
    const panel = panels[index];
    const open  = measureLayout(index);
    const ghosts = addGhosts(closed, bars);
    const time = opening ? OPEN_MS : CLOSE_MS;
    const anims = [];
    // Frames are written closed -> open and played in reverse when closing
    const run = (el, from, to, opts = {}) => {
        const a = el.animate(opening ? [from, to] : [to, from], { duration: time, easing: MOVE_EASE, fill: 'both', ...opts });
        anims.push(a);
    };

    panel.style.transition = 'none';
    const p0 = closed.panel, p1 = open.panel;
    run(panel,
        { clipPath: `inset(${p0.top - p1.top}px ${p1.right - p0.right}px ${p1.bottom - p0.bottom}px ${p0.left - p1.left}px round 24px 24px 24px 24px)` },
        { clipPath: getComputedStyle(panel).clipPath });

    open.media.forEach((to, i) => {
        const from = closed.media[i];
        if (!to.box.width) return;
        if (!from.box.width) { // only shown when open
            run(to.el, { opacity: 0 }, { opacity: 1 });
            return;
        }
        const scale = from.width / to.box.width;
        const dx = (from.box.left + from.box.width / 2) - (to.box.left + to.box.width / 2);
        const dy = (from.box.top + from.box.height / 2) - (to.box.top + to.box.height / 2);
        const cutX = Math.max(0, (from.width - from.box.width) / 2) / scale;
        const cutY = Math.max(0, (from.height - from.box.height) / 2) / scale;
        run(to.el,
            { transform: `translate(${dx}px, ${dy}px) scale(${scale})`, clipPath: `inset(${cutY}px ${cutX}px round ${12 / scale}px)` },
            { transform: 'translate(0px, 0px) scale(1)', clipPath: 'inset(0px 0px round 12px)' });
    });

    const btn = panel.querySelector('.expand-btn');
    run(btn,
        { transform: `translate(${closed.btn.right - open.btn.right}px, ${closed.btn.top - open.btn.top}px)` },
        { transform: 'translate(0px, 0px)' });

    // Words and stills arrive once the footage is most of the way there, and leave first
    panel.querySelectorAll('.showreel-meta, .myth-meta, .style-frames, .bolt6-rive-wrap').forEach(el => {
        run(el, { opacity: 0, transform: 'translateY(20px)' }, { opacity: 1, transform: 'translateY(0px)' },
            opening ? { duration: 420, delay: 260, easing: 'cubic-bezier(0.2, 0, 0, 1)' } : { duration: 160, easing: 'ease-out' });
    });
    run(ghosts.title, { opacity: 1 }, { opacity: 0 }, opening ? { duration: 200 } : { duration: 260, delay: time - 260 });

    const me = move = {
        closing: !opening,
        after: [],
        finish() {
            if (move !== me) return;
            move = null;
            done();
            anims.forEach(a => a.cancel());
            ghosts.remove();
            panel.offsetHeight; // settle before transitions come back
            panel.style.transition = '';
            me.after.forEach(fn => fn());
        },
    };
    Promise.all(anims.map(a => a.finished)).then(me.finish, () => {});
    setTimeout(me.finish, 1200); // in case the page is in the background
    if (reducedMotion.matches) me.finish();
    return me;
}

function expandPanel(index) {
    if (move) move.finish();
    if (expandedPanelIndex >= 0) return;
    const closed = measureLayout(index);
    const bars = measureBars(index);
    const inner = panels[index].querySelector('.panel-inner');
    clearEdges();
    applyOpenLayout(index);
    inner.scrollTop = 0;
    updateExpandBtns();
    edgesReady = true;
    panels[index].style.transition = 'none';
    updateEdges();
    playMove(index, closed, bars, true, () => {
        [inner, ...inner.querySelectorAll('.style-frames, .showreel-meta, .showreel-video-wrap, .myth-grid')].forEach(el => edgeWatcher.observe(el));
        updateEdges();
    });
}

function collapsePanel(after) {
    if (move && move.closing) { if (after) move.after.push(after); return; }
    if (move) move.finish();
    const index = expandedPanelIndex;
    if (index < 0) return;
    const panel = panels[index];
    const inner = panel.querySelector('.panel-inner');
    // Look up where things belong when closed, then carry on from the open layout
    const scrolled = inner.scrollTop;
    const edges = ['more-above', 'more-below'].filter(c => panel.classList.contains(c));
    clearEdges();
    panel.style.transition = 'none';
    applyClosedLayout();
    const closed = measureLayout(index);
    const bars = measureBars(index);
    applyOpenLayout(index);
    inner.scrollTop = scrolled;
    panel.classList.add(...edges);
    const me = playMove(index, closed, bars, false, () => {
        panel.classList.remove('more-above', 'more-below');
        inner.scrollTop = 0;
        applyClosedLayout();
        updateExpandBtns();
        if (reducedMotion.matches) return;
        panel.querySelectorAll('.showreel-meta, .myth-meta').forEach(el => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' }));
    });
    if (after) { if (move === me) me.after.push(after); else after(); }
}

panels.forEach((panel, i) => {
    panel.querySelector('.expand-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        if (expandedPanelIndex === i) { collapsePanel(); return; }
        if (expandedPanelIndex >= 0) return;
        panels.forEach(p => p.classList.toggle('active', p === panel));
        targetPos = visualPos = i;
        if (lastSnappedPanel !== i) typewriteTitle(panelTitles[i]);
        lastSnappedPanel = i;
        renderAt(i);
        expandPanel(i);
        if (i === 5) loadBolt6Rives();
    });
});

// Myth Studio expand/collapse
const mythVideoWraps = document.querySelectorAll('.myth-video-wrap');

// Myth spotlight — hover to enlarge (desktop)
(function () {
    if (window.matchMedia('(pointer: coarse)').matches) return;
    const spotlight = document.getElementById('myth-spotlight');
    const spotVid   = document.getElementById('myth-spotlight-vid');
    if (!spotlight || !spotVid) return;

    mythVideoWraps.forEach(wrap => {
        wrap.addEventListener('mouseenter', () => {
            const vid = wrap.querySelector('.myth-video');
            if (!vid) return;
            if (vid.src) {
                spotVid.src = vid.src;
                spotVid.currentTime = vid.currentTime;
                spotVid.play().catch(() => {});
            }
            spotlight.classList.add('active');
        });
        wrap.addEventListener('mouseleave', () => {
            spotlight.classList.remove('active');
            spotVid.pause();
        });
    });
})();

// Myth spotlight — tap to enlarge (touch/mobile)
(function () {
    if (!window.matchMedia('(pointer: coarse)').matches) return;
    const spotlight = document.getElementById('myth-spotlight');
    const spotVid   = document.getElementById('myth-spotlight-vid');
    if (!spotlight || !spotVid) return;

    mythVideoWraps.forEach(wrap => {
        wrap.addEventListener('touchstart', (e) => {
            const vid = wrap.querySelector('.myth-video');
            if (!vid || !vid.src) return;
            e.preventDefault(); // block scroll/click cascade
            spotVid.src = vid.src;
            spotVid.currentTime = vid.currentTime;
            spotVid.play().catch(() => {});
            spotlight.classList.add('active');
        }, { passive: false });
    });

    // Tap the overlay to dismiss
    spotlight.addEventListener('touchstart', (e) => {
        e.preventDefault();
        spotlight.classList.remove('active');
        spotVid.pause();
    }, { passive: false });
})();

// Bolt6 expand/collapse
let bolt6RivesLoaded = false;

function loadBolt6Rives() {
    if (bolt6RivesLoaded) return;
    bolt6RivesLoaded = true;
    const canvas = document.getElementById('bolt6-rive-1');
    const dpr = window.devicePixelRatio || 1;
    canvas.width  = 300 * dpr;
    canvas.height = 300 * dpr;
    const bolt6Rive = new rive.Rive({
        src: 'Rive/tristam.riv',
        canvas,
        stateMachines: 'State Machine 1',
        autoplay: true,
        layout: new rive.Layout({ fit: rive.Fit.Contain }),
        onLoad() {
            bolt6Rive.resizeDrawingSurfaceToCanvas();
        },
    });
    window.addEventListener('resize', () => bolt6Rive.resizeDrawingSurfaceToCanvas());
}

// Myth Studio password lock
const MYTH_PASSWORD = 'luke2001';
mythLockEl = document.getElementById('myth-lock');
mythLockEl.style.opacity = '0';
const mythForm  = document.getElementById('myth-form');
const mythInput = document.getElementById('myth-input');

sessionStorage.removeItem('myth-unlocked');

document.getElementById('myth-relock').addEventListener('click', () => {
    mythLockEl.classList.remove('unlocked');
    mythInput.value = '';
    sessionStorage.removeItem('myth-unlocked');
});

mythForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (mythInput.value === MYTH_PASSWORD) {
        mythLockEl.classList.add('unlocked');
        sessionStorage.setItem('myth-unlocked', '1');
        mythVideos = videosIn(MYTH);
        mythVideos.forEach(v => { loadVideo(v); v.play().catch(() => {}); });
        setTimeout(() => {
            mythLockEl.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
            mythDismissed = true;
            document.getElementById('myth-content').classList.add('revealed');
            mythVideos.forEach(v => { v.play().catch(() => {}); });
            renderAt(visualPos);
        }, 350);
    } else {
        mythInput.value = '';
        mythInput.focus();
        document.getElementById('myth-error').textContent = 'That password didn\u2019t work. ';
        const pill = mythForm.querySelector('.lock-pill');
        pill.classList.remove('shake');
        void pill.offsetWidth;
        pill.classList.add('shake');
    }
});
mythInput.addEventListener('focus', () => videosIn(MYTH).forEach(v => loadVideo(v)));
mythInput.addEventListener('input', () => { document.getElementById('myth-error').textContent = ''; });

// ── Content loader (Rive, shown while panel video buffers) ────────────────────
const contentLoaderEl     = document.getElementById('content-loader');
const contentLoaderCanvas = document.getElementById('content-loader-canvas');

let contentLoaderRive    = null;
let contentLoaderTimer   = null;
let contentLoaderVisible = false;
let trackedVideo         = null;

function initContentLoader() {
    if (contentLoaderRive) return;
    const dpr = window.devicePixelRatio || 1;
    contentLoaderCanvas.width  = Math.round(60 * dpr);
    contentLoaderCanvas.height = Math.round(60 * dpr);
    contentLoaderRive = new rive.Rive({
        src: 'Rive/Luket.riv',
        canvas: contentLoaderCanvas,
        artboard: 'Avatar',
        stateMachines: 'State Machine 1',
        autoplay: true,
        onLoad() { contentLoaderRive.resizeDrawingSurfaceToCanvas(); },
    });
}

function showContentLoader() {
    if (contentLoaderVisible) return;
    // Sit over the video that is loading, not the middle of the window
    if (trackedVideo) {
        const r = trackedVideo.getBoundingClientRect();
        contentLoaderEl.style.inset = 'auto';
        contentLoaderEl.style.left = (r.left + r.width / 2 - 30) + 'px';
        contentLoaderEl.style.top  = (r.top + r.height / 2 - 30) + 'px';
    }
    initContentLoader();
    contentLoaderVisible = true;
    contentLoaderEl.classList.add('visible');
}

function hideContentLoader() {
    clearTimeout(contentLoaderTimer);
    if (!contentLoaderVisible) return;
    contentLoaderVisible = false;
    contentLoaderEl.classList.remove('visible');
}

function onVideoWaiting() {
    clearTimeout(contentLoaderTimer);
    contentLoaderTimer = setTimeout(showContentLoader, 300);
}

function trackVideoLoading(video) {
    // Clean up previous listeners
    if (trackedVideo) {
        trackedVideo.removeEventListener('waiting', onVideoWaiting);
        trackedVideo.removeEventListener('timeupdate', hideContentLoader);
        trackedVideo.removeEventListener('playing', hideContentLoader);
        trackedVideo.removeEventListener('canplay', hideContentLoader);
    }
    trackedVideo = video;
    clearTimeout(contentLoaderTimer);

    if (!video) { hideContentLoader(); return; }

    if (video.readyState < 3) {
        // Only show loader if video isn't ready within 300ms — avoids flash on fast loads
        contentLoaderTimer = setTimeout(showContentLoader, 300);
    } else {
        hideContentLoader();
    }

    video.addEventListener('waiting', onVideoWaiting);
    video.addEventListener('timeupdate', hideContentLoader); // playing again, so never cover it
    video.addEventListener('playing', hideContentLoader);
    video.addEventListener('canplay', hideContentLoader);
}
// ─────────────────────────────────────────────────────────────────────────────

// ── Nav social wave animation ─────────────────────────────────────────────────
(function () {
    const AMPLITUDE = 5;   // px up/down
    const SPEED     = 3.5; // radians per second
    const PHASE     = 0.5; // radians between adjacent letters
    const LERP      = 0.12; // per-frame lerp (smooth chase + smooth return)

    document.querySelectorAll('.nav-social').forEach(link => {
        // Wrap each character in an inline-block span
        const chars = link.textContent.split('');
        link.textContent = '';
        const spans = chars.map(ch => {
            const s = document.createElement('span');
            s.style.display = 'inline-block';
            s.textContent = ch === ' ' ? ' ' : ch;
            link.appendChild(s);
            return s;
        });

        const ys = new Float32Array(spans.length);
        let rafId  = null;
        let waving = false;

        function tick(now) {
            const t = now / 1000;
            let allSettled = true;

            spans.forEach((span, i) => {
                const target = waving
                    ? Math.sin(t * SPEED + i * PHASE) * AMPLITUDE
                    : 0;
                ys[i] += (target - ys[i]) * LERP;
                span.style.transform = `translateY(${ys[i].toFixed(2)}px)`;
                if (waving || Math.abs(ys[i]) > 0.05) allSettled = false;
            });

            if (allSettled) { rafId = null; return; }
            rafId = requestAnimationFrame(tick);
        }

        link.addEventListener('mouseenter', () => {
            waving = true;
            if (!rafId) rafId = requestAnimationFrame(tick);
        });

        link.addEventListener('mouseleave', () => {
            waving = false;
            if (!rafId) rafId = requestAnimationFrame(tick);
        });
    });
})();

