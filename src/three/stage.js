// One shared renderer, camera and light rig for the whole page.
// Everything 3D is positioned in *screen space* (CSS pixels) and converted
// here, so meshes stay locked to DOM anchors on any viewport size.
import {
  WebGLRenderer, Scene, PerspectiveCamera, NeutralToneMapping, SRGBColorSpace,
  PMREMGenerator, DirectionalLight, HemisphereLight, PlaneGeometry, ShadowMaterial, Mesh,
  PCFSoftShadowMap, MathUtils,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export function supportsWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch {
    return false;
  }
}

export class Stage {
  constructor(canvas, { mobile }) {
    this.mobile = mobile;
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFSoftShadowMap;

    this.scene = new Scene();
    this.camera = new PerspectiveCamera(30, 1, 0.1, 100);
    this.camera.position.set(0, 0, 10);

    // Studio reflections for the glossy wrappers.
    const pmrem = new PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.85;
    pmrem.dispose();

    const hemi = new HemisphereLight(0xfff6ea, 0x6a4a3a, 0.8);
    this.scene.add(hemi);

    const key = new DirectionalLight(0xffffff, 2.2);
    key.position.set(-2, 3, 8);
    key.castShadow = true;
    key.shadow.mapSize.set(mobile ? 1024 : 1536, mobile ? 1024 : 1536);
    const sc = key.shadow.camera;
    sc.left = -7; sc.right = 7; sc.top = 5; sc.bottom = -5; sc.near = 1; sc.far = 20;
    key.shadow.radius = 6;
    key.shadow.blurSamples = 12;
    key.shadow.bias = -0.0015;
    key.shadow.normalBias = 0.02;
    this.scene.add(key);
    this.key = key;

    const rim = new DirectionalLight(0xfff0dc, 0.9);
    rim.position.set(4, 1, -3);
    this.scene.add(rim);

    // Invisible wall behind products that only receives a soft shadow —
    // grounds the packs on the flat DOM colour fields.
    this.shadowPlane = new Mesh(new PlaneGeometry(40, 30), new ShadowMaterial({ opacity: 0.16 }));
    this.shadowPlane.position.z = -1.4;
    this.shadowPlane.receiveShadow = true;
    this.scene.add(this.shadowPlane);

    this.w = 1; this.h = 1;
    this.resize();
  }

  /** Keep ~60fps: lower the pixel ratio on slow frames, raise it again when there is headroom. */
  adapt(ms) {
    this.avg = this.avg ? this.avg * 0.95 + ms * 0.05 : 16.7;
    const now = performance.now();
    if (now - (this.lastAdapt || 0) < 1500) return;
    const max = Math.min(window.devicePixelRatio || 1, this.mobile ? 1.75 : 2);
    let next = this.dpr;
    if (this.avg > 22 && this.dpr > 1) next = Math.max(1, this.dpr - 0.25);
    else if (this.avg < 15 && this.dpr < max) next = Math.min(max, this.dpr + 0.25);
    if (next !== this.dpr) { this.dpr = next; this.renderer.setPixelRatio(next); this.renderer.setSize(this.w, this.h, false); this.lastAdapt = now; }
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.w = w; this.h = h;
    if (!this.dpr) this.dpr = Math.min(window.devicePixelRatio || 1, this.mobile ? 1.5 : 2);
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.visH = 2 * this.camera.position.z * Math.tan(MathUtils.degToRad(this.camera.fov / 2));
    this.visW = this.visH * this.camera.aspect;
  }

  /** CSS px → world units on the z = 0 plane */
  px(sizePx) { return (sizePx / this.h) * this.visH; }

  /** Screen point (CSS px) → world position at depth z. */
  toWorld(x, y, z = 0, out) {
    const k = (this.camera.position.z - z) / this.camera.position.z;
    out.set((x / this.w - 0.5) * this.visW * k, -(y / this.h - 0.5) * this.visH * k, z);
    return out;
  }

  render() { this.renderer.render(this.scene, this.camera); }
}
