import './equipmentData.js';
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { 
    initializeFirestore, 
    getFirestore, 
    collection, 
    addDoc, 
    query, 
    orderBy, 
    limit, 
    onSnapshot, 
    serverTimestamp,
    doc,
    getDocFromServer 
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// Firebase initialization
const firebaseConfig = {
    apiKey: "AIzaSyACpOCzUysavBGJgdV1fkvJsjU0sbSMlKQ",
    authDomain: "gen-lang-client-0507056686.firebaseapp.com",
    projectId: "gen-lang-client-0507056686",
    storageBucket: "gen-lang-client-0507056686.firebasestorage.app",
    messagingSenderId: "140728011693",
    appId: "1:140728011693:web:73bf28fe95a86c49976f24"
};

let app = null;
let db = null;
const dbId = "ai-studio-animatedtypograp-bb4e58ac-f74f-4c09-8dd7-ba4232addc13";

try {
    app = initializeApp(firebaseConfig);
    try {
        db = initializeFirestore(app, {
            experimentalAutoDetectLongPolling: true,
            useFetchStreams: false
        }, dbId);
    } catch {
        try {
            db = getFirestore(app, dbId);
        } catch {
            db = getFirestore(app);
        }
    }
} catch (err) {
    console.warn("Firebase initialization notice:", err);
}

window.globalHighScores = [];
window.isFirebaseReady = false;

// Structured error handler according to Firebase guidelines with circular-safe protection
function handleFirestoreError(error, operationType, path) {
    try {
        const errorMsg = error && typeof error === 'object'
            ? (error.message ? String(error.message) : (error.code ? String(error.code) : 'Unknown Firestore Error'))
            : String(error || 'Unknown Error');
        const errInfo = {
            error: errorMsg,
            operationType: String(operationType || ''),
            path: String(path || ''),
            timestamp: new Date().toISOString()
        };
        console.warn("Firestore Notification:", JSON.stringify(errInfo));
    } catch {
        console.warn("Firestore Notification:", String(error));
    }
}

if (db) {
    try {
        const q = query(collection(db, "highscores"), orderBy("time", "asc"), limit(10));
        onSnapshot(q, (snapshot) => {
            const list = [];
            snapshot.forEach((doc) => {
                const data = doc.data();
                if (data && typeof data.name === 'string' && typeof data.time === 'number') {
                    list.push({ name: data.name, time: data.time });
                }
            });
            window.globalHighScores = list;
            window.isFirebaseReady = true;
            if (typeof window.renderLeaderboard === 'function') {
                window.renderLeaderboard();
            }
        }, (error) => {
            handleFirestoreError(error, 'list', 'highscores');
        });
    } catch (e) {
        handleFirestoreError(e, 'list', 'highscores');
    }
}

window.submitScoreToFirebase = async function(name, time) {
    if (!db) return false;
    try {
        await addDoc(collection(db, "highscores"), {
            name: name,
            time: time,
            createdAt: serverTimestamp()
        });
        return true;
    } catch (err) {
        handleFirestoreError(err, 'create', 'highscores');
        return false;
    }
};

function startSimbionApp() {

    if (window.__simbionInitialized) return;
    window.__simbionInitialized = true;

    // Register Service Worker for free instant local caching of 3D frames & assets (production/preview only; skip dev host to prevent HTTP 429)
    if ('serviceWorker' in navigator) {
        const isDevHost = /^localhost$|^127\.0\.0\.1$|^ais-dev-/.test(window.location.hostname);
        window.addEventListener('load', () => {
            if (isDevHost) {
                if (typeof navigator.serviceWorker.getRegistrations === 'function') {
                    navigator.serviceWorker.getRegistrations()
                        .then((regs) => regs.forEach((r) => r.unregister().catch(() => {})))
                        .catch(() => {});
                }
                return;
            }
            navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' })
                .then((reg) => {
                    console.log('[Simbion Cache Engine] ServiceWorker active for zero-latency asset caching:', reg.scope);
                })
                .catch((err) => {
                    console.warn('[Simbion Cache Engine] ServiceWorker notice:', err);
                });
        });
    }

    const isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || (navigator.msMaxTouchPoints > 0);

    


    // Shooting Preloader Logic
    const loader = document.getElementById('fake-loader');
    const loaderText = document.getElementById('loader-text');
    const loaderTextWrap = document.getElementById('loader-text-wrap');
    const loaderImgWrap = document.getElementById('loader-img-wrap');
    const heroMainGif = document.getElementById('hero-main-gif');

    if (heroMainGif && window.gsap) {
        gsap.set(heroMainGif, { y: 0, rotation: 0, scale: 1, opacity: 1 });
    }

    const steps = [
        { text: "CAMERA ROLL", duration: 1100 },
        { text: "AND", duration: 750 },
        { text: "ACTION!", duration: 1000 }
    ];
    let currentStep = 0;

    const runPreloadStep = () => {
        currentStep++;
        if (currentStep < steps.length) {
            const next = steps[currentStep];
            if (loaderText) {
                loaderText.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
                loaderText.style.opacity = '0';
                loaderText.style.transform = 'translateY(8px)';
                setTimeout(() => {
                    loaderText.textContent = next.text;
                    loaderText.style.opacity = '1';
                    loaderText.style.transform = 'translateY(0)';
                }, 200);
            }
            setTimeout(runPreloadStep, next.duration);
        } else {
            setTimeout(() => {
                if (loaderTextWrap && window.gsap) {
                    gsap.to(loaderTextWrap, { opacity: 0, y: 12, duration: 0.4, ease: "power2.out" });
                }
                if (loader && window.gsap) {
                    const tl = gsap.timeline({
                        onComplete: () => {
                            if (loader.parentNode) loader.remove();
                        }
                    });
                    tl.to(loader, { yPercent: -100, duration: 1.05, ease: "power4.inOut" }, 0);
                    if (loaderImgWrap) {
                        tl.to(loaderImgWrap, { y: () => window.innerHeight, duration: 1.05, ease: "power4.inOut" }, 0);
                    }
                    // Fallback to guarantee loader is removed
                    setTimeout(() => {
                        if (loader && loader.parentNode) loader.remove();
                    }, 1400);
                } else if (loader) {
                    loader.style.transition = 'transform 0.8s ease-in-out, opacity 0.8s ease-in-out';
                    loader.style.transform = 'translateY(-100%)';
                    loader.style.opacity = '0';
                    setTimeout(() => {
                        if (loader.parentNode) loader.remove();
                    }, 900);
                }
            }, 400);
        }
    };

    if (loaderText) {
        loaderText.textContent = steps[0].text;
        loaderText.style.opacity = '1';
    }
    setTimeout(runPreloadStep, steps[0].duration);

    // Fluid Kinetic Proximity & Click Ripple Interaction for Paragraphs
    function setupInteractiveParagraph(paraId, wordSelector) {
        const para = document.getElementById(paraId);
        if (!para || !window.gsap) return;

        const isTouch = window.matchMedia("(pointer: coarse)").matches;
        const getWords = () => Array.from(para.querySelectorAll(wordSelector));

        let cachedWords = [];
        function refreshWordRects() {
            const words = getWords();
            cachedWords = words.map(word => {
                const rect = word.getBoundingClientRect();
                return {
                    el: word,
                    cx: rect.left + rect.width / 2,
                    cy: rect.top + rect.height / 2,
                    isAffected: false
                };
            });
        }

        let lastMove = 0;
        para.addEventListener('mouseenter', refreshWordRects, { passive: true });
        
        para.addEventListener('mousemove', (e) => {
            if (isTouch) return;
            const now = Date.now();
            if (now - lastMove < 20) return;
            lastMove = now;

            if (cachedWords.length === 0) refreshWordRects();

            const mouseX = e.clientX;
            const mouseY = e.clientY;
            const maxRadius = 120;

            cachedWords.forEach(item => {
                const dist = Math.hypot(mouseX - item.cx, mouseY - item.cy);

                if (dist < maxRadius) {
                    item.isAffected = true;
                    const intensity = Math.pow(1 - (dist / maxRadius), 1.5);
                    gsap.to(item.el, {
                        y: -10 * intensity,
                        scale: 1 + 0.14 * intensity,
                        skewX: -6 * intensity,
                        color: intensity > 0.45 ? '#0616C6' : (intensity > 0.2 ? '#3E4EF0' : '#DEDEDE'),
                        duration: 0.18,
                        ease: "power2.out",
                        overwrite: "auto"
                    });
                } else if (item.isAffected) {
                    item.isAffected = false;
                    gsap.to(item.el, {
                        y: 0,
                        scale: 1,
                        skewX: 0,
                        color: '#DEDEDE',
                        duration: 0.3,
                        ease: "power2.out",
                        overwrite: "auto"
                    });
                }
            });
        });

        para.addEventListener('mouseleave', () => {
            if (isTouch) return;
            const words = getWords();
            cachedWords.forEach(w => { w.isAffected = false; });
            gsap.to(words, {
                y: 0,
                scale: 1,
                skewX: 0,
                color: '#DEDEDE',
                duration: 0.45,
                ease: "elastic.out(1, 0.5)",
                stagger: { each: 0.005, from: "center" },
                overwrite: "auto"
            });
        });

        para.addEventListener('click', (e) => {
            const words = getWords();
            if (words.length === 0) return;

            const clickX = e.clientX;
            const clickY = e.clientY;

            const sortedWords = words.map(w => {
                const r = w.getBoundingClientRect();
                const d = Math.hypot(clickX - (r.left + r.width / 2), clickY - (r.top + r.height / 2));
                return { el: w, dist: d };
            }).sort((a, b) => a.dist - b.dist);

            const tl = gsap.timeline();
            sortedWords.forEach((item, idx) => {
                const delay = idx * 0.012;
                tl.to(item.el, {
                    y: -14,
                    scale: 1.2,
                    skewX: -8,
                    color: '#0616C6',
                    duration: 0.15,
                    ease: "power2.out"
                }, delay)
                .to(item.el, {
                    y: 0,
                    scale: 1,
                    skewX: 0,
                    color: '#DEDEDE',
                    duration: 0.35,
                    ease: "elastic.out(1.2, 0.4)"
                }, delay + 0.15);
            });
        });
    }

    // Animate About Us paragraph line by line
    function animateAboutText() {
        const container = document.getElementById('about-desc-text');
        if (!container || !window.gsap) return;

        const pElements = Array.from(container.querySelectorAll('.about-p'));
        if (pElements.length === 0) return;

        if (container._textTl) {
            if (container._textTl.scrollTrigger) container._textTl.scrollTrigger.kill();
            container._textTl.kill();
            container._textTl = null;
        }

        pElements.forEach(p => {
            if (!p.dataset.originalText) {
                p.dataset.originalText = p.textContent.trim().replace(/\s+/g, ' ');
            }
            const words = p.dataset.originalText.split(' ');
            p.innerHTML = words.map(word => 
                `<span class="about-mask"><span class="about-slide"><span class="about-word">${word}</span></span></span> `
            ).join('');
        });

        const slideElements = Array.from(container.querySelectorAll('.about-slide'));
        if (slideElements.length === 0) return;

        let lines = [];
        let currentLine = [];
        let prevTop = null;

        slideElements.forEach(el => {
            const top = Math.round(el.getBoundingClientRect().top);
            if (prevTop === null) {
                prevTop = top;
                currentLine.push(el);
            } else if (Math.abs(top - prevTop) > 6) {
                lines.push(currentLine);
                currentLine = [el];
                prevTop = top;
            } else {
                currentLine.push(el);
            }
        });
        if (currentLine.length > 0) lines.push(currentLine);

        gsap.set(slideElements, { yPercent: 110, opacity: 0.15, rotateX: -15 });

        const tl = gsap.timeline({
            scrollTrigger: {
                trigger: "#about",
                start: "top 75%",
                end: "top 20%",
                scrub: isTouchDevice ? 0.3 : 1.0,
                invalidateOnRefresh: true
            }
        });

        lines.forEach((lineWords, lineIndex) => {
            tl.to(lineWords, {
                yPercent: 0,
                opacity: 1,
                rotateX: 0,
                stagger: 0.02,
                duration: 1,
                ease: "power3.out"
            }, lineIndex * 0.25);
        });

        container._textTl = tl;
        setupInteractiveParagraph('about-desc-text', '.about-word');
    }

    // Animate Statement text on scroll (Exact Implementation from theartofcinema.xyz - mwg_effect029)
    function animateStatementScroll() {
        const para = document.getElementById('statement-desc-text') || document.getElementById('fit-desc-text');
        if (!para || !window.gsap) return;

        // Clean previous triggers if any
        if (para._statementTriggers) {
            para._statementTriggers.forEach(st => st.kill());
            para._statementTriggers = [];
        } else {
            para._statementTriggers = [];
        }

        if (para._textTl) {
            if (para._textTl.scrollTrigger) para._textTl.scrollTrigger.kill();
            para._textTl.kill();
            para._textTl = null;
        }

        if (!para.dataset.originalText) {
            para.dataset.originalText = para.textContent.trim().replace(/\s+/g, ' ');
        }
        const rawText = para.dataset.originalText;
        const words = rawText.split(' ');

        // 1. theartofcinema.xyz mapping: split by space into inline-block spans
        para.innerHTML = words.map(w => `<span>${w}</span>`).join(' ');

        // 2. theartofcinema.xyz class distribution: each span gets word0, word1, word2, or word3
        // Note: word0 acts as stationary anchor; word1, word2, word3 drift with padding offset
        para.querySelectorAll('span').forEach(span => {
            span.classList.add('word' + Math.floor(4 * Math.random()));
        });

        const isNarrow = window.innerWidth < 768;
        const offset1 = isNarrow ? "-0.45em" : "-0.8em";
        const offset2 = isNarrow ? "0.9em" : "1.6em";
        const offset3 = isNarrow ? "-1.35em" : "-2.4em";

        // 3. theartofcinema.xyz GSAP scrub animations:
        // word1: x: "-0.8em" (mobile: "-0.45em"), ease: "none", start: "top 80%", end: "bottom 60%", scrub: 0.2
        const word1List = para.querySelectorAll('.word1');
        word1List.forEach(e => {
            const tween = gsap.to(e, {
                x: offset1,
                ease: "none",
                scrollTrigger: {
                    trigger: e,
                    start: "top 80%",
                    end: "bottom 60%",
                    scrub: 0.2
                }
            });
            if (tween.scrollTrigger) para._statementTriggers.push(tween.scrollTrigger);
        });

        // word2: x: "1.6em" (mobile: "0.9em"), ease: "none", start: "top 80%", end: "bottom 60%", scrub: 0.2
        const word2List = para.querySelectorAll('.word2');
        word2List.forEach(e => {
            const tween = gsap.to(e, {
                x: offset2,
                ease: "none",
                scrollTrigger: {
                    trigger: e,
                    start: "top 80%",
                    end: "bottom 60%",
                    scrub: 0.2
                }
            });
            if (tween.scrollTrigger) para._statementTriggers.push(tween.scrollTrigger);
        });

        // word3: x: "-2.4em" (mobile: "-1.35em"), ease: "none", start: "top 80%", end: "bottom 60%", scrub: 0.2
        const word3List = para.querySelectorAll('.word3');
        word3List.forEach(e => {
            const tween = gsap.to(e, {
                x: offset3,
                ease: "none",
                scrollTrigger: {
                    trigger: e,
                    start: "top 80%",
                    end: "bottom 60%",
                    scrub: 0.2
                }
            });
            if (tween.scrollTrigger) para._statementTriggers.push(tween.scrollTrigger);
        });
    }

    // Crazy 3D Character Physics for "WE ARE WHAT WE'VE MADE"
    function initWeAreCrazy() {
        const section = document.getElementById('we-are-made');
        if (!section || !window.gsap) return;

        const words = section.querySelectorAll('.we-are-word');
        words.forEach(wordEl => {
            if (!wordEl.dataset.originalText) {
                wordEl.dataset.originalText = wordEl.textContent.trim();
            }
            const text = wordEl.dataset.originalText;
            wordEl.innerHTML = text.split('').map(char => {
                return `<span class="we-are-char">${char === ' ' ? '&nbsp;' : char}</span>`;
            }).join('');
        });

        const chars = Array.from(section.querySelectorAll('.we-are-char'));
        const isTouch = window.matchMedia("(pointer: coarse)").matches;

        let charData = [];
        function measureChars() {
            charData = chars.map((ch, idx) => {
                const rect = ch.getBoundingClientRect();
                return {
                    el: ch,
                    idx,
                    cx: rect.left + rect.width / 2,
                    cy: rect.top + rect.height / 2,
                    isHoveredState: false
                };
            });
        }

        let mouseX = -9999;
        let mouseY = -9999;
        let isHovered = false;
        const startTime = Date.now();
        let isWeAreVisible = false;
        let waveRafId = null;

        function updateWave() {
            if (!isWeAreVisible) {
                waveRafId = null;
                return;
            }

            if (charData.length === 0) measureChars();

            const t = (Date.now() - startTime) * 0.0018;
            const radius = 180;

            charData.forEach(item => {
                const ch = item.el;
                const idx = item.idx;
                const dist = isHovered ? Math.hypot(mouseX - item.cx, mouseY - item.cy) : 9999;

                if (isHovered && dist < radius) {
                    item.isHoveredState = true;
                    const power = Math.pow(1 - (dist / radius), 1.6);
                    gsap.to(ch, {
                        x: (item.cx - mouseX) * 0.2 * power,
                        y: -45 * power,
                        z: 80 * power,
                        rotateX: 60 * power,
                        rotateY: (item.cx > mouseX ? 60 : -60) * power,
                        rotateZ: (Math.random() - 0.5) * 45 * power,
                        scale: 1 + 0.6 * power,
                        filter: `blur(${power * 4}px)`,
                        color: power > 0.3 ? '#3E4EF0' : '#DEDEDE',
                        duration: 0.12,
                        ease: "power2.out",
                        overwrite: "auto"
                    });
                } else {
                    if (item.isHoveredState) {
                        item.isHoveredState = false;
                        gsap.killTweensOf(ch);
                    }
                    const liquidY = Math.sin(t * 1.1 + idx * 0.25) * 12;
                    const liquidX = Math.cos(t * 0.9 + idx * 0.2) * 6;
                    const liquidScale = 1 + Math.sin(t * 1.5 + idx * 0.3) * 0.06;
                    const liquidBlur = 0.8 + Math.max(0, Math.sin(t * 0.8 + idx * 0.3)) * 4.2;

                    ch.style.transform = `translate3d(${liquidX.toFixed(2)}px, ${liquidY.toFixed(2)}px, 0) scale(${liquidScale.toFixed(3)})`;
                    ch.style.filter = `blur(${liquidBlur.toFixed(1)}px)`;
                    ch.style.color = '#DEDEDE';
                }
            });
            waveRafId = requestAnimationFrame(updateWave);
        }

        const weAreObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                isWeAreVisible = entry.isIntersecting;
                if (isWeAreVisible) {
                    measureChars();
                    if (!waveRafId) waveRafId = requestAnimationFrame(updateWave);
                } else if (waveRafId) {
                    cancelAnimationFrame(waveRafId);
                    waveRafId = null;
                }
            });
        }, { rootMargin: "150px" });

        weAreObserver.observe(section);

        let lastMove = 0;
        section.addEventListener('mousemove', (e) => {
            if (isTouch) return;
            const now = Date.now();
            if (now - lastMove < 16) return;
            lastMove = now;
            mouseX = e.clientX;
            mouseY = e.clientY;
        });

        section.addEventListener('mouseleave', () => {
            if (isTouch) return;
            isHovered = false;
            mouseX = -9999;
            mouseY = -9999;
        });

        section.addEventListener('mouseenter', () => {
            if (isTouch) return;
            isHovered = true;
        });

        section.addEventListener('click', (e) => {
            const clickX = e.clientX;
            const clickY = e.clientY;

            chars.forEach((ch, idx) => {
                const rect = ch.getBoundingClientRect();
                const cx = rect.left + rect.width / 2;
                const cy = rect.top + rect.height / 2;
                const angle = Math.atan2(cy - clickY, cx - clickX);

                const randomDist = 80 + Math.random() * 140;
                const targetX = Math.cos(angle) * randomDist;
                const targetY = Math.sin(angle) * randomDist;

                const tl = gsap.timeline();
                tl.to(ch, {
                    x: targetX,
                    y: targetY,
                    z: 180 + Math.random() * 120,
                    rotateX: (Math.random() - 0.5) * 360,
                    rotateY: (Math.random() - 0.5) * 360,
                    rotateZ: (Math.random() - 0.5) * 180,
                    scale: 1.8,
                    filter: 'blur(3px)',
                    color: '#0616C6',
                    duration: 0.2,
                    ease: "power3.out"
                })
                .to(ch, {
                    x: 0,
                    y: 0,
                    z: 0,
                    rotateX: 0,
                    rotateY: 0,
                    rotateZ: 0,
                    scale: 1,
                    filter: 'blur(0px)',
                    color: '#DEDEDE',
                    duration: 0.85,
                    ease: "elastic.out(1.3, 0.3)"
                }, 0.2 + (idx * 0.006));
            });
        });
    }

    // 3 Independent 3D Sequences (1 in #about, 1 in #we-are-made, 1 in #statement)
    let is3DSequenceInitialized = false;
    function init3DCanvasSequence() {
        if (is3DSequenceInitialized) return;
        is3DSequenceInitialized = true;
        const aboutCanvas = document.getElementById('about-3d-canvas');
        const aboutSection = document.getElementById('about');
        const weAreCanvas = document.getElementById('we-are-3d-canvas');
        const weAreSection = document.getElementById('we-are-made');
        const statementCanvas = document.getElementById('statement-3d-canvas');
        const statementSection = document.getElementById('statement');

        if (!window.gsap || (!aboutCanvas && !weAreCanvas && !statementCanvas)) return;

        const supabaseBaseUrl = "https://emjwdjdzbatvzljsouav.supabase.co/storage/v1/object/public/web%20asset/3d%20glass/";
        const totalFrames = 244;
        const images = new Array(totalFrames);
        window.sequenceTotalFrames = totalFrames;
        window.sequenceImages = images;
        window.sequenceFrameCache = new Map();

        const rawVectors = (window.sequence3DFrames && window.sequence3DFrames.length >= 60)
            ? window.sequence3DFrames
            : [];

        // Nearest-neighbor loaded frame resolver (eliminates flickering & blank states)
        window.getNearestSequenceFrame = function(targetIdx) {
            const seq = window.sequenceImages;
            if (!seq || seq.length === 0) return null;
            const max = window.sequenceTotalFrames || 244;
            const clamped = Math.max(0, Math.min(max - 1, Math.floor(targetIdx || 0)));
            
            const direct = seq[clamped];
            if (direct && direct.complete && direct.naturalWidth > 0) {
                return direct;
            }
            
            // Search nearby loaded keyframes (expanding radius up to 48 frames)
            for (let offset = 1; offset <= 48; offset++) {
                const left = clamped - offset;
                if (left >= 0 && seq[left] && seq[left].complete && seq[left].naturalWidth > 0) {
                    return seq[left];
                }
                const right = clamped + offset;
                if (right < max && seq[right] && seq[right].complete && seq[right].naturalWidth > 0) {
                    return seq[right];
                }
            }
            return null;
        };

        // =========================================================================
        // SMART PRELOADING UTILITY WITH DYNAMIC PREDICTIVE CACHING (10+ FRAMES)
        // =========================================================================
        const priorityQueue = [];
        const idleQueue = [];
        const loadingSet = new Set();
        let activeLoads = 0;
        const MAX_CONCURRENT_LOADS = 6;
        let isProcessingQueue = false;

        function loadFrameResource(frameIndex) {
            if (images[frameIndex - 1] && images[frameIndex - 1].complete && images[frameIndex - 1].naturalWidth > 0) {
                return;
            }
            if (loadingSet.has(frameIndex)) return;

            loadingSet.add(frameIndex);
            activeLoads++;

            const img = new Image();
            img.decoding = "async";
            img.crossOrigin = "anonymous";
            const p3 = String(frameIndex).padStart(3, '0');
            const primaryUrl = `${supabaseBaseUrl}ezgif-frame-${p3}.webp`;
            const fallbackUrl = `${supabaseBaseUrl}${p3}.webp`;
            const pngFallbackUrl = `https://emjwdjdzbatvzljsouav.supabase.co/storage/v1/object/public/web%20asset/3d/ezgif-frame-${p3}.png`;

            const onFinish = () => {
                activeLoads = Math.max(0, activeLoads - 1);
                loadingSet.delete(frameIndex);

                // Off-main-thread async GPU raster decode before registering to memory cache
                if (img.decode) {
                    img.decode().then(() => {
                        images[frameIndex - 1] = img;
                        window.sequenceFrameCache.set(frameIndex, img);
                        requestRender();
                    }).catch(() => {
                        images[frameIndex - 1] = img;
                        window.sequenceFrameCache.set(frameIndex, img);
                        requestRender();
                    }).finally(() => {
                        processQueue();
                    });
                } else {
                    images[frameIndex - 1] = img;
                    window.sequenceFrameCache.set(frameIndex, img);
                    requestRender();
                    processQueue();
                }
            };

            img.onload = onFinish;
            img.onerror = function() {
                if (this.src === primaryUrl) {
                    this.src = fallbackUrl;
                } else if (this.src === fallbackUrl) {
                    this.src = pngFallbackUrl;
                } else if (rawVectors.length > 0) {
                    this.onerror = null;
                    this.src = rawVectors[(frameIndex - 1) % rawVectors.length];
                } else {
                    onFinish();
                }
            };

            img.src = primaryUrl;
        }

        function processQueue() {
            if (isProcessingQueue) return;
            isProcessingQueue = true;

            try {
                while (activeLoads < MAX_CONCURRENT_LOADS && (priorityQueue.length > 0 || idleQueue.length > 0)) {
                    const nextFrame = priorityQueue.length > 0 ? priorityQueue.shift() : idleQueue.shift();
                    if (!nextFrame) break;

                    if (images[nextFrame - 1] && images[nextFrame - 1].complete && images[nextFrame - 1].naturalWidth > 0) {
                        continue;
                    }
                    if (loadingSet.has(nextFrame)) {
                        continue;
                    }

                    loadFrameResource(nextFrame);
                }
            } finally {
                isProcessingQueue = false;
            }
        }

        /**
         * Smart Preload Utility:
         * Predicts and caches the upcoming 10 (or velocity-scaled) frames in memory based on scroll trajectory.
         * Also maintains an immediate ±2 frame buffer to eliminate jitter during rapid back-and-forth scrubbing.
         *
         * @param {number} targetFrame - 1-based or 0-based frame index
         * @param {number} direction - 1 for forward/down, -1 for backward/up
         * @param {number} count - number of upcoming frames to cache (default: 10)
         * @param {number} velocity - current scroll velocity (optional)
         */
        function preloadUpcomingFrames(targetFrame, direction = 1, count = 10, velocity = 0) {
            const rawIdx = Math.floor(typeof targetFrame === 'number' ? targetFrame : 0);
            const baseIdx = Math.max(1, Math.min(totalFrames, (rawIdx === 0 ? 1 : rawIdx)));
            const dir = (direction < 0) ? -1 : 1;

            // Dynamically scale ahead window if user is scrubbing at higher velocity
            const velScale = Math.min(10, Math.floor(Math.abs(velocity || 0) / 250));
            const upcomingCount = Math.max(count, count + velScale);

            const urgentFrames = [];

            // 1. Immediate neighborhood buffer (current ± 2 frames) for bidirectional instant readiness
            for (let b = -2; b <= 2; b++) {
                const bf = baseIdx + b;
                if (bf >= 1 && bf <= totalFrames && !urgentFrames.includes(bf)) {
                    urgentFrames.push(bf);
                }
            }

            // 2. Upcoming sequential frames in scroll direction
            for (let step = 1; step <= upcomingCount; step++) {
                const targetF = baseIdx + (step * dir);
                if (targetF >= 1 && targetF <= totalFrames && !urgentFrames.includes(targetF)) {
                    urgentFrames.push(targetF);
                }
            }

            // Push into high-priority queue head (LIFO unshift so newest scroll trajectory is prioritized first)
            for (let i = urgentFrames.length - 1; i >= 0; i--) {
                const f = urgentFrames[i];
                if ((!images[f - 1] || !images[f - 1].complete) && !loadingSet.has(f)) {
                    const existingIdx = priorityQueue.indexOf(f);
                    if (existingIdx !== -1) {
                        priorityQueue.splice(existingIdx, 1);
                    }
                    priorityQueue.unshift(f);
                }
            }

            processQueue();
        }

        // Export utility to global scope for seamless usage across components
        window.preloadUpcomingFrames = preloadUpcomingFrames;
        window.smartSequencePreloader = {
            preloadUpcomingFrames,
            getNearestSequenceFrame: window.getNearestSequenceFrame,
            isFrameCached: (idx) => Boolean(images[idx - 1] && images[idx - 1].complete && images[idx - 1].naturalWidth > 0),
            getCachedCount: () => images.filter(img => img && img.complete && img.naturalWidth > 0).length,
            getTotalFrames: () => totalFrames
        };

        function enqueueIdleFrames(indices) {
            indices.forEach(idx => {
                if (idx >= 1 && idx <= totalFrames && !idleQueue.includes(idx) && !priorityQueue.includes(idx)) {
                    idleQueue.push(idx);
                }
            });
            processQueue();
        }

        // Tier 1: Immediate Keyframes (every 4th frame for instant smooth coarse scrub response)
        const tier1Keyframes = [1];
        for (let i = 4; i <= totalFrames; i += 4) tier1Keyframes.push(i);
        enqueueIdleFrames(tier1Keyframes);

        // Preload the initial 25 frames immediately for instant zero-lag intro on touch/mobile
        preloadUpcomingFrames(1, 1, 25);

        // Tier 2: Secondary Keyframes (every 4th frame)
        setTimeout(() => {
            const tier2 = [];
            for (let i = 4; i <= totalFrames; i += 4) {
                if (!tier1Keyframes.includes(i)) tier2.push(i);
            }
            enqueueIdleFrames(tier2);
        }, 120);

        // Tier 3: All remaining frames in background idle chunks
        setTimeout(() => {
            const tier3 = [];
            for (let i = 1; i <= totalFrames; i++) {
                if (!tier1Keyframes.includes(i) && (i % 4 !== 0)) tier3.push(i);
            }
            enqueueIdleFrames(tier3);
        }, 400);

        // ==========================================
        // DIRTY-FLAG COALESCED RENDER PIPELINE
        // ==========================================
        let isAboutVisible = false;
        let isWeAreVisible = false;
        let isStatementVisible = false;

        let aboutFrameIdx = 0, aboutProgress = 0, aboutDirty = true;
        let weAreFrameIdx = 0, weAreProgress = 0, weAreDirty = true;
        let statementFrameIdx = 0, statementProgress = 0, statementDirty = true;

        let renderRafId = null;

        function renderLoop() {
            renderRafId = null;

            if (isAboutVisible && aboutDirty) {
                drawAboutDirect(aboutFrameIdx, aboutProgress);
                aboutDirty = false;
            }
            if (isWeAreVisible && weAreDirty) {
                drawWeAreDirect(weAreFrameIdx, weAreProgress);
                weAreDirty = false;
            }
            if (isStatementVisible && statementDirty && statementCanvas) {
                drawStatementDirect(statementFrameIdx, statementProgress);
                statementDirty = false;
            }
        }

        function requestRender() {
            if (!renderRafId) {
                renderRafId = requestAnimationFrame(renderLoop);
            }
        }

        // Viewport Visibility Observers
        const visibilityObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.target === aboutSection) {
                    isAboutVisible = entry.isIntersecting;
                    if (isAboutVisible) { aboutDirty = true; requestRender(); }
                } else if (entry.target === weAreSection) {
                    isWeAreVisible = entry.isIntersecting;
                    if (isWeAreVisible) { weAreDirty = true; requestRender(); }
                } else if (entry.target === statementSection) {
                    isStatementVisible = entry.isIntersecting;
                    if (isStatementVisible) { statementDirty = true; requestRender(); }
                }
            });
        }, { rootMargin: "250px" });

        if (aboutSection && aboutCanvas) visibilityObserver.observe(aboutSection);
        if (weAreSection && weAreCanvas) visibilityObserver.observe(weAreSection);
        if (statementSection && statementCanvas) visibilityObserver.observe(statementSection);

        // Configure GSAP ScrollTrigger for iOS Safari address bar resize immunity
        if (window.ScrollTrigger) {
            ScrollTrigger.config({ ignoreMobileResize: true });
        }

        const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent) || !!window.gestureEvent || !!window.WebKitPlaybackTargetAvailabilityEvent;
        const canvasContextOptions = { alpha: true, desynchronized: !isSafari };

        // ==========================================
        // 1. CANVAS 1: ABOUT SECTION
        // ==========================================
        const ctxAbout = aboutCanvas ? aboutCanvas.getContext('2d', canvasContextOptions) : null;
        let aboutWidth = window.innerWidth;
        let aboutHeight = window.innerHeight;

        function resizeAbout() {
            if (!ctxAbout || !aboutCanvas || !aboutSection) return;
            const dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.5 : 2.0);
            
            aboutWidth = aboutSection.clientWidth || window.innerWidth;
            aboutHeight = aboutSection.clientHeight || window.innerHeight;

            aboutCanvas.width = Math.floor(aboutWidth * dpr);
            aboutCanvas.height = Math.floor(aboutHeight * dpr);
            aboutCanvas.style.width = `${aboutWidth}px`;
            aboutCanvas.style.height = `${aboutHeight}px`;
            
            // Clean render with zero glow/shadow
            aboutCanvas.style.filter = "none";
            aboutCanvas.style.opacity = "1";
            aboutCanvas.style.willChange = "transform";

            ctxAbout.setTransform(1, 0, 0, 1, 0, 0);
            ctxAbout.scale(dpr, dpr);
            aboutDirty = true;
            requestRender();
        }

        function drawAboutDirect(frameIdx, progress) {
            if (!ctxAbout) return;
            const p = Math.max(0, Math.min(1, progress || 0));
            const img = window.getNearestSequenceFrame(frameIdx);
            if (!img || !img.complete || img.naturalWidth === 0) return;

            const isMobile = window.innerWidth < 768;
            ctxAbout.clearRect(0, 0, aboutWidth, aboutHeight);

            const currentX = aboutWidth * ((isMobile ? 0.60 : 0.64) - (0.12 * p));
            const startY = aboutHeight * 0.45;
            const endY = aboutHeight * 1.35;
            const currentY = startY * (1 - p) + endY * p;

            const rotationDeg = 14 * (1 - p) + 6 * p;
            const rotationRad = (rotationDeg * Math.PI) / 180;

            // Render at 1:1 native size (or proportionally bounded if screen is very small)
            const nativeW = img.naturalWidth || 512;
            const nativeH = img.naturalHeight || 512;
            const maxAllowedH = isMobile ? aboutHeight * 0.55 : aboutHeight * 0.85;
            const fitFactor = Math.min(1, maxAllowedH / nativeH);
            const renderW = nativeW * fitFactor;
            const renderH = nativeH * fitFactor;

            ctxAbout.save();
            ctxAbout.translate(currentX, currentY);
            ctxAbout.rotate(rotationRad);
            ctxAbout.drawImage(img, -renderW / 2, -renderH / 2, renderW, renderH);
            ctxAbout.restore();
        }

        if (aboutCanvas && aboutSection) {
            resizeAbout();

            ScrollTrigger.create({
                trigger: "#about",
                start: "top bottom",
                end: "bottom top",
                scrub: isTouchDevice ? true : 0.6,
                onUpdate: (self) => {
                    isAboutVisible = true;
                    aboutFrameIdx = (window.sequenceTotalFrames - 1) * self.progress;
                    aboutProgress = self.progress;
                    aboutDirty = true;
                    requestRender();

                    // Predictive 10+ frames caching in scroll direction
                    const currentFrameNumber = Math.round(aboutFrameIdx) + 1;
                    preloadUpcomingFrames(currentFrameNumber, self.direction || 1, 10, self.getVelocity ? self.getVelocity() : 0);
                }
            });
        }

        // ==========================================
        // 2. CANVAS 2: WE ARE WHAT WE'VE MADE SECTION
        // ==========================================
        const ctxWeAre = weAreCanvas ? weAreCanvas.getContext('2d', canvasContextOptions) : null;
        let weAreWidth = window.innerWidth;
        let weAreHeight = window.innerHeight;

        function resizeWeAre() {
            if (!ctxWeAre || !weAreCanvas || !weAreSection) return;
            const dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.5 : 2.0);
            weAreWidth = weAreSection.clientWidth || window.innerWidth;
            weAreHeight = weAreSection.clientHeight || window.innerHeight;

            weAreCanvas.width = Math.floor(weAreWidth * dpr);
            weAreCanvas.height = Math.floor(weAreHeight * dpr);
            weAreCanvas.style.width = `${weAreWidth}px`;
            weAreCanvas.style.height = `${weAreHeight}px`;
            
            // Clean render with zero glow/shadow and full opacity
            weAreCanvas.style.filter = "none";
            weAreCanvas.style.opacity = "1";
            weAreCanvas.style.willChange = "transform";

            ctxWeAre.setTransform(1, 0, 0, 1, 0, 0);
            ctxWeAre.scale(dpr, dpr);
            weAreDirty = true;
            requestRender();
        }

        function drawWeAreDirect(frameIdx, progress) {
            if (!ctxWeAre) return;
            const p = Math.max(0, Math.min(1, progress || 0));
            const img = window.getNearestSequenceFrame(frameIdx);
            if (!img || !img.complete || img.naturalWidth === 0) return;

            const isMobile = window.innerWidth < 768;
            ctxWeAre.clearRect(0, 0, weAreWidth, weAreHeight);

            const scaleFactor = Math.min(1, p * 2.0);
            const currentX = weAreWidth * (0.58 - 0.08 * scaleFactor);
            const currentY = weAreHeight * (p <= 0.5 ? (-0.05 + 0.55 * (p / 0.5)) : 0.50) + (isMobile ? 20 : 10);
            const rotationRad = (6 * (1 - scaleFactor) * Math.PI) / 180;

            // Render at 1:1 native size (or proportionally bounded if screen is small)
            const nativeW = img.naturalWidth || 512;
            const nativeH = img.naturalHeight || 512;
            const maxAllowedH = isMobile ? weAreHeight * 0.55 : weAreHeight * 0.85;
            const fitFactor = Math.min(1, maxAllowedH / nativeH);
            const renderW = nativeW * fitFactor;
            const renderH = nativeH * fitFactor;

            ctxWeAre.save();
            ctxWeAre.imageSmoothingEnabled = true;
            if ('imageSmoothingQuality' in ctxWeAre) {
                ctxWeAre.imageSmoothingQuality = "high";
            }
            ctxWeAre.translate(currentX, currentY);
            ctxWeAre.rotate(rotationRad);
            ctxWeAre.drawImage(img, -renderW / 2, -renderH / 2, renderW, renderH);
            ctxWeAre.restore();
        }

        if (weAreCanvas && weAreSection) {
            resizeWeAre();

            ScrollTrigger.create({
                trigger: "#we-are-made",
                start: "top bottom",
                end: "bottom top",
                scrub: isTouchDevice ? 0.18 : 0.6,
                onUpdate: (self) => {
                    isWeAreVisible = true;
                    const p = self.progress;
                    weAreFrameIdx = (p <= 0.5)
                        ? (window.sequenceTotalFrames - 1) * (p / 0.5)
                        : (window.sequenceTotalFrames - 1) * (1 - ((p - 0.5) / 0.5));
                    weAreProgress = p;
                    weAreDirty = true;
                    requestRender();

                    // Predictive 10+ frames caching taking into account ping-pong direction
                    const currentFrameNumber = Math.round(weAreFrameIdx) + 1;
                    const effectiveDirection = (p <= 0.5) ? (self.direction || 1) : -(self.direction || 1);
                    preloadUpcomingFrames(currentFrameNumber, effectiveDirection, 10, self.getVelocity ? self.getVelocity() : 0);
                }
            });
        }

        // ==========================================
        // 3. CANVAS 3: STATEMENT SECTION
        // ==========================================
        const ctxStatement = statementCanvas ? statementCanvas.getContext('2d', canvasContextOptions) : null;
        let statementWidth = window.innerWidth;
        let statementHeight = window.innerHeight;

        function resizeStatement() {
            if (!ctxStatement || !statementCanvas || !statementSection) return;
            const dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.5 : 2.0);
            statementWidth = statementSection.clientWidth || window.innerWidth;
            statementHeight = statementSection.clientHeight || window.innerHeight;

            statementCanvas.width = Math.floor(statementWidth * dpr);
            statementCanvas.height = Math.floor(statementHeight * dpr);
            statementCanvas.style.width = `${statementWidth}px`;
            statementCanvas.style.height = `${statementHeight}px`;
            
            // Clean render with zero glow/shadow
            statementCanvas.style.filter = "none";
            statementCanvas.style.opacity = "1";
            statementCanvas.style.willChange = "transform";

            ctxStatement.setTransform(1, 0, 0, 1, 0, 0);
            ctxStatement.scale(dpr, dpr);
            statementDirty = true;
            requestRender();
        }

        function drawStatementDirect(frameIdx, progress) {
            if (!ctxStatement) return;
            const p = Math.max(0, Math.min(1, progress || 0));
            const img = window.getNearestSequenceFrame(frameIdx);
            if (!img || !img.complete || img.naturalWidth === 0) return;

            const isMobile = window.innerWidth < 768;
            ctxStatement.clearRect(0, 0, statementWidth, statementHeight);

            // Fade-in opacity when entering (smooth fade from 0 to 1 during early scroll)
            const fadeInAlpha = Math.max(0, Math.min(1, p / 0.16));
            // Fade-out when leaving near bottom
            const fadeOutAlpha = p > 0.88 ? Math.max(0, (1 - p) / 0.12) : 1;
            const finalAlpha = fadeInAlpha * fadeOutAlpha;
            if (finalAlpha <= 0.001) return;

            const baseScale = isMobile ? 0.22 : 0.28;
            const scaleFactor = Math.min(1, p * 2.0);
            const scaleMultiplier = 1.08 - (0.08 * scaleFactor);
            const currentScale = baseScale * scaleMultiplier;

            const baseOffsetX = isMobile ? 0.95 : 0.88;
            const currentX = statementWidth * (baseOffsetX - 0.08 * scaleFactor);

            // Position shifted downwards so the top never gets clipped when entering
            const startSafeY = statementHeight * (isMobile ? 0.26 : 0.20);
            const midSafeY = statementHeight * 0.50;
            const currentY = (p <= 0.5) 
                ? (startSafeY + (midSafeY - startSafeY) * (p / 0.5))
                : midSafeY + (isMobile ? 20 : 10);
            const rotationRad = (6 * (1 - scaleFactor) * Math.PI) / 180;

            const aspect = (img.naturalWidth || 512) / (img.naturalHeight || 600);
            let renderH = statementHeight * currentScale;
            let renderW = renderH * aspect;

            ctxStatement.save();
            ctxStatement.globalAlpha = finalAlpha;
            ctxStatement.imageSmoothingEnabled = true;
            if ('imageSmoothingQuality' in ctxStatement) {
                ctxStatement.imageSmoothingQuality = "high";
            }
            ctxStatement.translate(currentX, currentY);
            ctxStatement.rotate(rotationRad);
            ctxStatement.globalCompositeOperation = "destination-over";
            ctxStatement.drawImage(img, -renderW / 2, -renderH / 2, renderW, renderH);
            ctxStatement.restore();
        }

        if (statementCanvas) {
            resizeStatement();
            ScrollTrigger.create({
                trigger: "#statement",
                start: "top bottom",
                end: "bottom top",
                scrub: isTouchDevice ? 0.18 : 0.6,
                onUpdate: (self) => {
                    const p = self.progress;
                    statementFrameIdx = (p <= 0.5)
                        ? (window.sequenceTotalFrames - 1) * (p / 0.5)
                        : (window.sequenceTotalFrames - 1) * (1 - ((p - 0.5) / 0.5));
                    statementProgress = p;
                    statementDirty = true;
                    requestRender();

                    // Predictive 10+ frames caching taking into account ping-pong direction
                    const currentFrameNumber = Math.round(statementFrameIdx) + 1;
                    const effectiveDirection = (p <= 0.5) ? (self.direction || 1) : -(self.direction || 1);
                    preloadUpcomingFrames(currentFrameNumber, effectiveDirection, 10, self.getVelocity ? self.getVelocity() : 0);
                }
            });
        }

        let lastWinW = window.innerWidth;
        let lastWinH = window.innerHeight;

        window.addEventListener('resize', () => {
            const curW = window.innerWidth;
            const curH = window.innerHeight;

            // Prevent mobile Safari address bar collapse/expand from triggering canvas buffer re-allocations
            if (isTouchDevice && curW === lastWinW && Math.abs(curH - lastWinH) < 120) {
                return;
            }

            lastWinW = curW;
            lastWinH = curH;

            if (aboutCanvas && aboutSection) resizeAbout();
            if (weAreCanvas && weAreSection) resizeWeAre();
            if (statementCanvas && statementSection) resizeStatement();
        }, { passive: true });

        // Initial render
        requestRender();
    }

    function initParagraphAnimations() {
        animateAboutText();
        animateStatementScroll();
        initWeAreCrazy();
        init3DCanvasSequence();
    }

    // Custom Cursor Logic
    const cursor = document.getElementById('custom-cursor');
    const isDesktop = window.matchMedia("(pointer: fine) and (hover: hover) and (min-width: 1025px)").matches;

    if (isDesktop && cursor) {
        let mouseX = -100, mouseY = -100;
        let cursorRaf = null;

        const renderCursor = () => {
            cursor.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%)`;
            cursorRaf = null;
        };

        window.addEventListener('mousemove', (e) => {
            mouseX = e.clientX;
            mouseY = e.clientY;
            if (!cursorRaf) {
                cursorRaf = requestAnimationFrame(renderCursor);
            }
        }, { passive: true });
    }

    // Modals & Notifications
    window.showToast = function(msg) {
        const toast = document.getElementById('custom-toast');
        const msgEl = document.getElementById('toast-message');
        if (!toast || !msgEl) return;
        msgEl.textContent = msg;
        toast.classList.remove('opacity-0', 'pointer-events-none', '-translate-y-4');
        toast.classList.add('opacity-100', 'translate-y-0');
        setTimeout(() => {
            toast.classList.remove('opacity-100', 'translate-y-0');
            toast.classList.add('opacity-0', 'pointer-events-none', '-translate-y-4');
        }, 3500);
    };

    window.showConfirm = function(title, desc, onConfirm) {
        const modal = document.getElementById('custom-confirm-modal');
        const inner = modal ? modal.querySelector('.modal-inner') : null;
        if (!modal || !inner) return;
        
        document.getElementById('confirm-title').textContent = title;
        document.getElementById('confirm-desc').textContent = desc;
        
        modal.classList.remove('opacity-0', 'pointer-events-none');
        setTimeout(() => inner.classList.remove('scale-95'), 10);
        
        const yesBtn = document.getElementById('confirm-yes');
        const noBtn = document.getElementById('confirm-no');

        const cleanup = () => {
            inner.classList.add('scale-95');
            setTimeout(() => modal.classList.add('opacity-0', 'pointer-events-none'), 300);
            yesBtn.onclick = null;
            noBtn.onclick = null;
        };

        yesBtn.onclick = () => { cleanup(); onConfirm(); };
        noBtn.onclick = () => { cleanup(); };
    };

    // CMS Data and Secrets
    const SECRET_KEYWORD = "fundamental"; 
    const ADMIN_PASSWORD = "simbiosismutualisme"; 
    const CMS_DATA_VERSION = "2026_jenaka_mahila_memendam_suka_v1";

    const defaultCMS = {
        recentRelease: {
            title: "JENAKA MAHILA — MEMENDAM SUKA",
            videoId: "6B3cjWqk28g",
            link: "https://youtu.be/6B3cjWqk28g?si=Hc_dCZDAFxQdC7AU"
        },
        works: [
            { title: "MEMENDAM SUKA", artist: "JENAKA MAHILA", year: "2026", videoId: "6B3cjWqk28g", row: 1 },
            { title: "BELUM SELESAI", artist: "DIFKI KHALIF", year: "2026", videoId: "Zwc_1gSKLzM", row: 1 },
            { title: "ANTARA", artist: "STEREOWALL", year: "2026", videoId: "7KA1LaIy804", row: 1 },
            { title: "SEANDAINYA", artist: "DIFKI KHALIF & PRINSA MANDAGIE", year: "2026", videoId: "7UJ1DoYP-Qw", row: 1 },
            { title: "BERI AKU KESEMPATAN", artist: "STEVAN PASARIBU", year: "2025", videoId: "2x_EYv5H68o", row: 1 },
            { title: "TERJEBAK IMAJINASI", artist: "STEREOWALL", year: "2024", videoId: "4vevtQBeH78", row: 1 },
            { title: "PUTUSIN AKU DONG", artist: "PROJECT POP", year: "2025", videoId: "cI8VzJE1tNg", row: 1 },
            { title: "GELANG", artist: "THE MARSOEDI FT. RIZKA NADIYAH", year: "2025", videoId: "9NhXdGxEQA0", row: 1 },
            
            { title: "JALAN TENGAH", artist: "MIKHA TAMBAYONG & RAYI PUTRA", year: "2026", videoId: "GM71bWErDoo", row: 2 },
            { title: "TIBA TIBA KAU", artist: "DNANDA", year: "2026", videoId: "8ma_y-Xmo-Q", row: 2 },
            { title: "KISAH KASIH DI JAKARTA", artist: "RAFI SUDIRMAN FT. GAC", year: "2025", videoId: "A5YICW1I_kc", row: 2 },
            { title: "MERAYAKAN HARI INI", artist: "ARAJI", year: "2024", videoId: "LAVUtHyvisM", row: 2 },
            { title: "MAK COMBLANG", artist: "AQEELA CALISTA", year: "2023", videoId: "kzYYiRGzODI", row: 2 },
            { title: "BERJALAN LAGI", artist: "RICKY ZAKNO", year: "2023", videoId: "h2ODH39tzAQ", row: 2 },

            { title: "AKU BUTUH PERAWATAN", artist: "SITI BADRIAH", year: "2024", videoId: "JhjB7e1twX8", row: 3 },
            { title: "SELALU UNTUK SELAMANYA", artist: "STEVAN PASARIBU & HANIN DHIYA", year: "2024", videoId: "0NMZVR4TaDk", row: 3 },
            { title: "YOU'RE MINE", artist: "RIZKY FEBIAN & MAHALINI", year: "2022", videoId: "mvvddC6NZT4", row: 3 },
            { title: "SATU TUJU", artist: "MAHALINI X RIZKY FEBIAN", year: "2022", videoId: "g89VhNDBrsY", row: 3 },
            { title: "AMINLAH BERSAMAKU", artist: "RIZKY FEBIAN", year: "2022", videoId: "Za2t7fFrkUw", row: 3 },
            { title: "HINGGA TUA BERSAMA", artist: "RIZKY FEBIAN", year: "2022", videoId: "b5ZQob-mDGM", row: 3 }
        ]
    };

    let cmsData;
    try {
        const storedVersion = localStorage.getItem('simbion_cms_version');
        const storedData = localStorage.getItem('simbion_cms');
        if (storedVersion === CMS_DATA_VERSION && storedData) {
            cmsData = JSON.parse(storedData);
        } else {
            cmsData = defaultCMS;
            localStorage.setItem('simbion_cms', JSON.stringify(defaultCMS));
            localStorage.setItem('simbion_cms_version', CMS_DATA_VERSION);
        }
    } catch(e) {
        cmsData = defaultCMS;
    }

    let isPastHero = false;

    function updateHeaderSceneState(scrollY) {
        const heroEl = document.getElementById('hero');
        const heroThreshold = heroEl ? (heroEl.offsetHeight * 0.45) : (window.innerHeight * 0.45);
        const currentY = typeof scrollY === 'number' ? scrollY : (window.pageYOffset || document.documentElement.scrollTop || 0);
        const past = currentY > heroThreshold;

        if (past !== isPastHero) {
            isPastHero = past;
            const rwWidget = document.getElementById('recent-work-widget');
            const backBtn = document.getElementById('back-to-scene-btn');
            
            if (rwWidget && backBtn && window.gsap) {
                gsap.killTweensOf([rwWidget, backBtn]);
                if (isPastHero) {
                    gsap.to(rwWidget, {
                        opacity: 0,
                        y: -10,
                        duration: 0.3,
                        ease: "power2.inOut",
                        onComplete: () => {
                            rwWidget.style.display = 'none';
                            backBtn.style.display = 'flex';
                            gsap.fromTo(backBtn, 
                                { opacity: 0, y: 10 }, 
                                { opacity: 1, y: 0, duration: 0.35, ease: "power2.out" }
                            );
                        }
                    });
                } else {
                    gsap.to(backBtn, {
                        opacity: 0,
                        y: -10,
                        duration: 0.3,
                        ease: "power2.inOut",
                        onComplete: () => {
                            backBtn.style.display = 'none';
                            rwWidget.style.display = 'flex';
                            gsap.fromTo(rwWidget, 
                                { opacity: 0, y: 10 }, 
                                { opacity: 1, y: 0, duration: 0.35, ease: "power2.out" }
                            );
                        }
                    });
                }
            }
        }
    }

    function renderRecentRelease() {
        const container = document.getElementById('recent-release-container');
        if (!container) return;
        const rr = cmsData.recentRelease;
        isPastHero = false;
        container.innerHTML = `
            <div id="top-nav-action-wrap" class="fixed top-6 right-6 z-[105] flex items-center justify-end pointer-events-auto select-none h-[17px] md:h-[23px]">
                <a id="recent-work-widget" href="${rr.link}" target="_blank" class="flex items-center gap-3 group cursor-pointer interactive-el transform will-change-transform origin-right" title="${rr.title}">
                    <div class="text-right hidden sm:block pointer-events-none leading-none">
                        <span class="text-[9px] md:text-[10px] tracking-[0.2em] font-bold text-lightText uppercase block mb-0.5">RECENT WORK</span>
                        <span class="text-[10px] md:text-[11px] font-bold tracking-tight text-lightText block uppercase max-w-[140px] md:max-w-[210px] truncate group-hover:text-simbionBlue">${rr.title}</span>
                    </div>
                    <div class="relative flex items-center shrink-0 pr-5 md:pr-6 py-0.5">
                        <div class="absolute left-5 md:left-6 w-9 h-9 md:w-11 md:h-11 rounded-full vinyl-disc flex items-center justify-center z-10 transition-transform duration-500 ease-out group-hover:translate-x-2">
                            <div class="w-full h-full rounded-full flex items-center justify-center animate-vinyl-spin relative">
                                <div class="absolute inset-[2px] rounded-full border border-white/[0.1] pointer-events-none"></div>
                                <div class="absolute inset-[4.5px] rounded-full border border-white/[0.07] pointer-events-none"></div>
                                <div class="absolute inset-[7px] rounded-full border border-white/[0.09] pointer-events-none"></div>
                                <div class="absolute inset-[9.5px] rounded-full border border-white/[0.06] pointer-events-none"></div>
                                <div class="absolute inset-0 rounded-full bg-[conic-gradient(from_0deg,transparent_0_30deg,rgba(222,222,222,0.16)_45deg,transparent_60_210deg,rgba(222,222,222,0.16)_225deg,transparent_240deg)] pointer-events-none"></div>
                                <div class="relative w-3.5 h-3.5 md:w-4 md:h-4 rounded-full bg-simbionBlue overflow-hidden flex items-center justify-center border border-white/40 z-20">
                                    <img src="https://img.youtube.com/vi/${rr.videoId}/maxresdefault.jpg" onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src='https://img.youtube.com/vi/${rr.videoId}/hqdefault.jpg';}" alt="" class="w-full h-full object-cover">
                                    <div class="absolute w-1 h-1 bg-darkBg rounded-full border border-white/80 z-30"></div>
                                </div>
                            </div>
                        </div>
                        <div class="relative z-20 w-9 h-9 md:w-11 md:h-11 rounded-[3px] bg-darkBg overflow-hidden border border-white/20 transition-all duration-300 group-hover:scale-105 group-hover:border-white/40">
                            <img src="https://img.youtube.com/vi/${rr.videoId}/maxresdefault.jpg" onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src='https://img.youtube.com/vi/${rr.videoId}/hqdefault.jpg';}" alt="${rr.title}" class="w-full h-full object-cover block">
                            <div class="absolute inset-0 pointer-events-none"></div>
                            <div class="absolute top-0 right-0 bottom-0 w-1.5 pointer-events-none"></div>
                            <div class="absolute top-0 left-0 bottom-0 w-[2px] bg-white/25 pointer-events-none"></div>
                        </div>
                    </div>
                </a>

                <button id="back-to-scene-btn" class="hidden opacity-0 items-center justify-center text-lightText/90 hover:text-lightText text-[9px] md:text-[10px] font-bold uppercase tracking-[0.2em] transition-all duration-300 group interactive-el cursor-pointer py-1" aria-label="Back to first scene">
                    <span class="hidden sm:inline-block animate-scene-float group-hover:text-simbionBlue">Back to the first scene</span>
                    <span class="sm:hidden flex items-center justify-center w-7 h-7 rounded-full bg-white/10 border border-white/20 text-lightText group-hover:text-simbionBlue group-hover:border-simbionBlue active:scale-90 transition-all shadow-sm">
                        <svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="18 15 12 9 6 15"></polyline>
                        </svg>
                    </span>
                </button>
            </div>
        `;

        const backBtn = document.getElementById('back-to-scene-btn');
        if (backBtn) {
            backBtn.addEventListener('click', () => {
                if (typeof window.lenis !== 'undefined' && window.lenis) {
                    window.lenis.scrollTo(0, { duration: 1.6, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
                } else {
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                }
            });
        }
    }

    const ORIGINAL_WORK_TITLES = new Set([
        "BELUM SELESAI", "ANTARA", "SEANDAINYA", "BERI AKU KESEMPATAN", "TERJEBAK IMAJINASI",
        "PUTUSIN AKU DONG", "GELANG", "JALAN TENGAH", "TIBA TIBA KAU", "KISAH KASIH DI JAKARTA",
        "MERAYAKAN HARI INI", "MAK COMBLANG", "BERJALAN LAGI", "AKU BUTUH PERAWATAN",
        "SELALU UNTUK SELAMANYA", "YOU'RE MINE", "SATU TUJU", "AMINLAH BERSAMAKU", "HINGGA TUA BERSAMA"
    ]);

    function renderSelectedWorks() {
        const track = document.getElementById('film-track');
        if (!track) return;
        
        // Separate additional future works (leftmost clean area), Jenaka (above Hanin), and original 19 works (exact V1 layout)
        const allSortedWorks = [...cmsData.works].sort((a, b) => (parseInt(b.year) || 0) - (parseInt(a.year) || 0));
        const jenakaWork = allSortedWorks.find(item => (item.title || '').toUpperCase().trim() === 'MEMENDAM SUKA');
        const newWorks = allSortedWorks.filter(item => {
            const t = (item.title || '').toUpperCase().trim();
            return !ORIGINAL_WORK_TITLES.has(t) && t !== 'MEMENDAM SUKA';
        });
        const legacyWorks = allSortedWorks.filter(item => ORIGINAL_WORK_TITLES.has((item.title || '').toUpperCase().trim()));
        
        let gridHtml = '';

        // 0. Any additional new works uploaded in the future stay cleanly on the far left
        if (newWorks.length > 0) {
            gridHtml += '<div class="new-works-grid" id="new-works-grid">';
            newWorks.forEach((item, idx) => {
                gridHtml += `
                    <div class="gallery-item cms-gallery-item new-work-item" data-title="${item.title.toUpperCase()}" data-card-num="${idx + 1}">
                        <div class="gallery-item-inner block relative w-full h-full overflow-hidden rounded-sm group cursor-pointer bg-darkBg video-trigger border border-white/10 hover:border-simbionBlue/60 active:scale-95 transition-colors duration-150" data-video-id="${item.videoId}">
                            <img src="https://img.youtube.com/vi/${item.videoId}/maxresdefault.jpg" onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src='https://img.youtube.com/vi/${item.videoId}/hqdefault.jpg';}" alt="${item.title}" class="w-full h-full object-cover opacity-85 group-hover:opacity-100 transition-opacity duration-200 ease-out">
                        </div>
                    </div>
                `;
            });
            gridHtml += '</div>';
        }

        gridHtml += '<div class="cinema-medias-grid" id="cinema-medias-grid">';
        
        // 1. Render original 19 works with exact fixed cardNum (1..19)
        legacyWorks.forEach((item, idx) => {
            gridHtml += `
                <div class="gallery-item cms-gallery-item" data-title="${item.title.toUpperCase()}" data-card-num="${idx + 1}">
                    <div class="gallery-item-inner block relative w-full h-full overflow-hidden rounded-sm group cursor-pointer bg-darkBg video-trigger border border-white/10 hover:border-simbionBlue/60 active:scale-95 transition-colors duration-150" data-video-id="${item.videoId}">
                        <img src="https://img.youtube.com/vi/${item.videoId}/maxresdefault.jpg" onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src='https://img.youtube.com/vi/${item.videoId}/hqdefault.jpg';}" alt="${item.title}" class="w-full h-full object-cover opacity-85 group-hover:opacity-100 transition-opacity duration-200 ease-out">
                    </div>
                </div>
            `;
        });

        // 2. Hanin Dhiya — Cinta Ini Membunuhku (positioned cleanly to the left of ANTARA)
        gridHtml += `
            <div class="gallery-item cms-gallery-item gallery-item-hanin" data-title="CINTA INI MEMBUNUHKU" data-card-num="20">
                <div class="gallery-item-inner block relative w-full h-full overflow-hidden rounded-sm group cursor-pointer bg-darkBg video-trigger border border-white/10 hover:border-simbionBlue/60 active:scale-95 transition-colors duration-150" data-video-id="8n-nAfpFQvc">
                    <img src="https://img.youtube.com/vi/8n-nAfpFQvc/maxresdefault.jpg" alt="CINTA INI MEMBUNUHKU" class="w-full h-full object-cover opacity-85 group-hover:opacity-100 transition-opacity duration-200 ease-out">
                </div>
            </div>
        `;

        // 3. Jenaka Mahila — Memendam Suka (positioned cleanly right above Hanin Dhiya)
        if (jenakaWork) {
            gridHtml += `
                <div class="gallery-item cms-gallery-item gallery-item-jenaka" data-title="${jenakaWork.title.toUpperCase()}" data-card-num="21">
                    <div class="gallery-item-inner block relative w-full h-full overflow-hidden rounded-sm group cursor-pointer bg-darkBg video-trigger border border-white/10 hover:border-simbionBlue/60 active:scale-95 transition-colors duration-150" data-video-id="${jenakaWork.videoId}">
                        <img src="https://img.youtube.com/vi/${jenakaWork.videoId}/maxresdefault.jpg" onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src='https://img.youtube.com/vi/${jenakaWork.videoId}/hqdefault.jpg';}" alt="${jenakaWork.title}" class="w-full h-full object-cover opacity-85 group-hover:opacity-100 transition-opacity duration-200 ease-out">
                    </div>
                </div>
            `;
        }

        gridHtml += '</div>';

        track.innerHTML = gridHtml;
        track.style.width = 'max-content';
        
        initVideoTriggers();
    }

    renderRecentRelease();
    renderSelectedWorks();

    function createSlotText() {
        const groups = new Map();
        document.querySelectorAll('.velocity-line').forEach(line => {
            const parentId = line.closest('section')?.id || line.closest('div').id;
            if (!groups.has(parentId)) groups.set(parentId, []);
            groups.get(parentId).push(line);
        });

        groups.forEach((lines) => {
            let totalChars = 0;
            lines.forEach(line => {
                const text = line.getAttribute('data-text');
                if (text) totalChars += text.replace(/ /g, '').length;
            });

            const impactedIndices = new Set();
            while(impactedIndices.size < 5 && impactedIndices.size < totalChars) {
                impactedIndices.add(Math.floor(Math.random() * totalChars));
            }

            let currentIndex = 0;
            lines.forEach(line => {
                const text = line.getAttribute('data-text');
                if (!text) return;
                line.innerHTML = '';
                text.split('').forEach(char => {
                    if (char === ' ') {
                        const space = document.createElement('span');
                        space.className = 'inline-block w-[0.3em]';
                        line.appendChild(space);
                        return;
                    }
                    const wrapper = document.createElement('span');
                    wrapper.className = 'slot-wrapper';

                    const track = document.createElement('div');
                    track.className = 'slot-track';
                    track.dataset.orig = char;

                    const isImpacted = impactedIndices.has(currentIndex);
                    track.dataset.impact = isImpacted ? 'true' : 'false';
                    currentIndex++;

                    const letters = Array(11).fill(char);

                    letters.forEach(l => {
                        const span = document.createElement('span');
                        span.className = 'slot-char';
                        span.textContent = l;
                        track.appendChild(span);
                    });

                    wrapper.appendChild(track);
                    line.appendChild(wrapper);
                });
            });
        });
    }
    createSlotText();

    let lastScrollY = window.pageYOffset;
    let slotScrollTimeout;
    const impactTracks = Array.from(document.querySelectorAll('.slot-track[data-impact="true"]'));
    const recentWidget = document.getElementById('recent-work-widget');

    window.addEventListener('scroll', () => {
        const currentScrollY = window.pageYOffset;
        const delta = currentScrollY - lastScrollY;
        lastScrollY = currentScrollY;

        if (Math.abs(delta) > 0.2 && impactTracks.length > 0) {
            const dir = delta > 0 ? 1 : -1;
            impactTracks.forEach((track, i) => {
                const multiplier = (i % 2 === 0) ? 1.5 : 0.9;
                const dynamicOffset = dir * multiplier * Math.min(Math.abs(delta) * 0.15, 2.75);
                const offset = Math.max(-8.5, Math.min(-3.0, -5.75 + dynamicOffset));
                track.style.transform = `translateY(${offset}em)`;
            });

            if (recentWidget && window.gsap) {
                const absDelta = Math.abs(delta);
                const targetScale = Math.min(1 + (absDelta * 0.002), 1.15);
                const targetSkew = Math.max(-2, Math.min(2, delta * 0.02));
                
                gsap.to(recentWidget, {
                    scale: targetScale,
                    skewY: targetSkew,
                    duration: 0.15,
                    ease: "power2.out",
                    overwrite: "auto"
                });
            }
        }

        clearTimeout(slotScrollTimeout);
        slotScrollTimeout = setTimeout(() => {
            impactTracks.forEach(track => {
                track.style.transform = `translateY(-5.75em)`;
            });

            if (recentWidget && window.gsap) {
                gsap.to(recentWidget, {
                    scale: 1,
                    skewY: 0,
                    duration: 0.5,
                    ease: "elastic.out(1, 0.4)",
                    overwrite: "auto"
                });
            }
        }, 150);
    }, { passive: true });

    let isContactVisibleForBalloon = false;
    const contactSec = document.getElementById('contact');
    if (contactSec) {
        const contactObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                isContactVisibleForBalloon = entry.isIntersecting;
                updateChatBalloonState();
            });
        }, { threshold: [0, 0.25, 0.5] });
        contactObserver.observe(contactSec);
    }

    function updateChatBalloonState() {
        const cb = document.getElementById('chat-balloon');
        const cm = document.getElementById('chat-modal');
        const tail = document.getElementById('chat-balloon-tail');
        if (!cb) return;
        
        if (cm && !cm.classList.contains('opacity-0') && !cm.classList.contains('pointer-events-none')) {
            cb.classList.add('opacity-0', 'pointer-events-none', 'scale-90', 'translate-y-4');
            cb.classList.remove('opacity-100', 'pointer-events-auto', 'scale-100', 'translate-y-0');
            return;
        }

        const isMobile = window.innerWidth < 768;

        if (isMobile) {
            if (isContactVisibleForBalloon) {
                cb.classList.remove('opacity-0', 'pointer-events-none', 'scale-90', 'translate-y-4');
                cb.classList.add('opacity-100', 'pointer-events-auto', 'scale-100', 'translate-y-0');
                
                // Centered right below "Guess we'll see you at the first PPM" on mobile only
                cb.style.position = 'fixed';
                cb.style.left = '50%';
                cb.style.right = 'auto';
                cb.style.bottom = '26%';
                cb.style.transform = 'translate(-50%, 0)';
                if (tail) {
                    tail.style.left = '50%';
                    tail.style.right = 'auto';
                    tail.style.transform = 'translateX(-50%) rotate(45deg)';
                }
            } else {
                cb.classList.add('opacity-0', 'pointer-events-none', 'scale-90', 'translate-y-4');
                cb.classList.remove('opacity-100', 'pointer-events-auto', 'scale-100', 'translate-y-0');
                cb.style.left = '';
                cb.style.right = '';
                cb.style.bottom = '';
                cb.style.transform = '';
                if (tail) {
                    tail.style.left = '';
                    tail.style.right = '';
                    tail.style.transform = '';
                }
            }
        } else {
            // PC / Desktop & Tablet: Exactly restored from V2
            cb.classList.remove('opacity-0', 'pointer-events-none', 'scale-90', 'translate-y-4');
            cb.classList.add('opacity-100', 'pointer-events-auto', 'scale-100', 'translate-y-0');
            cb.style.position = '';
            cb.style.left = '';
            cb.style.right = '';
            cb.style.transform = '';
            if (tail) {
                tail.style.left = '';
                tail.style.right = '';
                tail.style.transform = '';
            }

            if (isContactVisibleForBalloon) {
                cb.style.bottom = '50%';
            } else {
                cb.style.bottom = '';
            }
        }
    }

    const chatBalloon = document.getElementById('chat-balloon');
    const chatModal = document.getElementById('chat-modal');
    const closeChatBtn = document.getElementById('close-chat');
    const chatForm = document.getElementById('contact-chat-form');

    function openChatModal() {
        if (!chatBalloon || !chatModal) return;
        chatBalloon.classList.add('opacity-0', 'pointer-events-none', 'scale-75');
        chatModal.classList.remove('opacity-0', 'pointer-events-none', 'translate-y-8', 'scale-95');
    }

    function closeChatModal() {
        if (!chatBalloon || !chatModal) return;
        chatModal.classList.add('opacity-0', 'pointer-events-none', 'translate-y-8', 'scale-95');
        chatBalloon.classList.remove('opacity-0', 'pointer-events-none', 'scale-75');
    }

    if (chatBalloon) chatBalloon.addEventListener('click', openChatModal);
    if (closeChatBtn) closeChatBtn.addEventListener('click', closeChatModal);

    document.addEventListener('click', (e) => {
        if (chatModal && !chatModal.classList.contains('opacity-0') && !chatModal.contains(e.target) && !chatBalloon.contains(e.target)) {
            closeChatModal();
        }
    });

    if (chatForm) {
        chatForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const submitBtn = document.getElementById('chat-submit-btn');
            if (submitBtn) submitBtn.textContent = "SENDING...";

            const formData = new FormData(chatForm);
            const object = Object.fromEntries(formData);
            const json = JSON.stringify(object);

            try {
                const response = await fetch("https://api.web3forms.com/submit", {
                    method: "POST",
                    headers: { "Content-Type": "application/json", "Accept": "application/json" },
                    body: json
                });
                const result = await response.json();
                if (result.success) {
                    showToast("Pesan berhasil terkirim ke Simbion Film!");
                    chatForm.reset();
                    closeChatModal();
                } else {
                    showToast("Gagal mengirim pesan. Silakan coba lagi.");
                }
            } catch (error) {
                console.error(error);
                showToast("Terjadi kesalahan koneksi.");
            } finally {
                if (submitBtn) submitBtn.textContent = "SEND MESSAGE";
            }
        });
    }

    const videoModal = document.getElementById('video-modal');
    const modalIframe = document.getElementById('modal-iframe');
    const closeModalBtn = document.getElementById('close-modal');

    function initVideoTriggers() {
        document.querySelectorAll('.video-trigger').forEach(trigger => {
            let touchStartX = 0, touchStartY = 0, isTouchDrag = false;

            trigger.addEventListener('touchstart', (e) => {
                if (e.touches && e.touches.length > 0) {
                    touchStartX = e.touches[0].clientX;
                    touchStartY = e.touches[0].clientY;
                    isTouchDrag = false;
                }
            }, { passive: true });

            trigger.addEventListener('touchmove', (e) => {
                if (e.touches && e.touches.length > 0) {
                    const dx = Math.abs(e.touches[0].clientX - touchStartX);
                    const dy = Math.abs(e.touches[0].clientY - touchStartY);
                    if (dx > 8 || dy > 8) {
                        isTouchDrag = true;
                    }
                }
            }, { passive: true });

            trigger.addEventListener('click', (e) => {
                if (isTouchDrag) {
                    isTouchDrag = false;
                    return;
                }
                e.preventDefault();
                const videoId = trigger.getAttribute('data-video-id');
                if (typeof window.lenis !== 'undefined' && window.lenis) window.lenis.stop();
                document.body.classList.add('video-modal-open');
                if (modalIframe) modalIframe.src = `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0&playsinline=1&enablejsapi=1`;
                if (videoModal) {
                    videoModal.classList.remove('opacity-0', 'pointer-events-none');
                    videoModal.classList.add('pointer-events-auto');
                    const inner = videoModal.querySelector('.modal-inner');
                    if(inner) setTimeout(() => inner.classList.remove('scale-95'), 10);
                }
                document.body.style.overflow = 'hidden';
            });
        });
    }

    function closeVideoModal() {
        document.body.classList.remove('video-modal-open');
        if (videoModal) {
            const inner = videoModal.querySelector('.modal-inner');
            if(inner) inner.classList.add('scale-95');
            setTimeout(() => {
                videoModal.classList.add('opacity-0', 'pointer-events-none');
                videoModal.classList.remove('pointer-events-auto');
                if (modalIframe) modalIframe.src = '';
            }, 300);
        }
        document.body.style.overflow = '';
        if (typeof window.lenis !== 'undefined' && window.lenis) window.lenis.start();
    }

    if (closeModalBtn) closeModalBtn.addEventListener('click', closeVideoModal);
    if (videoModal) {
        videoModal.addEventListener('click', (e) => {
            if (e.target === videoModal) closeVideoModal();
        });
    }

    // CMS & Password Logic
    const passwordModal = document.getElementById('password-modal');
    const passwordForm = document.getElementById('password-form');
    const adminPasswordInput = document.getElementById('admin-password');
    const closePasswordBtn = document.getElementById('close-password');
    
    const cmsModal = document.getElementById('cms-modal');
    const closeCmsBtn = document.getElementById('close-cms');
    const saveCmsBtn = document.getElementById('cms-save');
    const resetCmsBtn = document.getElementById('cms-reset');
    const addItemBtn = document.getElementById('cms-add-item');

    let typedBuffer = "";
    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeVideoModal();
            closeCmsModal();
            closePasswordModal();
            closeChatModal();
        }

        if (document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
            typedBuffer += e.key.toLowerCase();
            if (typedBuffer.length > 20) typedBuffer = typedBuffer.slice(-20);
            if (typedBuffer.includes(SECRET_KEYWORD.toLowerCase())) {
                typedBuffer = "";
                requestPasswordPrompt();
            }
        }
    });

    function requestPasswordPrompt() {
        if (!adminPasswordInput || !passwordModal) return;
        adminPasswordInput.value = '';
        passwordModal.classList.remove('opacity-0', 'pointer-events-none');
        const inner = passwordModal.querySelector('.modal-inner');
        if(inner) setTimeout(() => inner.classList.remove('scale-95'), 10);
        adminPasswordInput.focus();
        document.body.style.overflow = 'hidden';
    }

    function closePasswordModal() {
        if (!passwordModal) return;
        const inner = passwordModal.querySelector('.modal-inner');
        if(inner) inner.classList.add('scale-95');
        setTimeout(() => {
            passwordModal.classList.add('opacity-0', 'pointer-events-none');
            document.body.style.overflow = '';
        }, 300);
    }

    if (closePasswordBtn) closePasswordBtn.addEventListener('click', closePasswordModal);

    if (passwordForm) {
        passwordForm.addEventListener('submit', (e) => {
            e.preventDefault();
            if (adminPasswordInput && adminPasswordInput.value === ADMIN_PASSWORD) {
                closePasswordModal();
                setTimeout(openCmsModal, 350);
            } else {
                showToast('Incorrect Password!');
                if (adminPasswordInput) adminPasswordInput.value = '';
            }
        });
    }

    function openCmsModal() {
        if (!cmsModal) return;
        if (typeof window.lenis !== 'undefined' && window.lenis) window.lenis.stop();
        const rrTitle = document.getElementById('cms-rr-title');
        const rrId = document.getElementById('cms-rr-id');
        const rrLink = document.getElementById('cms-rr-link');
        if (rrTitle) rrTitle.value = cmsData.recentRelease.title;
        if (rrId) rrId.value = cmsData.recentRelease.videoId;
        if (rrLink) rrLink.value = cmsData.recentRelease.link;
        renderCmsWorksList();
        
        cmsModal.classList.remove('opacity-0', 'pointer-events-none');
        const inner = cmsModal.querySelector('.modal-inner');
        if(inner) setTimeout(() => inner.classList.remove('scale-95'), 10);
        document.body.style.overflow = 'hidden';
    }

    function closeCmsModal() {
        if (!cmsModal) return;
        const inner = cmsModal.querySelector('.modal-inner');
        if(inner) inner.classList.add('scale-95');
        setTimeout(() => {
            cmsModal.classList.add('opacity-0', 'pointer-events-none');
            document.body.style.overflow = '';
            if (typeof window.lenis !== 'undefined' && window.lenis) window.lenis.start();
        }, 300);
    }

    if (closeCmsBtn) closeCmsBtn.addEventListener('click', closeCmsModal);

    function renderCmsWorksList() {
        const container = document.getElementById('cms-items-container');
        const countEl = document.getElementById('cms-count');
        if (!container || !countEl) return;
        countEl.textContent = cmsData.works.length;
        let html = '';
        cmsData.works.forEach((w, index) => {
            html += `
                <div class="bg-darkBg border border-white/10 p-4 rounded-2xl flex flex-col md:flex-row gap-4 items-center justify-between hover:border-white/20" data-index="${index}">
                    <div class="grid grid-cols-2 md:grid-cols-5 gap-3 w-full">
                        <input type="text" class="cms-title bg-darkBg border border-white/20 rounded-xl px-3 py-2 text-xs focus:border-simbionBlue outline-none" value="${w.title}" placeholder="Title">
                        <input type="text" class="cms-artist bg-darkBg border border-white/20 rounded-xl px-3 py-2 text-xs focus:border-simbionBlue outline-none" value="${w.artist}" placeholder="Artist">
                        <input type="text" class="cms-year bg-darkBg border border-white/20 rounded-xl px-3 py-2 text-xs focus:border-simbionBlue outline-none" value="${w.year}" placeholder="Year">
                        <input type="text" class="cms-id bg-darkBg border border-white/20 rounded-xl px-3 py-2 text-xs focus:border-simbionBlue outline-none" value="${w.videoId}" placeholder="YouTube ID">
                        <select class="cms-row bg-darkBg border border-white/20 rounded-xl px-3 py-2 text-xs text-lightText focus:border-simbionBlue outline-none">
                            <option value="1" ${w.row==1?'selected':''}>Row 1 (Top)</option>
                            <option value="2" ${w.row==2?'selected':''}>Row 2 (Mid)</option>
                            <option value="3" ${w.row==3?'selected':''}>Row 3 (Btm)</option>
                        </select>
                    </div>
                    <button class="cms-del bg-red-500/20 text-red-400 hover:bg-red-500 hover:text-lightText px-3 py-2 rounded-xl text-xs font-mono shrink-0">DELETE</button>
                </div>
            `;
        });
        container.innerHTML = html;

        container.querySelectorAll('.cms-del').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const idx = parseInt(e.target.closest('[data-index]').getAttribute('data-index'));
                cmsData.works.splice(idx, 1);
                renderCmsWorksList();
            });
        });
    }

    if (addItemBtn) {
        addItemBtn.addEventListener('click', () => {
            cmsData.works.push({ title: "NEW WORK", artist: "ARTIST", year: "2026", videoId: "7KA1LaIy804", row: 1 });
            renderCmsWorksList();
            const container = document.getElementById('cms-items-container');
            if (container) setTimeout(() => container.scrollTop = container.scrollHeight, 50);
        });
    }

    if (saveCmsBtn) {
        saveCmsBtn.addEventListener('click', () => {
            const rrTitle = document.getElementById('cms-rr-title');
            const rrId = document.getElementById('cms-rr-id');
            const rrLink = document.getElementById('cms-rr-link');
            if (rrTitle) cmsData.recentRelease.title = rrTitle.value;
            if (rrId) cmsData.recentRelease.videoId = rrId.value;
            if (rrLink) cmsData.recentRelease.link = rrLink.value;

            const itemNodes = document.querySelectorAll('#cms-items-container > div');
            cmsData.works = [];
            itemNodes.forEach(node => {
                cmsData.works.push({
                    title: node.querySelector('.cms-title').value,
                    artist: node.querySelector('.cms-artist').value,
                    year: node.querySelector('.cms-year').value,
                    videoId: node.querySelector('.cms-id').value,
                    row: parseInt(node.querySelector('.cms-row').value)
                });
            });

            localStorage.setItem('simbion_cms', JSON.stringify(cmsData));
            renderRecentRelease();
            renderSelectedWorks();
            closeCmsModal();
            setTimeout(() => window.location.reload(), 350); 
        });
    }

    if (resetCmsBtn) {
        resetCmsBtn.addEventListener('click', () => {
            showConfirm("Reset Defaults", "Reset all items to default?", () => {
                localStorage.removeItem('simbion_cms');
                cmsData = JSON.parse(JSON.stringify(defaultCMS));
                renderRecentRelease();
                renderSelectedWorks();
                closeCmsModal();
                window.location.reload();
            });
        });
    }

    const resetScoresBtn = document.getElementById('cms-reset-scores');
    if (resetScoresBtn) {
        resetScoresBtn.addEventListener('click', () => {
            showConfirm("Reset Highscores", "Clear local highscores data?", () => {
                localStorage.removeItem('simbion_speedrun');
                highScores = [];
                renderLeaderboard();
                showToast("Local highscores cleared!");
            });
        });
    }

    // Lenis Smooth Scroll
    const lenis = new Lenis({
        duration: isTouchDevice ? 0.95 : 1.35, 
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), 
        direction: 'vertical',
        gestureDirection: 'vertical',
        smooth: true,
        smoothTouch: false,
        touchMultiplier: 1.5,
        wheelMultiplier: 0.72, 
        infinite: false,
    });
    window.lenis = lenis;

    ScrollTrigger.config({ ignoreMobileResize: true });

    // Mini Game Logic
    const playHint = document.getElementById('play-hint');
    const gameOverlay = document.getElementById('game-overlay');
    const closeGameBtn = document.getElementById('close-game');
    const gameArea = document.getElementById('game-area');
    const playerEl = document.getElementById('game-player');
    const scoreEl = document.getElementById('game-score');
    const wordEl = document.getElementById('game-word');
    const startMsg = document.getElementById('game-start-msg');
    const overMsg = document.getElementById('game-over-msg');
    const winMsg = document.getElementById('game-win-msg');
    
    const nameInputWin = document.getElementById('player-name-input-win');
    const winInputArea = document.getElementById('game-win-input-area');
    const scoreList = document.getElementById('score-list');
    const scorePanel = document.getElementById('scoreboard-panel');
    
    let isGameActive = false;
    let gameState = 'ready';
    let gameLoopId;
    let startTime = 0;
    let elapsedTime = 0;
    let entities = [];
    
    let playerX = 0; 
    let targetPlayerX = 0;
    let playerSpeed = 18;
    let keys = { ArrowLeft: false, ArrowRight: false };
    
    let fallSpeed = 6;
    let frameCount = 0;
    let obstacleCounter = 0;
    
    const targetWord = "SIMBION";
    let collectedCount = 0;
    let currentPlayerName = "";
    let hasSavedScore = false;

    let highScores = [];
    try {
        const stored = localStorage.getItem('simbion_speedrun');
        if (stored) highScores = JSON.parse(stored);
    } catch(e) {}

    function renderLeaderboard() {
        const sourceList = (window.globalHighScores && window.globalHighScores.length > 0)
            ? window.globalHighScores
            : highScores;

        const sorted = [...(sourceList || [])].sort((a, b) => a.time - b.time).slice(0, 10);

        if (scoreList) {
            scoreList.innerHTML = '';
            if (sorted.length === 0) {
                scoreList.innerHTML = '<div class="text-white/40 text-center text-xs mt-6 tracking-widest">NO SCORES YET</div>';
            } else {
                sorted.forEach((entry, idx) => {
                    const row = document.createElement('div');
                    row.className = 'flex justify-between items-center border-b border-white/10 pb-2';
                    const colorClass = idx === 0 ? 'text-[#000AC2] font-black' : (idx === 1 ? 'text-white font-bold' : 'text-white/80');
                    row.innerHTML = `<span class="${colorClass}">${idx + 1}. ${entry.name}</span><span class="${colorClass}">${entry.time.toFixed(2)}s</span>`;
                    scoreList.appendChild(row);
                });
            }
        }

        const mobileOverList = document.getElementById('score-list-mobile-over');
        if (mobileOverList) {
            mobileOverList.innerHTML = '';
            if (sorted.length === 0) {
                mobileOverList.innerHTML = '<div class="text-white/40 text-center text-[10px] py-1 tracking-widest">NO SCORES YET</div>';
            } else {
                sorted.slice(0, 5).forEach((entry, idx) => {
                    const row = document.createElement('div');
                    row.className = 'flex justify-between items-center border-b border-white/10 pb-1';
                    const colorClass = idx === 0 ? 'text-[#000AC2] font-black' : (idx === 1 ? 'text-white font-bold' : 'text-white/80');
                    row.innerHTML = `<span class="${colorClass}">${idx + 1}. ${entry.name}</span><span class="${colorClass}">${entry.time.toFixed(2)}s</span>`;
                    mobileOverList.appendChild(row);
                });
            }
        }

        const mobileWinList = document.getElementById('score-list-mobile-win');
        if (mobileWinList) {
            mobileWinList.innerHTML = '';
            if (sorted.length === 0) {
                mobileWinList.innerHTML = '<div class="text-black/40 text-center text-[10px] py-1 tracking-widest">NO SCORES YET</div>';
            } else {
                sorted.slice(0, 5).forEach((entry, idx) => {
                    const row = document.createElement('div');
                    row.className = 'flex justify-between items-center border-b border-black/10 pb-1';
                    const colorClass = idx === 0 ? 'text-[#000AC2] font-black' : (idx === 1 ? 'text-black font-bold' : 'text-black/80');
                    row.innerHTML = `<span class="${colorClass}">${idx + 1}. ${entry.name}</span><span class="${colorClass}">${entry.time.toFixed(2)}s</span>`;
                    mobileWinList.appendChild(row);
                });
            }
        }
    }
    window.renderLeaderboard = renderLeaderboard;

    function isQualifyingScore(time) {
        const sourceList = (window.globalHighScores && window.globalHighScores.length > 0)
            ? window.globalHighScores
            : highScores;
        const sorted = [...(sourceList || [])].sort((a, b) => a.time - b.time);
        if (sorted.length < 10) return true;
        return time < sorted[9].time;
    }

    function saveScore(inputEl, areaEl) {
        if (hasSavedScore || gameState === 'playing' || gameState === 'ready') return;
        if (!isQualifyingScore(elapsedTime)) {
            if (areaEl) {
                areaEl.classList.add('hidden');
                areaEl.classList.remove('flex');
            }
            return;
        }
        const val = inputEl.value.trim();
        if (val.length === 0) {
            inputEl.focus();
            inputEl.style.borderColor = 'red';
            setTimeout(() => inputEl.style.borderColor = '#000AC2', 300);
            return;
        }
        currentPlayerName = val.substring(0, 12).toUpperCase();
        
        if (elapsedTime > 0 && gameState === 'win') {
            highScores.push({ name: currentPlayerName, time: elapsedTime });
            highScores.sort((a, b) => a.time - b.time);
            highScores = highScores.slice(0, 10);
            try {
                localStorage.setItem('simbion_speedrun', JSON.stringify(highScores));
            } catch(e) {}

            if (typeof window.submitScoreToFirebase === 'function') {
                window.submitScoreToFirebase(currentPlayerName, elapsedTime);
            }

            hasSavedScore = true;
            renderLeaderboard();
            
            if (areaEl) {
                areaEl.classList.add('hidden');
                areaEl.classList.remove('flex');
            }
        }
    }

    const isTouchMode = isTouchDevice || window.innerWidth < 1025;
    const playHintDesktop = document.getElementById('play-hint-desktop');
    const playHintTouch = document.getElementById('play-hint-touch');
    const startBtn = document.getElementById('start-btn');
    const restartBtn = document.getElementById('restart-btn');
    const playAgainBtn = document.getElementById('play-again-btn');

    if (isTouchMode) {
        if (playHintDesktop) playHintDesktop.classList.add('hidden');
        if (playHintTouch) {
            playHintTouch.classList.remove('hidden');
            playHintTouch.classList.add('inline-flex');
        }
        if (startBtn) startBtn.innerText = '[ TAP TO START ]';
        if (restartBtn) restartBtn.innerText = '[ TAP TO TRY AGAIN ]';
        if (playAgainBtn) playAgainBtn.innerText = '[ TAP TO PLAY AGAIN ]';
    } else {
        if (playHintDesktop) playHintDesktop.classList.remove('hidden');
        if (playHintTouch) {
            playHintTouch.classList.add('hidden');
            playHintTouch.classList.remove('inline-flex');
        }
        if (startBtn) startBtn.innerText = '[ CLICK OR PRESS SPACE TO START ]';
        if (restartBtn) restartBtn.innerText = '[ CLICK OR PRESS SPACE TO TRY AGAIN ]';
        if (playAgainBtn) playAgainBtn.innerText = '[ CLICK OR PRESS SPACE TO PLAY AGAIN ]';
    }

    let hintInterval;
    let hintTimeout;
    
    function triggerHint() {
        if (isGameActive || !playHint) return;
        playHint.classList.remove('opacity-0', '-translate-y-2');
        clearTimeout(hintTimeout);
        hintTimeout = setTimeout(() => {
            playHint.classList.add('opacity-0', '-translate-y-2');
        }, 3000);
    }
    
    hintInterval = setInterval(triggerHint, 10000);
    setTimeout(triggerHint, 3000);
    
    const logoTrigger = document.querySelector('nav img[alt="SIMBION FILM"]');
    if (logoTrigger) {
        logoTrigger.parentElement.addEventListener('click', (e) => {
            if (isTouchMode || window.innerWidth < 1025) {
                e.preventDefault();
                openGame();
            }
        });
    }

    if (playHint) {
        playHint.addEventListener('click', () => {
            openGame();
        });
    }

    function openGame() {
        isGameActive = true;
        if(playHint) playHint.classList.add('opacity-0', '-translate-y-2');
        gameOverlay.classList.remove('hidden');
        gameOverlay.classList.add('flex');
        document.body.style.overflow = 'hidden';
        if (document.activeElement && document.activeElement.blur) {
            document.activeElement.blur();
        }
        if (window.lenis) window.lenis.stop();
        cancelAnimationFrame(gameLoopId);
        renderLeaderboard();
        showStartScreen();
    }

    function closeGame() {
        isGameActive = false;
        gameOverlay.classList.add('hidden');
        gameOverlay.classList.remove('flex');
        document.body.style.overflow = '';
        if (window.lenis) window.lenis.start();
        cancelAnimationFrame(gameLoopId);
        clearEntities();
    }

    function showStartScreen() {
        gameState = 'ready';
        if (scorePanel) scorePanel.style.opacity = '1';
        startMsg.classList.remove('hidden');
        overMsg.classList.add('hidden');
        winMsg.classList.add('hidden');
        winInputArea.classList.add('hidden');
        resetGameStats();
    }

    let invincibilityTimer = null;
    let invincibilityEndTime = 0;
    let isInvincibleActive = false;
    const slowMoOverlay = document.getElementById('slowmo-overlay');
    const slowMoHud = document.getElementById('slowmo-hud');
    const slowMoCountdownText = document.getElementById('slowmo-countdown-text');

    function triggerInvincibility() {
        isInvincibleActive = true;
        invincibilityEndTime = Date.now() + 5000;
        if (slowMoOverlay) slowMoOverlay.style.opacity = '1';
        if (slowMoHud) {
            slowMoHud.classList.remove('hidden');
            slowMoHud.classList.add('flex');
        }
        if (playerEl) playerEl.classList.add('invincible-active');

        const flash = document.createElement('div');
        flash.className = 'absolute inset-0 bg-white z-[100] pointer-events-none opacity-40 transition-opacity duration-300';
        gameArea.appendChild(flash);
        setTimeout(() => {
            flash.style.opacity = '0';
            setTimeout(() => flash.remove(), 300);
        }, 50);

        if (invincibilityTimer) clearTimeout(invincibilityTimer);
        invincibilityTimer = setTimeout(() => {
            isInvincibleActive = false;
            if (slowMoOverlay) slowMoOverlay.style.opacity = '0';
            if (slowMoHud) {
                slowMoHud.classList.add('hidden');
                slowMoHud.classList.remove('flex');
            }
            if (playerEl) playerEl.classList.remove('invincible-active');
        }, 5000);
    }

    function resetGameStats() {
        elapsedTime = 0;
        collectedCount = 0;
        playerX = 0;
        targetPlayerX = 0;
        frameCount = 0;
        obstacleCounter = 0;
        hasSavedScore = false;
        keys = { ArrowLeft: false, ArrowRight: false };
        
        if (invincibilityTimer) clearTimeout(invincibilityTimer);
        isInvincibleActive = false;
        if (slowMoOverlay) slowMoOverlay.style.opacity = '0';
        if (slowMoHud) {
            slowMoHud.classList.add('hidden');
            slowMoHud.classList.remove('flex');
        }
        if (playerEl) playerEl.classList.remove('invincible-active');

        updateSpeedByLevel();
        updateScore();
        updateWordDisplay();
        playerEl.style.transform = `translateX(-50%)`;
        clearEntities();
    }

    function updateSpeedByLevel() {
        const isMobile = window.innerWidth < 768;
        if (collectedCount <= 2) {
            fallSpeed = isMobile ? 6 : 8; 
        } else if (collectedCount <= 4) {
            fallSpeed = isMobile ? 9 : 12; 
        } else {
            fallSpeed = isMobile ? 13 : 18; 
        }
    }

    function clearEntities() {
        entities.forEach(ent => ent.el.remove());
        entities = [];
        document.querySelectorAll('.confetti').forEach(el => el.remove());
    }

    function updateWordDisplay(justCollectedIndex = -1) {
        let html = '';
        const isMobile = window.innerWidth < 768;
        const boxSize = isMobile ? 'w-6 h-7 text-xs' : 'w-8 h-9 text-sm';
        
        for (let i = 0; i < targetWord.length; i++) {
            const char = targetWord[i];
            const isCollected = i < collectedCount;
            const isPopping = (i === justCollectedIndex);
            
            const boxClass = isCollected 
                ? 'bg-[#000AC2] border-white text-white' 
                : 'bg-[#000AC2] border-white/40 text-transparent';
            
            const textClass = isPopping ? 'animate-letter-pop inline-block' : 'inline-block';
            const content = isCollected ? `<span class="${textClass}">${char}</span>` : '&nbsp;';
            
            html += `<div class="${boxSize} ${boxClass} border flex items-center justify-center font-mono font-black rounded select-none shadow-sm">${content}</div>`;
        }
        wordEl.innerHTML = html;
    }

    function tryStartGame() {
        if (gameState !== 'ready') return;
        
        gameState = 'playing';
        if (scorePanel) scorePanel.style.opacity = '0.15';
        startMsg.classList.add('hidden');
        overMsg.classList.add('hidden');
        winMsg.classList.add('hidden');
        resetGameStats();
        startTime = Date.now();
        gameLoopId = requestAnimationFrame(updateGame);
    }

    function createEntity() {
        const isMobile = window.innerWidth < 768;
        const el = document.createElement('div');
        el.className = 'absolute z-10 flex items-center justify-center';
        
        const hasLetterOnScreen = entities.some(e => e.type === 'letter');
        const hasAwardOnScreen = entities.some(e => e.type === 'award');
        
        let spawnType = 'obstacle';

        if (collectedCount < targetWord.length && !hasLetterOnScreen) {
            if (obstacleCounter >= 2) {
                spawnType = 'letter';
                obstacleCounter = 0;
            } else if (Math.random() > 0.6) {
                spawnType = 'letter';
                obstacleCounter = 0;
            } else {
                obstacleCounter++;
            }
        } else {
            obstacleCounter++;
        }

        if (spawnType === 'obstacle' && !hasAwardOnScreen && !isInvincibleActive && Math.random() < 0.08) {
            spawnType = 'award';
        }

        let size;
        const equipmentPNGs = window.equipmentPNGs || [];
        const filmAwardPNG = window.filmAwardPNG || '';

        if (spawnType === 'letter') {
            size = isMobile ? 64 : 80;
            const letterToCollect = targetWord[collectedCount];
            el.innerHTML = `<div class="text-[#000AC2] font-black font-mono w-full h-full flex items-center justify-center animate-float-letter" style="font-size: ${isMobile ? 64 : 80}px; line-height: 1;">${letterToCollect}</div>`;
        } else if (spawnType === 'award') {
            size = isMobile ? 60 : 75;
            const awardPaths = (filmAwardPNG && filmAwardPNG.paths) ? filmAwardPNG.paths : [(filmAwardPNG.src || 'award.png'), './award.png', 'assets/award.png', './assets/award.png', 'award.PNG'];
            const awardFallback = (filmAwardPNG && filmAwardPNG.fallback) ? filmAwardPNG.fallback : (window.filmAwardSVG || '');
            
            const wrap = document.createElement('div');
            wrap.className = 'w-full h-full animate-film-award-glow flex items-center justify-center';
            const img = document.createElement('img');
            img.className = 'w-full h-full obstacle-png-img pointer-events-none';
            img.alt = 'Film Award';
            
            let pathIdx = 0;
            const applyImgStyle = (el) => {
                if (el.src && el.src.startsWith('data:')) {
                    el.style.filter = 'drop-shadow(0 0 16px rgba(255, 255, 255, 0.9)) drop-shadow(0 0 30px rgba(0, 10, 194, 0.9))';
                } else {
                    el.style.filter = 'brightness(0) invert(1) drop-shadow(0 0 16px rgba(255, 255, 255, 0.9)) drop-shadow(0 0 30px rgba(0, 10, 194, 0.9))';
                }
            };

            img.onerror = function() {
                pathIdx++;
                if (pathIdx < awardPaths.length) {
                    this.src = awardPaths[pathIdx];
                    applyImgStyle(this);
                } else if (awardFallback && this.src !== awardFallback) {
                    this.onerror = null;
                    this.src = awardFallback;
                    applyImgStyle(this);
                }
            };
            img.onload = function() {
                applyImgStyle(this);
            };
            img.src = awardPaths[0];
            applyImgStyle(img);
            wrap.appendChild(img);
            el.appendChild(wrap);
        } else {
            size = isMobile ? 55 : 85; 
            const chosenItem = equipmentPNGs[Math.floor(Math.random() * equipmentPNGs.length)] || { src: '1.png', fallback: '' };
            const candidatePaths = (chosenItem && chosenItem.paths) ? chosenItem.paths : [
                chosenItem.src || 'clapperboard.png',
                `./${chosenItem.src || 'clapperboard.png'}`,
                `assets/${chosenItem.src || 'clapperboard.png'}`,
                `./assets/${chosenItem.src || 'clapperboard.png'}`,
                `img/${chosenItem.src || 'clapperboard.png'}`,
                `./img/${chosenItem.src || 'clapperboard.png'}`
            ];
            const fallbackSrc = (chosenItem && chosenItem.fallback) ? chosenItem.fallback : '';
            
            const wrap = document.createElement('div');
            wrap.className = 'w-full h-full animate-float-obstacle flex items-center justify-center';
            const img = document.createElement('img');
            img.className = 'w-full h-full obstacle-png-img pointer-events-none';
            img.alt = chosenItem.name || 'Equipment Obstacle';
            
            let pathIdx = 0;
            const applyObstacleStyle = (el) => {
                if (el.src && el.src.startsWith('data:')) {
                    el.style.filter = 'drop-shadow(0 2px 10px rgba(0, 10, 194, 0.8))';
                } else {
                    el.style.filter = 'brightness(0) invert(1) drop-shadow(0 2px 10px rgba(0, 10, 194, 0.8))';
                }
            };

            img.onerror = function() {
                pathIdx++;
                if (pathIdx < candidatePaths.length) {
                    this.src = candidatePaths[pathIdx];
                    applyObstacleStyle(this);
                } else if (fallbackSrc && this.src !== fallbackSrc) {
                    this.onerror = null;
                    this.src = fallbackSrc;
                    applyObstacleStyle(this);
                }
            };
            img.onload = function() {
                applyObstacleStyle(this);
            };
            img.src = candidatePaths[0];
            applyObstacleStyle(img);
            wrap.appendChild(img);
            el.appendChild(wrap);
        }
        
        el.style.width = size + 'px';
        el.style.height = size + 'px';
        
        const areaWidth = gameArea.clientWidth;
        let x;
        if (spawnType === 'award') {
            const side = Math.random() < 0.5 ? 0 : 1;
            if (side === 0) {
                x = Math.max(15, Math.min((areaWidth * 0.32) - size, (areaWidth * (0.12 + Math.random() * 0.18))));
            } else {
                x = Math.max(areaWidth * 0.68, Math.min(areaWidth - size - 15, (areaWidth * (0.70 + Math.random() * 0.18))));
            }
        } else {
            x = Math.random() * (areaWidth - size);
        }
        const y = gameArea.clientHeight + 50; 
        
        el.style.left = x + 'px';
        el.style.top = y + 'px';
        
        if (spawnType === 'obstacle') {
            el.style.transform = `rotate(${Math.random() * 360}deg)`;
        }
        
        gameArea.appendChild(el);
        entities.push({ el, x, y, size: size, type: spawnType });
    }

    function updateGame() {
        if (gameState !== 'playing') return;
        
        elapsedTime = (Date.now() - startTime) / 1000;
        updateScore();

        if (isInvincibleActive && slowMoCountdownText) {
            const remainingMs = Math.max(0, invincibilityEndTime - Date.now());
            const remainingSec = (remainingMs / 1000).toFixed(1);
            slowMoCountdownText.innerText = `SHIELD: ${remainingSec}s`;
        }

        if (keys.ArrowLeft) targetPlayerX -= playerSpeed;
        if (keys.ArrowRight) targetPlayerX += playerSpeed;

        const areaWidth = gameArea.clientWidth;
        const maxTravel = (areaWidth / 2) - 30; 
        targetPlayerX = Math.max(-maxTravel, Math.min(maxTravel, targetPlayerX));
        
        playerX += (targetPlayerX - playerX) * 0.2;
        playerEl.style.transform = `translateX(calc(-50% + ${playerX}px))`;

        frameCount++;
        
        const currentFallSpeed = fallSpeed;
        const baseRate = window.innerWidth < 768 ? 40 : 45;
        const spawnRate = Math.max(12, Math.floor(baseRate - (fallSpeed * 1.5)));
        
        if (frameCount % spawnRate === 0) {
            createEntity();
        }

        const hitboxWidth = window.innerWidth < 768 ? 45 : 70;
        const hitboxHeight = window.innerWidth < 768 ? 90 : 130;
        
        const pRect = playerEl.getBoundingClientRect();
        const pCenterX = pRect.left + (pRect.width / 2);
        const pCenterY = pRect.top + (pRect.height / 2);
        
        const pLeft = pCenterX - (hitboxWidth / 2);
        const pRight = pCenterX + (hitboxWidth / 2);
        const pTop = pCenterY - (hitboxHeight / 2) + 15;
        const pBottom = pCenterY + (hitboxHeight / 2);
        
        for (let i = 0; i < entities.length; i++) {
            let ent = entities[i];
            ent.y -= currentFallSpeed; 
            ent.el.style.top = ent.y + 'px';
            
            const oRect = ent.el.getBoundingClientRect();
            const oShrink = ent.size * 0.25; 
            const oLeft = oRect.left + oShrink;
            const oRight = oRect.right - oShrink;
            const oTop = oRect.top + oShrink;
            const oBottom = oRect.bottom - oShrink;

            if (pLeft < oRight && pRight > oLeft && pTop < oBottom && pBottom > oTop) {
                if (ent.type === 'obstacle') {
                    if (isInvincibleActive) {
                        ent.el.style.transition = 'transform 0.3s, opacity 0.3s';
                        ent.el.style.transform += ' scale(1.4)';
                        ent.el.style.opacity = '0';
                        setTimeout(() => ent.el.remove(), 300);
                        entities.splice(i, 1);
                        i--;
                    } else {
                        gameOver();
                        return;
                    }
                } else if (ent.type === 'award') {
                    ent.el.remove();
                    entities.splice(i, 1);
                    i--;
                    triggerInvincibility();
                } else if (ent.type === 'letter') {
                    ent.el.remove();
                    entities.splice(i, 1);
                    i--;
                    const justCollectedIdx = collectedCount;
                    collectedCount++;
                    updateWordDisplay(justCollectedIdx);
                    updateSpeedByLevel();
                    
                    const flash = document.createElement('div');
                    flash.className = 'absolute inset-0 bg-white z-[100] pointer-events-none opacity-20';
                    gameArea.appendChild(flash);
                    setTimeout(() => {
                        flash.style.transition = 'opacity 0.2s';
                        flash.style.opacity = '0';
                        setTimeout(() => flash.remove(), 200);
                    }, 50);

                    if (collectedCount === targetWord.length) {
                        gameWin();
                        return;
                    }
                }
            }
        }

        if (entities.length > 0 && entities[0].y < -200) {
            entities[0].el.remove();
            entities.shift();
        }

        gameLoopId = requestAnimationFrame(updateGame);
    }

    function updateScore() {
        scoreEl.innerText = 'TIME: ' + elapsedTime.toFixed(2) + 's';
    }

    function gameOver() {
        gameState = 'gameover';
        if (scorePanel) scorePanel.style.opacity = '1';
        overMsg.classList.remove('hidden');
        
        if (window.gsap) {
            gsap.fromTo(gameArea, {x: -10, y: -5}, {x: 10, y: 5, duration: 0.1, yoyo: true, repeat: 5, clearProps: "all"});
        }
        
        const flash = document.createElement('div');
        flash.className = 'absolute inset-0 bg-[#000AC2] z-[100] pointer-events-none opacity-30';
        gameArea.appendChild(flash);
        setTimeout(() => {
            flash.style.transition = 'opacity 0.5s';
            flash.style.opacity = '0';
            setTimeout(() => flash.remove(), 500);
        }, 100);
    }
    
    function createConfetti() {
        for (let i = 0; i < 60; i++) {
            const conf = document.createElement('div');
            conf.className = 'confetti absolute z-[150] w-2 h-4 pointer-events-none';
            conf.style.backgroundColor = Math.random() > 0.5 ? '#FFFFFF' : '#000AC2';
            conf.style.left = (Math.random() * 100) + 'vw';
            conf.style.top = -20 + 'px';
            gameArea.appendChild(conf);
            
            if (window.gsap) {
                gsap.to(conf, {
                    y: window.innerHeight + 100,
                    x: `+=${(Math.random() - 0.5) * 200}`,
                    rotation: `+=${Math.random() * 720}`,
                    duration: 1.5 + Math.random() * 2,
                    ease: 'power1.out',
                    onComplete: () => conf.remove()
                });
            }
        }
    }

    function gameWin() {
        gameState = 'win';
        if (scorePanel) scorePanel.style.opacity = '1';
        updateScore();
        document.getElementById('final-time-msg').innerText = 'TIME: ' + elapsedTime.toFixed(2) + 's';
        winMsg.classList.remove('hidden');
        
        const qualifies = isQualifyingScore(elapsedTime);
        if (qualifies) {
            winInputArea.classList.remove('hidden');
            winInputArea.classList.add('flex');
            nameInputWin.value = currentPlayerName;
            if (window.innerWidth > 768) {
                setTimeout(() => nameInputWin.focus(), 100);
            }
        } else {
            winInputArea.classList.add('hidden');
            winInputArea.classList.remove('flex');
        }
        
        const flash = document.createElement('div');
        flash.className = 'absolute inset-0 bg-white z-[100] pointer-events-none';
        gameArea.appendChild(flash);
        if (window.gsap) {
            gsap.to(flash, {opacity: 0, duration: 1, onComplete: () => flash.remove()});
        }
        
        createConfetti();
        let confInterval = setInterval(() => {
            if (gameState === 'win') createConfetti();
            else clearInterval(confInterval);
        }, 800);
    }
    
    if (nameInputWin) {
        nameInputWin.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                saveScore(nameInputWin, winInputArea);
            }
            e.stopPropagation(); 
        });
    }
    
    if (document.getElementById('start-btn')) document.getElementById('start-btn').addEventListener('click', tryStartGame);
    if (startMsg) startMsg.addEventListener('click', tryStartGame);
    
    if (document.getElementById('restart-btn')) document.getElementById('restart-btn').addEventListener('click', () => {
        showStartScreen();
        tryStartGame();
    });
    
    if (document.getElementById('play-again-btn')) document.getElementById('play-again-btn').addEventListener('click', () => {
        if (!hasSavedScore && nameInputWin && nameInputWin.value.trim() !== '') {
            saveScore(nameInputWin, winInputArea);
        }
        showStartScreen();
        tryStartGame();
    });

    window.addEventListener('keydown', (e) => {
        const isSpace = e.code === 'Space' || e.key === ' ' || e.keyCode === 32;
        if (isSpace) {
            if (!isGameActive) {
                e.preventDefault();
                openGame();
            } else {
                if (document.activeElement === nameInputWin) return;
                e.preventDefault();
                if (gameState === 'ready') {
                    tryStartGame();
                } else if (gameState === 'gameover' || gameState === 'win') {
                    if (gameState === 'win' && !hasSavedScore && nameInputWin && nameInputWin.value.trim() !== '') {
                        saveScore(nameInputWin, winInputArea);
                    }
                    showStartScreen();
                    tryStartGame();
                }
            }
        }
        if ((e.code === 'Escape' || e.key === 'Escape') && isGameActive) {
            closeGame();
        }
        
        if (isGameActive && (e.code === 'ArrowLeft' || e.key === 'ArrowLeft' || e.code === 'KeyA' || e.key === 'a' || e.key === 'A')) { 
            if(gameState === 'playing') e.preventDefault(); 
            keys.ArrowLeft = true; 
        }
        if (isGameActive && (e.code === 'ArrowRight' || e.key === 'ArrowRight' || e.code === 'KeyD' || e.key === 'd' || e.key === 'D')) { 
            if(gameState === 'playing') e.preventDefault(); 
            keys.ArrowRight = true; 
        }
    });
    
    window.addEventListener('keyup', (e) => {
        if (e.code === 'ArrowLeft' || e.key === 'ArrowLeft' || e.code === 'KeyA' || e.key === 'a' || e.key === 'A') keys.ArrowLeft = false;
        if (e.code === 'ArrowRight' || e.key === 'ArrowRight' || e.code === 'KeyD' || e.key === 'd' || e.key === 'D') keys.ArrowRight = false;
    });

    let isDragging = false;
    if (gameArea) {
        gameArea.addEventListener('pointerdown', (e) => {
            if (e.target.closest('#close-game') || e.target.closest('#game-start-msg') || e.target.closest('#game-over-msg') || e.target.closest('#game-win-msg')) return;
            if (gameState === 'playing') {
                isDragging = true;
                updateDragPosition(e);
            }
        });
        
        window.addEventListener('pointermove', (e) => {
            if (isDragging && gameState === 'playing') {
                updateDragPosition(e);
            }
        });
        
        window.addEventListener('pointerup', () => {
            isDragging = false;
        });
    }
    
    function updateDragPosition(e) {
        const rect = gameArea.getBoundingClientRect();
        const xPos = e.clientX - rect.left;
        const center = rect.width / 2;
        targetPlayerX = (xPos - center) * 1.5; 
    }

    if (closeGameBtn) closeGameBtn.addEventListener('click', closeGame);

    // Scroll Progress & Indicator Logic
    function getPageScrollProgress() {
        if (typeof window.lenis !== 'undefined' && window.lenis && typeof window.lenis.progress === 'number' && !isNaN(window.lenis.progress)) {
            return Math.max(0, Math.min(1, window.lenis.progress));
        }
        const total = document.documentElement.scrollHeight - window.innerHeight;
        if (total <= 0) return 0;
        const current = window.pageYOffset || document.documentElement.scrollTop || 0;
        return Math.max(0, Math.min(1, current / total));
    }

    const trackContainer = document.getElementById('scroll-track-container');
    const runner = document.getElementById('falling-cameraman-runner');
    let cachedTrackHeight = 0;
    let cachedRunnerHeight = 72;

    function measureScrollTrack() {
        if (trackContainer && runner) {
            cachedTrackHeight = trackContainer.clientHeight;
            cachedRunnerHeight = runner.offsetHeight || 72;
        }
    }
    measureScrollTrack();

    function updateScrollIndicator(progress) {
        if (!runner) return;
        const p = Math.max(0, Math.min(1, progress));
        const maxTravel = Math.max(0, cachedTrackHeight - cachedRunnerHeight);
        const currentY = p * maxTravel;
        runner.style.transform = `translate3d(-50%, ${currentY}px, 0)`;
    }

    lenis.on('scroll', (e) => {
        if (window.ScrollTrigger) ScrollTrigger.update();
        const p = typeof e.progress === 'number' ? e.progress : getPageScrollProgress();
        updateScrollIndicator(p);
        updateHeaderSceneState(typeof e.scroll === 'number' ? e.scroll : window.pageYOffset);
        updateChatBalloonState();
    });

    window.addEventListener('resize', () => {
        measureScrollTrack();
        updateScrollIndicator(getPageScrollProgress());
        updateHeaderSceneState(window.pageYOffset);
        updateChatBalloonState();
    }, { passive: true });

    window.addEventListener('orientationchange', () => {
        setTimeout(() => {
            measureScrollTrack();
            updateScrollIndicator(getPageScrollProgress());
            updateHeaderSceneState(window.pageYOffset);
            updateChatBalloonState();
        }, 150);
    }, { passive: true });

    if (window.gsap) {
        gsap.ticker.add((time) => {
            lenis.raf(time * 1000);
        });
        gsap.ticker.lagSmoothing(500, 33);
    }

    function initScrollIndicator() {
        const indicator = document.getElementById('left-scroll-indicator');
        if (!indicator || !window.gsap) return;

        measureScrollTrack();
        gsap.to(indicator, { opacity: 1, duration: 1, ease: "power2.out", delay: 0.4 });
        updateScrollIndicator(getPageScrollProgress());
    }
    initScrollIndicator();

    // GSAP Scroll Animations
    if (window.gsap && window.ScrollTrigger) {
        const soulTl = gsap.timeline({
            scrollTrigger: {
                trigger: "#the-soul",
                start: "top 75%",
                toggleActions: "play none none reverse"
            }
        });

        soulTl.to("#soul-title", { opacity: 1, y: 0, duration: 1.2, ease: "power3.out" })
              .to("#soul-desc", { opacity: 1, y: 0, duration: 1.2, ease: "power3.out" }, "-=0.9")
              .to(".bts-enter", { opacity: 1, duration: 1.5, ease: "power3.out" }, "-=0.8");

        const btsRing = document.getElementById('bts-carousel-ring');
        if (btsRing) {
            btsRing.innerHTML = ''; // Clear contents
            const isMobile = window.innerWidth < 768;
            const numImagesPerRow = isMobile ? 8 : 10; 
            const totalPhotos = 24;
            
            const radius = isMobile ? 280 : 600;
            const imgWidth = isMobile ? 70 : 130;
            const rowHeight = isMobile ? 85 : 185;
            
            btsRing.style.width = imgWidth + 'px';
            btsRing.style.height = (imgWidth * 0.6) + 'px';
            btsRing.style.transformStyle = 'preserve-3d';

            const rows = [];
            const allItems = []; 
            
            // 1. ADD CENTER 3D CANVAS inside the ring
            // It sits at Z=0, meaning images will orbit around it with proper depth!
            const center3DContainer = document.createElement('div');
            center3DContainer.className = 'absolute top-0 left-0 w-full h-full flex justify-center items-center pointer-events-none';
            center3DContainer.style.transformStyle = 'preserve-3d';
            center3DContainer.style.zIndex = Math.round(radius + 10);
            
            const centerCanvas = document.createElement('canvas');
            const cSize = isMobile ? 560 : 1000; // CSS display size enlarged for grand 3D presence
            const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
            centerCanvas.width = Math.floor(cSize * dpr);
            centerCanvas.height = Math.floor(cSize * dpr);
            centerCanvas.style.width = `${cSize}px`;
            centerCanvas.style.height = `${cSize}px`;
            
            // Perfectly centered vertically
            centerCanvas.style.transform = "translateY(0%)"; 
            
            const ctxCenter = centerCanvas.getContext('2d');
            ctxCenter.scale(dpr, dpr);
            ctxCenter.imageSmoothingEnabled = true;
            ctxCenter.imageSmoothingQuality = "high";
            
            center3DContainer.appendChild(centerCanvas);
            btsRing.appendChild(center3DContainer);

            for (let r = -1; r <= 1; r++) {
                const rowEl = document.createElement('div');
                rowEl.className = 'absolute top-0 left-0 w-full h-full flex justify-center items-center pointer-events-none';
                rowEl.style.transformStyle = 'preserve-3d';
                
                const dir = r === 0 ? -1 : 1;

                for (let i = 1; i <= numImagesPerRow; i++) {
                    const imgIndex = ((i - 1 + (r + 1) * 8) % totalPhotos) + 1; 
                    const baseAngle = (i - 1) * (360 / numImagesPerRow);
                    const angleOffset = r === 0 ? (360 / numImagesPerRow) / 2 : 0;
                    const finalAngle = baseAngle + angleOffset;
                    
                    const el = document.createElement('div');
                    el.className = 'absolute top-0 left-0 w-full h-full flex justify-center items-center bts-float pointer-events-none';
                    el.style.transformStyle = 'preserve-3d';
                    el.style.willChange = 'transform, z-index';
                    
                    const card = document.createElement('div');
                    card.className = "bts-laminate-card cursor-pointer pointer-events-auto opacity-100";
                    
                    const img = document.createElement('img');
                    img.src = `https://emjwdjdzbatvzljsouav.supabase.co/storage/v1/object/public/web%20asset/bts/${imgIndex}.webp`;
                    img.onerror = () => { img.src = `${imgIndex}.webp`; };
                    img.alt = `BTS ${imgIndex}`;
                    img.className = "rounded-none object-contain block";
                    
                    const applyImgSize = () => {
                        if (img.naturalHeight && img.naturalWidth) {
                            if (img.naturalHeight > img.naturalWidth) {
                                // Portrait photo: smaller width and height to keep balanced proportions
                                img.style.maxWidth = `${isMobile ? 48 : 82}px`;
                                img.style.maxHeight = `${isMobile ? 68 : 110}px`;
                            } else {
                                img.style.maxWidth = `${imgWidth}px`;
                                img.style.maxHeight = `${isMobile ? 64 : 100}px`;
                            }
                        }
                    };

                    if (img.complete) {
                        applyImgSize();
                    } else {
                        img.onload = applyImgSize;
                    }

                    img.style.maxWidth = `${imgWidth}px`;
                    img.style.maxHeight = `${isMobile ? 68 : 110}px`;
                    
                    card.appendChild(img);
                    el.appendChild(card);
                    rowEl.appendChild(el);
                    
                    allItems.push({ el, card, baseAngle: finalAngle, dir, rowY: r * rowHeight });
                }
                
                btsRing.appendChild(rowEl);
                rows.push({ el: rowEl, dir, y: r * rowHeight }); 
            }
            
            // BTS Dedicated 360 Sequence Loader (Frames 001 - 212)
            const bts360TotalFrames = 212;
            const bts360Images = new Array(bts360TotalFrames);
            const bts360BaseUrl = "https://emjwdjdzbatvzljsouav.supabase.co/storage/v1/object/public/web%20asset/360%203d/ezgif-frame-";

            function loadBts360Frame(idx) {
                if (idx < 1 || idx > bts360TotalFrames) return;
                if (bts360Images[idx - 1]) return;
                
                const img = new Image();
                img.decoding = "async";
                img.crossOrigin = "anonymous";
                const p3 = String(idx).padStart(3, '0');
                img.src = `${bts360BaseUrl}${p3}.webp`;
                img.onload = () => {
                    bts360Images[idx - 1] = img;
                };
            }

            // High-speed concurrent frame preloader
            for (let i = 1; i <= bts360TotalFrames; i += 2) {
                loadBts360Frame(i);
            }
            setTimeout(() => {
                for (let i = 1; i <= bts360TotalFrames; i++) {
                    loadBts360Frame(i);
                }
            }, 100);

            function getNearestBts360Frame(targetIdx) {
                const clamped = Math.max(1, Math.min(bts360TotalFrames, targetIdx));
                if (bts360Images[clamped - 1] && bts360Images[clamped - 1].complete && bts360Images[clamped - 1].naturalWidth > 0) {
                    return bts360Images[clamped - 1];
                }
                for (let offset = 1; offset <= 30; offset++) {
                    const up = ((clamped - 1 + offset) % bts360TotalFrames) + 1;
                    if (bts360Images[up - 1] && bts360Images[up - 1].complete && bts360Images[up - 1].naturalWidth > 0) {
                        return bts360Images[up - 1];
                    }
                    const down = ((clamped - 1 - offset + bts360TotalFrames) % bts360TotalFrames) + 1;
                    if (bts360Images[down - 1] && bts360Images[down - 1].complete && bts360Images[down - 1].naturalWidth > 0) {
                        return bts360Images[down - 1];
                    }
                }
                return null;
            }

            let baseRotation = 0;
            let scrollSpinBoost = 0;
            let currentRadiusExpansion = 0;
            let bts360CurrentFrame = 1;
            const bts360PlaybackSpeed = 0.55; // Fluid and comfortable frame advance
            
            // Direct Touch Swipe & Drag Gestures for Mobile & Tablet (Zero interference with Desktop)
            let touchStartX = 0;
            let lastTouchX = 0;
            let lastTouchTime = 0;
            let touchVelocity = 0;
            let isTouchingRing = false;

            const soulTouchTarget = document.getElementById('the-soul');
            if (soulTouchTarget) {
                soulTouchTarget.addEventListener('touchstart', (e) => {
                    if (e.touches && e.touches.length > 0) {
                        isTouchingRing = true;
                        touchStartX = e.touches[0].clientX;
                        lastTouchX = touchStartX;
                        lastTouchTime = performance.now();
                        touchVelocity = 0;
                    }
                }, { passive: true });

                soulTouchTarget.addEventListener('touchmove', (e) => {
                    if (!isTouchingRing || !e.touches || e.touches.length === 0) return;
                    const currentX = e.touches[0].clientX;
                    const deltaX = currentX - lastTouchX;
                    const now = performance.now();
                    const dt = Math.max(1, now - lastTouchTime);

                    touchVelocity = (deltaX / dt) * 14;
                    baseRotation += deltaX * (isMobile ? 0.42 : 0.32);

                    lastTouchX = currentX;
                    lastTouchTime = now;
                }, { passive: true });

                soulTouchTarget.addEventListener('touchend', () => {
                    if (!isTouchingRing) return;
                    isTouchingRing = false;
                    if (Math.abs(touchVelocity) > 0.2) {
                        scrollSpinBoost = Math.max(-2.2, Math.min(2.2, -touchVelocity * 0.2));
                    }
                }, { passive: true });
            }

            // Real-time bidirectional scroll velocity listener with gentle speed cap
            let lastScrollPos = window.scrollY || window.pageYOffset || 0;
            window.addEventListener('scroll', () => {
                const currentPos = window.scrollY || window.pageYOffset || 0;
                const delta = currentPos - lastScrollPos;
                lastScrollPos = currentPos;
                
                if (Math.abs(delta) > 0.5) {
                    // delta > 0 (down) accelerates forward; delta < 0 (up) rotates backwards with strict speed cap
                    scrollSpinBoost += delta * 0.016;
                    scrollSpinBoost = Math.max(-1.8, Math.min(1.8, scrollSpinBoost));
                }
            }, { passive: true });

            // Wheel / touchpad delta boost for comfortable, non-dizzy desktop response
            window.addEventListener('wheel', (e) => {
                if (isCarouselVisible && Math.abs(e.deltaY) > 2) {
                    scrollSpinBoost += (e.deltaY > 0 ? 1 : -1) * Math.min(0.9, Math.abs(e.deltaY) * 0.008);
                    scrollSpinBoost = Math.max(-1.8, Math.min(1.8, scrollSpinBoost));
                }
            }, { passive: true });
            
            let reqId = null;
            let isCarouselVisible = false;

            function renderCarousel() {
                if (!isCarouselVisible) {
                    reqId = null;
                    return;
                }

                // Smooth idle auto-rotation (maintained at natural tempo)
                baseRotation -= 0.12; 
                
                // Real-time responsive scroll deceleration with kinetic momentum
                if (Math.abs(scrollSpinBoost) > 0.005) {
                    baseRotation -= scrollSpinBoost;
                    scrollSpinBoost *= 0.88; // Natural organic friction, settles comfortably
                }
                
                // Smooth Centrifugal Breathing (radius & spacing expand when spinning fast, then contract back)
                const targetExpansion = Math.min(25, Math.abs(scrollSpinBoost) * 12.0);
                currentRadiusExpansion += (targetExpansion - currentRadiusExpansion) * 0.1;
                const dynamicRadius = radius + currentRadiusExpansion;
                
                const currentTotalRot = baseRotation;
                
                // Update 3D Orbital Billboarding coordinates for every photo
                allItems.forEach(item => {
                    const currentRingRot = currentTotalRot * item.dir;
                    const globalAngle = (item.baseAngle + currentRingRot) % 360;
                    const rad = (globalAngle * Math.PI) / 180;
                    const x = Math.sin(rad) * dynamicRadius;
                    const z = Math.cos(rad) * dynamicRadius;
                    const dynamicRowY = item.rowY * (1 + (currentRadiusExpansion / radius) * 0.3);
                    
                    // 3D Smooth Cylindrical Tangent Curve:
                    // Tilts cards along the circular arc without collapsing to 0px edge-on
                    const tiltAngle = Math.sin(rad) * 48;
                    
                    item.el.style.transform = `translate3d(${x.toFixed(1)}px, ${dynamicRowY.toFixed(1)}px, ${z.toFixed(1)}px) rotateY(${tiltAngle.toFixed(1)}deg)`;
                    item.el.style.zIndex = Math.round(z + dynamicRadius);
                    
                    // Front (z >= 0): 100% solid, NO opacity (targetOpacity = 1.0)
                    // Back (z < 0): soft depth attenuation
                    const targetOpacity = z >= 0 ? 1 : Math.max(0.4, 1 + (z / dynamicRadius) * 0.65);
                    if (item.lastOpacity === undefined || Math.abs(targetOpacity - item.lastOpacity) >= 0.03) {
                        item.lastOpacity = targetOpacity;
                        item.card.style.opacity = targetOpacity.toFixed(2);
                    }
                });
                
                // 3D sequence frame speed responds dynamically to scroll direction & velocity
                const dynamicFrameDelta = bts360PlaybackSpeed + (scrollSpinBoost * 0.25);
                bts360CurrentFrame += dynamicFrameDelta;
                if (bts360CurrentFrame > bts360TotalFrames) {
                    bts360CurrentFrame = ((bts360CurrentFrame - 1) % bts360TotalFrames) + 1;
                } else if (bts360CurrentFrame < 1) {
                    bts360CurrentFrame = bts360TotalFrames + ((bts360CurrentFrame - 1) % bts360TotalFrames);
                }
                const currentFrameIdx = Math.floor(bts360CurrentFrame);
                
                // DRAW FRAME to center canvas using dedicated 360 3D sequence resolver
                const frameImg = getNearestBts360Frame(currentFrameIdx);

                if (frameImg && frameImg.complete && frameImg.naturalWidth > 0) {
                    ctxCenter.clearRect(0, 0, cSize, cSize);
                    
                    const imgRatio = frameImg.naturalWidth / frameImg.naturalHeight;
                    let drawW = cSize;
                    let drawH = cSize / imgRatio;
                    if (drawH > cSize) {
                        drawH = cSize;
                        drawW = cSize * imgRatio;
                    }
                    const dx = (cSize - drawW) / 2;
                    const dy = (cSize - drawH) / 2;
                    
                    ctxCenter.drawImage(frameImg, dx, dy, drawW, drawH);
                }

                reqId = requestAnimationFrame(renderCarousel);
            }

            // Intersection Observer to stop carousel loop when scrolled away (Huge CPU/GPU saving)
            const soulSection = document.getElementById('the-soul');
            if (soulSection) {
                const soulObserver = new IntersectionObserver((entries) => {
                    entries.forEach(entry => {
                        isCarouselVisible = entry.isIntersecting;
                        if (isCarouselVisible && !reqId) {
                            reqId = requestAnimationFrame(renderCarousel);
                        }
                    });
                }, { rootMargin: "150px" });
                soulObserver.observe(soulSection);
            } else {
                isCarouselVisible = true;
                reqId = requestAnimationFrame(renderCarousel);
            }
            
            ScrollTrigger.addEventListener("refreshInit", () => {
                // Not strictly necessary but good practice
            });
        }

        const isTouchScreen = isTouchDevice || window.innerWidth < 1025;

        gsap.to('.parallax-hero', {
            yPercent: isTouchScreen ? 15 : 35,
            rotation: isTouchScreen ? 1 : 3,
            ease: "none",
            scrollTrigger: { trigger: "#hero", start: "top top", end: "bottom top", scrub: isTouchScreen ? true : 1.2 }
        });

        // Solid curtain base: keep #hero (z-10) anchored while #hero-video (z-20) glides up covering it
        ScrollTrigger.create({
            trigger: "#hero",
            start: "top top",
            end: "bottom top",
            pin: true,
            pinSpacing: false,
            anticipatePin: 1,
            invalidateOnRefresh: true
        });

        // Solid curtain base: keep #hero-video (z-20) anchored while #about (z-30) glides up covering it
        const heroVideoCurtainPin = ScrollTrigger.create({
            trigger: "#hero-video",
            start: "top top",
            end: "bottom top",
            pin: true,
            pinSpacing: false,
            anticipatePin: 1,
            invalidateOnRefresh: true
        });

        // Smooth lightweight playback control for WebM video when entering/leaving viewport
        const heroLoopVideoEl = document.getElementById('hero-loop-video');
        if (heroLoopVideoEl && heroLoopVideoEl.tagName === 'VIDEO' && !window.__heroVideoObserverBound) {
            window.__heroVideoObserverBound = true;
            heroLoopVideoEl.muted = true;
            const tryPlayHeroVideo = () => {
                const p = heroLoopVideoEl.play();
                if (p && typeof p.catch === 'function') p.catch(() => {});
            };
            tryPlayHeroVideo();

            const heroVideoObserver = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        tryPlayHeroVideo();
                    } else {
                        heroLoopVideoEl.pause();
                    }
                });
            }, { rootMargin: "200px" });
            heroVideoObserver.observe(document.getElementById('hero-video') || heroLoopVideoEl);
        }

        // Reliable muted loop playback for About motion title video
        const aboutMotionTitleEl = document.getElementById('about-motion-title');
        if (aboutMotionTitleEl && aboutMotionTitleEl.tagName === 'VIDEO' && !window.__aboutMotionTitleBound) {
            window.__aboutMotionTitleBound = true;
            aboutMotionTitleEl.muted = true;
            const tryPlayAboutTitle = () => {
                const p = aboutMotionTitleEl.play();
                if (p && typeof p.catch === 'function') p.catch(() => {});
            };
            tryPlayAboutTitle();

            const aboutTitleObserver = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        tryPlayAboutTitle();
                    } else {
                        aboutMotionTitleEl.pause();
                    }
                });
            }, { rootMargin: "200px" });
            aboutTitleObserver.observe(document.getElementById('about') || aboutMotionTitleEl);
        }

        // Cinematic self-gliding fullpage transitions: Hero ⇄ Video ⇄ About ⇄ Selected Work
        // Selected Work → The Soul → Statement → Contact remain 100% untouched & natural
        if (!window.__introGlideBound) {
            window.__introGlideBound = true;

            let isIntroGliding = false;
            let introGlideUnlockAt = 0;
            let introGlideSafetyTimer = null;

            const isOverlayOpen = () => {
                if (document.body.classList.contains('video-modal-open')) return true;
                const overlayIds = ['game-overlay', 'cms-modal', 'password-modal', 'custom-confirm-modal'];
                return overlayIds.some(id => {
                    const el = document.getElementById(id);
                    return el && !el.classList.contains('hidden') && !el.classList.contains('pointer-events-none');
                });
            };

            const getSectionDocTop = (id) => {
                const el = document.getElementById(id);
                if (!el) return null;
                const target = (el.parentElement && el.parentElement.classList.contains('pin-spacer')) ? el.parentElement : el;
                return Math.round(target.getBoundingClientRect().top + (window.scrollY || window.pageYOffset || 0));
            };

            const getIntroStops = () => {
                const vh = window.innerHeight || 1;
                const stopHero = 0;
                const stopVideo = (heroVideoCurtainPin && typeof heroVideoCurtainPin.start === 'number')
                    ? Math.round(heroVideoCurtainPin.start)
                    : Math.round(vh);
                const aboutTop = getSectionDocTop('about');
                const stopAbout = aboutTop !== null ? aboutTop : Math.round(vh * 2);

                const swPin = ScrollTrigger.getAll().find(st => st.trigger && st.trigger.id === 'selected-work' && st.vars && st.vars.pin);
                const swTop = (swPin && typeof swPin.start === 'number')
                    ? Math.round(swPin.start)
                    : getSectionDocTop('selected-work');
                const stopSelected = swTop !== null ? swTop : Math.round(vh * 3);

                return [stopHero, stopVideo, stopAbout, stopSelected];
            };

            const glideToStop = (targetY) => {
                isIntroGliding = true;
                introGlideUnlockAt = Date.now() + 1300;
                if (introGlideSafetyTimer) clearTimeout(introGlideSafetyTimer);
                introGlideSafetyTimer = setTimeout(() => {
                    isIntroGliding = false;
                    introGlideUnlockAt = Date.now() + 160;
                }, 1250);

                if (window.lenis && typeof window.lenis.scrollTo === 'function') {
                    window.lenis.scrollTo(targetY, {
                        duration: 1.05,
                        easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
                        lock: true,
                        onComplete: () => {
                            if (introGlideSafetyTimer) clearTimeout(introGlideSafetyTimer);
                            isIntroGliding = false;
                            introGlideUnlockAt = Date.now() + 180;
                        }
                    });
                } else {
                    window.scrollTo({ top: targetY, behavior: 'smooth' });
                }
            };

            const handleIntroScrollStep = (direction) => {
                const stops = getIntroStops();
                const stopSelected = stops[3];
                const curY = window.scrollY || window.pageYOffset || 0;

                // Allow normal scrolling freely inside/past Selected Work
                if (curY > stopSelected + 18) return false;
                if (curY >= stopSelected - 18 && direction > 0) return false;

                let targetY = null;
                if (direction > 0) {
                    for (let i = 0; i < stops.length; i++) {
                        if (stops[i] > curY + 24) {
                            targetY = stops[i];
                            break;
                        }
                    }
                } else {
                    for (let i = stops.length - 1; i >= 0; i--) {
                        if (stops[i] < curY - 24) {
                            targetY = stops[i];
                            break;
                        }
                    }
                }

                if (targetY === null) return false;
                glideToStop(targetY);
                return true;
            };

            window.addEventListener('wheel', (e) => {
                if (isOverlayOpen()) return;
                if (isIntroGliding) {
                    e.preventDefault();
                    return;
                }
                const now = Date.now();
                if (now < introGlideUnlockAt) {
                    const curY = window.scrollY || window.pageYOffset || 0;
                    const stopSelected = getIntroStops()[3];
                    if (curY <= stopSelected + 18 && Math.abs(e.deltaY) < 60) {
                        e.preventDefault();
                    }
                    return;
                }
                if (Math.abs(e.deltaY) < 6) return;
                if (handleIntroScrollStep(e.deltaY > 0 ? 1 : -1)) {
                    e.preventDefault();
                }
            }, { passive: false });

            let introTouchStartY = null;
            window.addEventListener('touchstart', (e) => {
                if (e.touches && e.touches.length === 1) {
                    introTouchStartY = e.touches[0].clientY;
                }
            }, { passive: true });

            window.addEventListener('touchmove', (e) => {
                if (introTouchStartY === null || !e.touches || e.touches.length !== 1) return;
                if (isOverlayOpen()) return;
                if (isIntroGliding) {
                    e.preventDefault();
                    return;
                }
                const deltaY = introTouchStartY - e.touches[0].clientY;
                if (Math.abs(deltaY) < 22) return;
                const now = Date.now();
                if (now < introGlideUnlockAt) {
                    e.preventDefault();
                    return;
                }
                if (handleIntroScrollStep(deltaY > 0 ? 1 : -1)) {
                    introTouchStartY = null;
                    e.preventDefault();
                }
            }, { passive: false });

            window.addEventListener('touchend', () => {
                introTouchStartY = null;
            }, { passive: true });
        }

        const statementSection = document.querySelector('#statement') || document.querySelector('#project-fit');
        if (statementSection) {
            gsap.set(statementSection, { opacity: 1, yPercent: 0 });
        }

        const filmTrack = document.getElementById("film-track");
        const cinemaGrid = document.getElementById("cinema-medias-grid");
        if (filmTrack && cinemaGrid) {
            const allGalleryCards = gsap.utils.toArray('#film-track .gallery-item');
            const winW = window.innerWidth;

            // Deterministic pseudo-random generator based on card index (always 100% consistent across refreshes)
            const getPseudoRandom = (seed, multiplier = 1) => {
                const x = Math.sin(seed * 12.9898 + multiplier * 78.233) * 43758.5453;
                return (x - Math.floor(x)) - 0.5; // range: -0.5 to 0.5
            };

            // Specific manual offsets mapped strictly by EXACT TITLE for 100% accuracy
            // Positive X = right on screen, Negative X = left on screen
            // Positive Y = down on screen, Negative Y = up on screen
            const titleOffsets = {
                "PUTUSIN AKU DONG":     { xPercent: 65,  yPercent: 55 },  // geser ke KANAN BAWAH tegas
                "TERJEBAK IMAJINASI":   { xPercent: -85, yPercent: 45 },  // geser ke KIRI lagi
                "GELANG":               { xPercent: -25, yPercent: 35 },  // geser ke KIRI lagi
                "CINTA INI MEMBUNUHKU": { xPercent: -10, yPercent: -25 }, // lebih dekat ke ANTARA dan posisinya lebih tinggi
                "ANTARA":               { xPercent: 45,  yPercent: -35 }, // geser ke KANAN
                "MERAYAKAN HARI INI":   { xPercent: 70,  yPercent: 65 },  // geser ke BAWAH
                "SELALU UNTUK SELAMANYA": { xPercent: 10, yPercent: -15 }, // diletakkan tepat di antara Mak Comblang dan You're Mine
                "AKU BUTUH PERAWATAN":  { xPercent: 120, yPercent: 40 },  // geser ke KANAN BANYAK
                "MAK COMBLANG":         { xPercent: -70, yPercent: 0 },   // geser ke KIRI
                "BELUM SELESAI":        { xPercent: -45, yPercent: -50 }, // ke kiri atas
                "SEANDAINYA":           { xPercent: -25, yPercent: -35 }, // ke kiri atas
                "BERI AKU KESEMPATAN":  { xPercent: 0,   yPercent: 35 },  // ke bawah
                "JALAN TENGAH":         { xPercent: 0,   yPercent: 35 },  // ke bawah
                "KISAH KASIH DI JAKARTA": { xPercent: 0, yPercent: -35 }, // ke atas
                "YOU'RE MINE":          { xPercent: 45,  yPercent: -35 }, // ke kanan atas
                "HINGGA TUA BERSAMA":   { xPercent: 40,  yPercent: 0 }    // ke kanan
            };

            // 1. Organic, lively initial jitter + title-based manual adjustments (keep new-work-item & gallery-item-jenaka clean & non-overlapping)
            allGalleryCards.forEach((card, idx) => {
                if (card.classList.contains('new-work-item') || card.classList.contains('gallery-item-jenaka')) {
                    gsap.set(card, { x: 0, y: 0, xPercent: 0, yPercent: 0 });
                    return;
                }
                const cardNum = parseInt(card.getAttribute('data-card-num')) || (idx + 1);
                const title = (card.getAttribute('data-title') || '').toUpperCase().trim();
                const manual = titleOffsets[title] || { xPercent: 0, yPercent: 0 };
                
                gsap.set(card, {
                    x: getPseudoRandom(cardNum, 1.1) * 0.16 * winW,
                    y: getPseudoRandom(cardNum, 2.3) * 0.10 * winW,
                    xPercent: manual.xPercent,
                    yPercent: manual.yPercent
                });
            });

            // 2. Exact total scroll distance calculation synced to full natural exit of all 19 cards
            const getScrollDistance = () => {
                const maxMove = filmTrack.scrollWidth - window.innerWidth;
                return Math.max(winW * 1.8, maxMove);
            };

            const scrollTween = gsap.to(filmTrack, {
                x: () => {
                    const maxMove = filmTrack.scrollWidth - window.innerWidth;
                    return maxMove > 0 ? -maxMove : 0;
                },
                ease: "none",
                scrollTrigger: {
                    id: "filmTrackTrigger",
                    trigger: "#selected-work",
                    start: "top top",
                    end: () => "+=" + getScrollDistance(),
                    scrub: isTouchDevice ? 0.6 : 1.2,
                    pin: true,
                    anticipatePin: 1,
                    invalidateOnRefresh: true
                }
            });

            // 3. True Hourglass / Vortex Scatter Dynamism:
            // When cards are at Right Entry (100%+) or Left Exit (-15%), they dramatically expand/scatter UP & DOWN.
            // When cards enter Center Viewport (40%-60%), they converge/pinch tightly into their precise, elegant center composition.
            allGalleryCards.forEach((card, idx) => {
                const cardNum = parseInt(card.getAttribute('data-card-num')) || (idx + 1);
                const inner = card.querySelector('.gallery-item-inner') || card;
                const rowModulo = (cardNum - 1) % 3; // 0 = row 1 (top), 1 = row 2 (mid), 2 = row 3 (bottom)
                
                // Deterministic vertical expansion: top rows scatter UP (-), bottom rows scatter DOWN (+)
                let rowDirection = -1; // row 1 scatters up
                if (card.classList.contains('gallery-item-jenaka')) {
                    rowDirection = -1; // Jenaka always stays above Hanin (enters/exits from top)
                } else if (card.classList.contains('gallery-item-hanin')) {
                    rowDirection = 0.85; // Hanin always stays below Jenaka (enters/exits from bottom)
                } else if (rowModulo === 1) {
                    rowDirection = getPseudoRandom(cardNum, 9.1) > 0 ? 0.7 : -0.7; // row 2 alternates
                } else if (rowModulo === 2) {
                    rowDirection = 1; // row 3 scatters down
                }

                const enterY = (rowDirection * (120 + Math.abs(getPseudoRandom(cardNum, 4.9)) * 140)); // up to ±260% vertical divergence
                const exitY = (rowDirection * (130 + Math.abs(getPseudoRandom(cardNum, 6.4)) * 150));
                
                const enterRot = getPseudoRandom(cardNum, 3.7) * 45;
                const exitRot = getPseudoRandom(cardNum, 5.2) * 45;
                const enterScale = 0.82;
                const exitScale = 0.82;

                // Single unified timeline mapped across the card's entire journey across screen
                // Start: when left of card is at 92% of viewport (already noticeably inside frame)
                // End: when right of card reaches 8% of viewport (scatters deep before exiting left)
                const cardTl = gsap.timeline({
                    scrollTrigger: {
                        trigger: card,
                        containerAnimation: scrollTween,
                        start: "left 96%",
                        end: "right 4%",
                        scrub: isTouchDevice ? 0.6 : 1.0
                    }
                });

                // Phase 1 (Entry): Stays scattered deep inside frame (from 96% down to ~56% center viewport)
                cardTl.fromTo(inner, 
                    { 
                        rotation: enterRot, 
                        yPercent: enterY, 
                        scale: enterScale, 
                        opacity: 0.75,
                        force3D: true 
                    },
                    { 
                        rotation: 0, 
                        yPercent: 0, 
                        scale: 1, 
                        opacity: 1,
                        ease: "power2.out", 
                        duration: 0.44, 
                        force3D: true 
                    }
                )
                // Phase 2 (Center sweet spot): Clean, focused center convergence (56% to 44% center viewport)
                .to(inner, 
                    { 
                        rotation: 0, 
                        yPercent: 0, 
                        scale: 1, 
                        opacity: 1,
                        ease: "none", 
                        duration: 0.12, 
                        force3D: true 
                    }
                )
                // Phase 3 (Exit): Starts scattering much earlier while still deep inside frame (~44% out to 4%)
                .to(inner, 
                    { 
                        rotation: exitRot, 
                        yPercent: exitY, 
                        scale: exitScale, 
                        opacity: 0.75,
                        ease: "power2.in", 
                        duration: 0.44, 
                        force3D: true 
                    }
                );
            });
        }

        const isSmallScreen = window.innerWidth <= 1024 || isTouchDevice;
        gsap.to(["#selected-title", "#selected-desc", "#selected-right-note"], {
            opacity: 0,
            y: -30,
            ease: "power2.out",
            scrollTrigger: {
                trigger: "#selected-work",
                start: "top top",
                end: isSmallScreen ? "top+=90" : "top+=150",
                scrub: true,
                onUpdate: (self) => {
                    const selectedTitle = document.getElementById("selected-title");
                    if (selectedTitle) {
                        selectedTitle.querySelectorAll('.velocity-line').forEach(line => {
                            line.style.pointerEvents = self.progress > 0.05 ? "none" : "auto";
                        });
                    }
                }
            }
        });

        gsap.utils.toArray('.contact-title-line').forEach(line => {
            gsap.fromTo(line,
                { y: "110%", filter: "blur(10px)", scale: 1.2 },
                {
                    scrollTrigger: { trigger: "#contact", start: "top 75%" },
                    y: "0%", filter: "blur(0px)", scale: 1, duration: 1.5, ease: "power4.out", stagger: 0.1
                }
            );
        });
        
        if (document.querySelector('.reveal-quote')) {
            gsap.to('.reveal-quote', {
                scrollTrigger: { trigger: '.reveal-quote', start: "top 90%" },
                y: 0, opacity: 1, duration: 1.5, ease: "expo.out", delay: 0.5
            });
        }
    }

    function initGalleryInteractions() {
        const galleryItems = document.querySelectorAll('.gallery-item');
        galleryItems.forEach((item) => {
            const inner = item.querySelector('.gallery-item-inner');
            if (!inner || !window.gsap) return;
            
            inner.addEventListener('mouseenter', () => {
                gsap.set(item, { zIndex: 100 });
                gsap.to(inner, { scale: 1.15, duration: 0.18, ease: "power2.out", overwrite: "auto" });
            });
            inner.addEventListener('mouseleave', () => {
                gsap.to(inner, { 
                    scale: 1, 
                    duration: 0.22, 
                    ease: "power2.out", 
                    overwrite: "auto",
                    onComplete: () => {
                        gsap.set(item, { zIndex: 50 });
                    }
                });
            });

            inner.addEventListener('touchstart', () => {
                gsap.set(item, { zIndex: 100 });
                gsap.to(inner, { scale: 1.1, duration: 0.15, ease: "power2.out", overwrite: "auto" });
            }, { passive: true });

            inner.addEventListener('touchend', () => {
                gsap.to(inner, { scale: 1, duration: 0.2, ease: "power2.out", overwrite: "auto", onComplete: () => gsap.set(item, { zIndex: 50 }) });
            }, { passive: true });
        });
    }
    
    function initParagraphAnimations() {
        animateAboutText();
        animateStatementScroll();
        initWeAreCrazy();
        if (typeof init3DCanvasSequence === 'function') {
            init3DCanvasSequence();
        }
    }
    
    initGalleryInteractions();
    initParagraphAnimations();
    if (window.ScrollTrigger) ScrollTrigger.refresh();
                            if (window.lenis) window.lenis.start();

    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => {
            setTimeout(() => {
                initParagraphAnimations();
                if (window.ScrollTrigger) ScrollTrigger.refresh();
            }, 60);
        });
    }
    window.addEventListener('load', () => {
        setTimeout(() => {
            initParagraphAnimations();
            if (window.ScrollTrigger) ScrollTrigger.refresh();
        }, 100);
    });

    let resizeDebounce;
    window.addEventListener('resize', () => {
        clearTimeout(resizeDebounce);
        resizeDebounce = setTimeout(() => {
            initParagraphAnimations();
            if (window.ScrollTrigger) ScrollTrigger.refresh();
        }, 200);
    });
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startSimbionApp);
} else {
    startSimbionApp();
}
