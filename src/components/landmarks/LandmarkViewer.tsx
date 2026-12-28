import { useEffect, useRef, useState, type RefObject } from 'react';
import {
  AmbientLight, DirectionalLight, HemisphereLight, InstancedMesh, MathUtils, Mesh, PCFShadowMap, PerspectiveCamera,
  Scene, Spherical, Texture, Vector3, WebGLRenderer, type Material, type Object3D,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Maximize2, Minus, Pause, Play, Plus, RotateCcw, RotateCw } from 'lucide-react';
import { landmarkModels, type CameraView } from '@/data/landmarkModels';
import type { ModelId } from '@/data/placesData';
import { reducedMotion } from '@/lib/motion';
import { buildLineUp, buildModel, lineUp, skyColor } from './models';

const ALL_VIEW: CameraView = { look: [20, 32, -40], distance: 520, around: 3, above: 13 };
const STEP = 25;

interface Engine {
  go: (view: CameraView, instant?: boolean) => void;
  turn: (degrees: number) => void;
  zoom: (factor: number) => void;
  spin: (on: boolean) => void;
}

const dispose = (root: Object3D) =>
  root.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    o.geometry.dispose();
    if (o instanceof InstancedMesh) o.dispose();
    for (const m of [o.material].flat() as Material[]) {
      for (const v of Object.values(m)) if (v instanceof Texture) v.dispose();
      m.dispose();
    }
  });

/** Sets up the scene in `box` and returns the controls, or throws without WebGL. */
function start(box: HTMLElement, model: ModelId | 'all', view: CameraView, spinning: boolean, labels: HTMLElement | null, onTouch: () => void) {
  const renderer = new WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  box.appendChild(renderer.domElement);
  renderer.domElement.style.display = 'block';

  const scene = new Scene();
  scene.background = skyColor;
  const root = model === 'all' ? buildLineUp() : buildModel(model);
  scene.add(root, new HemisphereLight('#eef4fa', '#b9b1a0', 1.35), new AmbientLight('#ffffff', 0.25));

  const reach = view.distance * 0.75;
  const sun = new DirectionalLight('#fff4e2', 1.9);
  sun.position.set(view.look[0] + reach * 0.75, reach, view.look[2] + reach * 0.8);
  sun.target.position.set(...view.look);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: reach * 3.5 });
  sun.shadow.normalBias = reach / 900;
  scene.add(sun, sun.target);

  const camera = new PerspectiveCamera(32, 1, view.distance / 200, view.distance * 8);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.maxPolarAngle = Math.PI * 0.52;
  controls.minDistance = view.distance * 0.08;
  controls.maxDistance = view.distance * 1.9;
  controls.autoRotateSpeed = 0.7;
  controls.autoRotate = spinning;
  // A finger moving up or down still scrolls the page; sideways turns the model.
  renderer.domElement.style.touchAction = 'pan-y';

  // Leave the wheel to the page unless Ctrl or ⌘ is held (which is also what a trackpad pinch sends).
  const wheel = (e: WheelEvent) => {
    if (!e.ctrlKey && !e.metaKey) e.stopPropagation();
  };
  box.addEventListener('wheel', wheel, { capture: true });

  const target = new Vector3();
  const offset = new Spherical();
  let flight: { from: Vector3; to: Vector3; a: Spherical; b: Spherical; began: number } | undefined;

  /** Narrow boxes need to stand further back to fit the same width. */
  const fit = () => Math.max(1, 1.25 / camera.aspect);
  const place = (look: Vector3, s: Spherical) => {
    controls.target.copy(look);
    camera.position.setFromSpherical(s).add(look);
  };
  const spherical = (v: CameraView) =>
    new Spherical(v.distance * fit(), MathUtils.degToRad(90 - v.above), MathUtils.degToRad(v.around));

  const current = () => ({ look: target.copy(controls.target).clone(), s: offset.setFromVector3(camera.position.clone().sub(controls.target)).clone() });
  const fly = (to: Vector3, b: Spherical, instant: boolean) => {
    if (instant || reducedMotion()) {
      flight = undefined;
      place(to, b);
    } else {
      const { look, s } = current();
      // Go the short way round.
      b.theta = s.theta + MathUtils.euclideanModulo(b.theta - s.theta + Math.PI, Math.PI * 2) - Math.PI;
      flight = { from: look, to, a: s, b, began: performance.now() };
    }
    dirty = true;
  };

  let dirty = true;
  let frame = 0;
  const point = new Vector3();
  const draw = (now: number) => {
    frame = requestAnimationFrame(draw);
    if (flight) {
      const t = Math.min(1, (now - flight.began) / 900);
      const e = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
      const { a, b } = flight;
      place(
        point.lerpVectors(flight.from, flight.to, e).clone(),
        new Spherical(MathUtils.lerp(a.radius, b.radius, e), MathUtils.lerp(a.phi, b.phi, e), MathUtils.lerp(a.theta, b.theta, e)),
      );
      dirty = true;
      if (t === 1) flight = undefined;
    }
    if (controls.update() || dirty) {
      renderer.render(scene, camera);
      dirty = false;
      if (labels) {
        const placed = [...(labels.children as HTMLCollectionOf<HTMLElement>)].map((el) => {
          const [x, z, y, across] = lineUp[el.dataset.model as ModelId];
          point.set(x + across, y + 6, z).project(camera);
          const w = el.offsetWidth;
          const left = ((point.x + 1) / 2) * box.clientWidth - w / 2;
          return { el, w, left: MathUtils.clamp(left, 4, Math.max(4, box.clientWidth - w - 4)), bottom: ((1 - point.y) / 2) * box.clientHeight };
        });
        // Lowest first; a name that would cover another moves up above it.
        placed.sort((a, b) => b.bottom - a.bottom);
        placed.forEach((a, i) => {
          for (const b of placed.slice(0, i)) {
            const h = b.el.offsetHeight + 2;
            if (a.left < b.left + b.w + 2 && b.left < a.left + a.w + 2 && Math.abs(a.bottom - b.bottom) < h) a.bottom = b.bottom - h;
          }
          a.el.style.transform = `translate(${a.left}px, ${a.bottom - a.el.offsetHeight}px)`;
        });
      }
    }
  };

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = box;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    dirty = true;
  };
  resize();
  place(new Vector3(...view.look), spherical(view));
  const sizes = new ResizeObserver(resize);
  sizes.observe(box);

  // Nothing is drawn while the model is off screen.
  const seen = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (entry.isIntersecting) frame = requestAnimationFrame(draw);
  });
  seen.observe(box);

  controls.addEventListener('start', () => {
    flight = undefined;
    onTouch();
  });

  const engine: Engine = {
    go: (v, instant = false) => fly(new Vector3(...v.look), spherical(v), instant),
    turn: (degrees) => {
      const { look, s } = current();
      const goal = flight?.b ?? s;
      fly(flight?.to ?? look, new Spherical(goal.radius, goal.phi, goal.theta + MathUtils.degToRad(degrees)), false);
    },
    zoom: (factor) => {
      const { look, s } = current();
      const goal = flight?.b ?? s;
      fly(flight?.to ?? look, new Spherical(MathUtils.clamp(goal.radius * factor, controls.minDistance, controls.maxDistance), goal.phi, goal.theta), false);
    },
    spin: (on) => {
      controls.autoRotate = on;
    },
  };
  const stop = () => {
    cancelAnimationFrame(frame);
    seen.disconnect();
    sizes.disconnect();
    box.removeEventListener('wheel', wheel, { capture: true });
    controls.dispose();
    dispose(root);
    sun.shadow.dispose();
    renderer.dispose();
    // Browsers allow only a few 3D views at once, so give this one back now.
    renderer.forceContextLoss();
    renderer.domElement.remove();
  };
  return { engine, stop };
}

const BUTTON = 'grid h-11 w-11 place-items-center rounded-md bg-white/95 text-ink shadow-sm transition-colors hover:text-sea';

export default function LandmarkViewer({ model, view, label, className = '' }: {
  model: ModelId | 'all';
  /** Where to look from; a new object moves the camera there. */
  view?: CameraView;
  label: string;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const labels = useRef<HTMLUListElement>(null);
  const engine = useRef<Engine | null>(null);
  const [failed, setFailed] = useState(false);
  const [spinning, setSpinning] = useState(() => !reducedMotion());
  const home = model === 'all' ? ALL_VIEW : landmarkModels.find((m) => m.id === model)!.view;

  // One scene per model: the parent gives each its own key.
  useScene(box, labels, engine, model, home, spinning, setFailed, () => setSpinning(false));

  useEffect(() => engine.current?.spin(spinning), [spinning]);
  useEffect(() => {
    if (view) engine.current?.go(view);
  }, [view]);

  const act = (move: (e: Engine) => void) => () => {
    setSpinning(false);
    if (engine.current) move(engine.current);
  };

  return (
    <div className={`relative isolate overflow-hidden rounded-lg bg-sea-mist outline outline-1 -outline-offset-1 outline-ink/10 ${className}`}>
      {failed ? (
        <p role="alert" className="grid h-full place-items-center p-8 text-center text-ink-soft">
          This browser can't show the 3D model. The sizes and photo are still on this page.
        </p>
      ) : (
        <>
          <div ref={box} role="img" aria-label={label} className="h-full w-full cursor-grab active:cursor-grabbing" />
          {model === 'all' && (
            <ul ref={labels} aria-hidden="true" className="pointer-events-none absolute left-0 top-0">
              {landmarkModels.map((m) => (
                <li key={m.id} data-model={m.id} className="absolute left-0 top-0 whitespace-nowrap rounded bg-white/90 px-1.5 py-0.5 text-[11px] font-semibold text-ink sm:text-xs">
                  {m.short}
                </li>
              ))}
            </ul>
          )}
          <div role="group" aria-label="Move the view" className="absolute bottom-3 right-3 flex gap-1.5">
            <button type="button" className={BUTTON} onClick={act((e) => e.turn(-STEP))}>
              <RotateCw className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only">Turn left</span>
            </button>
            <button type="button" className={BUTTON} onClick={act((e) => e.turn(STEP))}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only">Turn right</span>
            </button>
            <button type="button" className={BUTTON} onClick={act((e) => e.zoom(0.75))}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only">Move closer</span>
            </button>
            <button type="button" className={BUTTON} onClick={act((e) => e.zoom(1.33))}>
              <Minus className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only">Move away</span>
            </button>
            <button type="button" className={BUTTON} onClick={act((e) => e.go(home))}>
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only">Show all of it</span>
            </button>
            <button type="button" className={BUTTON} onClick={() => setSpinning((s) => !s)}>
              {spinning ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
              <span className="sr-only">{spinning ? 'Stop turning' : 'Turn slowly'}</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function useScene(
  boxRef: RefObject<HTMLDivElement | null>,
  labelsRef: RefObject<HTMLUListElement | null>,
  engineRef: RefObject<Engine | null>,
  model: ModelId | 'all',
  home: CameraView,
  spinning: boolean,
  onFail: (failed: boolean) => void,
  onTouch: () => void,
) {
  const first = useRef({ spinning, onFail, onTouch });
  useEffect(() => {
    if (!boxRef.current) return;
    const { spinning, onFail, onTouch } = first.current;
    try {
      const scene = start(boxRef.current, model, home, spinning, labelsRef.current, onTouch);
      engineRef.current = scene.engine;
      return () => {
        engineRef.current = null;
        scene.stop();
      };
    } catch (error) {
      console.warn('3D view unavailable', error);
      onFail(true);
    }
  }, [boxRef, labelsRef, engineRef, model, home]);
}
