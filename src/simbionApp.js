import './equipmentData.js';
import { createSelectedWorksWave3D } from './selectedWorksWave3D.js';

// Firebase initialization (loaded dynamically so blocked/slow CDN never stalls page boot)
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
let firestoreFns = null;
const dbId = "ai-studio-animatedtypograp-bb4e58ac-f74f-4c09-8dd7-ba4232addc13";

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

async function initFirebaseAsync() {
    try {
        const [appMod, fsMod] = await Promise.all([
            import(/* @vite-ignore */ "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js"),
            import(/* @vite-ignore */ "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js")
        ]);
        firestoreFns = fsMod;
        app = appMod.initializeApp(firebaseConfig);
        try {
            db = fsMod.initializeFirestore(app, {
                experimentalAutoDetectLongPolling: true,
                useFetchStreams: false
            }, dbId);
        } catch {
            try {
                db = fsMod.getFirestore(app, dbId);
            } catch {
                db = fsMod.getFirestore(app);
            }
        }

        if (db) {
            const q = fsMod.query(
                fsMod.collection(db, "highscores"),
                fsMod.orderBy("time", "asc"),
                fsMod.limit(10)
            );
            fsMod.onSnapshot(q, (snapshot) => {
                const list = [];
                snapshot.forEach((docSnap) => {
                    const data = docSnap.data();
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
        }
    } catch (err) {
        console.warn("Firebase initialization notice:", err);
    }
}

initFirebaseAsync();

window.submitScoreToFirebase = async function(name, time) {
    if (!db || !firestoreFns) return false;
    try {
        await firestoreFns.addDoc(firestoreFns.collection(db, "highscores"), {
            name: name,
            time: time,
            createdAt: firestoreFns.serverTimestamp()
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
    window.__simbionVersion = '5.96';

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
            navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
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
                const finishLoader = () => {
                    if (loader && loader.parentNode) loader.remove();
                    if (!window.__simbionLoaderDone) {
                        window.__simbionLoaderDone = true;
                        if (typeof window.__onSimbionLoaderDone === 'function') {
                            window.__onSimbionLoaderDone();
                        }
                    }
                };
                if (loader && window.gsap) {
                    const tl = gsap.timeline({
                        onComplete: finishLoader
                    });
                    tl.to(loader, { yPercent: -100, duration: 1.05, ease: "power4.inOut" }, 0);
                    if (loaderImgWrap) {
                        tl.to(loaderImgWrap, { y: () => window.innerHeight, duration: 1.05, ease: "power4.inOut" }, 0);
                    }
                    // Fallback to guarantee loader is removed
                    setTimeout(finishLoader, 1400);
                } else if (loader) {
                    loader.style.transition = 'transform 0.8s ease-in-out, opacity 0.8s ease-in-out';
                    loader.style.transform = 'translateY(-100%)';
                    loader.style.opacity = '0';
                    setTimeout(finishLoader, 900);
                } else {
                    finishLoader();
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

    // Custom Cursor Logic (instant zero-frame-delay GPU positioning)
    const cursor = document.getElementById('custom-cursor');
    const isDesktop = window.matchMedia("(pointer: fine) and (hover: hover) and (min-width: 1025px)").matches;

    if (isDesktop && cursor) {
        let isOverCdStage = false;
        window.addEventListener('pointermove', (e) => {
            const nextOverCdStage = Boolean(
                e.target && typeof e.target.closest === 'function' && e.target.closest('#wave-3d-canvas-mount')
            );
            if (nextOverCdStage !== isOverCdStage) {
                isOverCdStage = nextOverCdStage;
                document.body.classList.toggle('cd-stage-hover', nextOverCdStage);
                if (nextOverCdStage) {
                    cursor.classList.remove('cursor-hover-active');
                    cursor.removeAttribute('data-label');
                }
            }
            if (!nextOverCdStage) {
                cursor.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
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

    // Portfolio Works Catalog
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

    const cmsData = defaultCMS;

    let headerSceneState = 'hero';
    let isSiteMenuOpen = false;
    let menuOpenedScrollY = 0;
    let ignoreMenuScrollCloseUntil = 0;
    let menuGenieTl = null;
    let menuStackTl = null;
    let hasMenuEntered = false;

    function getSiteMenuFanSlots() {
        if (window.innerWidth >= 640) {
            return [
                { x: 0,  y: 0,  r: 0   },
                { x: 2,  y: 26, r: -10 },
                { x: 6,  y: 54, r: -20 },
                { x: 12, y: 84, r: -30 }
            ];
        }
        return [
            { x: 0,  y: 0,  r: 0   },
            { x: 2,  y: 23, r: -10 },
            { x: 6,  y: 47, r: -20 },
            { x: 11, y: 73, r: -30 }
        ];
    }

    function clearMenuLogStack(menuBtn) {
        if (menuStackTl) {
            menuStackTl.kill();
            menuStackTl = null;
        }
        if (!menuBtn || !window.gsap) return;
        const lines = Array.from(menuBtn.querySelectorAll('.hamburger-line'));
        if (lines.length === 0) return;
        gsap.killTweensOf(lines);
        gsap.set(lines, { clearProps: 'transform,opacity,scaleX,scaleY,transformOrigin' });
        lines.forEach((line) => {
            line.style.transition = '';
        });
    }

    function playMenuLogStackEntrance(menuBtn) {
        if (!menuBtn || !window.gsap) return;
        const lines = Array.from(menuBtn.querySelectorAll('.hamburger-line'));
        if (lines.length < 3) return;
        clearMenuLogStack(menuBtn);

        // Smooth center-out rotational unfold into 3 horizontal bars (mirrors X->3-bar closing motion without showing an X)
        const [topBar, midBar, botBar] = lines;

        lines.forEach((line) => {
            line.style.transition = 'none';
        });

        const tl = gsap.timeline({
            onComplete: () => {
                menuStackTl = null;
                gsap.set(lines, { clearProps: 'transform,opacity,scaleX,scaleY,transformOrigin' });
                lines.forEach((line) => {
                    line.style.transition = '';
                });
            }
        });
        menuStackTl = tl;

        gsap.set(topBar, { y: 4,  rotation: 12,  scaleX: 0.35, opacity: 0, transformOrigin: 'center center' });
        gsap.set(midBar, { y: 0,  rotation: 0,   scaleX: 0,    opacity: 0, transformOrigin: 'center center' });
        gsap.set(botBar, { y: -4, rotation: -12, scaleX: 0.35, opacity: 0, transformOrigin: 'center center' });

        tl.to([topBar, botBar], { opacity: 1, duration: 0.16, ease: 'power2.out' }, 0)
          .to(topBar, { y: 0, rotation: 0, scaleX: 1, duration: 0.44, ease: 'back.out(1.35)' }, 0)
          .to(botBar, { y: 0, rotation: 0, scaleX: 1, duration: 0.44, ease: 'back.out(1.35)' }, 0)
          .to(midBar, { opacity: 1, duration: 0.16, ease: 'power2.out' }, 0.04)
          .to(midBar, { scaleX: 1, duration: 0.4, ease: 'power3.out' }, 0.04);
    }

    function setSiteMenuOpen(open) {
        const nextOpen = Boolean(open);
        const wasOpen = isSiteMenuOpen;
        const menuBtn = document.getElementById('site-menu-btn');
        const menuPanel = document.getElementById('site-menu-panel');
        if (nextOpen === wasOpen && !menuGenieTl) return;
        if (nextOpen && !wasOpen) {
            menuOpenedScrollY = window.pageYOffset || document.documentElement.scrollTop || 0;
        }
        isSiteMenuOpen = nextOpen;
        document.body.classList.toggle('site-menu-open', nextOpen);

        if (menuBtn) {
            if (nextOpen) {
                clearMenuLogStack(menuBtn);
            }
            menuBtn.classList.toggle('is-open', nextOpen);
            menuBtn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
            menuBtn.setAttribute('aria-label', nextOpen ? 'Close menu' : 'Open menu');
            if ((nextOpen || wasOpen) && window.gsap) {
                gsap.killTweensOf(menuBtn);
                const dir = nextOpen ? 1 : -1;
                gsap.fromTo(
                    menuBtn,
                    { scaleX: 1, scaleY: 1, skewY: 0 },
                    {
                        scaleX: 1.16,
                        scaleY: 0.88,
                        skewY: dir * 8,
                        duration: 0.13,
                        ease: 'power2.out',
                        onComplete: () => {
                            gsap.to(menuBtn, {
                                scaleX: 1,
                                scaleY: 1,
                                skewY: 0,
                                duration: 0.44,
                                ease: 'power3.out'
                            });
                        }
                    }
                );
            }
        }

        if (!menuPanel) return;
        const links = Array.from(menuPanel.querySelectorAll('.site-menu-link'));
        const texts = Array.from(menuPanel.querySelectorAll('.site-menu-text'));
        const slots = getSiteMenuFanSlots();

        if (menuGenieTl) {
            menuGenieTl.kill();
            menuGenieTl = null;
        }

        if (!window.gsap) {
            menuPanel.classList.toggle('is-open', nextOpen);
            menuPanel.classList.toggle('is-hover-ready', nextOpen);
            menuPanel.setAttribute('aria-hidden', nextOpen ? 'false' : 'true');
            links.forEach((el, i) => {
                el.style.opacity = nextOpen ? '1' : '0';
                el.style.transform = `translate3d(${slots[i].x}px, ${slots[i].y}px, 0) translateY(-50%) rotate(${slots[i].r}deg)`;
            });
            return;
        }

        if (nextOpen) {
            menuPanel.classList.add('is-open');
            menuPanel.classList.remove('is-hover-ready');
            menuPanel.setAttribute('aria-hidden', 'false');
            gsap.killTweensOf(links);
            gsap.killTweensOf(texts);

            const tl = gsap.timeline({
                onComplete: () => {
                    gsap.set(texts, { clearProps: 'transform' });
                    menuPanel.classList.add('is-hover-ready');
                    if (menuGenieTl === tl) menuGenieTl = null;
                }
            });
            menuGenieTl = tl;

            // Pure Apple-fluid easing from hover zoom (1.32x) down to 1x without stacked squash/stretch distortion
            tl.fromTo(
                texts,
                { scale: 1.32 },
                { scale: 1, duration: 0.56, ease: 'power4.out' },
                0
            );

            // CONTACT leads smoothly from top downward in a whisper-smooth fluid sweep
            tl.fromTo(
                links[3],
                { x: 0, y: -12, yPercent: -50, rotation: 0, skewY: 2.5, opacity: 0 },
                { x: slots[3].x, y: slots[3].y, yPercent: -50, rotation: slots[3].r, skewY: 0, opacity: 1, duration: 0.54, ease: 'power4.out' },
                0
            );

            // ABOUT -> WORK -> BTS glide seamlessly right behind CONTACT
            const openOrder = [
                { idx: 0, t: 0.032, startY: -10, startR: 0 },
                { idx: 1, t: 0.068, startY: slots[1].y - 12, startR: slots[1].r + 5 },
                { idx: 2, t: 0.104, startY: slots[2].y - 12, startR: slots[2].r + 5 }
            ];
            openOrder.forEach(({ idx, t, startY, startR }) => {
                if (!links[idx]) return;
                tl.fromTo(
                    links[idx],
                    { x: slots[idx].x * 0.65, y: startY, yPercent: -50, rotation: startR, skewY: 2, opacity: 0 },
                    { x: slots[idx].x, y: slots[idx].y, yPercent: -50, rotation: slots[idx].r, skewY: 0, opacity: 1, duration: 0.48, ease: 'power4.out' },
                    t
                );
            });
        } else {
            menuPanel.classList.remove('is-hover-ready');
            menuPanel.setAttribute('aria-hidden', 'true');
            gsap.killTweensOf(links);
            gsap.killTweensOf(texts);

            if (!wasOpen) {
                menuPanel.classList.remove('is-open');
                gsap.set(links, { opacity: 0 });
                gsap.set(texts, { clearProps: 'transform' });
                return;
            }

            const tl = gsap.timeline({
                onComplete: () => {
                    menuPanel.classList.remove('is-open', 'is-hover-ready');
                    gsap.set(texts, { clearProps: 'transform' });
                    if (menuGenieTl === tl) menuGenieTl = null;
                }
            });
            menuGenieTl = tl;

            // Zoom smoothly to hover scale (1.32x) while Genie suction sweeps everything upward seamlessly
            tl.to(texts, { scale: 1.32, duration: 0.2, ease: 'power2.out' }, 0);

            tl.to(
                links[3],
                { x: 0, y: -12, yPercent: -50, rotation: 0, skewY: -2.5, opacity: 0, duration: 0.4, ease: 'power3.inOut' },
                0.06
            );

            const closeOrder = [
                { idx: 2, t: 0.095, endY: slots[2].y - 14, endR: slots[2].r + 5 },
                { idx: 1, t: 0.13, endY: slots[1].y - 14, endR: slots[1].r + 5 },
                { idx: 0, t: 0.165, endY: -12, endR: 0 }
            ];
            closeOrder.forEach(({ idx, t, endY, endR }) => {
                if (!links[idx]) return;
                tl.to(
                    links[idx],
                    { x: slots[idx].x * 0.55, y: endY, yPercent: -50, rotation: endR, skewY: -2, opacity: 0, duration: 0.3, ease: 'power3.inOut' },
                    t
                );
            });
        }
    }

    function updateHeaderSceneState(scrollY) {
        const heroEl = document.getElementById('hero');
        const heroH = heroEl ? heroEl.offsetHeight : window.innerHeight;
        const heroThreshold = heroH * 0.55;
        const currentY = typeof scrollY === 'number' ? scrollY : (window.pageYOffset || document.documentElement.scrollTop || 0);

        const nextState = currentY <= heroThreshold ? 'hero' : 'menu';
        const rwWidget = document.getElementById('recent-work-widget');
        const menuBtn = document.getElementById('site-menu-btn');

        // Keep RECENT WORK visibility behavior untouched across Hero threshold
        if (nextState !== headerSceneState) {
            headerSceneState = nextState;

            if (nextState === 'hero') {
                setSiteMenuOpen(false);
            }

            if (rwWidget && window.gsap) {
                gsap.killTweensOf(rwWidget);

                const hideRw = () => {
                    if (rwWidget.style.display === 'none') return;
                    rwWidget.style.pointerEvents = 'none';
                    gsap.to(rwWidget, {
                        opacity: 0,
                        duration: 0.2,
                        ease: "power2.out",
                        onComplete: () => {
                            if (headerSceneState !== 'hero') {
                                rwWidget.style.display = 'none';
                            }
                        }
                    });
                };

                const showRw = (delay = 0) => {
                    rwWidget.style.display = 'flex';
                    rwWidget.style.pointerEvents = 'auto';
                    gsap.to(rwWidget, {
                        opacity: 1,
                        duration: 0.24,
                        delay,
                        ease: "power2.out"
                    });
                };

                if (nextState === 'hero') {
                    const menuWasVisible = menuBtn && menuBtn.style.display !== 'none';
                    showRw(menuWasVisible ? 0.05 : 0);
                } else {
                    hideRw();
                }
            }
        }

        // Menu icon: drops like gravity-stacked logs when entering, fades smoothly with upward scroll toward Hero
        if (menuBtn) {
            if (!hasMenuEntered) {
                if (currentY > heroThreshold) {
                    hasMenuEntered = true;
                    menuBtn.style.display = 'flex';
                    menuBtn.style.opacity = '1';
                    menuBtn.style.pointerEvents = 'auto';
                    playMenuLogStackEntrance(menuBtn);
                } else {
                    menuBtn.style.opacity = '0';
                    menuBtn.style.pointerEvents = 'none';
                    menuBtn.style.display = 'none';
                }
            } else {
                const fadeOutEnd = heroH * 0.08;
                const fadeOutStart = heroH * 0.55;
                const alpha = currentY >= fadeOutStart
                    ? 1
                    : currentY <= fadeOutEnd
                        ? 0
                        : (currentY - fadeOutEnd) / Math.max(1, fadeOutStart - fadeOutEnd);

                if (alpha <= 0.005) {
                    hasMenuEntered = false;
                    clearMenuLogStack(menuBtn);
                    menuBtn.style.opacity = '0';
                    menuBtn.style.pointerEvents = 'none';
                    menuBtn.style.display = 'none';
                } else {
                    menuBtn.style.display = 'flex';
                    menuBtn.style.opacity = alpha.toFixed(3);
                    menuBtn.style.pointerEvents = alpha > 0.25 ? 'auto' : 'none';
                }
            }
        }
    }

    function renderRecentRelease() {
        const container = document.getElementById('recent-release-container');
        if (!container) return;
        const rr = cmsData.recentRelease;
        headerSceneState = 'hero';
        hasMenuEntered = false;
        menuStackTl = null;
        container.innerHTML = `
            <div id="top-nav-action-wrap" class="fixed top-6 right-6 z-[105] flex flex-col items-end pointer-events-auto select-none">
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

                <button id="site-menu-btn" type="button" class="interactive-el" aria-label="Open menu" aria-expanded="false" aria-controls="site-menu-panel">
                    <span class="hamburger-line"></span>
                    <span class="hamburger-line"></span>
                    <span class="hamburger-line"></span>
                </button>

                <div id="site-menu-panel" role="menu" aria-hidden="true">
                    <button type="button" data-menu-target="#about" role="menuitem" class="site-menu-link interactive-el"><span class="site-menu-text">About</span></button>
                    <button type="button" data-menu-target="#selected-work" role="menuitem" class="site-menu-link interactive-el"><span class="site-menu-text">Work</span></button>
                    <button type="button" data-menu-target="#bts-pin-wall" role="menuitem" class="site-menu-link interactive-el"><span class="site-menu-text">BTS</span></button>
                    <button type="button" data-menu-target="#contact" role="menuitem" class="site-menu-link interactive-el"><span class="site-menu-text">Contact</span></button>
                </div>
            </div>

            <button id="play-hint" type="button" aria-label="Play mini game" title="Play game" class="fixed top-[78px] md:top-[84px] right-6 z-[105] group flex items-center gap-2 py-0.5 text-simbionBlue hover:scale-110 active:scale-95 transition-transform duration-300 cursor-pointer interactive-el select-none">
                <span class="hidden sm:inline-block font-mono text-[9px] md:text-[10px] tracking-[0.2em] uppercase text-lightText/80 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">PLAY</span>
                <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5 md:w-6 md:h-6 fill-simbionBlue animate-play-blink shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <polygon points="5 3 20 12 5 21 5 3"></polygon>
                </svg>
            </button>
        `;

        const menuBtn = document.getElementById('site-menu-btn');
        const menuPanel = document.getElementById('site-menu-panel');
        if (menuBtn) {
            menuBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                setSiteMenuOpen(!isSiteMenuOpen);
            });
        }

        const resolveMenuTargetScrollY = (targetSel) => {
            if (!targetSel) return null;
            const curY = window.pageYOffset || document.documentElement.scrollTop || 0;
            if (targetSel === '#selected-work') {
                const swTrigger = window.ScrollTrigger && ScrollTrigger.getById('filmTrackTrigger');
                const cdProg = (window.simbionWave3D && typeof window.simbionWave3D.getInitialCdProgress === 'function')
                    ? window.simbionWave3D.getInitialCdProgress()
                    : 0.17;
                if (swTrigger && typeof swTrigger.start === 'number' && typeof swTrigger.end === 'number') {
                    return Math.round(swTrigger.start + (swTrigger.end - swTrigger.start) * cdProg);
                }
                const swEl = document.getElementById('selected-work');
                if (swEl) {
                    const box = (swEl.parentElement && swEl.parentElement.classList.contains('pin-spacer')) ? swEl.parentElement : swEl;
                    return Math.round(box.getBoundingClientRect().top + curY + 260);
                }
            }
            const targetEl = document.querySelector(targetSel);
            if (!targetEl) return null;
            const box = (targetEl.parentElement && targetEl.parentElement.classList.contains('pin-spacer')) ? targetEl.parentElement : targetEl;
            let top = Math.round(box.getBoundingClientRect().top + curY);
            if (targetSel === '#bts-pin-wall') {
                top = Math.max(0, top - 88);
            }
            return top;
        };

        if (menuPanel) {
            menuPanel.querySelectorAll('.site-menu-link').forEach((linkBtn) => {
                linkBtn.addEventListener('mouseenter', () => {
                    if (isSiteMenuOpen && !menuPanel.classList.contains('is-hover-ready')) {
                        if (window.gsap) {
                            const txtEls = menuPanel.querySelectorAll('.site-menu-text');
                            gsap.killTweensOf(txtEls);
                            gsap.set(txtEls, { clearProps: 'transform' });
                        }
                        menuPanel.classList.add('is-hover-ready');
                    }
                });
                linkBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const targetSel = linkBtn.getAttribute('data-menu-target');
                    const targetY = resolveMenuTargetScrollY(targetSel);
                    if (typeof targetY !== 'number') return;

                    // Keep the menu open after jumping directly to the section; close only on user scroll, X, outside click, or ESC
                    menuOpenedScrollY = targetY;
                    ignoreMenuScrollCloseUntil = performance.now() + 260;

                    if (typeof window.lenis !== 'undefined' && window.lenis) {
                        window.lenis.scrollTo(targetY, { immediate: true, force: true });
                    } else {
                        window.scrollTo({ top: targetY, behavior: 'auto' });
                    }

                    menuOpenedScrollY = window.pageYOffset || document.documentElement.scrollTop || targetY;

                    if (window.ScrollTrigger) {
                        ScrollTrigger.update();
                    }
                    if (targetSel === '#selected-work' && window.simbionWave3D && typeof window.simbionWave3D.setProgress === 'function') {
                        const cdProg = typeof window.simbionWave3D.getInitialCdProgress === 'function'
                            ? window.simbionWave3D.getInitialCdProgress()
                            : 0.17;
                        window.simbionWave3D.setProgress(cdProg);
                    }
                    updateHeaderSceneState(targetY);
                    updateChatBalloonState();
                    if (typeof updateScrollIndicator === 'function') {
                        updateScrollIndicator();
                    }
                });
            });
        }

        document.addEventListener('click', (e) => {
            if (!isSiteMenuOpen) return;
            const target = e.target;
            if (menuPanel && menuPanel.contains(target)) return;
            if (menuBtn && menuBtn.contains(target)) return;
            setSiteMenuOpen(false);
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && isSiteMenuOpen) {
                setSiteMenuOpen(false);
            }
        });

        const backBtn = document.getElementById('back-to-scene-btn');
        if (backBtn) {
            backBtn.addEventListener('click', () => {
                if (backBtn.dataset.peeling === '1') return;
                backBtn.dataset.peeling = '1';
                setSiteMenuOpen(false);
                if (typeof window.triggerBackScriptExit === 'function') {
                    window.triggerBackScriptExit();
                }
                setTimeout(() => {
                    if (typeof window.lenis !== 'undefined' && window.lenis) {
                        window.lenis.scrollTo(0, { duration: 1.6, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
                    } else {
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                    setTimeout(() => {
                        delete backBtn.dataset.peeling;
                    }, 220);
                }, 240);
            });
        }

        // Sync initial header state if page loads already scrolled past hero
        updateHeaderSceneState(window.pageYOffset || document.documentElement.scrollTop || 0);
    }

    const ORIGINAL_WORK_TITLES = new Set([
        "BELUM SELESAI", "ANTARA", "SEANDAINYA", "BERI AKU KESEMPATAN", "TERJEBAK IMAJINASI",
        "PUTUSIN AKU DONG", "GELANG", "JALAN TENGAH", "TIBA TIBA KAU", "KISAH KASIH DI JAKARTA",
        "MERAYAKAN HARI INI", "MAK COMBLANG", "BERJALAN LAGI", "AKU BUTUH PERAWATAN",
        "SELALU UNTUK SELAMANYA", "YOU'RE MINE", "SATU TUJU", "AMINLAH BERSAMAKU", "HINGGA TUA BERSAMA"
    ]);

    function openVideoModalById(videoId) {
        if (!videoId) return;
        if (typeof window.lenis !== 'undefined' && window.lenis) window.lenis.stop();
        document.body.classList.add('video-modal-open');
        const modalEl = document.getElementById('video-modal');
        const iframeEl = document.getElementById('modal-iframe');
        if (iframeEl) iframeEl.src = `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0&playsinline=1&enablejsapi=1`;
        if (modalEl) {
            modalEl.classList.remove('opacity-0', 'pointer-events-none');
            modalEl.classList.add('pointer-events-auto');
            const inner = modalEl.querySelector('.modal-inner');
            if (inner) setTimeout(() => inner.classList.remove('scale-95'), 10);
        }
        document.body.style.overflow = 'hidden';
    }

    function renderSelectedWorks() {
        const mountEl = document.getElementById('wave-3d-canvas-mount');
        const sectionEl = document.getElementById('selected-work');
        const hudEl = document.getElementById('wave-3d-hud');
        const titleHudEl = document.getElementById('wave-3d-title');
        const counterHudEl = document.getElementById('wave-3d-counter');

        const catalogWithHanin = [
            ...cmsData.works,
            { title: 'CINTA INI MEMBUNUHKU', artist: 'HANIN DHIYA', videoId: '8n-nAfpFQvc', year: '' }
        ];
        const orderedWorks = [...catalogWithHanin].sort(
            (a, b) => (parseInt(b.year, 10) || 0) - (parseInt(a.year, 10) || 0)
        );

        window.simbionOrderedWorksCount = orderedWorks.length;

        if (window.simbionWave3D && typeof window.simbionWave3D.dispose === 'function') {
            try {
                window.simbionWave3D.dispose();
            } catch (err) {
                console.warn('[SelectedWorksWave3D] Dispose notice:', err);
            }
            window.simbionWave3D = null;
        }

        if (mountEl && sectionEl) {
            if (!mountEl.dataset.cdStageCursorBound) {
                mountEl.dataset.cdStageCursorBound = '1';
                mountEl.addEventListener('pointerenter', () => {
                    document.body.classList.add('cd-stage-hover');
                    if (cursor) {
                        cursor.classList.remove('cursor-hover-active');
                        cursor.removeAttribute('data-label');
                    }
                });
                mountEl.addEventListener('pointerleave', () => {
                    document.body.classList.remove('cd-stage-hover');
                });
            }
            try {
                window.simbionWave3D = createSelectedWorksWave3D({
                    mountEl,
                    sectionEl,
                    works: orderedWorks,
                    onSelectVideo: (item) => {
                        if (item && item.videoId) openVideoModalById(item.videoId);
                    },
                    onHoverChange: () => {
                        if (isDesktop && cursor && cursor.classList.contains('cursor-hover-active')) {
                            cursor.classList.remove('cursor-hover-active');
                            cursor.removeAttribute('data-label');
                        }
                    },
                    onFocusChange: (focusedCase, idx, total, hasVisibleFocus) => {
                        if (hudEl) {
                            hudEl.classList.toggle('opacity-100', Boolean(hasVisibleFocus));
                            hudEl.classList.toggle('opacity-0', !hasVisibleFocus);
                        }
                        if (titleHudEl && focusedCase) {
                            const yearTag = focusedCase.year ? ` — ${focusedCase.year}` : '';
                            titleHudEl.textContent = `${focusedCase.title}${yearTag}`;
                        }
                        if (counterHudEl && idx >= 0) {
                            counterHudEl.textContent = `${String(idx + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
                        }
                    }
                });
            } catch (err) {
                console.warn('[SelectedWorksWave3D] Initialization failed; continuing app startup:', err);
                window.simbionWave3D = null;
            }
        }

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
    function checkIsContactReached() {
        if (!contactSec) return false;
        const rect = contactSec.getBoundingClientRect();
        const vh = window.innerHeight || document.documentElement.clientHeight || 1;
        return rect.top <= vh * 0.15 && rect.bottom >= vh * 0.85;
    }
    function isContactFullyVisible() {
        if (!contactSec) return false;
        const rect = contactSec.getBoundingClientRect();
        const vh = window.innerHeight || document.documentElement.clientHeight || 1;
        const tol = Math.min(20, Math.max(8, vh * 0.025));
        return rect.top <= tol && rect.bottom >= vh - tol;
    }
    if (contactSec) {
        const contactObserver = new IntersectionObserver(() => {
            isContactVisibleForBalloon = checkIsContactReached();
            updateChatBalloonState();
            syncBackToSceneScript(isContactFullyVisible());
        }, { threshold: [0, 0.25, 0.5, 0.85, 0.95, 1] });
        contactObserver.observe(contactSec);
    }

    let backBtnRevealTimer = null;
    let backBtnExitTimer = null;

    function triggerBackScriptExit() {
        const backBtnEl = document.getElementById('back-to-scene-btn');
        if (!backBtnEl) return;
        if (backBtnRevealTimer) {
            clearTimeout(backBtnRevealTimer);
            backBtnRevealTimer = null;
        }
        if (!backBtnEl.classList.contains('is-visible') || backBtnEl.classList.contains('is-exiting')) {
            return;
        }
        backBtnEl.classList.remove('is-visible');
        backBtnEl.classList.add('is-exiting');
        if (backBtnExitTimer) {
            clearTimeout(backBtnExitTimer);
        }
        backBtnExitTimer = setTimeout(() => {
            backBtnExitTimer = null;
            backBtnEl.classList.remove('is-exiting');
            delete backBtnEl.dataset.peeling;
        }, 300);
    }
    window.triggerBackScriptExit = triggerBackScriptExit;

    function syncBackToSceneScript(shouldShow) {
        const backBtnEl = document.getElementById('back-to-scene-btn');
        if (!backBtnEl) return;
        backBtnEl.style.bottom = '';
        if (shouldShow) {
            if (backBtnExitTimer) {
                clearTimeout(backBtnExitTimer);
                backBtnExitTimer = null;
                backBtnEl.classList.remove('is-exiting');
            }
            if (backBtnEl.classList.contains('is-visible') || backBtnRevealTimer) return;
            backBtnRevealTimer = setTimeout(() => {
                backBtnRevealTimer = null;
                if (isContactFullyVisible()) {
                    backBtnEl.classList.remove('is-exiting');
                    backBtnEl.classList.add('is-visible');
                }
            }, 80);
        } else {
            triggerBackScriptExit();
        }
    }

    function updateChatBalloonState() {
        isContactVisibleForBalloon = checkIsContactReached();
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
        updateChatBalloonState();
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
                openVideoModalById(videoId);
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

    // Modal Escape Handler
    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeVideoModal();
            closeChatModal();
        }
    });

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
    const getPlayHint = () => document.getElementById('play-hint');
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
    const startBtn = document.getElementById('start-btn');
    const restartBtn = document.getElementById('restart-btn');
    const playAgainBtn = document.getElementById('play-again-btn');

    if (isTouchMode) {
        if (startBtn) startBtn.innerText = '[ TAP TO START ]';
        if (restartBtn) restartBtn.innerText = '[ TAP TO TRY AGAIN ]';
        if (playAgainBtn) playAgainBtn.innerText = '[ TAP TO PLAY AGAIN ]';
    } else {
        if (startBtn) startBtn.innerText = '[ CLICK OR PRESS SPACE TO START ]';
        if (restartBtn) restartBtn.innerText = '[ CLICK OR PRESS SPACE TO TRY AGAIN ]';
        if (playAgainBtn) playAgainBtn.innerText = '[ CLICK OR PRESS SPACE TO PLAY AGAIN ]';
    }

    const logoTrigger = document.querySelector('nav img[alt="SIMBION FILM"]');
    if (logoTrigger && logoTrigger.parentElement) {
        logoTrigger.parentElement.addEventListener('click', (e) => {
            if (window.lenis && typeof window.lenis.scrollTo === 'function') {
                e.preventDefault();
                window.lenis.scrollTo(0, { duration: 1.4, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
            }
        });
    }

    document.addEventListener('click', (e) => {
        const hintBtn = e.target && e.target.closest ? e.target.closest('#play-hint') : null;
        if (hintBtn) {
            e.preventDefault();
            openGame();
        }
    });

    function openGame() {
        isGameActive = true;
        const ph = getPlayHint();
        if (ph) ph.classList.add('opacity-0', 'pointer-events-none');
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
        const ph = getPlayHint();
        if (ph) ph.classList.remove('opacity-0', 'pointer-events-none');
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
            const activeEl = document.activeElement;
            const isTyping = activeEl && (['INPUT', 'TEXTAREA', 'SELECT'].includes(activeEl.tagName) || activeEl.isContentEditable);
            const isChatOpen = chatModal && !chatModal.classList.contains('opacity-0') && !chatModal.classList.contains('pointer-events-none');
            const isModalBlocking = document.body.classList.contains('video-modal-open') || document.body.classList.contains('bts-lightbox-open') || isChatOpen;

            if (!isGameActive) {
                if (isTyping || isModalBlocking) return;
                e.preventDefault();
                openGame();
            } else {
                if (document.activeElement === nameInputWin || isTyping) return;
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

    const scrollIndicatorEl = document.getElementById('left-scroll-indicator');
    const contactSectionForIndicator = document.getElementById('contact');
    const SCROLL_IDLE_DELAY_MS = 1000;
    let scrollIdleTimer = null;

    function isNearContactBottom() {
        if (!contactSectionForIndicator) return false;
        const rect = contactSectionForIndicator.getBoundingClientRect();
        const vh = window.innerHeight || document.documentElement.clientHeight || 1;
        const tol = Math.max(24, vh * 0.08);
        return rect.top <= tol && rect.bottom >= vh - tol;
    }

    function scheduleScrollIndicatorIdle(progress, delayMs = SCROLL_IDLE_DELAY_MS) {
        if (!scrollIndicatorEl) return;
        clearTimeout(scrollIdleTimer);
        if (isNearContactBottom(progress)) {
            scrollIndicatorEl.classList.remove('is-idle');
            return;
        }
        scrollIdleTimer = setTimeout(() => {
            if (!scrollIndicatorEl) return;
            if (!isNearContactBottom(getPageScrollProgress())) {
                scrollIndicatorEl.classList.add('is-idle');
            } else {
                scrollIndicatorEl.classList.remove('is-idle');
            }
        }, delayMs);
    }

    function measureScrollTrack() {
        // Bottom-left stationary indicator (no vertical travel track to measure)
    }

    function updateScrollIndicator(progress) {
        const p = Math.max(0, Math.min(1, typeof progress === 'number' ? progress : getPageScrollProgress()));
        const hideAtBottom = isNearContactBottom(p);
        if (scrollIndicatorEl) {
            scrollIndicatorEl.classList.toggle('is-hidden-bottom', hideAtBottom);
            if (hideAtBottom) {
                scrollIndicatorEl.classList.remove('is-idle');
                clearTimeout(scrollIdleTimer);
            }
        }
        syncBackToSceneScript(isContactFullyVisible());
    }

    function handleIndicatorScrollActivity(progress) {
        const p = Math.max(0, Math.min(1, typeof progress === 'number' ? progress : getPageScrollProgress()));
        if (scrollIndicatorEl) {
            scrollIndicatorEl.classList.remove('is-idle');
        }
        updateScrollIndicator(p);
        if (scrollIndicatorEl && !isNearContactBottom(p)) {
            scheduleScrollIndicatorIdle(p);
        }
    }

    lenis.on('scroll', (e) => {
        if (window.ScrollTrigger) ScrollTrigger.update();
        const p = typeof e.progress === 'number' ? e.progress : getPageScrollProgress();
        const curScroll = typeof e.scroll === 'number' ? e.scroll : (window.pageYOffset || document.documentElement.scrollTop || 0);
        if (isSiteMenuOpen && performance.now() >= ignoreMenuScrollCloseUntil && Math.abs(curScroll - menuOpenedScrollY) > 10) {
            setSiteMenuOpen(false);
        }
        handleIndicatorScrollActivity(p);
        updateHeaderSceneState(curScroll);
        updateChatBalloonState();
        if (typeof window.__updateBtsScrollSway === 'function') {
            window.__updateBtsScrollSway();
        }
    });

    window.addEventListener('scroll', () => {
        if (typeof window.__updateBtsScrollSway === 'function') {
            window.__updateBtsScrollSway();
        }
        if (!isSiteMenuOpen || performance.now() < ignoreMenuScrollCloseUntil) return;
        const curScroll = window.pageYOffset || document.documentElement.scrollTop || 0;
        if (Math.abs(curScroll - menuOpenedScrollY) > 10) {
            setSiteMenuOpen(false);
        }
    }, { passive: true });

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
        if (!scrollIndicatorEl) return;
        updateScrollIndicator(getPageScrollProgress());

        // Keep indicator hidden until #fake-loader lifts and user enters #hero
        const revealOnHero = () => {
            scrollIndicatorEl.classList.add('is-hero-ready');
            updateScrollIndicator(getPageScrollProgress());
            scheduleScrollIndicatorIdle(getPageScrollProgress(), SCROLL_IDLE_DELAY_MS);
        };

        const activeLoader = document.getElementById('fake-loader');
        if (activeLoader && !window.__simbionLoaderDone) {
            let triggered = false;
            const startAfterLoader = () => {
                if (triggered) return;
                triggered = true;
                revealOnHero();
            };
            window.__onSimbionLoaderDone = startAfterLoader;
            // Safety fallback if loader is dismissed by external failsafe
            setTimeout(() => {
                if (!document.getElementById('fake-loader')) {
                    startAfterLoader();
                }
            }, 7200);
        } else {
            revealOnHero();
        }
    }
    initScrollIndicator();

    // GSAP Scroll Animations
    if (window.gsap && window.ScrollTrigger) {

        const btsPinWall = document.getElementById('bts-pin-wall');
        if (btsPinWall) {
            btsPinWall.innerHTML = '';
            const totalPhotos = 24;
            const photoUrls = Array.from({ length: totalPhotos }, (_, idx) => {
                const n = idx + 1;
                return {
                    index: n,
                    primary: `https://simbionfilm.github.io/assets/bts/${n}.webp`,
                    fallback: `${n}.webp`
                };
            });

            // Centered messy overlapping collage rows (sum = 24)
            const rowConfig = [
                { count: 5, rowShift: 18 },
                { count: 6, rowShift: -16 },
                { count: 4, rowShift: 26 },
                { count: 5, rowShift: -22 },
                { count: 4, rowShift: 10 }
            ];

            const clipShapes = [
                'polygon(3% 8%, 97% 0%, 100% 94%, 93% 100%, 2% 95%, 0% 88%)',
                'polygon(0% 4%, 94% 2%, 99% 90%, 96% 100%, 5% 94%, 1% 86%)',
                'polygon(4% 0%, 98% 6%, 97% 98%, 90% 94%, 3% 100%, 0% 89%)',
                'polygon(2% 5%, 96% 0%, 100% 90%, 94% 99%, 6% 96%, 0% 85%)'
            ];

            const seededVal = (seed, mult = 1) => {
                const x = Math.sin(seed * 12.9898 + mult * 78.233) * 43758.5453;
                return x - Math.floor(x);
            };

            let currentLightboxIdx = 0;
            const lightbox = document.getElementById('bts-lightbox');
            const lightboxFrame = document.getElementById('bts-lightbox-frame');
            const lightboxImg = document.getElementById('bts-lightbox-img');
            const lightboxCounter = document.getElementById('bts-lightbox-counter');
            const lightboxClose = document.getElementById('bts-lightbox-close');
            const lightboxPrev = document.getElementById('bts-lightbox-prev');
            const lightboxNext = document.getElementById('bts-lightbox-next');

            const applyNativeSharpCap = (imgEl) => {
                const natW = imgEl.naturalWidth || 400;
                const maxAllowedW = Math.min(natW, Math.round(window.innerWidth * 0.84));
                imgEl.style.maxWidth = `${maxAllowedW}px`;
            };

            const showLightboxPhoto = (idx) => {
                if (!lightbox || !lightboxImg) return;
                currentLightboxIdx = (idx + totalPhotos) % totalPhotos;
                const photo = photoUrls[currentLightboxIdx];

                lightboxImg.style.maxWidth = '84vw';
                lightboxImg.alt = `BTS ${photo.index}`;
                lightboxImg.onload = () => applyNativeSharpCap(lightboxImg);
                lightboxImg.onerror = () => {
                    lightboxImg.onerror = null;
                    lightboxImg.src = photo.fallback;
                };
                lightboxImg.src = photo.primary;
                if (lightboxImg.complete && lightboxImg.naturalWidth > 0) {
                    applyNativeSharpCap(lightboxImg);
                }

                if (lightboxCounter) {
                    lightboxCounter.textContent = `${String(photo.index).padStart(2, '0')} / ${String(totalPhotos).padStart(2, '0')}`;
                }
            };

            const openLightbox = (idx) => {
                if (!lightbox) return;
                showLightboxPhoto(idx);
                document.body.classList.add('bts-lightbox-open');
                lightbox.setAttribute('aria-hidden', 'false');
                lightbox.classList.remove('opacity-0', 'pointer-events-none');
                lightbox.classList.add('opacity-100', 'pointer-events-auto');
                if (lightboxFrame) {
                    lightboxFrame.classList.remove('scale-95');
                    lightboxFrame.classList.add('scale-100');
                }
                if (window.lenis && typeof window.lenis.stop === 'function') {
                    window.lenis.stop();
                }
            };

            const closeLightbox = () => {
                if (!lightbox) return;
                document.body.classList.remove('bts-lightbox-open');
                lightbox.setAttribute('aria-hidden', 'true');
                lightbox.classList.remove('opacity-100', 'pointer-events-auto');
                lightbox.classList.add('opacity-0', 'pointer-events-none');
                if (lightboxFrame) {
                    lightboxFrame.classList.remove('scale-100');
                    lightboxFrame.classList.add('scale-95');
                }
                if (window.lenis && typeof window.lenis.start === 'function') {
                    window.lenis.start();
                }
            };

            if (lightbox && !window.__btsLightboxBound) {
                window.__btsLightboxBound = true;
                if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
                if (lightboxPrev) {
                    lightboxPrev.addEventListener('click', (e) => {
                        e.stopPropagation();
                        showLightboxPhoto(currentLightboxIdx - 1);
                    });
                }
                if (lightboxNext) {
                    lightboxNext.addEventListener('click', (e) => {
                        e.stopPropagation();
                        showLightboxPhoto(currentLightboxIdx + 1);
                    });
                }
                lightbox.addEventListener('click', (e) => {
                    if (e.target === lightbox) closeLightbox();
                });
                window.addEventListener('keydown', (e) => {
                    if (!lightbox || lightbox.classList.contains('pointer-events-none')) return;
                    if (e.key === 'Escape') closeLightbox();
                    else if (e.key === 'ArrowLeft') showLightboxPhoto(currentLightboxIdx - 1);
                    else if (e.key === 'ArrowRight') showLightboxPhoto(currentLightboxIdx + 1);
                });
            }

            let cursorIdx = 0;
            const pinCards = [];
            let btsRefreshTimer = null;
            const scheduleBtsScrollRefresh = () => {
                if (!window.ScrollTrigger) return;
                clearTimeout(btsRefreshTimer);
                btsRefreshTimer = setTimeout(() => {
                    ScrollTrigger.refresh();
                }, 120);
            };

            rowConfig.forEach((rowMeta, rowIdx) => {
                const rowEl = document.createElement('div');
                rowEl.className = 'bts-pin-row flex flex-wrap items-center justify-center gap-y-4 sm:gap-y-0';

                for (let j = 0; j < rowMeta.count && cursorIdx < totalPhotos; j++) {
                    const idx = cursorIdx++;
                    const photo = photoUrls[idx];
                    const rot = ((seededVal(photo.index, 1) - 0.5) * 14).toFixed(2);
                    const centerBias = (j - (rowMeta.count - 1) / 2) * -3;
                    const jitterX = Math.round((seededVal(photo.index, 7) - 0.5) * 28 + centerBias + rowMeta.rowShift);
                    const verticalWave = (rowIdx % 2 === 0 ? -3 : 3);
                    const jitterY = Math.round((seededVal(photo.index, 8) - 0.5) * 30 + verticalWave);
                    const marginL = j === 0 ? 0 : Math.round(2 - seededVal(photo.index, 9) * 12);
                    const marginR = j === rowMeta.count - 1 ? 0 : Math.round(2 - seededVal(photo.index, 10) * 10);
                    const pinZ = Math.floor(1 + seededVal(photo.index, 6) * 18);
                    const tapeW = Math.round(22 + seededVal(photo.index, 2) * 14);
                    const tapeH = Math.round(11 + seededVal(photo.index, 3) * 6);
                    const tapeRot = ((seededVal(photo.index, 4) - 0.5) * 16).toFixed(2);
                    const tapeX = Math.round((seededVal(photo.index, 5) - 0.5) * 12);
                    const clipPath = clipShapes[idx % clipShapes.length];

                    const card = document.createElement('button');
                    card.type = 'button';
                    card.className = 'bts-pin-card interactive-el';
                    card.setAttribute('aria-label', `View BTS photo ${photo.index} in color`);
                    card.style.setProperty('--pin-rot', `${rot}deg`);
                    card.style.setProperty('--pin-x', `${jitterX}px`);
                    card.style.setProperty('--pin-y', `${jitterY}px`);
                    card.style.setProperty('--pin-ml', `${marginL}px`);
                    card.style.setProperty('--pin-mr', `${marginR}px`);
                    card.style.setProperty('--pin-z', `${pinZ}`);
                    card.style.setProperty('--tape-x', `${tapeX}px`);
                    card.style.setProperty('--swing-deg', '0deg');
                    const swayDur = (1.20 + seededVal(photo.index, 14) * 0.18).toFixed(2);
                    const swayDelay = Math.round(seededVal(photo.index, 15) * 60);
                    card.style.setProperty('--sway-dur', `${swayDur}s`);
                    card.style.setProperty('--sway-delay', `${swayDelay}ms`);
                    card.dataset.swayClass = seededVal(photo.index, 13) > 0.5 ? 'is-scroll-sway-a' : 'is-scroll-sway-b';

                    const tape = document.createElement('span');
                    tape.className = 'bts-blue-tape';
                    tape.style.setProperty('--tape-w', `${tapeW}px`);
                    tape.style.setProperty('--tape-h', `${tapeH}px`);
                    tape.style.setProperty('--tape-rot', `${tapeRot}deg`);
                    tape.style.setProperty('--tape-x', `${tapeX}px`);
                    tape.style.clipPath = clipPath;

                    const paper = document.createElement('span');
                    paper.className = 'bts-pin-paper';

                    const img = document.createElement('img');
                    img.alt = `BTS ${photo.index}`;
                    img.loading = 'eager';
                    img.decoding = 'async';
                    img.addEventListener('load', scheduleBtsScrollRefresh, { once: true });
                    img.onerror = () => {
                        img.onerror = () => scheduleBtsScrollRefresh();
                        img.src = photo.fallback;
                    };
                    img.src = photo.primary;
                    if (img.complete) scheduleBtsScrollRefresh();

                    paper.appendChild(img);
                    card.appendChild(tape);
                    card.appendChild(paper);
                    card.addEventListener('click', () => {
                        resetPendulumSwing();
                        openLightbox(idx);
                    });
                    rowEl.appendChild(card);
                    pinCards.push(card);
                }

                btsPinWall.appendChild(rowEl);
            });
            scheduleBtsScrollRefresh();

            // Scroll-triggered pendulum oscillation: swings strictly once per scroll gesture, never chains twice
            const theSoulSection = document.getElementById('the-soul');
            let isBtsSwayActive = false;
            let hasTriggeredCurrentScroll = false;
            let btsSwayClearTimer = null;
            let btsScrollIdleTimer = null;

            const isTheSoulInView = () => {
                if (!theSoulSection) return true;
                const rect = theSoulSection.getBoundingClientRect();
                const vh = window.innerHeight || document.documentElement.clientHeight || 1;
                return rect.bottom > -80 && rect.top < vh + 80;
            };

            const startBtsPendulumBurst = () => {
                if (!pinCards.length || isBtsSwayActive) return;
                isBtsSwayActive = true;
                for (let i = 0; i < pinCards.length; i++) {
                    pinCards[i].classList.remove('is-scroll-sway-a', 'is-scroll-sway-b');
                }
                void btsPinWall.offsetWidth;
                for (let i = 0; i < pinCards.length; i++) {
                    const c = pinCards[i];
                    c.classList.add(c.dataset.swayClass || 'is-scroll-sway-a');
                }
                clearTimeout(btsSwayClearTimer);
                btsSwayClearTimer = setTimeout(() => {
                    for (let i = 0; i < pinCards.length; i++) {
                        pinCards[i].classList.remove('is-scroll-sway-a', 'is-scroll-sway-b');
                    }
                    isBtsSwayActive = false;
                }, 1460);
            };

            window.__updateBtsScrollSway = () => {
                if (!pinCards.length || !isTheSoulInView()) return;
                clearTimeout(btsScrollIdleTimer);
                btsScrollIdleTimer = setTimeout(() => {
                    hasTriggeredCurrentScroll = false;
                }, 220);
                if (isBtsSwayActive || hasTriggeredCurrentScroll) return;
                hasTriggeredCurrentScroll = true;
                startBtsPendulumBurst();
            };

            // Desktop hover pendulum physics: tape stays anchored, neighboring photos swing around their top hinge
            const resetPendulumSwing = () => {
                for (let i = 0; i < pinCards.length; i++) {
                    const c = pinCards[i];
                    c.classList.remove('is-pushed');
                    c.style.setProperty('--swing-deg', '0deg');
                }
            };

            const canHoverFine = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
            if (canHoverFine) {
                const applyPendulumSwing = (hoveredIdx) => {
                    const hoveredCard = pinCards[hoveredIdx];
                    if (!hoveredCard) return;

                    const rects = pinCards.map((c) => c.getBoundingClientRect());
                    const hRect = rects[hoveredIdx];
                    const hCx = hRect.left + hRect.width * 0.5;
                    const hCy = hRect.top + hRect.height * 0.5;
                    const radius = Math.max(260, Math.min(420, window.innerWidth * 0.3));

                    for (let i = 0; i < pinCards.length; i++) {
                        const c = pinCards[i];
                        if (i === hoveredIdx) {
                            c.classList.remove('is-pushed');
                            c.style.setProperty('--swing-deg', '0deg');
                            continue;
                        }

                        const r = rects[i];
                        const cx = r.left + r.width * 0.5;
                        const cy = r.top + r.height * 0.5;
                        const dx = cx - hCx;
                        const dy = cy - hCy;
                        const dist = Math.hypot(dx, dy);

                        if (dist > 1 && dist < radius) {
                            const force = Math.pow(1 - dist / radius, 1.3);
                            // With transform-origin at top tape: +deg swings bottom LEFT, -deg swings bottom RIGHT
                            const horizDir = dx === 0 ? (i < hoveredIdx ? -1 : 1) : (dx / Math.max(Math.abs(dx), 48));
                            const verticalFactor = Math.abs(dy) < 190 ? 1 : 0.65;
                            const weightVar = 0.85 + seededVal(i + 1, 11) * 0.35;
                            const swingDeg = (-horizDir * force * verticalFactor * weightVar * 14).toFixed(2);
                            c.classList.add('is-pushed');
                            c.style.setProperty('--swing-deg', `${swingDeg}deg`);
                        } else {
                            c.classList.remove('is-pushed');
                            c.style.setProperty('--swing-deg', '0deg');
                        }
                    }
                };

                pinCards.forEach((card, i) => {
                    card.addEventListener('pointerenter', () => applyPendulumSwing(i));
                    card.addEventListener('focus', () => applyPendulumSwing(i));
                });

                btsPinWall.addEventListener('pointerleave', resetPendulumSwing);
                btsPinWall.addEventListener('focusout', (e) => {
                    if (!btsPinWall.contains(e.relatedTarget)) resetPendulumSwing();
                });
            }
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

        // Scroll-triggered playback for #hero-loop-video:
        // - Paused at 0:00 on #hero
        // - First visit per load: plays from 0:00 once and auto-glides to #about on finish (user can still scroll anytime)
        // - Subsequent visits (after finishing once or scrolling past to #about): plays from 0:00 and loops cleanly
        const heroLoopVideoEl = document.getElementById('hero-loop-video');
        const heroVideoSectionEl = document.getElementById('hero-video');
        const aboutSectionEl = document.getElementById('about');
        if (heroLoopVideoEl && heroVideoSectionEl && heroLoopVideoEl.tagName === 'VIDEO' && !window.__heroVideoObserverBound) {
            window.__heroVideoObserverBound = true;
            let hasVisitedHeroVideoOnce = false;
            heroLoopVideoEl.muted = true;
            heroLoopVideoEl.loop = false;
            heroLoopVideoEl.pause();
            try { heroLoopVideoEl.currentTime = 0; } catch (e) {}

            let wasHeroVideoActive = false;
            const syncHeroVideoPlayback = () => {
                const vh = window.innerHeight || document.documentElement.clientHeight || 1;
                const videoRect = heroVideoSectionEl.getBoundingClientRect();
                const aboutTop = aboutSectionEl ? aboutSectionEl.getBoundingClientRect().top : vh * 2;
                const isInViewport = videoRect.bottom > 8 && videoRect.top < vh - 8;
                const isCoveredByAbout = aboutTop <= 8;

                if (isCoveredByAbout && !hasVisitedHeroVideoOnce) {
                    hasVisitedHeroVideoOnce = true;
                    heroLoopVideoEl.loop = true;
                }

                const shouldPlay = isInViewport && !isCoveredByAbout;

                if (shouldPlay && !wasHeroVideoActive) {
                    wasHeroVideoActive = true;
                    heroLoopVideoEl.loop = hasVisitedHeroVideoOnce;
                    if (heroLoopVideoEl.currentTime > 0.05) {
                        try { heroLoopVideoEl.currentTime = 0; } catch (e) {}
                    }
                    const p = heroLoopVideoEl.play();
                    if (p && typeof p.catch === 'function') p.catch(() => {});
                } else if (!shouldPlay && wasHeroVideoActive) {
                    wasHeroVideoActive = false;
                    heroLoopVideoEl.pause();
                    try { heroLoopVideoEl.currentTime = 0; } catch (e) {}
                }
            };

            heroLoopVideoEl.addEventListener('ended', () => {
                if (hasVisitedHeroVideoOnce) return;
                hasVisitedHeroVideoOnce = true;
                heroLoopVideoEl.loop = true;

                const vh = window.innerHeight || document.documentElement.clientHeight || 1;
                const videoRect = heroVideoSectionEl.getBoundingClientRect();
                const aboutTop = aboutSectionEl ? aboutSectionEl.getBoundingClientRect().top : vh * 2;
                const stillViewingVideo = videoRect.top <= vh * 0.25 && videoRect.bottom > vh * 0.5 && aboutTop > 8;
                if (stillViewingVideo && typeof window.__autoGlideToAbout === 'function') {
                    window.__autoGlideToAbout();
                }
            });

            if (window.lenis && typeof window.lenis.on === 'function') {
                window.lenis.on('scroll', syncHeroVideoPlayback);
            }
            window.addEventListener('scroll', syncHeroVideoPlayback, { passive: true });
            window.addEventListener('resize', syncHeroVideoPlayback, { passive: true });
            syncHeroVideoPlayback();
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

        // Reliable muted loop playback for Soul handwriting motion video
        const soulMotionTitleEl = document.getElementById('soul-motion-title');
        if (soulMotionTitleEl && soulMotionTitleEl.tagName === 'VIDEO' && !window.__soulMotionTitleBound) {
            window.__soulMotionTitleBound = true;
            soulMotionTitleEl.muted = true;
            const tryPlaySoulTitle = () => {
                const p = soulMotionTitleEl.play();
                if (p && typeof p.catch === 'function') p.catch(() => {});
            };

            const soulTitleObserver = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        tryPlaySoulTitle();
                    } else {
                        soulMotionTitleEl.pause();
                    }
                });
            }, { rootMargin: "200px" });
            soulTitleObserver.observe(document.getElementById('the-soul') || soulMotionTitleEl);
        }


        // Cinematic self-gliding fullpage transitions: Hero ⇄ Video ⇄ About ⇄ Selected Work
        // Selected Work → The Soul → Statement → Contact remain 100% untouched & natural
        if (!window.__introGlideBound) {
            window.__introGlideBound = true;

            let isIntroGliding = false;
            let introGlideUnlockAt = 0;
            let introGlideSafetyTimer = null;

            const isOverlayOpen = () => {
                if (document.body.classList.contains('video-modal-open') || document.body.classList.contains('bts-lightbox-open')) return true;
                const overlayIds = ['game-overlay'];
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

            window.__autoGlideToAbout = () => {
                const chatModalEl = document.getElementById('chat-modal');
                const isChatOpen = chatModalEl && !chatModalEl.classList.contains('opacity-0') && !chatModalEl.classList.contains('pointer-events-none');
                if (isIntroGliding || isOverlayOpen() || isChatOpen) return;
                const stops = getIntroStops();
                const stopAbout = stops[2];
                const curY = window.scrollY || window.pageYOffset || 0;
                if (typeof stopAbout === 'number' && curY < stopAbout - 18) {
                    glideToStop(stopAbout);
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

        const selectedWorkSection = document.getElementById("selected-work");
        if (selectedWorkSection && window.ScrollTrigger) {
            const getWaveScrollDistance = () => {
                const count = window.simbionOrderedWorksCount || 21;
                return Math.max(window.innerWidth * 2.4, count * (isTouchDevice ? 130 : 165));
            };

            ScrollTrigger.create({
                id: "filmTrackTrigger",
                trigger: "#selected-work",
                start: "top top",
                end: () => "+=" + getWaveScrollDistance(),
                scrub: isTouchDevice ? 0.45 : 0.75,
                pin: true,
                anticipatePin: 1,
                invalidateOnRefresh: true,
                onUpdate: (self) => {
                    if (window.simbionWave3D) {
                        window.simbionWave3D.setProgress(self.progress);
                    }
                },
                onRefresh: (self) => {
                    if (window.simbionWave3D) {
                        window.simbionWave3D.refresh();
                        window.simbionWave3D.setProgress(self.progress);
                    }
                }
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

        const statementSection = document.querySelector('#statement') || document.querySelector('#project-fit');
        if (statementSection) {
            gsap.set(statementSection, { opacity: 1, yPercent: 0 });
            const stmtParaWrap = document.getElementById('statement-para-wrap');
            const stmtVideoWrap = document.getElementById('statement-video-wrap');
            if ((stmtParaWrap || stmtVideoWrap) && !statementSection.dataset.entranceInit) {
                statementSection.dataset.entranceInit = '1';
                const scrubAmt = isTouchDevice ? 0.25 : 0.45;
                const getCenterPull = (el, factorX, factorY) => {
                    const secW = statementSection.clientWidth || window.innerWidth || 1;
                    const secH = statementSection.clientHeight || 1;
                    const elCx = el.offsetLeft + el.offsetWidth * 0.5;
                    const elCy = el.offsetTop + el.offsetHeight * 0.5;
                    return {
                        x: (secW * 0.5 - elCx) * factorX,
                        y: (secH * 0.5 - elCy) * factorY
                    };
                };
                if (window.ScrollTrigger) {
                    if (stmtParaWrap) {
                        gsap.fromTo(stmtParaWrap,
                            {
                                scale: 0.35,
                                rotation: -16,
                                x: () => getCenterPull(stmtParaWrap, 0.64, 0.52).x,
                                y: () => getCenterPull(stmtParaWrap, 0.64, 0.52).y,
                                transformOrigin: 'center center'
                            },
                            {
                                scale: 1,
                                rotation: 0,
                                x: 0,
                                y: 0,
                                ease: 'none',
                                force3D: true,
                                scrollTrigger: {
                                    trigger: statementSection,
                                    start: 'top 96%',
                                    end: 'center center',
                                    scrub: scrubAmt,
                                    refreshPriority: -1,
                                    invalidateOnRefresh: true
                                }
                            }
                        );
                    }
                    if (stmtVideoWrap) {
                        gsap.fromTo(stmtVideoWrap,
                            {
                                scale: 0.30,
                                rotation: 18,
                                x: () => getCenterPull(stmtVideoWrap, 0.64, 0.52).x,
                                y: () => getCenterPull(stmtVideoWrap, 0.64, 0.52).y,
                                transformOrigin: 'center center'
                            },
                            {
                                scale: 1,
                                rotation: 0,
                                x: 0,
                                y: 0,
                                ease: 'none',
                                force3D: true,
                                scrollTrigger: {
                                    trigger: statementSection,
                                    start: 'top 96%',
                                    end: 'center center',
                                    scrub: scrubAmt,
                                    refreshPriority: -1,
                                    invalidateOnRefresh: true
                                }
                            }
                        );
                    }
                    const stmtImg = stmtParaWrap ? stmtParaWrap.querySelector('img') : null;
                    if (stmtImg && !stmtImg.complete) {
                        stmtImg.addEventListener('load', () => {
                            ScrollTrigger.sort();
                            ScrollTrigger.refresh();
                        }, { once: true });
                    }
                }
            }
        }

        // Scroll-scrubbed zoom-in for READY TO ROLL? (section flows naturally below #statement)
        const contactTitleZoom = document.getElementById('contact-title-zoom');
        if (contactTitleZoom) {
            gsap.fromTo(contactTitleZoom,
                { scale: 0.45, opacity: 0.25 },
                {
                    scale: 1,
                    opacity: 1,
                    ease: "power1.out",
                    force3D: true,
                    scrollTrigger: {
                        trigger: "#contact",
                        start: "top 95%",
                        end: "top 8%",
                        scrub: isTouchDevice ? 0.2 : 0.55,
                        refreshPriority: -2,
                        invalidateOnRefresh: true
                    }
                }
            );
        }
        
        if (document.querySelector('.reveal-quote')) {
            gsap.to('.reveal-quote', {
                scrollTrigger: { trigger: '.reveal-quote', start: "top 90%" },
                y: 0, opacity: 1, duration: 1.5, ease: "expo.out", delay: 0.5
            });
        }
    }

    function initParagraphAnimations() {
        animateAboutText();
        animateStatementScroll();
        if (typeof init3DCanvasSequence === 'function') {
            init3DCanvasSequence();
        }
    }
    
    initParagraphAnimations();
    if (window.ScrollTrigger) {
        ScrollTrigger.sort();
        ScrollTrigger.refresh();
    }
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
            measureScrollTrack();
            updateScrollIndicator(getPageScrollProgress());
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
