import { useEffect, useRef, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CHAPTERS, type ZoneHighlightKey } from '../data/chapters';

export type InspectViewMode = 'solid' | 'xray' | 'wireframe';

interface PrismSceneProps {
  mode: 'scroll' | 'inspect';
  targetProgressRef?: MutableRefObject<number>;
  registerWakeup?: (wake: () => void) => () => void;
  onActiveChapterChange?: (index: number) => void;
  onRenderedProgress?: (progress: number) => void;
  viewMode?: InspectViewMode;
  presetIndex?: number;
}

function smoothstep(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped * clamped * (3 - 2 * clamped);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function zoneStrength(
  zoneA: ZoneHighlightKey,
  zoneB: ZoneHighlightKey,
  t: number,
  target: ZoneHighlightKey
): number {
  const a = zoneA === target ? 1 : 0;
  const b = zoneB === target ? 1 : 0;
  return lerp(a, b, t);
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 64, 18, 128, 64, 122);
    grad.addColorStop(0, 'rgba(11, 19, 30, 0.28)');
    grad.addColorStop(0.55, 'rgba(11, 19, 30, 0.1)');
    grad.addColorStop(1, 'rgba(11, 19, 30, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function PrismScene({
  mode,
  targetProgressRef,
  registerWakeup,
  onActiveChapterChange,
  onRenderedProgress,
  viewMode = 'solid',
  presetIndex = 0,
}: PrismSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const onChapterRef = useRef(onActiveChapterChange);
  onChapterRef.current = onActiveChapterChange;

  const onProgressRef = useRef(onRenderedProgress);
  onProgressRef.current = onRenderedProgress;

  const viewModeRef = useRef<InspectViewMode>(viewMode);
  viewModeRef.current = viewMode;

  const presetIndexRef = useRef<number>(presetIndex);
  presetIndexRef.current = presetIndex;

  const inspectHandlesRef = useRef<{
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    applyViewMode: (nextMode: InspectViewMode) => void;
    scheduleRender: () => void;
    tweenToPreset: (idx: number) => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scene = new THREE.Scene();

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    const aspect = width / height;
    const camera = new THREE.PerspectiveCamera(aspect < 0.85 ? 50 : 38, aspect, 0.1, 100);
    const initialChapter = CHAPTERS[0];
    camera.position.set(...initialChapter.cameraPos);

    const applyFramingOffset = (w: number, h: number) => {
      const nextAspect = w / h;
      camera.fov = nextAspect < 0.85 ? 54 : 42;
      camera.aspect = nextAspect;

      if (mode === 'scroll') {
        if (w >= 861) {
          camera.setViewOffset(w, h, -w * 0.06, 0, w, h);
        } else {
          camera.setViewOffset(w, h, 0, h * 0.13, w, h);
        }
      } else {
        camera.setViewOffset(w, h, 0, h * 0.12, w, h);
      }
      camera.updateProjectionMatrix();
    };
    applyFramingOffset(width, height);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);

    // Bright Alabaster Studio Lighting
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 1.35);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(6, 9, 6);
    scene.add(keyLight);

    const blueFill = new THREE.DirectionalLight(0x2774ae, 1.15);
    blueFill.position.set(-6, 4, 4);
    scene.add(blueFill);

    const goldRim = new THREE.DirectionalLight(0xf2be00, 0.9);
    goldRim.position.set(-4, 3, -6);
    scene.add(goldRim);

    const grid = new THREE.GridHelper(18, 36, 0x2774ae, 0x94a3b8);
    grid.position.y = -0.5;
    const gridMat = grid.material;
    if (Array.isArray(gridMat)) {
      gridMat.forEach((m) => {
        m.transparent = true;
        m.opacity = 0.15;
      });
    } else {
      gridMat.transparent = true;
      gridMat.opacity = 0.15;
    }
    scene.add(grid);

    const carGroup = new THREE.Group();
    scene.add(carGroup);

    const disposables: Array<{ dispose: () => void }> = [];

    // Contact shadow plane
    const shadowTexture = createContactShadowTexture();
    const shadowGeom = new THREE.PlaneGeometry(6.4, 3.2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      depthWrite: false,
    });
    const shadowPlane = new THREE.Mesh(shadowGeom, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.495;
    carGroup.add(shadowPlane);
    disposables.push(shadowTexture, shadowGeom, shadowMat);

    // Outer Rectangular Prism (4.4 x 0.95 x 1.75)
    const solidShellColor = new THREE.Color(0x18212d);
    const xrayShellColor = new THREE.Color(0x2774ae);
    const solidEdgeColor = new THREE.Color(0x2774ae);
    const xrayEdgeColor = new THREE.Color(0x155382);

    const shellGeom = new THREE.BoxGeometry(4.4, 0.95, 1.75);
    const shellMat = new THREE.MeshStandardMaterial({
      color: solidShellColor.clone(),
      metalness: 0.3,
      roughness: 0.36,
      transparent: true,
      opacity: initialChapter.shellOpacity,
      depthWrite: true,
    });
    const shellMesh = new THREE.Mesh(shellGeom, shellMat);
    carGroup.add(shellMesh);
    disposables.push(shellGeom, shellMat);

    const edgesGeom = new THREE.EdgesGeometry(shellGeom);
    const edgesMat = new THREE.LineBasicMaterial({
      color: solidEdgeColor.clone(),
      transparent: true,
      opacity: initialChapter.wireframeOpacity,
    });
    const shellEdges = new THREE.LineSegments(edgesGeom, edgesMat);
    shellEdges.scale.setScalar(1.003);
    carGroup.add(shellEdges);
    disposables.push(edgesGeom, edgesMat);

    // Inner Powertrain Core (Anodized UCLA Gold)
    const coreGeom = new THREE.BoxGeometry(1.78, 0.52, 0.92);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xf2be00,
      emissive: 0xd99b00,
      emissiveIntensity: initialChapter.coreIntensity * 0.35,
      metalness: 0.25,
      roughness: 0.28,
    });
    const coreMesh = new THREE.Mesh(coreGeom, coreMat);
    coreMesh.position.set(-0.35, -0.02, 0);
    carGroup.add(coreMesh);
    disposables.push(coreGeom, coreMat);

    const coreEdgesGeom = new THREE.EdgesGeometry(coreGeom);
    const coreEdgesMat = new THREE.LineBasicMaterial({
      color: 0x0b131e,
      transparent: true,
      opacity: 0.72,
    });
    const coreEdges = new THREE.LineSegments(coreEdgesGeom, coreEdgesMat);
    coreEdges.position.copy(coreMesh.position);
    coreEdges.scale.setScalar(1.006);
    carGroup.add(coreEdges);
    disposables.push(coreEdgesGeom, coreEdgesMat);

    // Zone Indicator Plates
    const aeroGeom = new THREE.BoxGeometry(0.04, 0.72, 1.54);
    const aeroMat = new THREE.MeshStandardMaterial({
      color: 0x2774ae,
      emissive: 0x2774ae,
      emissiveIntensity: 0,
      transparent: true,
      opacity: 0.2,
    });
    const aeroPlate = new THREE.Mesh(aeroGeom, aeroMat);
    aeroPlate.position.set(2.21, 0, 0);
    carGroup.add(aeroPlate);
    disposables.push(aeroGeom, aeroMat);

    const suspGeom = new THREE.BoxGeometry(0.82, 0.38, 0.04);
    const suspMat = new THREE.MeshStandardMaterial({
      color: 0xf2be00,
      emissive: 0xf2be00,
      emissiveIntensity: 0,
      transparent: true,
      opacity: 0.18,
    });
    const suspPlate = new THREE.Mesh(suspGeom, suspMat);
    suspPlate.position.set(1.45, -0.16, 0.885);
    carGroup.add(suspPlate);
    disposables.push(suspGeom, suspMat);

    const elecGeom = new THREE.BoxGeometry(0.95, 0.04, 0.84);
    const elecMat = new THREE.MeshStandardMaterial({
      color: 0x2774ae,
      emissive: 0x2774ae,
      emissiveIntensity: 0,
      transparent: true,
      opacity: 0.22,
    });
    const elecPlate = new THREE.Mesh(elecGeom, elecMat);
    elecPlate.position.set(0.35, 0.485, 0);
    carGroup.add(elecPlate);
    disposables.push(elecGeom, elecMat);

    // Airflow Streamlines
    const streamCount = 24;
    const streamPositions = new Float32Array(streamCount * 2 * 3);
    const streamMeta = Array.from({ length: streamCount }, (_, idx) => {
      const row = Math.floor(idx / 6);
      const col = idx % 6;
      return {
        x: 3.8 - ((idx * 0.43) % 5.6),
        y: -0.25 + row * 0.24,
        z: -0.75 + col * 0.3,
        len: 0.55 + (idx % 3) * 0.22,
        speed: 3.2 + (idx % 4) * 0.6,
      };
    });

    for (let i = 0; i < streamMeta.length; i++) {
      const m = streamMeta[i];
      const idx = i * 6;
      streamPositions[idx] = m.x;
      streamPositions[idx + 1] = m.y;
      streamPositions[idx + 2] = m.z;
      streamPositions[idx + 3] = m.x + m.len;
      streamPositions[idx + 4] = m.y;
      streamPositions[idx + 5] = m.z;
    }

    const airflowGeom = new THREE.BufferGeometry();
    airflowGeom.setAttribute('position', new THREE.BufferAttribute(streamPositions, 3));
    const airflowMat = new THREE.LineBasicMaterial({
      color: 0x155382,
      transparent: true,
      opacity: 0,
    });
    const airflowLines = new THREE.LineSegments(airflowGeom, airflowMat);
    carGroup.add(airflowLines);
    disposables.push(airflowGeom, airflowMat);

    // Demand-driven animation state
    let rafId = 0;
    let isVisible = true;
    let currentProgress = targetProgressRef?.current ?? 0;
    let lastActiveChapter = -1;
    let lastFrameTime = performance.now();

    // Built-in preset tween state (replaces GSAP)
    const tweenState = {
      active: false,
      startTime: 0,
      duration: 620,
      fromPos: new THREE.Vector3(),
      toPos: new THREE.Vector3(),
      fromTarget: new THREE.Vector3(),
      toTarget: new THREE.Vector3(),
    };

    let controls: OrbitControls | null = null;
    const lookAtVec = new THREE.Vector3(...initialChapter.lookAt);

    const applyZoneColorsForPreset = (idx: number) => {
      const activePreset = CHAPTERS[idx] ?? CHAPTERS[0];
      aeroMat.emissiveIntensity = activePreset.zone === 'aero' ? 0.65 : 0.05;
      aeroMat.opacity = activePreset.zone === 'aero' ? 0.92 : 0.2;
      suspMat.emissiveIntensity = activePreset.zone === 'suspension' ? 0.65 : 0.05;
      suspMat.opacity = activePreset.zone === 'suspension' ? 0.92 : 0.18;
      elecMat.emissiveIntensity = activePreset.zone === 'electronics' ? 0.65 : 0.05;
      elecMat.opacity = activePreset.zone === 'electronics' ? 0.92 : 0.22;
      airflowMat.opacity = activePreset.zone === 'aero' ? 0.72 : 0;
    };

    const applyInspectViewMode = (nextMode: InspectViewMode) => {
      if (nextMode === 'solid') {
        shellMat.color.copy(solidShellColor);
        shellMat.opacity = 0.96;
        shellMat.depthWrite = true;
        edgesMat.color.copy(solidEdgeColor);
        edgesMat.opacity = 0.38;
        coreMat.emissiveIntensity = 0.08;
      } else if (nextMode === 'xray') {
        shellMat.color.copy(xrayShellColor);
        shellMat.opacity = 0.14;
        shellMat.depthWrite = false;
        edgesMat.color.copy(xrayEdgeColor);
        edgesMat.opacity = 0.78;
        coreMat.emissiveIntensity = 0.36;
      } else {
        shellMat.color.copy(xrayShellColor);
        shellMat.opacity = 0.03;
        shellMat.depthWrite = false;
        edgesMat.color.copy(xrayEdgeColor);
        edgesMat.opacity = 0.96;
        coreMat.emissiveIntensity = 0.22;
      }
      scheduleRender();
    };

    const renderFrame = (now: number) => {
      rafId = 0;
      if (mode === 'scroll' && !isVisible) {
        lastFrameTime = now;
        return;
      }

      const dt = Math.max(0, Math.min((now - lastFrameTime) / 1000, 0.05));
      lastFrameTime = now;

      let needsNextFrame = false;
      let currentAirflow = 0;

      if (mode === 'scroll') {
        const rawTarget = targetProgressRef?.current ?? 0;
        const targetP = Math.max(0, Math.min(1, Number.isFinite(rawTarget) ? rawTarget : 0));
        const delta = targetP - currentProgress;

        if (prefersReducedMotion || Math.abs(delta) < 0.0005) {
          currentProgress = targetP;
        } else {
          const factor = 1 - Math.exp(-7.8 * dt);
          currentProgress += delta * factor;
          needsNextFrame = true;
        }
        currentProgress = Math.max(0, Math.min(1, Number.isFinite(currentProgress) ? currentProgress : 0));

        const segments = CHAPTERS.length - 1;
        const scaled = currentProgress * segments;
        const idxA = Math.max(0, Math.min(segments - 1, Math.floor(scaled)));
        const idxB = idxA + 1;
        const t = smoothstep(scaled - idxA);

        const chA = CHAPTERS[idxA];
        const chB = CHAPTERS[idxB];

        const activeIndex = Math.round(scaled);
        if (activeIndex !== lastActiveChapter) {
          lastActiveChapter = activeIndex;
          onChapterRef.current?.(activeIndex);
        }

        camera.position.set(
          lerp(chA.cameraPos[0], chB.cameraPos[0], t),
          lerp(chA.cameraPos[1], chB.cameraPos[1], t),
          lerp(chA.cameraPos[2], chB.cameraPos[2], t)
        );
        lookAtVec.set(
          lerp(chA.lookAt[0], chB.lookAt[0], t),
          lerp(chA.lookAt[1], chB.lookAt[1], t),
          lerp(chA.lookAt[2], chB.lookAt[2], t)
        );
        camera.lookAt(lookAtVec);

        const currentShellOpacity = lerp(chA.shellOpacity, chB.shellOpacity, t);
        const xrayFactor = Math.max(0, Math.min(1, (0.85 - currentShellOpacity) / 0.7));
        shellMat.color.copy(solidShellColor).lerp(xrayShellColor, xrayFactor);
        shellMat.opacity = currentShellOpacity;
        shellMat.depthWrite = currentShellOpacity > 0.85;

        edgesMat.color.copy(solidEdgeColor).lerp(xrayEdgeColor, xrayFactor);
        edgesMat.opacity = lerp(chA.wireframeOpacity, chB.wireframeOpacity, t);

        const coreGlow = lerp(chA.coreIntensity, chB.coreIntensity, t);
        coreMat.emissiveIntensity = coreGlow * 0.38;
        coreEdgesMat.opacity = 0.4 + coreGlow * 0.55;

        const aeroGlow = zoneStrength(chA.zone, chB.zone, t, 'aero');
        aeroMat.emissiveIntensity = aeroGlow * 0.65;
        aeroMat.opacity = 0.18 + aeroGlow * 0.78;

        const suspGlow = zoneStrength(chA.zone, chB.zone, t, 'suspension');
        suspMat.emissiveIntensity = suspGlow * 0.65;
        suspMat.opacity = 0.16 + suspGlow * 0.8;

        const elecGlow = zoneStrength(chA.zone, chB.zone, t, 'electronics');
        elecMat.emissiveIntensity = elecGlow * 0.65;
        elecMat.opacity = 0.18 + elecGlow * 0.78;

        currentAirflow = lerp(chA.airflowOpacity, chB.airflowOpacity, t);
        airflowMat.opacity = currentAirflow * 0.78;

        onProgressRef.current?.(currentProgress);
      } else if (controls) {
        if (tweenState.active) {
          const elapsed = now - tweenState.startTime;
          const raw = Math.min(1, elapsed / tweenState.duration);
          const eased = 1 - Math.pow(1 - raw, 3);
          camera.position.lerpVectors(tweenState.fromPos, tweenState.toPos, eased);
          controls.target.lerpVectors(tweenState.fromTarget, tweenState.toTarget, eased);
          if (raw >= 1) {
            tweenState.active = false;
          } else {
            needsNextFrame = true;
          }
        }

        const didUpdate = controls.update();
        if (didUpdate) {
          needsNextFrame = true;
        }

        const activePreset = CHAPTERS[presetIndexRef.current] ?? CHAPTERS[0];
        currentAirflow = activePreset.zone === 'aero' ? 0.85 : 0;
      }

      if (currentAirflow > 0.04 && !prefersReducedMotion) {
        const attr = airflowGeom.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < streamMeta.length; i++) {
          const m = streamMeta[i];
          m.x -= m.speed * dt;
          if (m.x < -3.0) {
            m.x = 3.8;
          }
          const idx = i * 6;
          streamPositions[idx] = m.x;
          streamPositions[idx + 1] = m.y;
          streamPositions[idx + 2] = m.z;
          streamPositions[idx + 3] = m.x + m.len;
          streamPositions[idx + 4] = m.y;
          streamPositions[idx + 5] = m.z;
        }
        attr.needsUpdate = true;
        needsNextFrame = true;
      }

      renderer.render(scene, camera);

      if (needsNextFrame) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const scheduleRender = () => {
      if (rafId === 0) {
        lastFrameTime = performance.now();
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    if (mode === 'inspect') {
      controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.minDistance = 2.8;
      controls.maxDistance = 13;
      controls.maxPolarAngle = Math.PI * 0.49;

      const initialPreset = CHAPTERS[presetIndexRef.current] ?? CHAPTERS[0];
      controls.target.set(...initialPreset.lookAt);
      camera.position.set(...initialPreset.cameraPos);
      controls.update();
      applyInspectViewMode(viewModeRef.current);
      applyZoneColorsForPreset(presetIndexRef.current);

      controls.addEventListener('change', scheduleRender);

      inspectHandlesRef.current = {
        camera,
        controls,
        applyViewMode: applyInspectViewMode,
        scheduleRender,
        tweenToPreset: (idx: number) => {
          const targetChapter = CHAPTERS[idx] ?? CHAPTERS[0];
          applyZoneColorsForPreset(idx);
          if (prefersReducedMotion) {
            camera.position.set(...targetChapter.cameraPos);
            controls!.target.set(...targetChapter.lookAt);
            controls!.update();
            scheduleRender();
            return;
          }
          tweenState.active = true;
          tweenState.startTime = performance.now();
          tweenState.fromPos.copy(camera.position);
          tweenState.toPos.set(...targetChapter.cameraPos);
          tweenState.fromTarget.copy(controls!.target);
          tweenState.toTarget.set(...targetChapter.lookAt);
          scheduleRender();
        },
      };
    }

    const unregisterWakeup = registerWakeup?.(scheduleRender);

    const resizeObserver = new ResizeObserver(() => {
      const nextW = Math.max(1, container.clientWidth);
      const nextH = Math.max(1, container.clientHeight);
      applyFramingOffset(nextW, nextH);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(nextW, nextH);
      scheduleRender();
    });
    resizeObserver.observe(container);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
        if (isVisible) scheduleRender();
      },
      { threshold: 0.01 }
    );
    intersectionObserver.observe(container);

    // Render initial frame immediately
    scheduleRender();

    return () => {
      if (rafId !== 0) cancelAnimationFrame(rafId);
      unregisterWakeup?.();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      inspectHandlesRef.current = null;
      if (controls) {
        controls.removeEventListener('change', scheduleRender);
        controls.dispose();
      }
      disposables.forEach((d) => d.dispose());
      grid.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [mode, targetProgressRef, registerWakeup]);

  useEffect(() => {
    if (mode !== 'inspect' || !inspectHandlesRef.current) return;
    inspectHandlesRef.current.applyViewMode(viewMode);
  }, [mode, viewMode]);

  useEffect(() => {
    if (mode !== 'inspect' || !inspectHandlesRef.current) return;
    inspectHandlesRef.current.tweenToPreset(presetIndex);
  }, [mode, presetIndex]);

  return (
    <div
      ref={mountRef}
      className="webgl-mount"
      aria-label="Interactive 3D Bruin Formula vehicle envelope"
    />
  );
}

export default PrismScene;
