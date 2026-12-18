import React, {useEffect, useRef} from 'react';
import * as THREE from 'three';
import {
  createStudioRenderer,
  detectSoftwareGl,
  disposeSceneResources,
  isWebGLAvailable,
  scheduleAfterDraw,
  setupStudioEnvironment,
} from './sceneUtils';

/**
 * Generates a procedural futuristic code/dashboard CanvasTexture for the 3D laptop screen.
 * Zero external assets or network requests.
 */
function createLaptopScreenTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Deep navy background gradient
    const bg = ctx.createLinearGradient(0, 0, 512, 320);
    bg.addColorStop(0, '#071124');
    bg.addColorStop(0.55, '#0b1c3d');
    bg.addColorStop(1, '#132859');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 320);

    // Subtle HUD grid
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x < 512; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 320);
      ctx.stroke();
    }
    for (let y = 0; y < 320; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    // Window bar
    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    ctx.fillRect(0, 0, 512, 28);
    ['#f43f5e', '#fbbf24', '#34d399'].forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(18 + i * 16, 14, 4.5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('90-DAY COMMAND CENTER // v3.0', 78, 18);

    // Left panel: glowing syntax lines
    const lines = [
      {w: 160, c: '#22d3ee'},
      {w: 210, c: '#818cf8'},
      {w: 130, c: '#38bdf8'},
      {w: 230, c: '#a78bfa'},
      {w: 175, c: '#34d399'},
      {w: 195, c: '#22d3ee'},
      {w: 110, c: '#e879f9'},
    ];
    lines.forEach((l, i) => {
      ctx.fillStyle = l.c;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(28 + (i % 2 === 1 ? 18 : 0), 54 + i * 22, l.w, 8);
    });
    ctx.globalAlpha = 1;

    // Bottom bar chart
    const bars = [48, 72, 58, 92, 84, 114, 102, 132];
    bars.forEach((h, i) => {
      const grad = ctx.createLinearGradient(0, 290 - h, 0, 290);
      grad.addColorStop(0, '#22d3ee');
      grad.addColorStop(1, '#2563eb');
      ctx.fillStyle = grad;
      ctx.fillRect(28 + i * 32, 292 - h, 20, h);
    });

    // Right panel: mini holographic progress ring
    const cx = 408;
    const cy = 148;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(cx, cy, 56, 0, Math.PI * 2);
    ctx.stroke();

    const rGrad = ctx.createLinearGradient(cx - 56, cy - 56, cx + 56, cy + 56);
    rGrad.addColorStop(0, '#22d3ee');
    rGrad.addColorStop(0.5, '#0ea5e9');
    rGrad.addColorStop(1, '#a855f7');
    ctx.strokeStyle = rGrad;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, 56, -Math.PI / 2, Math.PI * 1.15);
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('90D', cx, cy + 10);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('ACTIVE', cx, cy + 92);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

/**
 * Composite multi-part 3D Laptop (base, beveled deck, keyboard, trackpad, hinge, lid, glowing bezel, screen).
 */
function buildLaptopGroup(maxAnisotropy: number): THREE.Group {
  const group = new THREE.Group();

  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.85,
    roughness: 0.22,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.9,
    metalness: 0.4,
    roughness: 0.35,
  });
  const keyMat = new THREE.MeshStandardMaterial({
    color: 0x0b1220,
    metalness: 0.2,
    roughness: 0.65,
  });

  // Base deck
  const baseGeo = new THREE.BoxGeometry(2.0, 0.09, 1.35);
  const base = new THREE.Mesh(baseGeo, chassisMat);
  base.position.y = 0;
  group.add(base);

  // Glowing front chamfer trim
  const trimGeo = new THREE.BoxGeometry(1.98, 0.022, 0.022);
  const frontTrim = new THREE.Mesh(trimGeo, trimMat);
  frontTrim.position.set(0, 0.01, 0.68);
  group.add(frontTrim);

  // Trackpad
  const padGeo = new THREE.BoxGeometry(0.62, 0.012, 0.38);
  const padMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.55,
    roughness: 0.3,
  });
  const pad = new THREE.Mesh(padGeo, padMat);
  pad.position.set(0, 0.05, 0.4);
  group.add(pad);

  // Keyboard tray
  const kbTrayGeo = new THREE.BoxGeometry(1.66, 0.015, 0.66);
  const kbTray = new THREE.Mesh(kbTrayGeo, keyMat);
  kbTray.position.set(0, 0.048, -0.14);
  group.add(kbTray);

  // Glowing keyboard backlight rows (instanced for minimal draw calls)
  const keyRowGeo = new THREE.BoxGeometry(0.11, 0.022, 0.1);
  const keyCapMat = new THREE.MeshStandardMaterial({
    color: 0x172554,
    emissive: 0x0284c7,
    emissiveIntensity: 0.35,
    metalness: 0.3,
    roughness: 0.55,
  });
  const cols = 10;
  const rows = 4;
  const keys = new THREE.InstancedMesh(keyRowGeo, keyCapMat, cols * rows);
  const dummy = new THREE.Object3D();
  let idx = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      dummy.position.set(-0.68 + c * 0.15, 0.06, -0.36 + r * 0.145);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      keys.setMatrixAt(idx++, dummy.matrix);
    }
  }
  keys.instanceMatrix.needsUpdate = true;
  keys.computeBoundingSphere();
  group.add(keys);

  // Hinge cylinder
  const hingeGeo = new THREE.CylinderGeometry(0.048, 0.048, 1.56, 16);
  hingeGeo.rotateZ(Math.PI / 2);
  const hinge = new THREE.Mesh(hingeGeo, chassisMat);
  hinge.position.set(0, 0.04, -0.66);
  group.add(hinge);

  // Screen lid pivot
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.04, -0.66);
  lidPivot.rotation.x = -0.26; // Open ~105 degrees

  const lidGeo = new THREE.BoxGeometry(2.0, 1.28, 0.07);
  const lid = new THREE.Mesh(lidGeo, chassisMat);
  lid.position.set(0, 0.64, -0.02);
  lidPivot.add(lid);

  // Outer cyan rim frame on lid
  const rimGeo = new THREE.BoxGeometry(2.04, 1.32, 0.018);
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x22d3ee,
    emissiveIntensity: 0.7,
    metalness: 0.6,
    roughness: 0.2,
  });
  const rim = new THREE.Mesh(rimGeo, rimMat);
  rim.position.set(0, 0.64, 0.012);
  lidPivot.add(rim);

  // Glowing Procedural CanvasTexture Screen
  const screenTex = createLaptopScreenTexture(maxAnisotropy);
  const screenGeo = new THREE.PlaneGeometry(1.86, 1.15);
  const screenMat = new THREE.MeshBasicMaterial({
    map: screenTex,
  });
  const screen = new THREE.Mesh(screenGeo, screenMat);
  screen.position.set(0, 0.64, 0.028);
  lidPivot.add(screen);

  group.add(lidPivot);
  return group;
}

/**
 * Composite multi-part 3D Graduation Cap (mortarboard diamond, skullcap, gold button, cord & tassel).
 */
function buildGraduationCapGroup(): THREE.Group {
  const cap = new THREE.Group();

  const fabricMat = new THREE.MeshStandardMaterial({
    color: 0x172554,
    metalness: 0.28,
    roughness: 0.68,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.45,
    metalness: 0.65,
    roughness: 0.28,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.3,
    metalness: 0.88,
    roughness: 0.2,
  });

  // Skullcap base
  const skullGeo = new THREE.CylinderGeometry(0.38, 0.42, 0.28, 24);
  const skull = new THREE.Mesh(skullGeo, fabricMat);
  skull.position.y = -0.14;
  cap.add(skull);

  // Skullcap neon band
  const bandGeo = new THREE.TorusGeometry(0.415, 0.018, 8, 32);
  bandGeo.rotateX(Math.PI / 2);
  const band = new THREE.Mesh(bandGeo, trimMat);
  band.position.y = -0.25;
  cap.add(band);

  // Diamond mortarboard top
  const boardGeo = new THREE.BoxGeometry(0.95, 0.045, 0.95);
  const board = new THREE.Mesh(boardGeo, fabricMat);
  board.rotation.y = Math.PI / 4;
  board.position.y = 0.02;
  cap.add(board);

  // Edge trim ring around diamond board
  const edgeGeo = new THREE.BoxGeometry(0.98, 0.018, 0.98);
  const edge = new THREE.Mesh(edgeGeo, trimMat);
  edge.rotation.y = Math.PI / 4;
  edge.position.y = 0.02;
  cap.add(edge);

  // Center gold button
  const btnGeo = new THREE.CylinderGeometry(0.055, 0.065, 0.04, 16);
  const btn = new THREE.Mesh(btnGeo, goldMat);
  btn.position.y = 0.06;
  cap.add(btn);

  // Curved tassel cord using TubeGeometry
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.06, 0),
    new THREE.Vector3(0.32, 0.05, 0.12),
    new THREE.Vector3(0.56, 0.01, 0.22),
    new THREE.Vector3(0.6, -0.24, 0.24),
  ]);
  const cordGeo = new THREE.TubeGeometry(curve, 16, 0.014, 8, false);
  const cord = new THREE.Mesh(cordGeo, goldMat);
  cap.add(cord);

  // Hanging tassel cone
  const tasselGeo = new THREE.ConeGeometry(0.065, 0.22, 12);
  const tassel = new THREE.Mesh(tasselGeo, goldMat);
  tassel.position.set(0.6, -0.34, 0.24);
  cap.add(tassel);

  return cap;
}

const _dummy = new THREE.Object3D();

export default function HeroCommandScene({className}: {className?: string}) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || !isWebGLAvailable()) return;

    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isSoftwareGl = detectSoftwareGl();
    const isMobile = window.innerWidth < 768;

    const renderer = createStudioRenderer(container, isSoftwareGl);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    const scene = new THREE.Scene();
    const envTex = setupStudioEnvironment(renderer, scene);

    const camera = new THREE.PerspectiveCamera(
      36,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      60,
    );
    camera.position.set(0.2, 0.85, 6.2);

    // 3-Point Warm/Cool Studio Lighting Rig
    const hemi = new THREE.HemisphereLight(0x7dd3fc, 0x1e1b4b, 1.1);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xe0f2fe, 2.1);
    keyLight.position.set(4, 5, 5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xa855f7, 1.8);
    rimLight.position.set(-4.5, 2.5, -3);
    scene.add(rimLight);

    const magentaPoint = new THREE.PointLight(0xd946ef, 1.8, 12);
    magentaPoint.position.set(2.4, -1.2, 2.0);
    scene.add(magentaPoint);

    const root = new THREE.Group();
    root.position.set(0.15, -0.22, 0);
    scene.add(root);

    // 1. Floating Composite 3D Laptop
    const laptop = buildLaptopGroup(renderer.capabilities.getMaxAnisotropy());
    laptop.position.set(-0.18, -0.18, 0.15);
    laptop.rotation.set(0.14, -0.34, 0.03);
    root.add(laptop);

    // 2. Floating Composite 3D Graduation Cap
    const gradCap = buildGraduationCapGroup();
    gradCap.position.set(1.42, 0.96, 0.55);
    gradCap.rotation.set(0.24, -0.45, -0.2);
    gradCap.scale.setScalar(0.86);
    root.add(gradCap);

    // 3. Dual Animated Neon Energy Rings
    const ring1Geo = new THREE.TorusGeometry(2.15, 0.022, 12, 96);
    const ring1Mat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.72,
    });
    const ring1 = new THREE.Mesh(ring1Geo, ring1Mat);
    ring1.rotation.set(1.18, 0.18, 0.1);
    root.add(ring1);

    const ring2Geo = new THREE.TorusGeometry(2.58, 0.016, 12, 96);
    const ring2Mat = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0.58,
    });
    const ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
    ring2.rotation.set(-0.92, 0.55, 0.25);
    root.add(ring2);

    // 4. Floating Holographic Learning Gems/Nodes
    const iconGroup = new THREE.Group();
    const gemConfigs = [
      {pos: [-1.72, 0.92, 0.4], color: 0x22d3ee, size: 0.22, kind: 'oct'},
      {pos: [-1.45, -0.78, 0.7], color: 0x8b5cf6, size: 0.18, kind: 'ico'},
      {pos: [1.65, -0.68, 0.65], color: 0xe879f9, size: 0.17, kind: 'tor'},
      {pos: [0.45, 1.48, -0.45], color: 0x38bdf8, size: 0.15, kind: 'oct'},
    ];
    const floatingIcons: THREE.Mesh[] = [];
    gemConfigs.forEach((cfg) => {
      const geo =
        cfg.kind === 'oct'
          ? new THREE.OctahedronGeometry(cfg.size, 0)
          : cfg.kind === 'tor'
            ? new THREE.TorusGeometry(cfg.size * 0.85, cfg.size * 0.28, 10, 24)
            : new THREE.IcosahedronGeometry(cfg.size, 0);
      const mat = new THREE.MeshStandardMaterial({
        color: cfg.color,
        emissive: cfg.color,
        emissiveIntensity: 0.65,
        metalness: 0.7,
        roughness: 0.18,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
      mesh.userData = {baseY: cfg.pos[1]};
      floatingIcons.push(mesh);
      iconGroup.add(mesh);
    });
    root.add(iconGroup);

    // 5. Instanced Holographic Particle Field (reduced count on mobile)
    const particleCount = isMobile ? 42 : 95;
    const pGeo = new THREE.SphereGeometry(0.028, 6, 6);
    const pMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.75,
    });
    const particles = new THREE.InstancedMesh(pGeo, pMat, particleCount);
    const pData: {x: number; y: number; z: number; s: number; phase: number}[] = [];
    const pColor = new THREE.Color();
    const palette = [0x22d3ee, 0x38bdf8, 0x8b5cf6, 0xe879f9];
    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 2 + (i * 0.73);
      const radius = 1.6 + ((i * 37) % 100) / 38;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius * 0.75;
      const y = (((i * 53) % 100) / 100 - 0.5) * 3.1;
      const s = 0.55 + ((i * 19) % 10) * 0.1;
      pData.push({x, y, z, s, phase: i * 0.41});
      _dummy.position.set(x, y, z);
      _dummy.scale.setScalar(s);
      _dummy.updateMatrix();
      particles.setMatrixAt(i, _dummy.matrix);
      pColor.setHex(palette[i % palette.length]);
      particles.setColorAt(i, pColor);
    }
    particles.instanceMatrix.needsUpdate = true;
    if (particles.instanceColor) particles.instanceColor.needsUpdate = true;
    particles.frustumCulled = false;
    root.add(particles);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Mouse parallax target
    let targetX = 0;
    let targetY = 0;
    const onPointerMove = (e: PointerEvent) => {
      if (isMobile) return;
      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
      targetX = THREE.MathUtils.clamp(nx, -1.2, 1.2);
      targetY = THREE.MathUtils.clamp(ny, -1.2, 1.2);
    };
    window.addEventListener('pointermove', onPointerMove, {passive: true});

    const onResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    let disposed = false;
    let frameId = 0;
    let isVisible = true;
    const io = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry?.isIntersecting ?? true;
      },
      {threshold: 0.05},
    );
    io.observe(container);

    const clock = new THREE.Clock();

    const drawFrame = (dt: number, elapsed: number) => {
      // Smooth damped mouse parallax across depth layers
      root.rotation.y = THREE.MathUtils.damp(root.rotation.y, targetX * 0.28, 3.2, dt);
      root.rotation.x = THREE.MathUtils.damp(root.rotation.x, targetY * 0.14, 3.2, dt);

      laptop.position.y = -0.18 + Math.sin(elapsed * 1.15) * 0.08;
      laptop.rotation.z = 0.03 + Math.sin(elapsed * 0.85) * 0.02;

      gradCap.position.y = 0.96 + Math.cos(elapsed * 1.35) * 0.11;
      gradCap.rotation.y = -0.45 + Math.sin(elapsed * 0.6) * 0.22;

      ring1.rotation.z = 0.1 + elapsed * 0.24;
      ring2.rotation.z = 0.25 - elapsed * 0.18;

      floatingIcons.forEach((mesh, idx) => {
        mesh.position.y = (mesh.userData.baseY as number) + Math.sin(elapsed * 1.4 + idx * 1.6) * 0.1;
        mesh.rotation.x = elapsed * (0.45 + idx * 0.12);
        mesh.rotation.y = elapsed * (0.65 - idx * 0.08);
      });

      particles.rotation.y = elapsed * 0.06;

      renderer.render(scene, camera);
    };

    // Always render initial frame cleanly
    drawFrame(0.016, 0);

    const tick = () => {
      if (disposed) return;
      if (prefersReduced) return;
      if (isVisible && !document.hidden) {
        const dt = Math.min(clock.getDelta(), 0.05);
        drawFrame(dt, clock.getElapsedTime());
      }
      if (isSoftwareGl) {
        scheduleAfterDraw(renderer, tick, (id) => {
          frameId = id;
        });
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (!prefersReduced) {
      if (isSoftwareGl) {
        scheduleAfterDraw(renderer, tick, (id) => {
          frameId = id;
        });
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      resizeObserver.disconnect();
      io.disconnect();
      disposeSceneResources(scene, renderer, envTex);
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={mountRef} className={className} aria-hidden="true" />;
}
