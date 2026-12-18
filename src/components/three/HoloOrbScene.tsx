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

const HOLO_VERT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec2 vUv;
  uniform float uTime;
  uniform float uActive;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float pulse = sin(pos.y * 5.0 + uTime * (2.2 + uActive * 2.8)) * 0.018 * (0.6 + uActive * 0.8);
    pos += normal * pulse;
    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vViewPos = mvPos.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const HOLO_FRAG = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec2 vUv;
  uniform float uTime;
  uniform float uActive;
  uniform vec3 uColorA;
  uniform vec3 uColorB;

  void main() {
    vec3 viewDir = normalize(-vViewPos);
    float fresnel = pow(1.0 - abs(dot(viewDir, vNormal)), 2.4);
    float scan = 0.5 + 0.5 * sin(vUv.y * 42.0 - uTime * (3.5 + uActive * 3.5));
    float band = smoothstep(0.65, 1.0, scan) * 0.35;
    vec3 col = mix(uColorA, uColorB, fresnel + 0.25 * sin(uTime * 1.4));
    float alpha = clamp(fresnel * 0.92 + band * 0.45 + 0.08 + uActive * 0.14, 0.0, 0.92);
    gl_FragColor = vec4(col * (1.15 + uActive * 0.35), alpha);
  }
`;

export default function HoloOrbScene({
  active = false,
  className,
}: {
  active?: boolean;
  className?: string;
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(active);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || !isWebGLAvailable()) return;

    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isSoftwareGl = detectSoftwareGl();

    const renderer = createStudioRenderer(container, isSoftwareGl);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    const scene = new THREE.Scene();
    const envTex = setupStudioEnvironment(renderer, scene);

    const camera = new THREE.PerspectiveCamera(
      38,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      40,
    );
    camera.position.set(0, 0, 4.15);

    const hemi = new THREE.HemisphereLight(0x38bdf8, 0x3b0764, 1.2);
    scene.add(hemi);
    const keyLight = new THREE.PointLight(0x22d3ee, 3.2, 12);
    keyLight.position.set(2.5, 2.5, 3);
    scene.add(keyLight);
    const rimLight = new THREE.PointLight(0xd946ef, 2.5, 12);
    rimLight.position.set(-2.5, -1.8, -2);
    scene.add(rimLight);

    const orbRoot = new THREE.Group();
    scene.add(orbRoot);

    // 1. Inner Cyan Energy Core Sphere
    const coreGeo = new THREE.SphereGeometry(0.42, 32, 32);
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
    });
    const core = new THREE.Mesh(coreGeo, coreMat);
    orbRoot.add(core);

    // 2. Rotating Geometric Neural Lattice
    const latticeGeo = new THREE.IcosahedronGeometry(0.68, 1);
    const latticeMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.9,
      wireframe: true,
      transparent: true,
      opacity: 0.82,
    });
    const lattice = new THREE.Mesh(latticeGeo, latticeMat);
    orbRoot.add(lattice);

    // 3. Outer Fresnel Holographic Shader Shell
    const shellGeo = new THREE.SphereGeometry(0.96, 40, 40);
    const shellMat = new THREE.ShaderMaterial({
      vertexShader: HOLO_VERT,
      fragmentShader: HOLO_FRAG,
      uniforms: {
        uTime: {value: 0},
        uActive: {value: 0},
        uColorA: {value: new THREE.Color(0x22d3ee)},
        uColorB: {value: new THREE.Color(0x8b5cf6)},
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const shell = new THREE.Mesh(shellGeo, shellMat);
    shell.renderOrder = 2;
    orbRoot.add(shell);

    // 4. Three Tilted Gyroscope Interaction Rings
    const ringConfigs = [
      {radius: 1.24, tube: 0.022, color: 0x22d3ee, rx: 1.12, ry: 0.2},
      {radius: 1.38, tube: 0.017, color: 0x8b5cf6, rx: -0.82, ry: 0.72},
      {radius: 1.5, tube: 0.013, color: 0xe879f9, rx: 0.48, ry: -1.05},
    ];
    const rings: THREE.Mesh[] = [];
    ringConfigs.forEach((cfg) => {
      const geo = new THREE.TorusGeometry(cfg.radius, cfg.tube, 10, 80);
      const mat = new THREE.MeshBasicMaterial({
        color: cfg.color,
        transparent: true,
        opacity: 0.8,
      });
      const r = new THREE.Mesh(geo, mat);
      r.rotation.set(cfg.rx, cfg.ry, 0);
      rings.push(r);
      orbRoot.add(r);
    });

    // 5. Orbiting Data Particles (InstancedMesh)
    const count = 28;
    const dotGeo = new THREE.SphereGeometry(0.032, 8, 8);
    const dotMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
    });
    const dots = new THREE.InstancedMesh(dotGeo, dotMat, count);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const theta = (i / count) * Math.PI * 2;
      const phi = Math.acos(1 - 2 * ((i * 0.6180339) % 1));
      const rad = 1.15 + (i % 4) * 0.14;
      dummy.position.set(
        rad * Math.sin(phi) * Math.cos(theta),
        rad * Math.cos(phi),
        rad * Math.sin(phi) * Math.sin(theta),
      );
      dummy.scale.setScalar(0.65 + (i % 3) * 0.35);
      dummy.updateMatrix();
      dots.setMatrixAt(i, dummy.matrix);
      color.setHex(i % 2 === 0 ? 0x22d3ee : i % 3 === 0 ? 0xe879f9 : 0x8b5cf6);
      dots.setColorAt(i, color);
    }
    dots.instanceMatrix.needsUpdate = true;
    if (dots.instanceColor) dots.instanceColor.needsUpdate = true;
    dots.frustumCulled = false;
    orbRoot.add(dots);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let disposed = false;
    let frameId = 0;
    let isVisible = true;
    let smoothActive = activeRef.current ? 1 : 0;
    const io = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry?.isIntersecting ?? true;
      },
      {threshold: 0.05},
    );
    io.observe(container);

    const clock = new THREE.Clock();

    const drawFrame = (dt: number, elapsed: number) => {
      smoothActive = THREE.MathUtils.damp(smoothActive, activeRef.current ? 1 : 0, 4.5, dt);
      const speed = 1 + smoothActive * 2.1;

      shellMat.uniforms.uTime.value = elapsed;
      shellMat.uniforms.uActive.value = smoothActive;

      const breathe = 1 + Math.sin(elapsed * 2.2 * speed) * (0.04 + smoothActive * 0.05);
      core.scale.setScalar(breathe);

      lattice.rotation.y = elapsed * 0.45 * speed;
      lattice.rotation.x = elapsed * 0.25 * speed;

      rings[0].rotation.z = elapsed * 0.65 * speed;
      rings[1].rotation.z = -elapsed * 0.52 * speed;
      rings[2].rotation.x = 0.48 + elapsed * 0.35 * speed;

      dots.rotation.y = -elapsed * 0.38 * speed;
      dots.rotation.x = Math.sin(elapsed * 0.4) * 0.18;

      orbRoot.position.y = Math.sin(elapsed * 1.5) * 0.06;

      renderer.render(scene, camera);
    };

    drawFrame(0.016, 0);

    const tick = () => {
      if (disposed || prefersReduced) return;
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
