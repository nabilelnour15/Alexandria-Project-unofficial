/** Runs one 3D view inside a box on the page: loading, camera, light, and the two ways of drawing. */
import { BufferAttribute, BufferGeometry, Color, MathUtils, Spherical, Vector3, WebGLRenderer } from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { CameraView } from '@/data/landmarkModels';
import { reducedMotion } from '@/lib/motion';
import { blueprints, type BuiltId } from '../models';
import { makeSky } from './atmosphere';
import type { Job, Reply } from './builder.worker';
import { loadLooks, type Look, type SurfaceId } from './materials';
import type { Packed } from './pack';
import { Pipeline } from './pipeline';
import type { RayTracer } from './rayTracer';

export type TimeOfDay = 'morning' | 'midday' | 'sunset';
/** The sun's height and direction, and how hazy the air is. */
const TIMES: Record<TimeOfDay, { readonly height: number; readonly turn: number; readonly haze: number }> = {
  morning: { height: 27, turn: 0, haze: 1 },
  midday: { height: 62, turn: -30, haze: 0.7 },
  sunset: { height: 4.5, turn: 28, haze: 1.8 },
};
const BELOW = { sea: new Color('#12464b'), land: new Color('#a8946e') };
/** The ray-traced picture never has more points than this; larger views are scaled up from it. */
const MOST_POINTS = 620_000;

export interface StageEvents {
  /** The model is built and showing. */
  onReady: () => void;
  onFail: (error: unknown) => void;
  /** The visitor moved the model by hand. */
  onTouch: () => void;
  /** How far the ray-traced picture has got, from 0 to 1. */
  onRays: (progress: number) => void;
  /** Ray tracing didn't start or can't run here; the normal view carries on. */
  onRaysFail: () => void;
  /** After each camera move: where a point in the scene lands in the box, in pixels. */
  onMove?: (project: (x: number, y: number, z: number) => readonly [number, number]) => void;
}

export interface Stage {
  go: (view: CameraView, instant?: boolean) => void;
  turn: (degrees: number) => void;
  zoom: (factor: number) => void;
  spin: (on: boolean) => void;
  light: (time: TimeOfDay) => void;
  rays: (on: boolean) => void;
  stop: () => void;
}

const work = (job: Job, stopped: AbortSignal): Promise<Reply> =>
  new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./builder.worker.ts', import.meta.url), { type: 'module' });
    const end = () => worker.terminate();
    stopped.addEventListener('abort', end);
    worker.onmessage = (e: MessageEvent<Reply>) => {
      stopped.removeEventListener('abort', end);
      end();
      resolve(e.data);
    };
    worker.onerror = (e) => {
      end();
      reject(new Error(e.message || 'The model could not be built'));
    };
    worker.postMessage(job);
  });

/** Throws straight away without WebGL 2. */
export function openStage(box: HTMLElement, model: BuiltId, home: CameraView, time: TimeOfDay, on: StageEvents): Stage {
  const renderer = new WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  const canvas = renderer.domElement;
  // Phones and small machines get smaller shadow maps and fewer points.
  const light = window.matchMedia('(pointer: coarse)').matches;
  canvas.style.display = 'block';
  box.appendChild(canvas);

  const ended = new AbortController();
  const fail = (error: unknown) => {
    if (ended.signal.aborted) return;
    stop();
    on.onFail(error);
  };
  const blueprint = blueprints[model];
  let pipe: Pipeline | undefined;
  let looks: Map<SurfaceId, Look> | undefined;
  let tracer: RayTracer | undefined;
  let tracing = false;
  let loadingRays = false;
  let settling = true;
  let spinning = false;
  let visible = false;
  let frame = 0;
  let dirty = true;
  let view = home;
  let flight: { from: Vector3; to: Vector3; a: Spherical; b: Spherical; began: number } | undefined;
  let controls: OrbitControls | undefined;

  // Leave the wheel to the page unless Ctrl or ⌘ is held (which is also what a trackpad pinch sends).
  const wheel = (e: WheelEvent) => {
    if (!e.ctrlKey && !e.metaKey) e.stopPropagation();
  };
  box.addEventListener('wheel', wheel, { capture: true });
  const lost = (e: Event) => {
    e.preventDefault();
    fail(new Error('The graphics chip stopped the 3D view'));
  };
  canvas.addEventListener('webglcontextlost', lost);

  /** Narrow boxes need to stand further back to fit the same width. */
  const fit = () => Math.max(1, 1.25 / pipe!.camera.aspect);
  const spherical = (v: CameraView) => new Spherical(v.distance * fit(), MathUtils.degToRad(90 - v.above), MathUtils.degToRad(v.around));
  const place = (look: Vector3, s: Spherical) => {
    controls!.target.copy(look);
    pipe!.camera.position.setFromSpherical(s).add(look);
  };
  const current = () => ({ look: controls!.target.clone(), s: new Spherical().setFromVector3(pipe!.camera.position.clone().sub(controls!.target)) });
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

  const setLight = () => {
    const { height, turn, haze } = TIMES[time];
    const sky = makeSky(height, blueprint.sunFrom + turn, BELOW[blueprint.on]);
    const before = pipe!.air.skyMap.value;
    pipe!.setSky(sky, haze);
    before?.dispose();
    dirty = true;
  };

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = box;
    if (!pipe || !w || !h) return;
    pipe.resize(w, h, Math.min(window.devicePixelRatio, light ? 1.5 : 2));
    // Narrow boxes start further back, so they may go further too.
    if (controls) controls.maxDistance = home.distance * Math.max(1.6, fit() * 1.15);
    dirty = true;
  };

  const point = new Vector3();
  const project = (x: number, y: number, z: number): readonly [number, number] => {
    point.set(x, y, z).project(pipe!.camera);
    return [((point.x + 1) / 2) * box.clientWidth, ((1 - point.y) / 2) * box.clientHeight];
  };

  const draw = (now: number) => {
    frame = requestAnimationFrame(draw);
    if (!pipe || !controls) return;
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
      dirty = false;
      settling = true;
      pipe.draw(true);
      on.onMove?.(project);
      return;
    }
    if (tracing && tracer) {
      if (settling) {
        settling = false;
        const { width, height } = canvas;
        const scale = Math.min(1, Math.sqrt(MOST_POINTS / (width * height)));
        tracer.restart(width * scale, height * scale);
        on.onRays(0);
      }
      let picture;
      try {
        picture = tracer.step();
      } catch (error) {
        noRays(error);
        return;
      }
      if (picture) {
        pipe.show(picture);
        on.onRays(tracer.progress);
      }
      return;
    }
    pipe.draw(false);
  };
  const run = () => {
    cancelAnimationFrame(frame);
    if (visible && pipe) frame = requestAnimationFrame(draw);
  };

  const sizes = new ResizeObserver(resize);
  // Nothing is drawn while the model is off screen.
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    run();
  });
  seen.observe(box);

  const load = async () => {
    const reply = await work({ model, forRays: false }, ended.signal);
    if (!('arrays' in reply)) return;
    const loaded = await loadLooks(reply.arrays.map((a) => a.id));
    if (ended.signal.aborted) {
      loaded.forEach((l) => l.material.dispose());
      return;
    }
    looks = loaded;
    const parts = new Map(
      reply.arrays.map(({ id, position, normal, uv, color }) => {
        const g = new BufferGeometry();
        g.setAttribute('position', new BufferAttribute(position, 3));
        g.setAttribute('normal', new BufferAttribute(normal, 3));
        g.setAttribute('uv', new BufferAttribute(uv, 2));
        g.setAttribute('color', new BufferAttribute(color, 3));
        g.computeBoundingSphere();
        // The graphics chip has its own copy, so the page doesn't keep one.
        for (const attribute of Object.values(g.attributes)) (attribute as BufferAttribute).onUpload(function (this: BufferAttribute) { this.array = new Float32Array(0); });
        return [id, g] as const;
      }),
    );
    pipe = new Pipeline(renderer, parts, looks, { centre: new Vector3(...blueprint.centre), reach: blueprint.reach, haze: blueprint.haze, floor: blueprint.floor }, light);
    const { camera } = pipe;
    camera.near = home.distance / 200;
    camera.far = home.distance * 60;
    controls = new OrbitControls(camera, canvas);
    // A finger moving up or down still scrolls the page; sideways turns the model. The controls set their own value first.
    canvas.style.touchAction = 'pan-y';
    Object.assign(controls, {
      enableDamping: true, enablePan: false, maxPolarAngle: Math.PI * 0.52, autoRotateSpeed: 0.7, autoRotate: spinning,
      minDistance: home.distance * 0.06,
    });
    controls.addEventListener('start', () => {
      flight = undefined;
      on.onTouch();
    });
    resize();
    setLight();
    place(new Vector3(...view.look), spherical(view));
    sizes.observe(box);
    if (tracing) void loadRays();
    run();
    on.onReady();
  };

  const noRays = (error: unknown) => {
    if (ended.signal.aborted) return;
    console.warn('Ray-traced view unavailable', error);
    tracer?.dispose();
    tracer = undefined;
    tracing = false;
    dirty = true;
    on.onRaysFail();
  };
  const loadRays = async () => {
    if (loadingRays) return;
    loadingRays = true;
    try {
      const [reply, { RayTracer }] = await Promise.all([work({ model, forRays: true }, ended.signal), import('./rayTracer')]);
      if (ended.signal.aborted || !pipe || !looks || tracer) return;
      const packed = (reply as { packed: Packed }).packed;
      tracer = new RayTracer(renderer, pipe.camera, packed, looks, pipe.air, light ? 512 : 1024);
      settling = true;
    } catch (error) {
      noRays(error);
    } finally {
      loadingRays = false;
    }
  };

  load().catch(fail);

  return {
    go: (v, instant = false) => {
      view = v;
      if (pipe) fly(new Vector3(...v.look), spherical(v), instant);
    },
    turn: (degrees) => {
      if (!pipe) return;
      const { look, s } = current();
      const goal = flight?.b ?? s;
      fly(flight?.to ?? look, new Spherical(goal.radius, goal.phi, goal.theta + MathUtils.degToRad(degrees)), false);
    },
    zoom: (factor) => {
      if (!controls) return;
      const { look, s } = current();
      const goal = flight?.b ?? s;
      fly(flight?.to ?? look, new Spherical(MathUtils.clamp(goal.radius * factor, controls.minDistance, controls.maxDistance), goal.phi, goal.theta), false);
    },
    spin: (yes) => {
      spinning = yes;
      if (controls) controls.autoRotate = yes;
    },
    light: (t) => {
      if (time === t) return;
      time = t;
      if (pipe) setLight();
    },
    rays: (yes) => {
      if (tracing === yes) return;
      tracing = yes;
      dirty = true;
      if (yes && pipe && !tracer) void loadRays();
    },
    stop,
  };

  function stop() {
    if (ended.signal.aborted) return;
    ended.abort();
    cancelAnimationFrame(frame);
    seen.disconnect();
    sizes.disconnect();
    box.removeEventListener('wheel', wheel, { capture: true });
    canvas.removeEventListener('webglcontextlost', lost);
    controls?.dispose();
    tracer?.dispose();
    pipe?.air.skyMap.value?.dispose();
    pipe?.dispose();
    renderer.dispose();
    // Browsers allow only a few 3D views at once, so give this one back now.
    renderer.forceContextLoss();
    canvas.remove();
  }
}
