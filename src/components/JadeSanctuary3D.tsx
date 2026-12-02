import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { LESSON_THEMES, getThemeById } from '../data/curriculum';
import { ThemeId, VocabItem } from '../types/curriculum';
import {
  buildCentralJadeStele,
  buildCourtyardEnvironment,
  buildTopicArtifacts,
  createMaterialLibrary,
  TopicArtifactNode,
} from '../three/models';
import {
  createContactShadowTexture,
  createCourtyardStoneTexture,
  createJadeStoneTextures,
  drawJadeSteleCanvas,
} from '../three/textures';

export type CameraPreset = 'overview' | 'stele' | 'artifact';
export type LightingMood = 'evening' | 'morning';

interface JadeSanctuary3DProps {
  activeThemeId: ThemeId;
  activeWord: VocabItem;
  cameraPreset: CameraPreset;
  lightingMood: LightingMood;
  autoRotate: boolean;
  paused: boolean;
  onSelectTheme: (themeId: ThemeId) => void;
  onClickStele: () => void;
}

// Pre-allocated scratch math helpers outside the animation loop (zero GC)
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();
const _scratchMatrix = new THREE.Matrix4();
const _scratchPos = new THREE.Vector3();
const _scratchQuat = new THREE.Quaternion();
const _scratchScale = new THREE.Vector3(1, 1, 1);
const _bgColor = new THREE.Color();
const _targetBgColor = new THREE.Color();
const _mouse = new THREE.Vector2();

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export default function JadeSanctuary3D({
  activeThemeId,
  activeWord,
  cameraPreset,
  lightingMood,
  autoRotate,
  paused,
  onSelectTheme,
  onClickStele,
}: JadeSanctuary3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  // Store latest props & callbacks in refs so React UI updates never tear down WebGL
  const propsRef = useRef({
    activeThemeId,
    activeWord,
    cameraPreset,
    lightingMood,
    autoRotate,
    paused,
    onSelectTheme,
    onClickStele,
  });
  propsRef.current = {
    activeThemeId,
    activeWord,
    cameraPreset,
    lightingMood,
    autoRotate,
    paused,
    onSelectTheme,
    onClickStele,
  };

  // Internal scene bridge ref for smooth prop-driven updates
  const sceneApiRef = useRef<{
    updateSteleWord: (word: VocabItem, themeTitle: string) => void;
    flyToPreset: (preset: CameraPreset, themeId: ThemeId) => void;
    updateAutoRotate: (enabled: boolean) => void;
    triggerResume: () => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    // Scene + horizon-matched fog
    const scene = new THREE.Scene();
    const eveningBg = new THREE.Color(0x0a1c19);
    const morningBg = new THREE.Color(0xc2dfd5);
    _bgColor.copy(propsRef.current.lightingMood === 'evening' ? eveningBg : morningBg);
    scene.background = _bgColor.clone();
    const fog = new THREE.FogExp2(_bgColor.getHex(), 0.036);
    scene.fog = fog;

    // Mandatory studio environment reflections (RoomEnvironment + PMREMGenerator)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Camera
    const camera = new THREE.PerspectiveCamera(
      44,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.1,
      120
    );
    camera.position.set(0, 4.2, 8.8);

    // OrbitControls with smooth damping
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 2.6;
    controls.maxDistance = 14.5;
    controls.minPolarAngle = 0.3;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.target.set(0, 1.45, 0);
    controls.autoRotate = !isSoftwareGl && propsRef.current.autoRotate;
    controls.autoRotateSpeed = 0.55;

    // Three-point studio + outdoor lighting rig (warm key vs cool celadon fill)
    const hemiLight = new THREE.HemisphereLight(0xb8eee0, 0x0e2420, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffe7c2, 2.15);
    keyLight.position.set(6.5, 11.0, 7.0);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 28;
    keyLight.shadow.camera.left = -9;
    keyLight.shadow.camera.right = 9;
    keyLight.shadow.camera.top = 9;
    keyLight.shadow.camera.bottom = -9;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x69e2c2, 0.9);
    rimLight.position.set(-7, 5.5, -8);
    scene.add(rimLight);

    // Procedural Textures
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const jadeTex = createJadeStoneTextures(maxAniso);
    const courtyardTex = createCourtyardStoneTexture(maxAniso);
    const shadowTex = createContactShadowTexture();

    const mats = createMaterialLibrary(jadeTex.colorMap, jadeTex.bumpMap, shadowTex, isSoftwareGl);

    // Stele Calligraphy Dynamic CanvasTexture
    const steleCanvas = document.createElement('canvas');
    steleCanvas.width = 512;
    steleCanvas.height = 700;
    const initTheme = getThemeById(propsRef.current.activeThemeId);
    drawJadeSteleCanvas(steleCanvas, propsRef.current.activeWord, `${initTheme.order}. ${initTheme.title}`);

    const steleTexture = new THREE.CanvasTexture(steleCanvas);
    steleTexture.colorSpace = THREE.SRGBColorSpace;
    steleTexture.anisotropy = maxAniso;

    const steleFaceMat = new THREE.MeshStandardMaterial({
      map: steleTexture,
      roughness: 0.24,
      metalness: 0.12,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    // Assemble Hero Stele, 6 Topic Artifacts, and Outdoor Jade Courtyard
    const stele = buildCentralJadeStele(mats, steleFaceMat);
    scene.add(stele.group);

    const artifacts: TopicArtifactNode[] = buildTopicArtifacts(mats);
    artifacts.forEach((node) => scene.add(node.root));

    const env = buildCourtyardEnvironment(mats, courtyardTex.colorMap, courtyardTex.bumpMap);
    scene.add(env.envGroup);

    // Pre-warm shaders once on hardware GPUs
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Camera transition state (smooth exponential damping, cancelled on user drag)
    let isCameraFlying = false;
    _camGoalPos.copy(camera.position);
    _camGoalTarget.copy(controls.target);

    const computeCameraGoals = (preset: CameraPreset, themeId: ThemeId) => {
      if (preset === 'stele') {
        _camGoalPos.set(0, 1.95, 3.85);
        _camGoalTarget.set(0, 1.65, 0);
      } else if (preset === 'artifact') {
        const node = artifacts.find((a) => a.themeId === themeId) ?? artifacts[0];
        const dir = node.root.position.clone().normalize();
        _camGoalPos.set(
          node.root.position.x + dir.x * 2.15,
          2.05,
          node.root.position.z + dir.z * 2.15
        );
        _camGoalTarget.set(node.root.position.x, 0.75, node.root.position.z);
      } else {
        _camGoalPos.set(0, 4.15, 8.75);
        _camGoalTarget.set(0, 1.45, 0);
      }
      isCameraFlying = true;
    };

    const onControlStart = () => {
      isCameraFlying = false;
    };
    controls.addEventListener('start', onControlStart);

    // Layer-1 Raycasting (throttled hover + pointer click without fighting drag)
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const interactTargets: THREE.Object3D[] = [stele.interactiveProxy, ...artifacts.map((a) => a.proxy)];

    let pointerDownPos = { x: 0, y: 0 };
    let lastHoverTime = 0;

    const updateMouseNDC = (event: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      _mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (event: PointerEvent) => {
      pointerDownPos = { x: event.clientX, y: event.clientY };
    };

    const onPointerMove = (event: PointerEvent) => {
      if (propsRef.current.paused) return;
      const now = performance.now();
      if (now - lastHoverTime < 60) return;
      lastHoverTime = now;
      updateMouseNDC(event);
      raycaster.setFromCamera(_mouse, camera);
      const hits = raycaster.intersectObjects(interactTargets, false);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    const onPointerUp = (event: PointerEvent) => {
      if (propsRef.current.paused) return;
      const dx = event.clientX - pointerDownPos.x;
      const dy = event.clientY - pointerDownPos.y;
      if (Math.hypot(dx, dy) > 6) return; // Was an orbit drag, not a click

      updateMouseNDC(event);
      raycaster.setFromCamera(_mouse, camera);
      const hits = raycaster.intersectObjects(interactTargets, false);
      if (hits.length > 0) {
        const data = hits[0].object.userData;
        if (data.targetType === 'artifact' && data.themeId) {
          propsRef.current.onSelectTheme(data.themeId as ThemeId);
        } else if (data.targetType === 'stele') {
          propsRef.current.onClickStele();
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // WebGL context loss guard
    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    const onContextRestored = () => {
      setWebglFailed(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // Resize observer
    const handleResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Animation loop with software-WebGL fence pacing (`afterDraw`)
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;

      if (propsRef.current.paused) {
        frameId = 0;
        return;
      }

      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      // Update water ripples uniform
      env.waterUniforms.uTime.value = elapsed;

      // Gentle breathing levitation on central jade tablet
      stele.floatPart.position.y = 1.62 + Math.sin(elapsed * 1.35) * 0.035;

      // Animate topic artifacts (selected artifact gently rises & glows warmer)
      const currentThemeId = propsRef.current.activeThemeId;
      for (let i = 0; i < artifacts.length; i++) {
        const node = artifacts[i];
        const isSelected = node.themeId === currentThemeId;
        const targetY = isSelected ? 0.45 + Math.sin(elapsed * 2.2) * 0.03 : 0.38;
        node.artifactGroup.position.y = THREE.MathUtils.damp(node.artifactGroup.position.y, targetY, 6, delta);
        if (isSelected) {
          node.artifactGroup.rotation.y += delta * 0.38;
        }
        const ringMat = node.ringMesh.material as THREE.MeshStandardMaterial;
        const targetEmissive = isSelected ? 1.25 : 0.14;
        ringMat.emissiveIntensity = THREE.MathUtils.damp(ringMat.emissiveIntensity, targetEmissive, 6, delta);
      }

      // Animate drifting golden fireflies without allocations
      for (let i = 0; i < env.fireflySeeds.length; i++) {
        const seed = env.fireflySeeds[i];
        _scratchPos.set(
          seed.basePos.x + Math.sin(elapsed * seed.speed + seed.phase) * 0.38,
          seed.basePos.y + Math.cos(elapsed * seed.speed * 0.85 + seed.phase) * 0.24,
          seed.basePos.z + Math.cos(elapsed * seed.speed * 0.7 + seed.phase) * 0.38
        );
        const pulseScale = 0.75 + 0.35 * Math.sin(elapsed * 1.8 + seed.phase);
        _scratchScale.setScalar(pulseScale);
        _scratchMatrix.compose(_scratchPos, _scratchQuat, _scratchScale);
        env.fireflies.setMatrixAt(i, _scratchMatrix);
      }
      env.fireflies.instanceMatrix.needsUpdate = true;

      // Smooth lighting mood transition (Evening Imperial Jade <-> Morning Celadon Mist)
      const isEvening = propsRef.current.lightingMood === 'evening';
      _targetBgColor.copy(isEvening ? eveningBg : morningBg);
      _bgColor.lerp(_targetBgColor, 1 - Math.exp(-4 * delta));
      (scene.background as THREE.Color).copy(_bgColor);
      fog.color.copy(_bgColor);
      fog.density = THREE.MathUtils.damp(fog.density, isEvening ? 0.036 : 0.028, 4, delta);
      hemiLight.intensity = THREE.MathUtils.damp(hemiLight.intensity, isEvening ? 0.95 : 1.48, 4, delta);
      keyLight.intensity = THREE.MathUtils.damp(keyLight.intensity, isEvening ? 2.15 : 2.55, 4, delta);
      mats.silkLantern.emissiveIntensity = THREE.MathUtils.damp(
        mats.silkLantern.emissiveIntensity,
        isEvening ? 1.25 : 0.45,
        4,
        delta
      );

      // Smooth exponential camera flight
      if (isCameraFlying) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoalPos.x, 4.8, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoalPos.y, 4.8, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoalPos.z, 4.8, delta);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, _camGoalTarget.x, 5.2, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _camGoalTarget.y, 5.2, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _camGoalTarget.z, 5.2, delta);

        if (
          camera.position.distanceTo(_camGoalPos) < 0.04 &&
          controls.target.distanceTo(_camGoalTarget) < 0.03
        ) {
          isCameraFlying = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    const triggerResume = () => {
      if (disposed || frameId !== 0) return;
      clock.getDelta();
      if (isSoftwareGl) {
        renderer.render(scene, camera);
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    // Expose imperative bridge for prop updates
    sceneApiRef.current = {
      updateSteleWord: (word, themeTitle) => {
        drawJadeSteleCanvas(steleCanvas, word, themeTitle);
        steleTexture.needsUpdate = true;
      },
      flyToPreset: (preset, themeId) => {
        computeCameraGoals(preset, themeId);
      },
      updateAutoRotate: (enabled) => {
        controls.autoRotate = !isSoftwareGl && enabled;
      },
      triggerResume,
    };

    // Start render loop
    if (!propsRef.current.paused) {
      tick();
    } else {
      renderer.render(scene, camera);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', onControlStart);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      sceneApiRef.current = null;

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material?.dispose();
          }
        }
      });

      jadeTex.colorMap.dispose();
      jadeTex.bumpMap.dispose();
      courtyardTex.colorMap.dispose();
      courtyardTex.bumpMap.dispose();
      shadowTex.dispose();
      steleTexture.dispose();
      envTarget.dispose();
      renderer.dispose();
    };
  }, []);

  // Sync dynamic stele word texture
  useEffect(() => {
    const theme = getThemeById(activeThemeId);
    sceneApiRef.current?.updateSteleWord(activeWord, `${theme.order}. ${theme.title}`);
  }, [activeWord, activeThemeId]);

  // Sync camera preset & active theme focus
  useEffect(() => {
    sceneApiRef.current?.flyToPreset(cameraPreset, activeThemeId);
  }, [cameraPreset, activeThemeId]);

  // Sync auto-rotate setting
  useEffect(() => {
    sceneApiRef.current?.updateAutoRotate(autoRotate);
  }, [autoRotate]);

  // Resume render loop when unpaused
  useEffect(() => {
    if (!paused) {
      sceneApiRef.current?.triggerResume();
    }
  }, [paused]);

  if (webglFailed) {
    const activeTheme = LESSON_THEMES.find((t) => t.id === activeThemeId) ?? LESSON_THEMES[0];
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center bg-[#0B1E1B] px-6 text-center text-[#EDF7F3]">
        <div className="max-w-md border border-[#3E9E85]/30 bg-[#102925] p-8">
          <p className="text-xs text-[#8AD5BF]">{activeTheme.order}. {activeTheme.title}</p>
          <p className="font-hanzi mt-4 text-7xl text-[#E8C56C]">{activeWord.hanzi}</p>
          <p className="font-mono-tabular mt-3 text-xl text-[#A9E8D4]">{activeWord.pinyin}</p>
          <p className="mt-2 text-lg font-medium text-white">{activeWord.vietnamese}</p>
          <p className="mt-4 text-xs text-[#9ABDB3]">
            Trình duyệt tạm thời không hỗ trợ WebGL 3D. Bạn vẫn có thể học đầy đủ bài học, từ vựng và luyện tập.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 h-full w-full overflow-hidden"
      aria-label="Không gian 3D Ngọc Bích Học Đường"
    />
  );
}
