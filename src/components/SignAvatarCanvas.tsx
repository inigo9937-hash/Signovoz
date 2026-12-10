import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Pause,
  Play,
  RotateCcw,
} from "lucide-react";
import {
  interpolateArmPose,
  REST_POSE,
  type AvatarPose,
  type FacialExpression,
  type GlossToken,
  type SignDefinition,
} from "../data/signPoses";
import {
  createSignAvatarRig,
  getHandsFocusTarget,
  updateSignAvatarRig,
} from "../three/signAvatarRig";

export interface TimelineStep {
  token: GlossToken;
  sign: SignDefinition;
  subLabel: string;
}

interface SignAvatarCanvasProps {
  timeline: TimelineStep[];
  playbackKey: number;
  speedMultiplier: number;
  jumpToStep?: { index: number; nonce: number } | null;
  onActiveStepChange?: (index: number | null) => void;
}

type CameraPreset = "frontal" | "medio" | "manos";

const CAMERA_PRESETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number]; label: string }
> = {
  frontal: { pos: [0, 1.32, 1.62], target: [0, 1.24, 0], label: "Frontal" },
  medio: { pos: [0.35, 1.34, 1.36], target: [0, 1.22, 0.05], label: "Plano medio" },
  manos: { pos: [0, 1.2, 0.96], target: [0, 1.14, 0.16], label: "Manos cerca" },
};

// Module-scope reusable math objects to avoid GC in animation loop
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();
const _handsTarget = new THREE.Vector3(0, 1.12, 0.16);
const _handSmoothedTarget = new THREE.Vector3(0, 1.12, 0.16);

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function computePipSize(containerWidth: number) {
  const pipW = Math.round(Math.min(228, Math.max(142, containerWidth * 0.34)));
  const pipH = Math.round(pipW * 0.78);
  return { pipW, pipH };
}

export default function SignAvatarCanvas({
  timeline,
  playbackKey,
  speedMultiplier,
  jumpToStep,
  onActiveStepChange,
}: SignAvatarCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>("frontal");
  const [showPip, setShowPip] = useState<boolean>(true);
  const [pipBox, setPipBox] = useState<{ pipW: number; pipH: number }>({
    pipW: 210,
    pipH: 164,
  });
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [contextLost, setContextLost] = useState<boolean>(false);
  const [currentDisplay, setCurrentDisplay] = useState<{
    label: string;
    meaning: string;
    expression: FacialExpression;
  } | null>(null);

  const timelineRef = useRef<TimelineStep[]>(timeline);
  const speedRef = useRef<number>(speedMultiplier);
  const isPlayingRef = useRef<boolean>(isPlaying);
  const showPipRef = useRef<boolean>(showPip);
  const onStepChangeRef = useRef(onActiveStepChange);

  const playbackStateRef = useRef<{
    stepIndex: number;
    stepElapsed: number;
    finished: boolean;
  }>({ stepIndex: 0, stepElapsed: 0, finished: timeline.length === 0 });

  const cameraGoalRef = useRef<{
    active: boolean;
    preset: CameraPreset;
  }>({ active: false, preset: "frontal" });

  useEffect(() => {
    timelineRef.current = timeline;
  }, [timeline]);

  useEffect(() => {
    speedRef.current = speedMultiplier;
  }, [speedMultiplier]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    showPipRef.current = showPip;
  }, [showPip]);

  useEffect(() => {
    onStepChangeRef.current = onActiveStepChange;
  }, [onActiveStepChange]);

  // Reset playback whenever a new sequence or replay is triggered
  useEffect(() => {
    playbackStateRef.current = {
      stepIndex: 0,
      stepElapsed: 0,
      finished: timeline.length === 0,
    };
    setIsPlaying(timeline.length > 0);
    isPlayingRef.current = timeline.length > 0;
    if (timeline.length > 0) {
      setCurrentDisplay({
        label: timeline[0].subLabel,
        meaning: timeline[0].token.meaning,
        expression: timeline[0].token.expression,
      });
      onStepChangeRef.current?.(0);
    } else {
      setCurrentDisplay(null);
      onStepChangeRef.current?.(null);
    }
  }, [playbackKey, timeline]);

  // Jump directly to a specific pictogram step when clicked
  useEffect(() => {
    if (!jumpToStep) return;
    const seq = timelineRef.current;
    if (jumpToStep.index < 0 || jumpToStep.index >= seq.length) return;
    playbackStateRef.current = {
      stepIndex: jumpToStep.index,
      stepElapsed: 0,
      finished: false,
    };
    setIsPlaying(true);
    isPlayingRef.current = true;
    const step = seq[jumpToStep.index];
    setCurrentDisplay({
      label: step.subLabel,
      meaning: step.token.meaning,
      expression: step.token.expression,
    });
    onStepChangeRef.current?.(jumpToStep.index);
  }, [jumpToStep]);

  const handleSelectCamera = (preset: CameraPreset) => {
    setCameraPreset(preset);
    cameraGoalRef.current = { active: true, preset };
  };

  const handleReplay = () => {
    if (timelineRef.current.length === 0) return;
    playbackStateRef.current = {
      stepIndex: 0,
      stepElapsed: 0,
      finished: false,
    };
    setIsPlaying(true);
    isPlayingRef.current = true;
    const first = timelineRef.current[0];
    setCurrentDisplay({
      label: first.subLabel,
      meaning: first.token.meaning,
      expression: first.token.expression,
    });
    onStepChangeRef.current?.(0);
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let canvasWidth = Math.max(320, container.clientWidth);
    let canvasHeight = Math.max(320, container.clientHeight);
    setPipBox(computePipSize(canvasWidth));

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a);
    scene.fog = new THREE.Fog(0x0f172a, 3.8, 8.8);

    const camera = new THREE.PerspectiveCamera(
      36,
      canvasWidth / canvasHeight,
      0.1,
      30
    );
    camera.position.set(...CAMERA_PRESETS.frontal.pos);

    // Secondary close-up camera for bottom-right Picture-in-Picture hand view
    const handCamera = new THREE.PerspectiveCamera(32, 210 / 164, 0.06, 8);
    handCamera.position.set(0, 1.18, 0.68);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: "high-performance",
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.autoClear = false;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    renderer.setSize(canvasWidth, canvasHeight);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(
      new RoomEnvironment(),
      0.04
    ).texture;
    pmremGenerator.dispose();

    // 3-point studio lighting tuned to pop luminous hands & fingers
    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e6, 1.75);
    keyLight.position.set(1.6, 3.0, 2.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 8;
    keyLight.shadow.camera.left = -1.4;
    keyLight.shadow.camera.right = 1.4;
    keyLight.shadow.camera.top = 2.2;
    keyLight.shadow.camera.bottom = -0.5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 1.05);
    rimLight.position.set(-2.0, 2.2, -1.6);
    scene.add(rimLight);

    const fillFrontLight = new THREE.DirectionalLight(0xe2e8f0, 0.55);
    fillFrontLight.position.set(-1.2, 1.2, 2.2);
    scene.add(fillFrontLight);

    const floorGeo = new THREE.CircleGeometry(6, 64);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x162033,
      roughness: 0.88,
      metalness: 0.08,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.receiveShadow = true;
    scene.add(floor);

    const shadowGeo = new THREE.CircleGeometry(0.68, 48);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x020617,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    contactShadow.position.y = 0.004;
    scene.add(contactShadow);

    const rig = createSignAvatarRig();
    scene.add(rig.root);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.frontal.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 0.78;
    controls.maxDistance = 3.2;
    controls.minPolarAngle = 0.72;
    controls.maxPolarAngle = Math.PI * 0.54;
    controls.update();

    const onControlStart = () => {
      cameraGoalRef.current.active = false;
    };
    controls.addEventListener("start", onControlStart);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);
    renderer.domElement.addEventListener(
      "webglcontextrestored",
      onContextRestored
    );

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        canvasWidth = Math.max(260, entry.contentRect.width);
        canvasHeight = Math.max(300, entry.contentRect.height);
        camera.aspect = canvasWidth / canvasHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(canvasWidth, canvasHeight);
        setPipBox(computePipSize(canvasWidth));
      }
    });
    resizeObserver.observe(container);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let lastNotifiedIndex: number | null = -1;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const rawDelta = clock.getDelta();
      const delta = Math.min(rawDelta, 0.08);
      const elapsed = clock.elapsedTime;

      if (cameraGoalRef.current.active) {
        const presetCfg = CAMERA_PRESETS[cameraGoalRef.current.preset];
        _camGoalPos.set(...presetCfg.pos);
        _camGoalTarget.set(...presetCfg.target);
        const camLambda = 7;
        camera.position.x = THREE.MathUtils.damp(
          camera.position.x,
          _camGoalPos.x,
          camLambda,
          delta
        );
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          _camGoalPos.y,
          camLambda,
          delta
        );
        camera.position.z = THREE.MathUtils.damp(
          camera.position.z,
          _camGoalPos.z,
          camLambda,
          delta
        );
        controls.target.x = THREE.MathUtils.damp(
          controls.target.x,
          _camGoalTarget.x,
          camLambda,
          delta
        );
        controls.target.y = THREE.MathUtils.damp(
          controls.target.y,
          _camGoalTarget.y,
          camLambda,
          delta
        );
        controls.target.z = THREE.MathUtils.damp(
          controls.target.z,
          _camGoalTarget.z,
          camLambda,
          delta
        );
        if (
          camera.position.distanceTo(_camGoalPos) < 0.01 &&
          controls.target.distanceTo(_camGoalTarget) < 0.01
        ) {
          cameraGoalRef.current.active = false;
        }
      }
      controls.update();

      const seq = timelineRef.current;
      const pb = playbackStateRef.current;

      let targetPose: AvatarPose = REST_POSE;
      let expression: FacialExpression = "neutral";

      if (seq.length > 0 && !pb.finished) {
        const step = seq[pb.stepIndex];
        if (step) {
          const duration = Math.max(
            0.45,
            step.sign.durationSec / speedRef.current
          );
          if (isPlayingRef.current) {
            pb.stepElapsed += delta;
          }

          const rawProgress = Math.min(1, pb.stepElapsed / duration);
          const blend = step.sign.oscillate
            ? 0.5 - 0.5 * Math.cos(rawProgress * Math.PI * 2)
            : 0.5 - 0.5 * Math.cos(rawProgress * Math.PI);

          targetPose = {
            rightArm: interpolateArmPose(
              step.sign.start.rightArm,
              step.sign.end.rightArm,
              blend
            ),
            leftArm: interpolateArmPose(
              step.sign.start.leftArm,
              step.sign.end.leftArm,
              blend
            ),
            headTilt: step.sign.end.headTilt ?? step.sign.start.headTilt,
            torsoLean: step.sign.end.torsoLean ?? step.sign.start.torsoLean,
          };
          expression = step.token.expression;

          if (lastNotifiedIndex !== pb.stepIndex) {
            lastNotifiedIndex = pb.stepIndex;
            setCurrentDisplay({
              label: step.subLabel,
              meaning: step.token.meaning,
              expression: step.token.expression,
            });
            onStepChangeRef.current?.(pb.stepIndex);
          }

          if (isPlayingRef.current && pb.stepElapsed >= duration) {
            pb.stepElapsed = 0;
            if (pb.stepIndex + 1 < seq.length) {
              pb.stepIndex += 1;
            } else {
              pb.finished = true;
              setIsPlaying(false);
              isPlayingRef.current = false;
              lastNotifiedIndex = null;
              onStepChangeRef.current?.(null);
            }
          }
        }
      } else {
        if (lastNotifiedIndex !== null) {
          lastNotifiedIndex = null;
          onStepChangeRef.current?.(null);
        }
      }

      updateSignAvatarRig(rig, targetPose, expression, delta, elapsed);
      rig.root.updateMatrixWorld(true);

      // 1. Render main full viewport
      renderer.setScissorTest(true);
      renderer.setViewport(0, 0, canvasWidth, canvasHeight);
      renderer.setScissor(0, 0, canvasWidth, canvasHeight);
      renderer.setClearColor(0x0f172a, 1);
      renderer.clear(true, true, false);
      renderer.render(scene, camera);

      // 2. Render bottom-right close-up Hand PiP ("Doble pantalla")
      if (showPipRef.current) {
        getHandsFocusTarget(rig, _handsTarget);
        _handSmoothedTarget.x = THREE.MathUtils.damp(
          _handSmoothedTarget.x,
          _handsTarget.x,
          10,
          delta
        );
        _handSmoothedTarget.y = THREE.MathUtils.damp(
          _handSmoothedTarget.y,
          _handsTarget.y,
          10,
          delta
        );
        _handSmoothedTarget.z = THREE.MathUtils.damp(
          _handSmoothedTarget.z,
          _handsTarget.z,
          10,
          delta
        );

        handCamera.position.set(
          _handSmoothedTarget.x + 0.03,
          _handSmoothedTarget.y + 0.06,
          _handSmoothedTarget.z + 0.5
        );
        handCamera.lookAt(_handSmoothedTarget);

        const margin = 12;
        const { pipW, pipH } = computePipSize(canvasWidth);
        const pipX = canvasWidth - pipW - margin;
        const pipY = margin; // WebGL Y=0 is bottom

        handCamera.aspect = pipW / pipH;
        handCamera.updateProjectionMatrix();

        renderer.setViewport(pipX, pipY, pipW, pipH);
        renderer.setScissor(pipX, pipY, pipW, pipH);
        renderer.setClearColor(0x17253d, 1);
        renderer.clear(true, true, false);
        renderer.render(scene, handCamera);
      }

      renderer.setScissorTest(false);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener("start", onControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      renderer.domElement.removeEventListener(
        "webglcontextrestored",
        onContextRestored
      );
      rig.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      if (scene.environment) scene.environment.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-[480px] md:h-[520px] rounded-2xl overflow-hidden border border-slate-800 bg-[#0f172a]">
      {/* Isolated WebGL mount container */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Top minimal active gloss banner (solid surface, zero backdrop-blur over WebGL) */}
      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-3 pointer-events-none">
        <div className="px-3.5 py-2 rounded-xl bg-slate-900/95 border border-slate-700 shadow-xs pointer-events-auto max-w-xs">
          {currentDisplay ? (
            <div>
              <p className="text-xs font-medium text-blue-300">
                Signo activo ·{" "}
                {currentDisplay.expression === "question"
                  ? "Expresión interrogativa"
                  : currentDisplay.expression === "emphasis"
                    ? "Énfasis / negación"
                    : currentDisplay.expression === "warm"
                      ? "Expresión cordial"
                      : "Expresión neutra"}
              </p>
              <p className="text-sm font-semibold text-white truncate">
                {currentDisplay.label}
              </p>
            </div>
          ) : (
            <p className="text-xs font-medium text-slate-300">
              Avatar mediador en espera
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => setDockCollapsed((c) => !c)}
          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-slate-900/95 border border-slate-700 text-xs font-medium text-slate-200 hover:bg-slate-800 shadow-xs pointer-events-auto whitespace-nowrap shrink-0 cursor-pointer"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Mostrar controles</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Ocultar controles</span>
            </>
          )}
        </button>
      </div>

      {/* Bottom-Right PiP Frame Overlay matching WebGL Scissor Rect */}
      {showPip && (
        <div
          style={{ width: pipBox.pipW, height: pipBox.pipH }}
          className="absolute bottom-3 right-3 rounded-xl border-2 border-blue-400/75 pointer-events-none flex flex-col justify-between p-2"
        >
          <span className="self-start px-2 py-0.5 rounded bg-slate-950/90 text-[11px] font-medium text-blue-200 border border-slate-700">
            Primer plano · Manos
          </span>
        </div>
      )}

      {/* Bottom-Left Compact Playback & Camera Dock (never overlaps bottom-right PiP) */}
      {!dockCollapsed && (
        <div className="absolute bottom-3 left-3 flex flex-col gap-2 max-w-[calc(100%-255px)]">
          <div className="rounded-xl bg-slate-900/95 border border-slate-700 shadow-sm px-2.5 py-2 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={timeline.length === 0}
              onClick={() => {
                if (playbackStateRef.current.finished) {
                  handleReplay();
                } else {
                  setIsPlaying((p) => !p);
                }
              }}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-blue-600 text-white text-xs font-medium hover:bg-blue-500 disabled:bg-slate-700 disabled:text-slate-400 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isPlaying && !playbackStateRef.current.finished ? (
                <>
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Pausar</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reproducir</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={timeline.length === 0}
              onClick={handleReplay}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-slate-700 bg-slate-800 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:text-slate-500 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Repetir</span>
            </button>

            <button
              type="button"
              onClick={() => setShowPip((v) => !v)}
              aria-pressed={showPip}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-slate-700 bg-slate-800 text-xs font-medium text-slate-200 hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {showPip ? (
                <>
                  <Eye className="w-3.5 h-3.5 text-blue-400" aria-hidden="true" />
                  <span>Doble pantalla</span>
                </>
              ) : (
                <>
                  <EyeOff className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                  <span>Mostrar zoom manos</span>
                </>
              )}
            </button>

            <div
              className="hidden sm:flex items-center gap-1 bg-slate-800 p-0.5 rounded-lg border border-slate-700"
              role="group"
              aria-label="Vistas de cámara del avatar"
            >
              {(Object.keys(CAMERA_PRESETS) as CameraPreset[]).map((key) => {
                const selected = cameraPreset === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleSelectCamera(key)}
                    aria-pressed={selected}
                    className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selected
                        ? "bg-slate-700 text-white"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    {CAMERA_PRESETS[key].label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {contextLost && (
        <div className="absolute inset-0 bg-slate-900 flex flex-col items-center justify-center p-6 text-center">
          <p className="text-sm font-semibold text-white">
            El contexto gráfico 3D se ha suspendido temporalmente
          </p>
          <p className="text-xs text-slate-300 mt-1">
            Recarga la página o restaura el navegador para reactivar el avatar.
          </p>
        </div>
      )}
    </div>
  );
}
