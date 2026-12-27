import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';

// Authentic standard CD jewel case proportions (142mm x 125mm x 10.4mm)
const CASE_W = 1.42;
const CASE_H = 1.25;
const CASE_D = 0.112;
const SPINE_W = 0.104;
const SPACING = 0.96;

function detectSoftwareWebGL() {
    try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2') || probe.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) || '');
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
        return false;
    }
}

function createRoundedRectPath(w, h, r, cx = 0, cy = 0) {
    const path = new THREE.Path();
    const x = cx - w * 0.5;
    const y = cy - h * 0.5;
    path.moveTo(x + r, y);
    path.lineTo(x + w - r, y);
    path.quadraticCurveTo(x + w, y, x + w, y + r);
    path.lineTo(x + w, y + h - r);
    path.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    path.lineTo(x + r, y + h);
    path.quadraticCurveTo(x, y + h, x, y + h - r);
    path.lineTo(x, y + r);
    path.quadraticCurveTo(x, y, x + r, y);
    return path;
}

function createRoundedRectShape(w, h, r) {
    const shape = new THREE.Shape();
    const x = -w * 0.5;
    const y = -h * 0.5;
    shape.moveTo(x + r, y);
    shape.lineTo(x + w - r, y);
    shape.quadraticCurveTo(x + w, y, x + w, y + r);
    shape.lineTo(x + w, y + h - r);
    shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    shape.lineTo(x + r, y + h);
    shape.quadraticCurveTo(x, y + h, x, y + h - r);
    shape.lineTo(x, y + r);
    shape.quadraticCurveTo(x, y, x + r, y);
    return shape;
}

// Hollow beveled rectangular frame for realistic jewel-case lid & housing sidewalls
function createCaseFrameRimGeometry(outerW, outerH, wallThickness, depth, cornerR = 0.020) {
    const outer = createRoundedRectShape(outerW, outerH, cornerR);
    const inner = createRoundedRectPath(
        outerW - wallThickness * 2,
        outerH - wallThickness * 2,
        Math.max(0.008, cornerR - wallThickness * 0.45)
    );
    outer.holes.push(inner);

    const geo = new THREE.ExtrudeGeometry(outer, {
        depth,
        bevelEnabled: true,
        bevelThickness: 0.0055,
        bevelSize: 0.005,
        bevelSegments: 3,
        curveSegments: 24
    });
    geo.translate(0, 0, -depth * 0.5);
    geo.computeVertexNormals();
    return geo;
}

function createBeveledPlateGeometry(w, h, depth, cornerR = 0.018) {
    const shape = createRoundedRectShape(w, h, cornerR);
    const geo = new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: true,
        bevelThickness: 0.0035,
        bevelSize: 0.0035,
        bevelSegments: 2,
        curveSegments: 24
    });
    geo.translate(0, 0, -depth * 0.5);
    geo.computeVertexNormals();
    return geo;
}

// Moulded inner CD tray with circular disc well + twin diagonal finger-lift recesses
function createMouldedTrayGeometry(w, h, holeRadius, depth) {
    const shape = createRoundedRectShape(w, h, 0.016);
    const hole = new THREE.Path();
    const steps = 84;
    const lobeA = 0.68;
    const lobeB = Math.PI + 0.68;

    const angleDiff = (a, b) => {
        let d = (a - b) % (Math.PI * 2);
        if (d > Math.PI) d -= Math.PI * 2;
        if (d < -Math.PI) d += Math.PI * 2;
        return d;
    };

    for (let i = 0; i <= steps; i++) {
        // Clockwise order for Shape hole
        const a = -(i / steps) * Math.PI * 2;
        const n1 = 0.072 * Math.exp(-Math.pow(angleDiff(a, lobeA) / 0.27, 2));
        const n2 = 0.072 * Math.exp(-Math.pow(angleDiff(a, lobeB) / 0.27, 2));
        const r = holeRadius + n1 + n2;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) hole.moveTo(px, py);
        else hole.lineTo(px, py);
    }
    shape.holes.push(hole);

    const geo = new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: true,
        bevelThickness: 0.004,
        bevelSize: 0.004,
        bevelSegments: 2,
        curveSegments: 24
    });
    geo.translate(0, 0, -depth * 0.5);
    geo.computeVertexNormals();
    return geo;
}

function createRosetteHubGeometry() {
    const shape = new THREE.Shape();
    const teeth = 8;
    const outerR = 0.093;
    const innerR = 0.064;
    const steps = teeth * 4;
    for (let i = 0; i <= steps; i++) {
        const angle = (i / steps) * Math.PI * 2;
        const phase = i % 4;
        const rad = (phase === 1 || phase === 2) ? outerR : innerR;
        const px = Math.cos(angle) * rad;
        const py = Math.sin(angle) * rad;
        if (i === 0) shape.moveTo(px, py);
        else shape.lineTo(px, py);
    }
    const centerHole = new THREE.Path();
    centerHole.absarc(0, 0, 0.032, 0, Math.PI * 2, true);
    shape.holes.push(centerHole);

    const geo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.026,
        bevelEnabled: true,
        bevelThickness: 0.003,
        bevelSize: 0.002,
        bevelSegments: 1,
        curveSegments: 16
    });
    geo.translate(0, 0, -0.013);
    geo.computeVertexNormals();
    return geo;
}

function createCdDiscGeometry(outerRadius, innerRadius, depth) {
    const shape = new THREE.Shape();
    shape.absarc(0, 0, outerRadius, 0, Math.PI * 2, false);

    const hole = new THREE.Path();
    hole.absarc(0, 0, innerRadius, 0, Math.PI * 2, true);
    shape.holes.push(hole);

    const geo = new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: true,
        bevelThickness: 0.002,
        bevelSize: 0.002,
        bevelSegments: 1,
        curveSegments: 72
    });
    geo.translate(0, 0, -depth * 0.5);

    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    const diameter = outerRadius * 2;
    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        uv.setXY(i, 0.5 + x / diameter, 0.5 + y / diameter);
    }
    uv.needsUpdate = true;
    geo.computeVertexNormals();

    const normal = geo.attributes.normal;
    const origGroups = geo.groups.slice();
    geo.clearGroups();

    origGroups.forEach((grp) => {
        if (grp.materialIndex !== 0) {
            geo.addGroup(grp.start, grp.count, 1);
            return;
        }
        let runStart = grp.start;
        let runMat = normal.getZ(grp.start) > 0.5 ? 0 : 1;
        for (let i = grp.start + 3; i < grp.start + grp.count; i += 3) {
            const mat = normal.getZ(i) > 0.5 ? 0 : 1;
            if (mat !== runMat) {
                geo.addGroup(runStart, i - runStart, runMat);
                runStart = i;
                runMat = mat;
            }
        }
        geo.addGroup(runStart, grp.start + grp.count - runStart, runMat);
    });

    return geo;
}

// Glass-clear acrylic Fresnel: virtually invisible face-on, sharp specular bevel rim without milky haze
function applyCrystalAcrylicFresnel(material, { rimPower = 3.0, alphaBoost = 0.22, maxAlpha = 0.44, rimHighlight = 0.20 } = {}) {
    material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            `
            float nv = saturate(abs(dot(geometryNormal, geometryViewDir)));
            float acrylicFresnel = pow(1.0 - nv, ${rimPower.toFixed(2)});
            float sharpEdge = pow(1.0 - nv, 5.4);
            outgoingLight += vec3(0.94, 0.96, 1.0) * sharpEdge * ${rimHighlight.toFixed(3)};
            diffuseColor.a = clamp(diffuseColor.a + acrylicFresnel * ${alphaBoost.toFixed(3)}, 0.0, ${maxAlpha.toFixed(3)});
            #include <opaque_fragment>
            `
        );
    };
    material.customProgramCacheKey = () => `glass-acrylic-${rimPower}-${alphaBoost}-${maxAlpha}-${rimHighlight}`;
    return material;
}

// Bevel-focused darkroom studio HDR reflection rig: front hemisphere kept pitch black (zero cover glare/wash); bright narrow strips hit bevels, rims & side walls
function createStudioHdrEnvironment(renderer) {
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x000000);

    const tempGeos = [];
    const tempMats = [];
    const addStrip = (w, h, pos, lookAt, rgb) => {
        const g = new THREE.PlaneGeometry(w, h);
        const m = new THREE.MeshBasicMaterial({
            color: new THREE.Color(rgb[0], rgb[1], rgb[2]),
            side: THREE.DoubleSide
        });
        const mesh = new THREE.Mesh(g, m);
        mesh.position.set(pos[0], pos[1], pos[2]);
        mesh.lookAt(lookAt[0], lookAt[1], lookAt[2]);
        envScene.add(mesh);
        tempGeos.push(g);
        tempMats.push(m);
    };

    // Pitch-black negative fill directly in front of the -33deg cover reflection vector -> zero white wash on CD thumbnail
    addStrip(14, 10, [-4.5, 1.0, 8.5], [0, 0, 0], [0.0, 0.0, 0.0]);
    // Hard grazing overhead bevel strip -> razor-sharp highlight along top edges & rim walls
    addStrip(18, 1.35, [0, 9.4, -1.5], [0, 0, 0], [10.8, 10.8, 11.0]);
    // Hard side-back edge kickers defining spine, left/right walls & moulded tray lips
    addStrip(1.25, 13.5, [-8.6, 2.8, -4.4], [0, 0, 0], [9.8, 9.9, 10.2]);
    addStrip(1.25, 12.5, [8.4, 4.2, -4.0], [0, 0, 0], [8.2, 8.3, 8.6]);
    // Strong rear separation rim strip carving out packaging silhouette
    addStrip(16, 1.5, [-1.0, 5.2, -9.0], [0, 0, 0], [9.0, 9.1, 9.4]);
    // Crisp bottom grazing edge kicker for lower case lip & hinge edge
    addStrip(16, 1.4, [0, -9.2, -2.2], [0, 0, 0], [4.8, 4.9, 5.1]);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const rt = pmrem.fromScene(envScene, 0.016);
    pmrem.dispose();
    tempGeos.forEach((g) => g.dispose());
    tempMats.forEach((m) => m.dispose());
    return rt;
}

// Tactile matte Simbion Blue paper label sticker displaying artist (larger) & title tightly inside a compact badge
function createPaperLabelTexture(title, artist, maxAnisotropy) {
    const w = 512;
    const h = 196;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');

    // Deep pure Simbion Blue matte sticker paper (no purple shift)
    ctx.fillStyle = '#0012cc';
    ctx.fillRect(0, 0, w, h);

    // Subtle paper fiber texture via deterministic grain
    let seed = 1337;
    const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 1400; i++) {
        const px = rand() * w;
        const py = rand() * h;
        const alpha = 0.018 + rand() * 0.032;
        ctx.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha * 1.4})`;
        ctx.fillRect(px, py, rand() * 2.5 + 0.8, 1);
    }

    // Subtle worn edge shading for realistic printed adhesive stock
    const edgeGrad = ctx.createLinearGradient(0, 0, 0, h);
    edgeGrad.addColorStop(0, 'rgba(255,255,255,0.06)');
    edgeGrad.addColorStop(0.5, 'rgba(0,0,0,0)');
    edgeGrad.addColorStop(1, 'rgba(0,0,0,0.16)');
    ctx.fillStyle = edgeGrad;
    ctx.fillRect(0, 0, w, h);

    // Fine printed inner hairline border
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(10, 10, w - 20, h - 20);

    const padX = 22;
    const maxTextW = w - padX * 2;
    const cleanTitle = (title || 'SIMBION FILM').toUpperCase().trim();
    const cleanArtist = (artist || '').toUpperCase().trim();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    const wrapLines = (text, fontSpec, maxLines) => {
        ctx.font = fontSpec;
        const words = text.split(/\s+/);
        const lines = [];
        let current = '';
        for (const word of words) {
            const candidate = current ? `${current} ${word}` : word;
            if (ctx.measureText(candidate).width <= maxTextW) {
                current = candidate;
            } else {
                if (current) lines.push(current);
                current = word;
                if (lines.length === maxLines - 1) break;
            }
        }
        if (current) lines.push(current);
        return lines.slice(0, maxLines);
    };

    // Fit artist (top, larger & bolder) and title (bottom, +30% larger in world space) tightly centered together
    let artistSize = 46;
    let artistLines = [];
    if (cleanArtist) {
        let artistFont = `800 ${artistSize}px "Google Sans", "Inter", system-ui, sans-serif`;
        artistLines = wrapLines(cleanArtist, artistFont, 2);
        if (artistLines.length >= 2) {
            artistSize = 41;
            artistFont = `800 ${artistSize}px "Google Sans", "Inter", system-ui, sans-serif`;
            artistLines = wrapLines(cleanArtist, artistFont, 2);
            while (
                artistSize > 33 &&
                artistLines.some((line) => {
                    ctx.font = `800 ${artistSize}px "Google Sans", "Inter", system-ui, sans-serif`;
                    return ctx.measureText(line).width > maxTextW;
                })
            ) {
                artistSize -= 2;
                artistFont = `800 ${artistSize}px "Google Sans", "Inter", system-ui, sans-serif`;
                artistLines = wrapLines(cleanArtist, artistFont, 2);
            }
        } else {
            while (artistSize > 36 && ctx.measureText(artistLines[0]).width > maxTextW) {
                artistSize -= 2;
                artistFont = `800 ${artistSize}px "Google Sans", "Inter", system-ui, sans-serif`;
                ctx.font = artistFont;
            }
        }
    }

    let titleSize = 34;
    ctx.font = `600 ${titleSize}px "Google Sans", "Inter", system-ui, sans-serif`;
    while (titleSize > 22 && ctx.measureText(cleanTitle).width > maxTextW) {
        titleSize -= 1;
        ctx.font = `600 ${titleSize}px "Google Sans", "Inter", system-ui, sans-serif`;
    }

    const artistLineH = Math.round(artistSize * 1.05);
    const artistBlockH = artistLines.length * artistLineH;
    const gapAboveRule = 9;
    const ruleH = 2;
    const gapBelowRule = 10;
    const totalH = (cleanArtist ? artistBlockH + gapAboveRule + ruleH + gapBelowRule : 0) + titleSize;
    let curY = Math.max(18, Math.round((h - totalH) * 0.5));

    if (cleanArtist) {
        ctx.font = `800 ${artistSize}px "Google Sans", "Inter", system-ui, sans-serif`;
        ctx.fillStyle = '#ffffff';
        artistLines.forEach((line) => {
            ctx.fillText(line, padX, curY, maxTextW);
            curY += artistLineH;
        });

        curY += gapAboveRule;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.44)';
        ctx.fillRect(padX, curY, maxTextW, ruleH);
        curY += ruleH + gapBelowRule;
    }

    ctx.font = `600 ${titleSize}px "Google Sans", "Inter", system-ui, sans-serif`;
    ctx.fillStyle = 'rgba(235, 240, 255, 0.94)';
    ctx.fillText(cleanTitle, padX, curY, maxTextW);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return tex;
}

// Paired metalness + roughness maps so the CD's inner clamping ring reads as mirror chrome while printed artwork stays satin lacquer
function createCdFrontMaterialMaps() {
    const size = 512;
    const metalCanvas = document.createElement('canvas');
    const roughCanvas = document.createElement('canvas');
    metalCanvas.width = roughCanvas.width = size;
    metalCanvas.height = roughCanvas.height = size;

    const mCtx = metalCanvas.getContext('2d');
    const rCtx = roughCanvas.getContext('2d');
    const cx = size * 0.5;
    const cy = size * 0.5;

    // Outer printable area: low metalness, satin roughness
    mCtx.fillStyle = 'rgb(20, 20, 20)';
    mCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = 'rgb(88, 88, 88)';
    rCtx.fillRect(0, 0, size, size);

    // Inner bare mirror clamping band (UV radius <= 0.168 of size)
    const mirrorR = size * 0.168;
    mCtx.fillStyle = 'rgb(245, 245, 245)';
    mCtx.beginPath();
    mCtx.arc(cx, cy, mirrorR, 0, Math.PI * 2);
    mCtx.fill();

    rCtx.fillStyle = 'rgb(22, 22, 22)';
    rCtx.beginPath();
    rCtx.arc(cx, cy, mirrorR, 0, Math.PI * 2);
    rCtx.fill();

    // Subtle matte polycarbonate stacking ring ridge inside clamping band
    rCtx.strokeStyle = 'rgb(155, 155, 155)';
    rCtx.lineWidth = 3;
    rCtx.beginPath();
    rCtx.arc(cx, cy, size * 0.132, 0, Math.PI * 2);
    rCtx.stroke();

    const metalnessMap = new THREE.CanvasTexture(metalCanvas);
    const roughnessMap = new THREE.CanvasTexture(roughCanvas);
    metalnessMap.generateMipmaps = true;
    roughnessMap.generateMipmaps = true;
    metalnessMap.needsUpdate = true;
    roughnessMap.needsUpdate = true;
    return { metalnessMap, roughnessMap };
}

// Radial CD micro-groove roughness + bump maps for real holographic bowtie reflection on the silver data side
function createCdDataSurfaceMaps() {
    const size = 512;
    const roughCanvas = document.createElement('canvas');
    const bumpCanvas = document.createElement('canvas');
    roughCanvas.width = bumpCanvas.width = size;
    roughCanvas.height = bumpCanvas.height = size;

    const rCtx = roughCanvas.getContext('2d');
    const bCtx = bumpCanvas.getContext('2d');
    const cx = size * 0.5;
    const cy = size * 0.5;

    rCtx.fillStyle = 'rgb(36, 36, 36)';
    rCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = 'rgb(128, 128, 128)';
    bCtx.fillRect(0, 0, size, size);

    // Subtle radial spoke variation (creates CD diffraction bowtie)
    for (let s = 0; s < 180; s++) {
        const a = (s / 180) * Math.PI * 2;
        const v = 32 + Math.round(Math.sin(a * 4) * 8 + (s % 3) * 4);
        rCtx.strokeStyle = `rgb(${v},${v},${v})`;
        rCtx.lineWidth = 2.5;
        rCtx.beginPath();
        rCtx.moveTo(cx + Math.cos(a) * size * 0.11, cy + Math.sin(a) * size * 0.11);
        rCtx.lineTo(cx + Math.cos(a) * size * 0.495, cy + Math.sin(a) * size * 0.495);
        rCtx.stroke();
    }

    // Fine concentric optical data tracks
    for (let r = size * 0.16; r < size * 0.492; r += 3) {
        const g = 120 + ((r * 17) % 18);
        bCtx.strokeStyle = `rgb(${g},${g},${g})`;
        bCtx.lineWidth = 1;
        bCtx.beginPath();
        bCtx.arc(cx, cy, r, 0, Math.PI * 2);
        bCtx.stroke();
    }

    const roughnessMap = new THREE.CanvasTexture(roughCanvas);
    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    roughnessMap.needsUpdate = true;
    bumpMap.needsUpdate = true;
    return { roughnessMap, bumpMap };
}

function drawCdSurfaceDecorations(ctx, size) {
    const cx = size * 0.5;
    const cy = size * 0.5;

    ctx.save();
    // Clean bare silver mirror inner clamping ring separating center hole from printed artwork
    const mirrorOuter = size * 0.168;
    const clampGrad = ctx.createRadialGradient(cx, cy, size * 0.088, cx, cy, mirrorOuter);
    clampGrad.addColorStop(0.0, 'rgba(205, 212, 224, 0.96)');
    clampGrad.addColorStop(0.45, 'rgba(242, 246, 252, 0.98)');
    clampGrad.addColorStop(0.85, 'rgba(218, 224, 236, 0.98)');
    clampGrad.addColorStop(0.97, 'rgba(180, 188, 202, 0.98)');
    clampGrad.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = clampGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, mirrorOuter, 0, Math.PI * 2);
    ctx.fill();

    // Subtle crisp polycarbonate stacking ring + print boundary hairlines
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.132, 0, Math.PI * 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, mirrorOuter - 1, 0, Math.PI * 2);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.stroke();

    // Crisp outer rim edge hairline (zero diagonal wash overlay so film thumbnail stays punchy & clear)
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.494, 0, Math.PI * 2);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.stroke();
    ctx.restore();
}

function createPlaceholderTexture(index, title, year) {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createRadialGradient(size * 0.5, size * 0.5, 40, size * 0.5, size * 0.5, size * 0.52);
    grad.addColorStop(0, '#23252c');
    grad.addColorStop(0.7, '#15161b');
    grad.addColorStop(1, '#0b0b0f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    ctx.fillStyle = 'rgba(222,222,222,0.55)';
    ctx.font = '600 18px "Google Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`#${String(index + 1).padStart(2, '0')}${year ? ` · ${year}` : ''}`, size * 0.5, size * 0.26);

    ctx.fillStyle = '#ededed';
    ctx.font = '700 24px "Google Sans", sans-serif';
    const label = (title || 'SIMBION FILM').toUpperCase().slice(0, 20);
    ctx.fillText(label, size * 0.5, size * 0.78);

    drawCdSurfaceDecorations(ctx, size);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
}

function drawCoverImageToTexture(img, maxAnisotropy) {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    const iw = img.naturalWidth || img.width || 16;
    const ih = img.naturalHeight || img.height || 9;
    const targetAspect = 1;
    const srcAspect = iw / ih;

    let sx = 0;
    let sy = 0;
    let sw = iw;
    let sh = ih;

    if (srcAspect > targetAspect) {
        sw = ih * targetAspect;
        sx = (iw - sw) * 0.5;
    } else {
        sh = iw / targetAspect;
        sy = (ih - sh) * 0.5;
    }

    if (iw <= 480 && Math.abs(srcAspect - 4 / 3) < 0.08) {
        const crop = 0.74;
        sw = iw * crop;
        sh = ih * crop;
        sx = (iw - sw) * 0.5;
        sy = (ih - sh) * 0.5;
    }

    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, size, size);
    drawCdSurfaceDecorations(ctx, size);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return tex;
}

function loadCoverTexture(videoId, maxAnisotropy, onReady) {
    const primaryUrl = `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
    const fallbackUrl = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';

    let triedFallback = false;
    img.onload = () => {
        if (!triedFallback && img.naturalWidth <= 120) {
            triedFallback = true;
            img.src = fallbackUrl;
            return;
        }
        try {
            const tex = drawCoverImageToTexture(img, maxAnisotropy);
            onReady(tex);
        } catch {
            // Keep placeholder silently on tainted image edge cases
        }
    };
    img.onerror = () => {
        if (!triedFallback) {
            triedFallback = true;
            img.src = fallbackUrl;
        }
    };
    img.src = primaryUrl;
}

export function createSelectedWorksWave3D({
    mountEl,
    sectionEl,
    works,
    onSelectVideo,
    onHoverChange,
    onFocusChange
}) {
    if (!mountEl || !sectionEl || !Array.isArray(works) || works.length === 0) {
        return null;
    }

    const isSoftwareGl = detectSoftwareWebGL();
    const isTouch = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;

    const scene = new THREE.Scene();
    scene.background = null;
    scene.fog = new THREE.FogExp2(0x0a0a0a, 0.045);

    const getBounds = () => {
        const rect = mountEl.getBoundingClientRect();
        return {
            width: Math.max(1, Math.round(rect.width || window.innerWidth)),
            height: Math.max(1, Math.round(rect.height || window.innerHeight))
        };
    };

    const { width: initW, height: initH } = getBounds();
    // Telephoto product-photography lens (35deg FOV) zoomed 40% closer for bold scale without wide-angle distortion
    const camera = new THREE.PerspectiveCamera(35, initW / initH, 0.5, 40);
    const getBaseCamZ = (w, h) => {
        const aspect = w / Math.max(1, h);
        return aspect < 0.85 ? 6.8 : aspect < 1.2 ? 5.9 : 5.25;
    };
    const getLeadTailPad = (w, h) => {
        const aspect = w / Math.max(1, h);
        return aspect < 0.85 ? 3.7 : aspect < 1.3 ? 4.3 : 5.0;
    };

    let baseCamZ = getBaseCamZ(initW, initH);
    let wavePad = getLeadTailPad(initW, initH);
    const baseCamY = 0.56;
    const lookTargetY = -0.06;
    camera.position.set(0, baseCamY, baseCamZ);
    camera.lookAt(0, lookTargetY, 0);

    const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance'
    });
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initW, initH);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.outline = 'none';
    mountEl.innerHTML = '';
    mountEl.appendChild(renderer.domElement);

    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);

    const envRT = createStudioHdrEnvironment(renderer);
    scene.environment = envRT.texture;

    // Bevel-Focused Rim & Overhead Grazing Lighting (no frontal glare/wash over CD artwork)
    // Hard Bevel-Focused Rim & Grazing Lighting (carves crisp packaging silhouette while keeping flat window & CD artwork wash-free)
    const hemiLight = new THREE.HemisphereLight(0xf5f7fa, 0x07080a, 0.62);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.1);
    keyLight.position.set(-2.2, 6.8, 1.8);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xf0f4f8, 0.62);
    fillLight.position.set(4.8, 1.9, 1.4);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffffff, 4.4);
    rimLight.position.set(-3.2, 4.5, -5.2);
    scene.add(rimLight);

    if (!isSoftwareGl) {
        RectAreaLightUniformsLib.init();
        const topRimStrip = new THREE.RectAreaLight(0xffffff, 6.0, 8.2, 0.78);
        topRimStrip.position.set(0.0, 4.5, -1.2);
        topRimStrip.lookAt(0, -0.06, 0);
        scene.add(topRimStrip);

        const leftBevelKicker = new THREE.RectAreaLight(0xf8faff, 5.5, 1.0, 5.4);
        leftBevelKicker.position.set(-5.0, 1.2, -2.4);
        leftBevelKicker.lookAt(0, -0.06, 0);
        scene.add(leftBevelKicker);

        const rightBevelKicker = new THREE.RectAreaLight(0xffffff, 4.6, 0.95, 5.0);
        rightBevelKicker.position.set(5.0, 1.4, -2.2);
        rightBevelKicker.lookAt(0, -0.06, 0);
        scene.add(rightBevelKicker);
    }

    // Authentic Multi-Part Injection-Molded CD Jewel Case Geometry (enclosed sidewalls + tray well + rosette)
    const innerW = CASE_W - SPINE_W;
    const innerH = CASE_H;
    const innerCenterX = -CASE_W * 0.5 + SPINE_W + innerW * 0.5;
    const discCenterX = innerCenterX;

    // Back window + full perimeter sidewalls + spine
    const backPlateGeo = createBeveledPlateGeometry(innerW - 0.012, innerH - 0.012, 0.008, 0.018);
    const backRimGeo = createCaseFrameRimGeometry(innerW - 0.008, innerH - 0.008, 0.025, 0.046, 0.020);
    const spineGeo = createBeveledPlateGeometry(SPINE_W, CASE_H - 0.008, CASE_D - 0.008, 0.014);

    // Front lid window + overlapping wrap-around perimeter sidewalls (seals case flush)
    const frontLidGeo = createBeveledPlateGeometry(innerW - 0.006, innerH - 0.006, 0.008, 0.020);
    const frontRimGeo = createCaseFrameRimGeometry(innerW - 0.004, innerH - 0.004, 0.023, 0.044, 0.021);

    // Inner clear tray with finger-lift notches + circular well lip + corner structural ribs + 8-tooth rosette hub
    const mouldedTrayGeo = createMouldedTrayGeometry(innerW - 0.028, innerH - 0.028, 0.570, 0.028);
    const trayWellRingGeo = new THREE.TorusGeometry(0.568, 0.0095, 10, 72);
    trayWellRingGeo.scale(1, 1, 0.68);

    const rosetteHubGeo = createRosetteHubGeometry();
    const hubCollarGeo = new THREE.TorusGeometry(0.046, 0.0065, 8, 32);

    const clipGeo = new THREE.BoxGeometry(0.088, 0.016, 0.012);
    const hingePinGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.046, 14);
    const cornerRibGeo = new THREE.BoxGeometry(0.018, 0.145, 0.024);

    // Solid opaque 3D circular CD disc
    const cdDiscGeo = createCdDiscGeometry(0.555, 0.098, 0.013);
    const hitGeo = new THREE.BoxGeometry(CASE_W * 0.98, CASE_H * 1.15, CASE_D * 1.9);

    // Pure Glass-Clear Acrylic Materials: flat windows stay ultra-clear & glare-free so CD artwork pops, while bevels/sidewalls gleam sharply
    const crystalFlatFaceMat = applyCrystalAcrylicFresnel(
        new THREE.MeshPhysicalMaterial({
            color: 0x090b0f,
            roughness: 0.018,
            metalness: 0.0,
            clearcoat: 0.25,
            clearcoatRoughness: 0.02,
            ior: 1.56,
            reflectivity: 0.35,
            specularColor: new THREE.Color(0xffffff),
            specularIntensity: 0.28,
            transparent: true,
            opacity: 0.018,
            depthWrite: false,
            side: THREE.DoubleSide,
            envMapIntensity: 0.65
        }),
        { rimPower: 3.1, alphaBoost: 0.24, maxAlpha: 0.42, rimHighlight: 0.34 }
    );

    const paperStickerGeo = new THREE.PlaneGeometry(0.49, 0.188);
    const paperBackingGeo = new THREE.BoxGeometry(0.494, 0.192, 0.0022);
    const paperBackingMat = new THREE.MeshStandardMaterial({
        color: 0xe6e8ee,
        roughness: 0.94,
        metalness: 0.0,
        envMapIntensity: 0.18
    });

    const crystalPerimeterWallMat = applyCrystalAcrylicFresnel(
        new THREE.MeshPhysicalMaterial({
            color: 0x161b24,
            roughness: 0.015,
            metalness: 0.0,
            clearcoat: 1.0,
            clearcoatRoughness: 0.010,
            ior: 1.56,
            reflectivity: 1.0,
            specularColor: new THREE.Color(0xffffff),
            specularIntensity: 1.0,
            transparent: true,
            opacity: 0.22,
            depthWrite: false,
            envMapIntensity: 5.4
        }),
        { rimPower: 2.0, alphaBoost: 0.42, maxAlpha: 0.76, rimHighlight: 0.70 }
    );

    const crystalMouldedTrayMat = applyCrystalAcrylicFresnel(
        new THREE.MeshPhysicalMaterial({
            color: 0x181d26,
            roughness: 0.018,
            metalness: 0.0,
            clearcoat: 1.0,
            clearcoatRoughness: 0.012,
            ior: 1.55,
            reflectivity: 1.0,
            specularColor: new THREE.Color(0xffffff),
            specularIntensity: 1.0,
            transparent: true,
            opacity: 0.16,
            depthWrite: false,
            envMapIntensity: 4.5
        }),
        { rimPower: 2.1, alphaBoost: 0.34, maxAlpha: 0.64, rimHighlight: 0.56 }
    );

    const frostedSpineMat = applyCrystalAcrylicFresnel(
        new THREE.MeshPhysicalMaterial({
            color: 0x1a202b,
            roughness: 0.028,
            metalness: 0.0,
            clearcoat: 1.0,
            clearcoatRoughness: 0.018,
            ior: 1.54,
            specularColor: new THREE.Color(0xffffff),
            specularIntensity: 1.0,
            transparent: true,
            opacity: 0.20,
            depthWrite: false,
            envMapIntensity: 4.2
        }),
        { rimPower: 2.1, alphaBoost: 0.34, maxAlpha: 0.64, rimHighlight: 0.54 }
    );

    // Paired front & back CD maps
    const { metalnessMap: cdFrontMetalMap, roughnessMap: cdFrontRoughMap } = createCdFrontMaterialMaps();
    const { roughnessMap: cdBackRoughMap, bumpMap: cdBackBumpMap } = createCdDataSurfaceMaps();

    // Opaque iridescent silver polycarbonate back data surface & outer rim
    const discSilverMat = new THREE.MeshPhysicalMaterial({
        color: 0xe6eaf2,
        metalness: 0.96,
        roughness: 0.14,
        roughnessMap: cdBackRoughMap,
        bumpMap: cdBackBumpMap,
        bumpScale: 0.0018,
        anisotropy: 0.85,
        iridescence: 1.0,
        iridescenceIOR: 1.36,
        iridescenceThicknessRange: [180, 520],
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        transparent: false,
        depthWrite: true,
        envMapIntensity: 2.55
    });

    const hitMat = new THREE.MeshBasicMaterial({ visible: false });

    // Pre-merge static jewel-case tray/rim detail geometries once so draw calls per case stay minimal
    const mouldedSubparts = [];
    const pushMoved = (srcGeo, x, y, z, rotZ = 0) => {
        const g = srcGeo.index ? srcGeo.toNonIndexed() : srcGeo.clone();
        if (rotZ !== 0) g.rotateZ(rotZ);
        g.translate(x, y, z);
        mouldedSubparts.push(g);
    };
    pushMoved(mouldedTrayGeo, innerCenterX, 0, -0.014);
    pushMoved(trayWellRingGeo, discCenterX, 0, -0.001);
    pushMoved(rosetteHubGeo, discCenterX, 0, 0.005);
    pushMoved(hubCollarGeo, discCenterX, 0, 0.013);
    pushMoved(hingePinGeo, -CASE_W * 0.5 + SPINE_W, CASE_H * 0.5 - 0.055, 0.016);
    pushMoved(hingePinGeo, -CASE_W * 0.5 + SPINE_W, -CASE_H * 0.5 + 0.055, 0.016);

    [
        [innerCenterX - innerW * 0.28, CASE_H * 0.5 - 0.032, 0.028],
        [innerCenterX + innerW * 0.28, CASE_H * 0.5 - 0.032, 0.028],
        [innerCenterX - innerW * 0.28, -CASE_H * 0.5 + 0.032, 0.028],
        [innerCenterX + innerW * 0.28, -CASE_H * 0.5 + 0.032, 0.028]
    ].forEach(([cx, cy, cz]) => pushMoved(clipGeo, cx, cy, cz));

    [
        [innerCenterX - innerW * 0.43, CASE_H * 0.41, -0.014, 0.785],
        [innerCenterX + innerW * 0.43, CASE_H * 0.41, -0.014, -0.785],
        [innerCenterX - innerW * 0.43, -CASE_H * 0.41, -0.014, -0.785],
        [innerCenterX + innerW * 0.43, -CASE_H * 0.41, -0.014, 0.785]
    ].forEach(([rx, ry, rz, rot]) => pushMoved(cornerRibGeo, rx, ry, rz, rot));

    const mergedTrayGeo = BufferGeometryUtils.mergeGeometries(mouldedSubparts, false);
    mouldedSubparts.forEach((g) => g.dispose());

    const rimSubparts = [];
    const backWallClone = backRimGeo.clone();
    backWallClone.translate(innerCenterX, 0, -0.025);
    rimSubparts.push(backWallClone);
    const frontWallClone = frontRimGeo.clone();
    frontWallClone.translate(innerCenterX, 0, 0.024);
    rimSubparts.push(frontWallClone);
    const mergedRimGeo = BufferGeometryUtils.mergeGeometries(rimSubparts, false);
    rimSubparts.forEach((g) => g.dispose());

    const waveGroup = new THREE.Group();
    scene.add(waveGroup);

    const cases = [];
    const hitMeshes = [];
    const disposableTextures = [];

    works.forEach((item, index) => {
        const upperTitle = (item.title || '').toUpperCase();
        const upperArtist = (item.artist || '').toUpperCase();
        const yearStr = item.year ? String(item.year) : '';
        const root = new THREE.Group();

        // 1. OPAQUE 3D circular CD disc (mirror chrome inner hub + satin lacquer artwork + rainbow silver back)
        const placeholderTex = createPlaceholderTexture(index, upperTitle, yearStr);
        disposableTextures.push(placeholderTex);
        const discFaceMat = new THREE.MeshPhysicalMaterial({
            map: placeholderTex,
            metalness: 1.0,
            metalnessMap: cdFrontMetalMap,
            roughness: 1.0,
            roughnessMap: cdFrontRoughMap,
            clearcoat: 0.14,
            clearcoatRoughness: 0.22,
            iridescence: 0.0,
            transparent: false,
            depthWrite: true,
            envMapIntensity: 0.42
        });
        const cdDiscMesh = new THREE.Mesh(cdDiscGeo, [discFaceMat, discSilverMat]);
        cdDiscMesh.position.set(discCenterX, 0, 0.002);
        root.add(cdDiscMesh);

        // 2. Colorless crystal back window
        const backPlateMesh = new THREE.Mesh(backPlateGeo, crystalFlatFaceMat);
        backPlateMesh.position.set(innerCenterX, 0, -0.046);
        backPlateMesh.renderOrder = 1;
        root.add(backPlateMesh);

        // 3. Moulded clear inner tray + well lip + finger cutouts + corner ribs + rosette hub + clips + hinge pins
        const trayMesh = new THREE.Mesh(mergedTrayGeo, crystalMouldedTrayMat);
        trayMesh.renderOrder = 2;
        root.add(trayMesh);

        // 4. Frosted clear spine wall (zero ridges)
        const spineMesh = new THREE.Mesh(spineGeo, frostedSpineMat);
        spineMesh.position.set(-CASE_W * 0.5 + SPINE_W * 0.5, 0, 0);
        spineMesh.renderOrder = 2;
        root.add(spineMesh);

        // 5. Enclosed front & back outer perimeter sidewalls (eliminates air gaps & gives double-edge glass refraction)
        const perimeterRimMesh = new THREE.Mesh(mergedRimGeo, crystalPerimeterWallMat);
        perimeterRimMesh.renderOrder = 3;
        root.add(perimeterRimMesh);

        // 6. Crystal clear beveled front window lid
        const frontLidMesh = new THREE.Mesh(frontLidGeo, crystalFlatFaceMat);
        frontLidMesh.position.set(innerCenterX, 0, 0.045);
        frontLidMesh.renderOrder = 4;
        root.add(frontLidMesh);

        // 7. Tactile matte Simbion Blue paper label sticker (upper-right corner of front lid)
        const stickerTex = createPaperLabelTexture(upperTitle, upperArtist, maxAnisotropy);
        disposableTextures.push(stickerTex);
        const stickerMat = new THREE.MeshStandardMaterial({
            map: stickerTex,
            roughness: 0.90,
            metalness: 0.0,
            envMapIntensity: 0.20,
            transparent: false,
            depthWrite: true,
            polygonOffset: true,
            polygonOffsetFactor: -2,
            polygonOffsetUnits: -2
        });
        const stickerGroup = new THREE.Group();
        stickerGroup.position.set(0.422, 0.486, 0.0565);
        stickerGroup.rotation.z = -0.022;
        const stickerBacking = new THREE.Mesh(paperBackingGeo, paperBackingMat);
        stickerBacking.position.z = -0.0020;
        stickerBacking.renderOrder = 5;
        stickerGroup.add(stickerBacking);
        const stickerFace = new THREE.Mesh(paperStickerGeo, stickerMat);
        stickerFace.position.z = 0.0006;
        stickerFace.renderOrder = 6;
        stickerGroup.add(stickerFace);
        root.add(stickerGroup);

        // Proxy hit box on layer 1
        const hitMesh = new THREE.Mesh(hitGeo, hitMat);
        hitMesh.layers.set(1);
        hitMesh.userData = { caseIndex: index };
        root.add(hitMesh);
        hitMeshes.push(hitMesh);

        waveGroup.add(root);

        const caseRecord = {
            index,
            item,
            title: upperTitle,
            artist: upperArtist,
            year: yearStr,
            videoId: item.videoId,
            group: root,
            hitMesh,
            discFaceMat,
            stickerMat,
            posX: index * SPACING,
            posY: -0.14,
            posZ: 0,
            hoverLift: 0,
            rotX: 0,
            rotY: 0,
            rotZ: 0,
            scale: 1
        };
        cases.push(caseRecord);

        loadCoverTexture(item.videoId, maxAnisotropy, (loadedTex) => {
            if (isDisposed) {
                loadedTex.dispose();
                return;
            }
            disposableTextures.push(loadedTex);
            discFaceMat.map = loadedTex;
            discFaceMat.needsUpdate = true;
            requestWake();
        });
    });

    let isDisposed = false;
    let isInViewport = true;
    let targetProgress = 0;
    let currentWavePos = -wavePad;
    let hoveredIndex = -1;
    let activeFocusKey = '';

    const pointerNdc = new THREE.Vector2(0, 0);
    const smoothPointer = new THREE.Vector2(0, 0);
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);

    const _camLookTarget = new THREE.Vector3(0, lookTargetY, 0);

    const getScrollIndexFromProgress = (progress) => {
        const totalSpan = Math.max(0, cases.length - 1) + wavePad * 2;
        return -wavePad + progress * totalSpan;
    };

    const smoothstep = (e0, e1, x) => {
        const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
        return t * t * (3 - 2 * t);
    };

    // 3-phase reference choreography: centered wave crest at d=0, liked spin-in from right -> calm 3/4 center plateau -> fluid yaw + tilt exit to left (always front/sideways, never facing back, 0% 3D overlap)
    const computeCardTarget = (idx, wavePos, elapsedSec, out) => {
        const d = idx - wavePos;
        const absD = Math.abs(d);

        const entryFactor = d > 0 ? smoothstep(0.32, 2.05, d) : 0;
        const exitFactor = d < 0 ? smoothstep(0.28, 1.85, -d) : 0;

        const x = d * SPACING + Math.sin(d * 0.40) * 0.05;
        const floatY = isSoftwareGl ? 0 : Math.sin(elapsedSec * 1.1 + idx * 0.72) * 0.020;
        const floatTilt = isSoftwareGl ? 0 : Math.cos(elapsedSec * 0.9 + idx * 0.85) * 0.012;

        // Symmetric cosine wave crest peaking dead-center at d = 0
        const y = Math.cos(d * 0.72) * 0.34 - 0.14 - Math.min(0.26, absD * 0.055) + floatY;
        const z = Math.cos(d * 0.42) * 0.68 - Math.min(2.4, absD * 0.12);

        const rotY = -0.58 - 1.02 * entryFactor - 0.36 * exitFactor;
        const rotX = -0.10 - 0.42 * entryFactor + 0.28 * exitFactor + Math.cos(d * 0.52) * 0.04 + floatTilt;
        const rotZ = 0.02 + 0.38 * entryFactor - 0.26 * exitFactor + Math.sin(d * 0.58) * 0.04 + floatTilt * 0.5;
        const sc = 0.91 + 0.09 * Math.exp(-(d * d) * 0.30);

        out.x = x;
        out.y = y;
        out.z = z;
        out.rotX = rotX;
        out.rotY = rotY;
        out.rotZ = rotZ;
        out.scale = sc;
    };

    const _scratchTarget = { x: 0, y: 0, z: 0, rotX: 0, rotY: 0, rotZ: 0, scale: 1 };
    cases.forEach((c) => {
        computeCardTarget(c.index, currentWavePos, 0, _scratchTarget);
        c.posX = _scratchTarget.x;
        c.posY = _scratchTarget.y;
        c.posZ = _scratchTarget.z;
        c.hoverLift = 0;
        c.rotX = _scratchTarget.rotX;
        c.rotY = _scratchTarget.rotY;
        c.rotZ = _scratchTarget.rotZ;
        c.scale = _scratchTarget.scale;
        c.group.position.set(c.posX, c.posY, c.posZ);
        c.group.rotation.set(c.rotX, c.rotY, c.rotZ);
        c.group.scale.setScalar(c.scale);
    });

    if (typeof onFocusChange === 'function') {
        onFocusChange(null, -1, cases.length, false);
    }

    const setHoveredCase = (nextIdx) => {
        if (hoveredIndex === nextIdx) return;
        hoveredIndex = nextIdx;
        mountEl.classList.toggle('is-cd-hovered', hoveredIndex >= 0);
        if (typeof onHoverChange === 'function') {
            onHoverChange(hoveredIndex >= 0 ? cases[hoveredIndex] : null);
        }
    };

    let pointerDownX = 0;
    let pointerDownY = 0;
    let pointerMoved = false;
    let cachedCanvasRect = renderer.domElement.getBoundingClientRect();

    const refreshCanvasRect = () => {
        if (isDisposed) return;
        cachedCanvasRect = renderer.domElement.getBoundingClientRect();
    };

    const updatePointerNdcFromEvent = (clientX, clientY) => {
        const rect = cachedCanvasRect;
        if (!rect || rect.width <= 0 || rect.height <= 0) return false;
        pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
        return true;
    };

    const performRaycastFromNdc = () => {
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(hitMeshes, false);
        return hits.length > 0 ? hits[0].object.userData.caseIndex : -1;
    };

    const onPointerEnter = (e) => {
        refreshCanvasRect();
        if (updatePointerNdcFromEvent(e.clientX, e.clientY)) {
            setHoveredCase(performRaycastFromNdc());
            requestWake();
        }
    };

    const onPointerMove = (e) => {
        if (!cachedCanvasRect || cachedCanvasRect.width <= 0) {
            refreshCanvasRect();
        }
        if (updatePointerNdcFromEvent(e.clientX, e.clientY)) {
            setHoveredCase(performRaycastFromNdc());
        }
        requestWake();
    };

    const onPointerLeave = () => {
        pointerNdc.set(0, 0);
        setHoveredCase(-1);
        requestWake();
    };

    const onPointerDown = (e) => {
        pointerDownX = e.clientX;
        pointerDownY = e.clientY;
        pointerMoved = false;
        refreshCanvasRect();
    };

    const onPointerUp = (e) => {
        const dist = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
        if (dist > 10 || pointerMoved) return;
        refreshCanvasRect();
        if (!updatePointerNdcFromEvent(e.clientX, e.clientY)) return;
        const hitIdx = performRaycastFromNdc();
        if (hitIdx >= 0 && cases[hitIdx] && typeof onSelectVideo === 'function') {
            onSelectVideo(cases[hitIdx].item, cases[hitIdx].index);
        }
    };

    const onTouchStart = (e) => {
        if (e.touches && e.touches.length === 1) {
            pointerDownX = e.touches[0].clientX;
            pointerDownY = e.touches[0].clientY;
            pointerMoved = false;
        }
    };

    const onTouchMove = (e) => {
        if (e.touches && e.touches.length === 1) {
            const dx = Math.abs(e.touches[0].clientX - pointerDownX);
            const dy = Math.abs(e.touches[0].clientY - pointerDownY);
            if (dx > 8 || dy > 8) pointerMoved = true;
        }
    };

    renderer.domElement.addEventListener('pointerenter', onPointerEnter, { passive: true });
    renderer.domElement.addEventListener('pointermove', onPointerMove, { passive: true });
    renderer.domElement.addEventListener('pointerleave', onPointerLeave, { passive: true });
    renderer.domElement.addEventListener('pointerdown', onPointerDown, { passive: true });
    renderer.domElement.addEventListener('pointerup', onPointerUp, { passive: true });
    renderer.domElement.addEventListener('touchstart', onTouchStart, { passive: true });
    renderer.domElement.addEventListener('touchmove', onTouchMove, { passive: true });

    const handleResize = () => {
        if (isDisposed) return;
        const { width, height } = getBounds();
        camera.aspect = width / height;
        baseCamZ = getBaseCamZ(width, height);
        wavePad = getLeadTailPad(width, height);
        camera.updateProjectionMatrix();
        renderer.setSize(width, height);
        renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
        refreshCanvasRect();
        renderer.render(scene, camera);
        requestWake();
    };

    let resizeObserver = null;
    if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(handleResize);
        resizeObserver.observe(mountEl);
    }
    window.addEventListener('resize', handleResize, { passive: true });

    let ioObserver = null;
    if (typeof IntersectionObserver !== 'undefined') {
        ioObserver = new IntersectionObserver((entries) => {
            const visible = entries.some((entry) => entry.isIntersecting);
            isInViewport = visible;
            if (visible) requestWake();
        }, { rootMargin: '250px 0px' });
        ioObserver.observe(sectionEl);
    }

    let frameId = 0;
    let isLoopActive = false;
    const startTime = performance.now();
    let lastTime = startTime;
    let idleFrames = 0;

    function afterDraw(cb) {
        const gl = renderer.getContext();
        const sync = gl && gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
        if (!sync) {
            frameId = window.setTimeout(cb, 80);
            return;
        }
        gl.flush();
        const poll = () => {
            if (isDisposed) return;
            const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
            if (state === gl.UNSIGNALED) {
                frameId = window.setTimeout(poll, 5);
            } else {
                gl.deleteSync(sync);
                frameId = window.setTimeout(cb, 80);
            }
        };
        frameId = window.setTimeout(poll, 5);
    }

    function stepFrame(now) {
        if (isDisposed) return;
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
        const elapsedSec = (now - startTime) * 0.001;
        lastTime = now;

        const targetWavePos = getScrollIndexFromProgress(targetProgress);
        currentWavePos = THREE.MathUtils.damp(currentWavePos, targetWavePos, isTouch ? 11 : 8.5, dt);

        smoothPointer.x = THREE.MathUtils.damp(smoothPointer.x, pointerNdc.x, 6.5, dt);
        smoothPointer.y = THREE.MathUtils.damp(smoothPointer.y, pointerNdc.y, 6.5, dt);

        const camX = smoothPointer.x * 0.34;
        const camY = baseCamY + smoothPointer.y * 0.14;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, camX, 6, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, camY, 6, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, baseCamZ, 6, dt);
        _camLookTarget.set(smoothPointer.x * 0.1, lookTargetY, 0);
        camera.lookAt(_camLookTarget);

        let nearestIdx = 0;
        let nearestDist = Infinity;
        let maxMotion = Math.abs(targetWavePos - currentWavePos);

        for (let i = 0; i < cases.length; i++) {
            const c = cases[i];
            const isHovered = i === hoveredIndex;
            computeCardTarget(i, currentWavePos, elapsedSec, _scratchTarget);

            const distToCenter = Math.abs(i - currentWavePos);
            if (distToCenter < nearestDist) {
                nearestDist = distToCenter;
                nearestIdx = i;
            }

            const dampSpeed = 9;
            c.posX = THREE.MathUtils.damp(c.posX, _scratchTarget.x, dampSpeed, dt);
            c.posY = THREE.MathUtils.damp(c.posY, _scratchTarget.y, dampSpeed, dt);
            c.posZ = THREE.MathUtils.damp(c.posZ, _scratchTarget.z, dampSpeed, dt);
            c.rotX = THREE.MathUtils.damp(c.rotX, _scratchTarget.rotX, dampSpeed, dt);
            c.rotY = THREE.MathUtils.damp(c.rotY, _scratchTarget.rotY, dampSpeed, dt);
            c.rotZ = THREE.MathUtils.damp(c.rotZ, _scratchTarget.rotZ, dampSpeed, dt);
            c.scale = THREE.MathUtils.damp(c.scale, _scratchTarget.scale, dampSpeed, dt);

            // Smooth eased hover lift without 1-frame snap, paired with 0ms raycast detection
            const prevHoverLift = c.hoverLift;
            const targetHoverLift = isHovered ? 0.30 : 0;
            c.hoverLift = THREE.MathUtils.damp(c.hoverLift, targetHoverLift, isHovered ? 14 : 9.5, dt);
            if (!isHovered && c.hoverLift < 0.0005) c.hoverLift = 0;

            c.group.position.set(c.posX, c.posY + c.hoverLift, c.posZ);
            c.group.rotation.set(c.rotX, c.rotY, c.rotZ);
            c.group.scale.setScalar(c.scale);

            c.hitMesh.position.y = -c.hoverLift;

            maxMotion = Math.max(
                maxMotion,
                Math.abs(c.hoverLift - prevHoverLift),
                Math.abs(c.posY - _scratchTarget.y),
                Math.abs(c.posZ - _scratchTarget.z),
                Math.abs(c.rotY - _scratchTarget.rotY)
            );
        }

        const hasVisibleFocus = hoveredIndex >= 0 || nearestDist < 2.6;
        const displayIdx = hoveredIndex >= 0 ? hoveredIndex : nearestIdx;
        const nextFocusKey = `${hasVisibleFocus}:${displayIdx}`;
        if (nextFocusKey !== activeFocusKey) {
            activeFocusKey = nextFocusKey;
            if (typeof onFocusChange === 'function') {
                onFocusChange(hasVisibleFocus ? cases[displayIdx] : null, displayIdx, cases.length, hasVisibleFocus);
            }
        }

        renderer.render(scene, camera);

        if (isSoftwareGl) {
            if (maxMotion < 0.0012 && Math.abs(smoothPointer.x - pointerNdc.x) < 0.002) {
                idleFrames++;
            } else {
                idleFrames = 0;
            }
            if (!isInViewport || idleFrames > 22) {
                isLoopActive = false;
                return;
            }
            afterDraw(() => stepFrame(performance.now()));
        } else {
            if (!isInViewport) {
                isLoopActive = false;
                return;
            }
            frameId = requestAnimationFrame(stepFrame);
        }
    }

    function requestWake() {
        if (isDisposed || !isInViewport) return;
        idleFrames = 0;
        if (!isLoopActive) {
            isLoopActive = true;
            lastTime = performance.now();
            frameId = requestAnimationFrame(stepFrame);
        }
    }

    if (!isSoftwareGl && renderer.compile) {
        renderer.compile(scene, camera);
    }
    renderer.render(scene, camera);
    requestWake();

    return {
        setProgress(progress) {
            const clamped = Math.max(0, Math.min(1, Number(progress) || 0));
            targetProgress = clamped;
            requestWake();
        },
        getInitialCdProgress() {
            const totalSpan = Math.max(0, cases.length - 1) + wavePad * 2;
            return totalSpan > 0 ? Math.min(0.28, (wavePad + 0.45) / totalSpan) : 0.17;
        },
        refresh: handleResize,
        dispose() {
            isDisposed = true;
            mountEl.classList.remove('is-cd-hovered');
            cancelAnimationFrame(frameId);
            clearTimeout(frameId);
            renderer.domElement.removeEventListener('pointerenter', onPointerEnter);
            renderer.domElement.removeEventListener('pointermove', onPointerMove);
            renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
            renderer.domElement.removeEventListener('pointerdown', onPointerDown);
            renderer.domElement.removeEventListener('pointerup', onPointerUp);
            renderer.domElement.removeEventListener('touchstart', onTouchStart);
            renderer.domElement.removeEventListener('touchmove', onTouchMove);
            window.removeEventListener('resize', handleResize);
            if (resizeObserver) resizeObserver.disconnect();
            if (ioObserver) ioObserver.disconnect();

            [
                backPlateGeo, backRimGeo, spineGeo, frontLidGeo, frontRimGeo,
                mouldedTrayGeo, trayWellRingGeo, rosetteHubGeo, hubCollarGeo,
                clipGeo, hingePinGeo, cornerRibGeo, cdDiscGeo, hitGeo,
                mergedTrayGeo, mergedRimGeo, paperStickerGeo, paperBackingGeo
            ].forEach((g) => g.dispose());
            [
                crystalFlatFaceMat, crystalPerimeterWallMat, crystalMouldedTrayMat,
                frostedSpineMat, discSilverMat, paperBackingMat, hitMat
            ].forEach((m) => m.dispose());
            [cdFrontMetalMap, cdFrontRoughMap, cdBackRoughMap, cdBackBumpMap].forEach((t) => t.dispose());
            cases.forEach((c) => {
                c.discFaceMat.dispose();
                c.stickerMat.dispose();
            });
            disposableTextures.forEach((t) => t.dispose());
            envRT.dispose();
            renderer.dispose();
        }
    };
}
