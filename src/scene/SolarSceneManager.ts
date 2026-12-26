import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CameraFocusId } from '../simulation/presentationData';
import { SolarPanelModelSpec, SystemFaultId } from '../simulation/panelModels';
import {
  FIELD_COLS,
  FIELD_PANEL_COUNT,
  FieldSimulationResult,
  PanelWeatherState,
} from '../simulation/pvPhysics';

export type VisualViewMode = 'normal' | 'thermal';

export interface SceneLiveData {
  sunVec: { x: number; y: number; z: number };
  panelTiltX: number;
  panelYawY: number;
  baseG: number;
  effectiveG: number;
  fieldResult: FieldSimulationResult;
  weather: PanelWeatherState[];
  model: SolarPanelModelSpec;
  fault: SystemFaultId;
  selectedPanelIndex: number;
  selectedCellIndex: number | null;
  giantBuildingShade: boolean;
  giantCloudOverField: boolean;
  zoomedOnSix: boolean;
  Il: number;
  D: number;
  poDirection: number;
  mpptEnabled: boolean;
  sunTracking: boolean;
  batterySoc: number;
  batteryTempC: number;
  loadPowerW: number;
  viewMode: VisualViewMode;
}

export interface SceneClickPayload {
  kind: 'cell' | 'panel' | 'hardware';
  panelIndex?: number;
  cellIndex?: number;
  partId?: string;
}

export interface SceneHoverPayload {
  x: number;
  y: number;
  kind: 'cell' | 'hardware' | 'building' | 'cloud' | null;
  panelIndex?: number;
  cellIndex?: number;
  partId?: string;
}

// Reusable scratch objects (Zero GC inside render loop)
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _vec3C = new THREE.Vector3();
const _quatA = new THREE.Quaternion();
const _quatPanel = new THREE.Quaternion();
const _eulerA = new THREE.Euler(0, 0, 0, 'YXZ');
const _mat4 = new THREE.Matrix4();
const _matPanel = new THREE.Matrix4();
const _colorA = new THREE.Color();
const _colorB = new THREE.Color();
const _upVec = new THREE.Vector3(0, 1, 0);

// 12x12 utility array spacing
const COL_SPACING = 2.15;
const ROW_SPACING = 2.05;
const FIELD_ORIGIN_X = -15.5;
const FIELD_ORIGIN_Z = -11.2;

function getPanelXZ(p: number): [number, number] {
  const r = Math.floor(p / FIELD_COLS);
  const c = p % FIELD_COLS;
  return [FIELD_ORIGIN_X + c * COL_SPACING, FIELD_ORIGIN_Z + r * ROW_SPACING];
}

const INTERACTIVE_PANEL_COUNT = 6;
const BG_PANEL_COUNT = FIELD_PANEL_COUNT - INTERACTIVE_PANEL_COUNT;

const CAMERA_PRESETS: Record<
  CameraFocusId,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  overview: { pos: [14.5, 11.8, 19.5], target: [-1.5, 0.9, -0.5] },
  'pv-field': { pos: [-3.5, 14.8, 18.2], target: [-3.5, 0.6, -0.4] },
  'focus-six': { pos: [-6.6, 3.85, -4.4], target: [-10.125, 0.95, -10.8] },
  'selected-panel': { pos: [-3.5, 3.2, 3.4], target: [-3.5, 1.15, 0.0] },
  'selected-cell': { pos: [-3.5, 2.25, 2.1], target: [-3.5, 1.18, 0.0] },
  'tracker-gimbal': { pos: [-1.8, 1.5, 3.2], target: [-3.5, 0.85, 0.0] },
  'boost-converter': { pos: [16.2, 3.2, 3.6], target: [12.5, 0.9, -0.5] },
  'storage-rack': { pos: [17.0, 2.9, 4.2], target: [13.5, 1.0, 0.4] },
  'load-bank': { pos: [16.0, 2.5, 4.8], target: [12.4, 0.6, 1.1] },
};

function createGrassGroundTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#476E35';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 5200; i++) {
    const x = ((i * 73) % 509) + ((i % 7) * 0.4);
    const y = ((i * 137) % 511) + ((i % 5) * 0.5);
    const tone = i % 3;
    ctx.fillStyle =
      tone === 0
        ? 'rgba(92, 134, 62, 0.36)'
        : tone === 1
        ? 'rgba(54, 88, 38, 0.36)'
        : 'rgba(116, 156, 78, 0.24)';
    ctx.fillRect(x, y, 2, 5);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(36, 36);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSolarCellTexture(
  cellHex: string,
  busbarHex: string,
): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = cellHex;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1;
  for (let y = 8; y < size; y += 10) {
    ctx.beginPath();
    ctx.moveTo(2, y);
    ctx.lineTo(size - 2, y);
    ctx.stroke();
  }

  ctx.fillStyle = busbarHex;
  ctx.globalAlpha = 0.72;
  for (const x of [26, 64, 102]) {
    ctx.fillRect(x - 1, 0, 2, size);
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMPPTDisplayTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#071410';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, 248, 120);
  ctx.fillStyle = '#D4AF37';
  ctx.font = '600 18px "IBM Plex Mono", monospace';
  ctx.fillText('Xdimensions MPPT', 18, 34);
  ctx.fillStyle = '#10B981';
  ctx.font = '600 21px "IBM Plex Mono", monospace';
  ctx.fillText('144-ARRAY TRACK', 18, 72);
  ctx.fillStyle = '#38BDF8';
  ctx.font = '500 15px "IBM Plex Mono", monospace';
  ctx.fillText('T=20ms  dD=0.005', 18, 104);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Exact Rainbow FLIR Thermal Palette matching the user's reference image:
 * Cool Blue (#0030B8) -> Cyan (#00C8FF) -> Green (#22E540) -> Yellow (#FAEC15) -> Orange (#F97316) -> Red (#DC2626) -> Hot White-Yellow (#FEF9C3)
 */
function rainbowThermalColor(tempC: number, out: THREE.Color): THREE.Color {
  const t = Math.min(1, Math.max(0, (tempC - 22) / 74));
  if (t < 0.2) {
    _colorA.setHex(0x00249c);
    _colorB.setHex(0x0099ff);
    out.lerpColors(_colorA, _colorB, t / 0.2);
  } else if (t < 0.4) {
    _colorA.setHex(0x0099ff);
    _colorB.setHex(0x00e5a0);
    out.lerpColors(_colorA, _colorB, (t - 0.2) / 0.2);
  } else if (t < 0.6) {
    _colorA.setHex(0x00e5a0);
    _colorB.setHex(0xa3e635);
    out.lerpColors(_colorA, _colorB, (t - 0.4) / 0.2);
  } else if (t < 0.78) {
    _colorA.setHex(0xfacc15);
    _colorB.setHex(0xf97316);
    out.lerpColors(_colorA, _colorB, (t - 0.6) / 0.18);
  } else if (t < 0.92) {
    _colorA.setHex(0xf97316);
    _colorB.setHex(0xdc2626);
    out.lerpColors(_colorA, _colorB, (t - 0.78) / 0.14);
  } else {
    _colorA.setHex(0xdc2626);
    _colorB.setHex(0xfef08a);
    out.lerpColors(_colorA, _colorB, (t - 0.92) / 0.08);
  }
  return out;
}

export class SolarSceneManager {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private isSoftwareGl: boolean;

  private frameId = 0;
  private disposed = false;
  private clock = new THREE.Clock();

  private keyLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private sunOrb!: THREE.Mesh;
  private groundMesh!: THREE.Mesh;
  private groundMat!: THREE.MeshStandardMaterial;
  private grassBlades!: THREE.InstancedMesh;
  private grassBladeMat!: THREE.MeshStandardMaterial;

  // 144-Panel Instanced Field (First 6 Hero Interactive + 138 Outer Liquid-Glass Morphable)
  private pylonInst!: THREE.InstancedMesh;
  private slewInst!: THREE.InstancedMesh;
  private frameInst!: THREE.InstancedMesh;
  private frameMat!: THREE.MeshPhysicalMaterial;
  private cellInst!: THREE.InstancedMesh;
  private cellMat!: THREE.MeshPhysicalMaterial;

  private bgFrameInst!: THREE.InstancedMesh;
  private bgFrameMat!: THREE.MeshPhysicalMaterial;
  private bgCellInst!: THREE.InstancedMesh;
  private bgCellMat!: THREE.MeshPhysicalMaterial;

  private panelShadeInst!: THREE.InstancedMesh; // 144 shade overlays
  private panelCloudInst!: THREE.InstancedMesh; // 144 local clouds
  private selectionOutline!: THREE.LineSegments;

  // Giant Building Shade & Giant Whole-Field Cloud
  private giantBuildingGroup!: THREE.Group;
  private giantBuildingMat!: THREE.MeshStandardMaterial;
  private giantCloudGroup!: THREE.Group;
  private buildingRaiseProgress = 0;
  private cloudRaiseProgress = 0;
  private liquidGlassMix = 0;

  // Equipment skid dynamic refs
  private combinerBeaconMat!: THREE.MeshStandardMaterial;
  private inductorMat!: THREE.MeshStandardMaterial;
  private mosfetMat!: THREE.MeshStandardMaterial;
  private mpptStatusMat!: THREE.MeshStandardMaterial;
  private batterySocBarMats: THREE.MeshStandardMaterial[] = [];
  private batteryRackMat!: THREE.MeshStandardMaterial;
  private loadCoilMat!: THREE.MeshStandardMaterial;

  // Flow particles
  private fieldFlowParticles!: THREE.InstancedMesh;
  private storageFlowParticles!: THREE.InstancedMesh;
  private fieldCurves: THREE.CatmullRomCurve3[] = [];
  private storageCurve!: THREE.CatmullRomCurve3;
  private flowPhase = 0;

  // Camera & Tracker interpolation
  private cameraTransitionActive = false;
  private targetCamPos = new THREE.Vector3();
  private targetControlsCenter = new THREE.Vector3();
  private currentYaw = 0;
  private currentTilt = 0.52;
  private lastUpdatedYaw = -99;
  private lastUpdatedTilt = -99;
  private activeModelId = '';
  private currentViewMode: VisualViewMode = 'normal';

  // Raycasting
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private interactables: THREE.Object3D[] = [];
  private pointerDownPos = { x: 0, y: 0 };
  private onSceneClick: (payload: SceneClickPayload) => void;
  private onHoverInfo: (payload: SceneHoverPayload) => void;
  private onFirstFrame?: () => void;
  private firstFrameFired = false;
  private liveData!: SceneLiveData;

  // Precomputed cell local offsets (60 cells)
  private cellLocalOffsets: [number, number][] = [];

  constructor(
    container: HTMLElement,
    initialData: SceneLiveData,
    onClick: (payload: SceneClickPayload) => void,
    onHover: (payload: SceneHoverPayload) => void,
    onFirstFrame?: () => void,
  ) {
    this.container = container;
    this.liveData = initialData;
    this.activeModelId = initialData.model.id;
    this.onSceneClick = onClick;
    this.onHoverInfo = onHover;
    this.onFirstFrame = onFirstFrame;

    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.5),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xe6edf2);
    this.scene.fog = new THREE.FogExp2(0xe6edf2, 0.0085);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(44, w / h, 0.2, 220);
    this.camera.position.set(...CAMERA_PRESETS.overview.pos);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...CAMERA_PRESETS.overview.target);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.03;
    this.controls.minDistance = 1.4;
    this.controls.maxDistance = 58;
    this.controls.enableZoom = false;
    this.controls.addEventListener('start', () => {
      this.cameraTransitionActive = false;
    });

    this.setupLighting();
    this.buildGreenGrassField();
    this.build144PanelField();
    this.buildGiantShadeBuilding();
    this.buildGiantFieldCloud();
    this.buildEquipmentSkid();
    this.buildCablesAndParticles();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    window.addEventListener('resize', this.handleResize);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.addEventListener('pointerleave', this.handlePointerLeave);
    this.renderer.domElement.addEventListener('pointercancel', this.handlePointerLeave);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);

    this.tick();
  }

  private setupLighting() {
    this.hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x476e35, 0.9);
    this.hemiLight.position.set(0, 30, 0);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff5e4, 2.25);
    this.keyLight.position.set(8, 22, 16);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 90;
    const d = 24;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0006;
    this.keyLight.shadow.normalBias = 0.03;
    this.scene.add(this.keyLight);

    const rim = new THREE.DirectionalLight(0xcbd5e1, 0.55);
    rim.position.set(-18, 8, -14);
    this.scene.add(rim);

    this.sunOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.85, 24, 24),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b }),
    );
    this.scene.add(this.sunOrb);
  }

  private buildGreenGrassField() {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const grassTex = createGrassGroundTexture();
    grassTex.anisotropy = maxAniso;

    const groundGeo = new THREE.CircleGeometry(95, 72);
    groundGeo.rotateX(-Math.PI / 2);
    this.groundMat = new THREE.MeshStandardMaterial({
      map: grassTex,
      roughness: 0.95,
      metalness: 0.0,
    });
    this.groundMesh = new THREE.Mesh(groundGeo, this.groundMat);
    this.groundMesh.receiveShadow = true;
    this.scene.add(this.groundMesh);

    // 2,400 Instanced 3D Grass Blades around the 144-panel solar farm
    const bladeShape = new THREE.ConeGeometry(0.03, 0.22, 3);
    bladeShape.translate(0, 0.11, 0);
    this.grassBladeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.85,
    });
    const bladeCount = 2400;
    this.grassBlades = new THREE.InstancedMesh(
      bladeShape,
      this.grassBladeMat,
      bladeCount,
    );
    this.grassBlades.instanceColor = new THREE.InstancedBufferAttribute(
      new Float32Array(bladeCount * 3),
      3,
    );

    let seed = 31;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < bladeCount; i++) {
      let rx = (rand() - 0.5) * 44;
      let rz = (rand() - 0.5) * 34;
      // Keep equipment skid concrete pad clear
      if (rx > 11.2 && rx < 15.8 && rz > -2.5 && rz < 2.5) {
        rx -= 6;
      }
      const sy = 0.75 + rand() * 0.7;
      const sxz = 0.85 + rand() * 0.35;
      _vec3A.set(rx, 0, rz);
      _quatA.setFromEuler(
        new THREE.Euler(
          (rand() - 0.5) * 0.25,
          rand() * Math.PI * 2,
          (rand() - 0.5) * 0.25,
        ),
      );
      _mat4.compose(_vec3A, _quatA, _vec3B.set(sxz, sy, sxz));
      this.grassBlades.setMatrixAt(i, _mat4);
      const gShade = 0.38 + rand() * 0.26;
      _colorA.setRGB(gShade * 0.52, gShade * 0.96, gShade * 0.3);
      this.grassBlades.setColorAt(i, _colorA);
    }
    this.grassBlades.instanceMatrix.needsUpdate = true;
    this.grassBlades.instanceColor.needsUpdate = true;
    this.grassBlades.computeBoundingSphere();
    this.scene.add(this.grassBlades);

    // Crushed stone service road connecting PV field to Equipment Skid
    const road = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.03, 25),
      new THREE.MeshStandardMaterial({ color: 0xcbd0c8, roughness: 0.92 }),
    );
    road.position.set(10.1, 0.015, 0);
    road.receiveShadow = true;
    this.scene.add(road);
  }

  private build144PanelField() {
    const darkSteel = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.72,
      roughness: 0.36,
    });
    const copperActuator = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      metalness: 0.78,
      roughness: 0.25,
    });

    // 144 Pylons
    const pylonGeo = new THREE.CylinderGeometry(0.065, 0.09, 0.76, 10);
    pylonGeo.translate(0, 0.38, 0);
    this.pylonInst = new THREE.InstancedMesh(
      pylonGeo,
      darkSteel,
      FIELD_PANEL_COUNT,
    );
    this.pylonInst.castShadow = !this.isSoftwareGl;

    // 144 Slew Rings
    const slewGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.07, 12);
    this.slewInst = new THREE.InstancedMesh(
      slewGeo,
      copperActuator,
      FIELD_PANEL_COUNT,
    );

    // First 6 Hero Panel Frames (Always crisp & interactive)
    const panelW = 1.66;
    const panelH = 1.04;
    this.frameMat = new THREE.MeshPhysicalMaterial({
      color: this.liveData.model.frameHex,
      metalness: 0.82,
      roughness: 0.28,
    });
    const frameGeo = new THREE.BoxGeometry(panelW + 0.04, 0.038, panelH + 0.04);
    this.frameInst = new THREE.InstancedMesh(
      frameGeo,
      this.frameMat,
      INTERACTIVE_PANEL_COUNT,
    );
    this.frameInst.castShadow = !this.isSoftwareGl;
    this.frameInst.receiveShadow = true;
    this.frameInst.frustumCulled = false;

    // Outer 138 Background Panel Frames (Morph to Liquid Glass when zoomed on the 6)
    this.bgFrameMat = new THREE.MeshPhysicalMaterial({
      color: this.liveData.model.frameHex,
      metalness: 0.62,
      roughness: 0.28,
      clearcoat: 1.0,
    });
    this.bgFrameInst = new THREE.InstancedMesh(
      frameGeo,
      this.bgFrameMat,
      BG_PANEL_COUNT,
    );
    this.bgFrameInst.castShadow = !this.isSoftwareGl;
    this.bgFrameInst.receiveShadow = true;
    this.bgFrameInst.frustumCulled = false;

    // Place static pylons
    for (let p = 0; p < FIELD_PANEL_COUNT; p++) {
      const [px, pz] = getPanelXZ(p);
      _mat4.makeTranslation(px, 0, pz);
      this.pylonInst.setMatrixAt(p, _mat4);
    }
    this.pylonInst.instanceMatrix.needsUpdate = true;
    this.pylonInst.computeBoundingSphere();
    this.pylonInst.userData = { kind: 'hardware', partId: 'tracker_gimbal' };
    this.scene.add(this.pylonInst);
    this.scene.add(this.slewInst);
    this.scene.add(this.frameInst);
    this.scene.add(this.bgFrameInst);
    this.interactables.push(this.pylonInst);

    // Individual Clickable & Thermally Colorable Silicon Cells
    const cols = 10;
    const rows = 6;
    const cellW = (panelW - 0.07) / cols - 0.008;
    const cellH = (panelH - 0.07) / rows - 0.008;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = (c - (cols - 1) / 2) * (cellW + 0.008);
        const cz = (r - (rows - 1) / 2) * (cellH + 0.008);
        this.cellLocalOffsets.push([cx, cz]);
      }
    }

    const cellTex = createSolarCellTexture(
      this.liveData.model.cellHex,
      this.liveData.model.busbarHex,
    );
    cellTex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();

    const cellGeo = new THREE.PlaneGeometry(cellW, cellH);
    cellGeo.rotateX(-Math.PI / 2);
    this.cellMat = new THREE.MeshPhysicalMaterial({
      map: cellTex,
      color: 0xffffff,
      metalness: 0.3,
      roughness: 0.16,
      clearcoat: 0.8,
    });

    // First 6 panels: 360 interactive cells
    const heroCellsCount = INTERACTIVE_PANEL_COUNT * 60;
    this.cellInst = new THREE.InstancedMesh(cellGeo, this.cellMat, heroCellsCount);
    this.cellInst.instanceColor = new THREE.InstancedBufferAttribute(
      new Float32Array(heroCellsCount * 3),
      3,
    );
    for (let i = 0; i < heroCellsCount; i++) {
      this.cellInst.setColorAt(i, _colorA.setHex(0xffffff));
    }
    this.cellInst.instanceColor.needsUpdate = true;
    this.cellInst.frustumCulled = false;
    this.cellInst.userData = { kind: 'cell', interactive: true };
    this.scene.add(this.cellInst);
    this.interactables.push(this.cellInst);

    // Remaining 138 panels: 8,280 cells (smoothly morphs into iPhone Liquid Glass)
    this.bgCellMat = new THREE.MeshPhysicalMaterial({
      map: cellTex,
      color: 0xffffff,
      metalness: 0.25,
      roughness: 0.16,
      clearcoat: 1.0,
      ior: 1.48,
    });
    const bgCellsCount = BG_PANEL_COUNT * 60;
    this.bgCellInst = new THREE.InstancedMesh(cellGeo, this.bgCellMat, bgCellsCount);
    this.bgCellInst.instanceColor = new THREE.InstancedBufferAttribute(
      new Float32Array(bgCellsCount * 3),
      3,
    );
    for (let i = 0; i < bgCellsCount; i++) {
      this.bgCellInst.setColorAt(i, _colorA.setHex(0xffffff));
    }
    this.bgCellInst.instanceColor.needsUpdate = true;
    this.bgCellInst.frustumCulled = false;
    this.bgCellInst.userData = { kind: 'cell', interactive: false };
    this.scene.add(this.bgCellInst);
    this.interactables.push(this.bgCellInst);

    // 144 Panel-level Shade Canopies (hidden by scale 0 unless panelShade = true)
    const shadeGeo = new THREE.BoxGeometry(panelW + 0.06, 0.025, panelH + 0.06);
    this.panelShadeInst = new THREE.InstancedMesh(
      shadeGeo,
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        transparent: true,
        opacity: 0.68,
      }),
      FIELD_PANEL_COUNT,
    );
    this.panelShadeInst.frustumCulled = false;
    this.scene.add(this.panelShadeInst);

    // 144 Panel-level Localized Cloud Puffs
    const cloudGeo = new THREE.SphereGeometry(0.65, 12, 10);
    cloudGeo.scale(1.45, 0.55, 1.15);
    this.panelCloudInst = new THREE.InstancedMesh(
      cloudGeo,
      new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.95,
        transparent: true,
        opacity: 0.86,
      }),
      FIELD_PANEL_COUNT,
    );
    this.panelCloudInst.frustumCulled = false;
    this.scene.add(this.panelCloudInst);

    // Active Selected Panel Gold Perimeter Outline
    const selEdges = new THREE.EdgesGeometry(
      new THREE.BoxGeometry(panelW + 0.1, 0.07, panelH + 0.1),
    );
    this.selectionOutline = new THREE.LineSegments(
      selEdges,
      new THREE.LineBasicMaterial({ color: 0xf59e0b }),
    );
    this.scene.add(this.selectionOutline);
  }

  private buildGiantShadeBuilding() {
    this.giantBuildingGroup = new THREE.Group();
    // Positioned south/sunward of the 144-panel field to cast a sweeping shadow over every panel
    this.giantBuildingGroup.position.set(-3.5, -24, 15.8);
    this.giantBuildingGroup.userData = { kind: 'building' };

    this.giantBuildingMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.6,
      metalness: 0.35,
    });
    const glassFacadeMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      metalness: 0.85,
      roughness: 0.12,
      clearcoat: 1.0,
    });

    // Main Giant Tower Mass (wide enough to cover all 12 columns!)
    const tower = new THREE.Mesh(
      new THREE.BoxGeometry(29.5, 21.0, 5.2),
      this.giantBuildingMat,
    );
    tower.position.y = 10.5;
    tower.castShadow = !this.isSoftwareGl;
    tower.receiveShadow = true;
    this.giantBuildingGroup.add(tower);

    // Reflective Architectural Curtain Wall Strips
    for (let f = 0; f < 6; f++) {
      const band = new THREE.Mesh(
        new THREE.BoxGeometry(29.6, 1.85, 5.28),
        glassFacadeMat,
      );
      band.position.y = 2.6 + f * 3.1;
      band.castShadow = !this.isSoftwareGl;
      this.giantBuildingGroup.add(band);
    }

    // Crown Parapet
    const crown = new THREE.Mesh(
      new THREE.BoxGeometry(30.0, 0.8, 5.6),
      new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.8, roughness: 0.25 }),
    );
    crown.position.y = 21.4;
    this.giantBuildingGroup.add(crown);

    this.giantBuildingGroup.traverse((o) => {
      o.userData = { kind: 'building' };
    });
    this.scene.add(this.giantBuildingGroup);
    this.interactables.push(this.giantBuildingGroup);
  }

  private buildGiantFieldCloud() {
    this.giantCloudGroup = new THREE.Group();
    this.giantCloudGroup.position.set(-3.5, 16, -0.5);

    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.96,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });

    const lobes: [number, number, number, number, number][] = [
      [-10, 0.4, -4, 5.2, 2.2],
      [-3.5, 1.1, -1.5, 6.8, 2.8],
      [4.2, 0.6, -3.5, 5.6, 2.3],
      [-7.5, 0.2, 4.5, 5.5, 2.1],
      [1.0, 0.9, 4.0, 6.2, 2.5],
      [7.8, 0.3, 2.5, 4.8, 2.0],
    ];
    for (const [x, y, z, rx, ry] of lobes) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 14), cloudMat);
      m.position.set(x, y, z);
      m.scale.set(rx, ry, rx * 0.82);
      m.castShadow = !this.isSoftwareGl;
      m.userData = { kind: 'cloud' };
      this.giantCloudGroup.add(m);
    }
    this.scene.add(this.giantCloudGroup);
    this.interactables.push(this.giantCloudGroup);
  }

  private buildEquipmentSkid() {
    const skid = new THREE.Group();
    skid.position.set(13.2, 0, -0.3);
    this.scene.add(skid);

    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(3.6, 0.16, 4.2),
      new THREE.MeshStandardMaterial({ color: 0xc2c5ca, roughness: 0.88 }),
    );
    pad.position.y = 0.08;
    pad.receiveShadow = true;
    pad.castShadow = true;
    skid.add(pad);

    const cabinetSteel = new THREE.MeshStandardMaterial({
      color: 0x1e252e,
      metalness: 0.72,
      roughness: 0.34,
    });
    const aluminumMat = new THREE.MeshPhysicalMaterial({
      color: 0xcbd5e1,
      metalness: 0.88,
      roughness: 0.22,
    });
    const copperMat = new THREE.MeshPhysicalMaterial({
      color: 0xc86428,
      metalness: 0.9,
      roughness: 0.22,
    });

    // 1. DC Combiner Box
    const combinerGroup = new THREE.Group();
    combinerGroup.position.set(-1.1, 0.16, -1.15);
    const combBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.95, 0.5),
      new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.5, roughness: 0.4 }),
    );
    combBox.position.y = 0.475;
    combBox.castShadow = true;
    this.combinerBeaconMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 0.75,
    });
    const combBeacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 0.09, 16),
      this.combinerBeaconMat,
    );
    combBeacon.position.set(0.22, 0.99, 0.1);
    combinerGroup.add(combBox, combBeacon);
    combinerGroup.traverse((o) => {
      o.userData = { kind: 'hardware', partId: 'combiner_box' };
    });
    skid.add(combinerGroup);
    this.interactables.push(combinerGroup);

    // 2. Boost Converter & P&O MPPT Cabinet
    const boostGroup = new THREE.Group();
    boostGroup.position.set(-0.05, 0.16, -0.75);
    const boostChassis = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 1.45, 0.82),
      cabinetSteel,
    );
    boostChassis.position.y = 0.725;
    boostChassis.castShadow = true;
    boostGroup.add(boostChassis);

    const lcd = new THREE.Mesh(
      new THREE.PlaneGeometry(0.62, 0.31),
      new THREE.MeshBasicMaterial({ map: createMPPTDisplayTexture() }),
    );
    lcd.position.set(0, 1.15, 0.415);
    boostGroup.add(lcd);

    this.inductorMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.45,
      emissive: 0xd9531e,
      emissiveIntensity: 0.15,
    });
    const torusL = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.045, 14, 28),
      this.inductorMat,
    );
    torusL.position.set(-0.24, 0.7, 0.44);
    const coilWrap = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.05, 10, 24),
      copperMat,
    );
    coilWrap.scale.set(0.95, 0.95, 0.5);
    coilWrap.position.copy(torusL.position);
    boostGroup.add(torusL, coilWrap);

    for (const cx of [0.06, 0.28]) {
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.07, 0.07, 0.28, 18),
        aluminumMat,
      );
      cap.position.set(cx, 0.68, 0.44);
      boostGroup.add(cap);
    }

    this.mosfetMat = new THREE.MeshStandardMaterial({
      color: 0xd9531e,
      emissive: 0xd9531e,
      emissiveIntensity: 0.85,
    });
    const pwmLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.035, 0.025),
      this.mosfetMat,
    );
    pwmLed.position.set(-0.18, 0.42, 0.43);

    this.mpptStatusMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 0.9,
    });
    const mpptLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.035, 0.025),
      this.mpptStatusMat,
    );
    mpptLed.position.set(0.18, 0.42, 0.43);
    boostGroup.add(pwmLed, mpptLed);

    boostGroup.traverse((o) => {
      o.userData = { kind: 'hardware', partId: 'boost_cabinet' };
    });
    skid.add(boostGroup);
    this.interactables.push(boostGroup);

    // 3. 48V LiFePO4 Battery Storage Rack
    const battGroup = new THREE.Group();
    battGroup.position.set(1.05, 0.16, 0.3);
    this.batteryRackMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.7,
      roughness: 0.32,
      emissive: 0xdc2626,
      emissiveIntensity: 0,
    });
    const rackFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 1.85, 0.9),
      this.batteryRackMat,
    );
    rackFrame.position.y = 0.925;
    rackFrame.castShadow = true;
    battGroup.add(rackFrame);

    this.batterySocBarMats = [];
    for (let m = 0; m < 4; m++) {
      const drawer = new THREE.Mesh(
        new THREE.BoxGeometry(0.82, 0.34, 0.05),
        new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.35 }),
      );
      drawer.position.set(0, 0.34 + m * 0.39, 0.45);
      battGroup.add(drawer);

      const barMat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x10b981,
        emissiveIntensity: 0.85,
      });
      const socBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.045, 0.025),
        barMat,
      );
      socBar.position.set(0, 0.34 + m * 0.39, 0.48);
      battGroup.add(socBar);
      this.batterySocBarMats.push(barMat);
    }
    battGroup.traverse((o) => {
      o.userData = { kind: 'hardware', partId: 'storage_rack' };
    });
    skid.add(battGroup);
    this.interactables.push(battGroup);

    // 4. 50 Ohm Power Load Bank
    const loadGroup = new THREE.Group();
    loadGroup.position.set(-0.45, 0.16, 1.25);
    const loadChassis = new THREE.Mesh(
      new THREE.BoxGeometry(1.25, 0.52, 0.65),
      cabinetSteel,
    );
    loadChassis.position.y = 0.26;
    loadChassis.castShadow = true;
    loadGroup.add(loadChassis);

    this.loadCoilMat = new THREE.MeshStandardMaterial({
      color: 0x9ca3af,
      roughness: 0.55,
      emissive: 0xd9531e,
      emissiveIntensity: 0.15,
    });
    for (const lx of [-0.3, 0.0, 0.3]) {
      const tube = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.075, 0.48, 16),
        this.loadCoilMat,
      );
      tube.rotation.x = Math.PI / 2;
      tube.position.set(lx, 0.56, 0);
      loadGroup.add(tube);
    }
    loadGroup.traverse((o) => {
      o.userData = { kind: 'hardware', partId: 'load_bank' };
    });
    skid.add(loadGroup);
    this.interactables.push(loadGroup);
  }

  private buildCablesAndParticles() {
    const cableMatA = new THREE.MeshStandardMaterial({ color: 0xb93815, roughness: 0.48 });
    const cableMatB = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.52 });

    // North Half Trunk (Rows 1-6) -> Combiner
    const curveA = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-15.5, 0.12, -6.0),
      new THREE.Vector3(-2.0, 0.12, -6.0),
      new THREE.Vector3(8.5, 0.12, -5.0),
      new THREE.Vector3(12.1, 0.45, -1.5),
    ]);
    this.scene.add(new THREE.Mesh(new THREE.TubeGeometry(curveA, 48, 0.04, 8, false), cableMatA));

    // South Half Trunk (Rows 7-12) -> Combiner
    const curveB = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-15.5, 0.12, 6.0),
      new THREE.Vector3(-2.0, 0.12, 6.0),
      new THREE.Vector3(8.5, 0.12, 4.0),
      new THREE.Vector3(12.1, 0.45, -1.2),
    ]);
    this.scene.add(new THREE.Mesh(new THREE.TubeGeometry(curveB, 48, 0.04, 8, false), cableMatB));
    this.fieldCurves = [curveA, curveB];

    this.storageCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(12.1, 0.55, -1.35),
      new THREE.Vector3(13.15, 0.85, -1.05),
      new THREE.Vector3(14.25, 0.85, 0.0),
      new THREE.Vector3(12.75, 0.55, 0.95),
    ]);
    this.scene.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(this.storageCurve, 32, 0.04, 8, false),
        new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.35 }),
      ),
    );

    const pGeo = new THREE.SphereGeometry(0.06, 10, 10);
    this.fieldFlowParticles = new THREE.InstancedMesh(
      pGeo,
      new THREE.MeshBasicMaterial({ color: 0xf59e0b }),
      40,
    );
    this.fieldFlowParticles.frustumCulled = false;
    this.scene.add(this.fieldFlowParticles);

    this.storageFlowParticles = new THREE.InstancedMesh(
      pGeo,
      new THREE.MeshBasicMaterial({ color: 0x10b981 }),
      18,
    );
    this.storageFlowParticles.frustumCulled = false;
    this.scene.add(this.storageFlowParticles);
  }

  public updateLiveState(next: SceneLiveData) {
    this.liveData = next;

    if (next.model.id !== this.activeModelId) {
      this.activeModelId = next.model.id;
      const newTex = createSolarCellTexture(
        next.model.cellHex,
        next.model.busbarHex,
      );
      newTex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
      this.cellMat.map?.dispose();
      this.cellMat.map = newTex;
      this.cellMat.needsUpdate = true;
      this.bgCellMat.map = newTex;
      this.bgCellMat.needsUpdate = true;
      this.frameMat.color.set(next.model.frameHex);
    }

    if (next.viewMode !== this.currentViewMode) {
      this.currentViewMode = next.viewMode;
      if (next.viewMode === 'thermal') {
        this.scene.background = new THREE.Color(0x061028);
        this.scene.fog = new THREE.FogExp2(0x061028, 0.01);
        this.groundMat.color.setHex(0x16387a);
        this.grassBladeMat.color.setHex(0x2856a8);
      } else {
        this.scene.background = new THREE.Color(0xe6edf2);
        this.scene.fog = new THREE.FogExp2(0xe6edf2, 0.0085);
        this.groundMat.color.setHex(0xffffff);
        this.grassBladeMat.color.setHex(0xffffff);
      }
    }
  }

  public focusCamera(
    focusId: CameraFocusId,
    panelIdx?: number,
    cellIdx?: number | null,
  ) {
    if (focusId === 'selected-panel' && panelIdx !== undefined) {
      const [px, pz] = getPanelXZ(panelIdx);
      this.targetControlsCenter.set(px, 1.0, pz);
      this.targetCamPos.set(px + 0.85, 2.55, pz + 2.55);
      this.cameraTransitionActive = true;
      return;
    }
    if (
      focusId === 'selected-cell' &&
      panelIdx !== undefined &&
      cellIdx !== null &&
      cellIdx !== undefined
    ) {
      const [px, pz] = getPanelXZ(panelIdx);
      this.targetControlsCenter.set(px, 1.05, pz);
      this.targetCamPos.set(px + 0.3, 2.0, pz + 1.55);
      this.cameraTransitionActive = true;
      return;
    }
    const preset = CAMERA_PRESETS[focusId];
    this.targetCamPos.set(...preset.pos);
    this.targetControlsCenter.set(...preset.target);
    this.cameraTransitionActive = true;
  }

  public setWheelZoomEnabled(enabled: boolean) {
    this.controls.enableZoom = enabled;
  }

  public zoomBy(factor: number) {
    this.cameraTransitionActive = false;
    const offset = this.camera.position.clone().sub(this.controls.target);
    const dist = offset.length();
    const nextDist = THREE.MathUtils.clamp(
      dist * factor,
      this.controls.minDistance,
      this.controls.maxDistance,
    );
    offset.setLength(nextDist);
    this.camera.position.copy(this.controls.target).add(offset);
  }

  private handleResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private clearHover = () => {
    this.lastHover = 0;
    this.renderer.domElement.style.cursor = 'grab';
    this.onHoverInfo({ x: 0, y: 0, kind: null });
  };

  private handlePointerLeave = () => {
    this.clearHover();
  };

  private handlePointerDown = (e: PointerEvent) => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
    this.clearHover();
  };

  private handlePointerUp = (e: PointerEvent) => {
    const dist = Math.hypot(
      e.clientX - this.pointerDownPos.x,
      e.clientY - this.pointerDownPos.y,
    );
    if (dist > 6) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.interactables, true);
    if (hits.length > 0) {
      const hit = hits[0];
      let obj: THREE.Object3D | null = hit.object;
      while (obj && !obj.userData.kind) {
        obj = obj.parent;
      }
      if (!obj) return;
      const { kind, partId, interactive } = obj.userData;
      if (kind === 'cell' && hit.instanceId !== undefined) {
        if (!interactive) return; // Interaction restricted strictly to the first 6 panels!
        const panelIndex = Math.floor(hit.instanceId / 60);
        const cellIndex = hit.instanceId % 60;
        this.onSceneClick({ kind: 'cell', panelIndex, cellIndex });
      } else if (kind === 'hardware' && hit.instanceId !== undefined && partId === 'tracker_gimbal') {
        if (hit.instanceId >= INTERACTIVE_PANEL_COUNT) return;
        this.onSceneClick({ kind: 'panel', panelIndex: hit.instanceId });
      } else if (kind === 'hardware') {
        this.onSceneClick({ kind: 'hardware', partId });
      }
    }
  };

  private lastHover = 0;
  private handlePointerMove = (e: PointerEvent) => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (
      rect.width <= 0 ||
      rect.height <= 0 ||
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    ) {
      this.clearHover();
      return;
    }
    const now = performance.now();
    if (now - this.lastHover < 45) return;
    this.lastHover = now;
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.interactables, true);
    if (hits.length > 0) {
      const hit = hits[0];
      let obj: THREE.Object3D | null = hit.object;
      while (obj && !obj.userData.kind) {
        obj = obj.parent;
      }
      if (obj) {
        const { kind, partId, interactive } = obj.userData;
        if (kind === 'cell' && hit.instanceId !== undefined) {
          const panelIndex = interactive
            ? Math.floor(hit.instanceId / 60)
            : INTERACTIVE_PANEL_COUNT + Math.floor(hit.instanceId / 60);
          this.renderer.domElement.style.cursor = interactive ? 'pointer' : 'grab';
          this.onHoverInfo({
            x: e.clientX,
            y: e.clientY,
            kind: 'cell',
            panelIndex,
            cellIndex: hit.instanceId % 60,
          });
          return;
        }
        this.renderer.domElement.style.cursor = 'pointer';
        if (kind === 'hardware') {
          this.onHoverInfo({
            x: e.clientX,
            y: e.clientY,
            kind: 'hardware',
            partId,
            panelIndex: hit.instanceId,
          });
          return;
        }
        if (kind === 'building' || kind === 'cloud') {
          this.onHoverInfo({ x: e.clientX, y: e.clientY, kind });
          return;
        }
      }
    }
    this.renderer.domElement.style.cursor = 'grab';
    this.onHoverInfo({ x: e.clientX, y: e.clientY, kind: null });
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
  };

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;
    const delta = Math.min(this.clock.getDelta(), 0.1);
    const d = this.liveData;

    // 1. Update Sun & Sky Lighting
    _vec3A.set(d.sunVec.x, d.sunVec.y, d.sunVec.z).normalize();
    this.sunOrb.position.copy(_vec3A).multiplyScalar(32);
    this.keyLight.position.copy(_vec3A).multiplyScalar(28);
    this.keyLight.intensity = 1.0 + Math.min(1.1, d.baseG / 1000) * 1.4;

    // 2. Giant Shade Building & Giant Cloud smooth transitions
    const targetB = d.giantBuildingShade ? 1 : 0;
    this.buildingRaiseProgress = THREE.MathUtils.damp(
      this.buildingRaiseProgress,
      targetB,
      4.5,
      delta,
    );
    // Position building between the solar field center (-3.5, -0.3) and sun vector so shadow falls over field!
    this.giantBuildingGroup.position.set(
      -3.5 + _vec3A.x * 16.5,
      -24 + this.buildingRaiseProgress * 24,
      -0.3 + _vec3A.z * 16.5,
    );
    this.giantBuildingGroup.rotation.y = Math.atan2(_vec3A.x, _vec3A.z);
    this.giantBuildingGroup.visible = this.buildingRaiseProgress > 0.01;

    const targetC = d.giantCloudOverField ? 1 : 0;
    this.cloudRaiseProgress = THREE.MathUtils.damp(
      this.cloudRaiseProgress,
      targetC,
      3.8,
      delta,
    );
    this.giantCloudGroup.visible = this.cloudRaiseProgress > 0.01;
    this.giantCloudGroup.position.set(
      -3.5 + Math.sin(this.clock.elapsedTime * 0.25) * 1.1,
      8.5 + (1 - this.cloudRaiseProgress) * 9,
      -0.3,
    );
    this.giantCloudGroup.children.forEach((m) => {
      const mat = (m as THREE.Mesh).material as THREE.MeshStandardMaterial;
      mat.opacity = this.cloudRaiseProgress * 0.88;
    });

    // 2B. Liquid Glass transition for outer 138 background panels when zoomed on the first 6
    const targetGlass = d.zoomedOnSix ? 1 : 0;
    this.liquidGlassMix = THREE.MathUtils.damp(
      this.liquidGlassMix,
      targetGlass,
      4.0,
      delta,
    );
    if (this.liquidGlassMix > 0.02 && !d.viewMode.includes('thermal')) {
      this.bgCellMat.transparent = true;
      this.bgCellMat.depthWrite = false;
      this.bgCellMat.opacity = THREE.MathUtils.lerp(1.0, 0.2, this.liquidGlassMix);
      this.bgCellMat.roughness = THREE.MathUtils.lerp(0.16, 0.04, this.liquidGlassMix);
      this.bgCellMat.color
        .setHex(0xffffff)
        .lerp(_colorB.setHex(0xd4f8ee), this.liquidGlassMix * 0.85);
      this.bgCellMat.needsUpdate = true;

      this.bgFrameMat.transparent = true;
      this.bgFrameMat.depthWrite = false;
      this.bgFrameMat.opacity = THREE.MathUtils.lerp(1.0, 0.32, this.liquidGlassMix);
      this.bgFrameMat.roughness = THREE.MathUtils.lerp(0.28, 0.05, this.liquidGlassMix);
      this.bgFrameMat.color
        .set(d.model.frameHex)
        .lerp(_colorB.setHex(0xeafaf5), this.liquidGlassMix * 0.78);
      this.bgFrameMat.needsUpdate = true;
    } else {
      if (this.bgCellMat.transparent || this.bgFrameMat.transparent) {
        this.bgCellMat.transparent = false;
        this.bgCellMat.depthWrite = true;
        this.bgCellMat.opacity = 1.0;
        this.bgCellMat.roughness = 0.16;
        this.bgCellMat.color.setHex(0xffffff);
        this.bgCellMat.needsUpdate = true;

        this.bgFrameMat.transparent = false;
        this.bgFrameMat.depthWrite = true;
        this.bgFrameMat.opacity = 1.0;
        this.bgFrameMat.roughness = 0.28;
        this.bgFrameMat.color.set(d.model.frameHex);
        this.bgFrameMat.needsUpdate = true;
      } else {
        this.bgFrameMat.color.set(d.model.frameHex);
      }
    }

    // 3. Tracker Orientation & 144 Panels + 8,640 Cells Transform Update
    this.currentYaw = THREE.MathUtils.damp(this.currentYaw, d.panelYawY, 5.2, delta);
    this.currentTilt = THREE.MathUtils.damp(this.currentTilt, d.panelTiltX, 5.2, delta);

    const orientationDirty =
      Math.abs(this.currentYaw - this.lastUpdatedYaw) > 0.0008 ||
      Math.abs(this.currentTilt - this.lastUpdatedTilt) > 0.0008;

    _eulerA.set(this.currentTilt, this.currentYaw, 0, 'YXZ');
    _quatPanel.setFromEuler(_eulerA);

    if (orientationDirty) {
      this.lastUpdatedYaw = this.currentYaw;
      this.lastUpdatedTilt = this.currentTilt;

      for (let p = 0; p < FIELD_PANEL_COUNT; p++) {
        const [px, pz] = getPanelXZ(p);
        _vec3B.set(px, 0.82, pz);
        _mat4.compose(_vec3B, _quatA.setFromAxisAngle(_upVec, this.currentYaw), _vec3C.set(1, 1, 1));
        this.slewInst.setMatrixAt(p, _mat4);

        _vec3B.set(px, 1.04, pz);
        _matPanel.compose(_vec3B, _quatPanel, _vec3C.set(1, 1, 1));
        const isHero = p < INTERACTIVE_PANEL_COUNT;
        if (isHero) {
          this.frameInst.setMatrixAt(p, _matPanel);
        } else {
          this.bgFrameInst.setMatrixAt(p - INTERACTIVE_PANEL_COUNT, _matPanel);
        }

        // Position all 60 cells for panel p
        const localPanelBase = (isHero ? p : p - INTERACTIVE_PANEL_COUNT) * 60;
        for (let c = 0; c < 60; c++) {
          const [cx, cz] = this.cellLocalOffsets[c];
          _vec3C.set(cx, 0.023, cz).applyQuaternion(_quatPanel).add(_vec3B);
          _mat4.compose(_vec3C, _quatPanel, _vec3A.set(1, 1, 1));
          if (isHero) {
            this.cellInst.setMatrixAt(localPanelBase + c, _mat4);
          } else {
            this.bgCellInst.setMatrixAt(localPanelBase + c, _mat4);
          }
        }
      }
      this.slewInst.instanceMatrix.needsUpdate = true;
      this.frameInst.instanceMatrix.needsUpdate = true;
      this.bgFrameInst.instanceMatrix.needsUpdate = true;
      this.cellInst.instanceMatrix.needsUpdate = true;
      this.bgCellInst.instanceMatrix.needsUpdate = true;
    }

    // Update Selection Outline, Local Clouds, Local Shades, and 8,640 Cell Colors
    const [selPx, selPz] = getPanelXZ(d.selectedPanelIndex);
    this.selectionOutline.position.set(selPx, 1.04, selPz);
    this.selectionOutline.quaternion.copy(_quatPanel);

    const isThermal = d.viewMode === 'thermal';
    for (let p = 0; p < FIELD_PANEL_COUNT; p++) {
      const [px, pz] = getPanelXZ(p);
      const pw = d.weather[p];
      const pRes = d.fieldResult.panels[p];

      // Shade canopy
      if (pw.panelShade) {
        _vec3B.set(px, 1.04, pz);
        _vec3C.set(0, 0.24, 0).applyQuaternion(_quatPanel).add(_vec3B);
        _mat4.compose(_vec3C, _quatPanel, _vec3A.set(1, 1, 1));
      } else {
        _mat4.makeScale(0, 0, 0);
      }
      this.panelShadeInst.setMatrixAt(p, _mat4);

      // Local panel cloud
      if (pw.panelCloud) {
        _mat4.makeTranslation(
          px + Math.sin(this.clock.elapsedTime * 0.5 + p) * 0.08,
          2.35,
          pz,
        );
      } else {
        _mat4.makeScale(0, 0, 0);
      }
      this.panelCloudInst.setMatrixAt(p, _mat4);

      const isHero = p < INTERACTIVE_PANEL_COUNT;
      const localPanelBase = (isHero ? p : p - INTERACTIVE_PANEL_COUNT) * 60;
      for (let c = 0; c < 60; c++) {
        if (isThermal) {
          rainbowThermalColor(pRes.cellTemps[c], _colorA);
        } else {
          const isSel = p === d.selectedPanelIndex && d.selectedCellIndex === c;
          if (isSel) {
            _colorA.setHex(0xf59e0b);
          } else if (pw.cellShades[c]) {
            _colorA.setRGB(0.14, 0.16, 0.2);
          } else if (pw.cellClouds[c]) {
            _colorA.setRGB(0.45, 0.52, 0.62);
          } else if (
            d.fault === 'cell_hotspot' &&
            (p === 1 || p === 2 || p === 4 || p === 53 || p === 54 || p === 65) &&
            (c === 24 || c === 25 || c === 34)
          ) {
            _colorA.setHex(0xdc2626);
          } else if (d.fault === 'soiling_pid') {
            _colorA.setRGB(0.68, 0.62, 0.52);
          } else {
            const lum = 0.62 + Math.min(1, pRes.cellIrradiances[c] / 1000) * 0.38;
            _colorA.setRGB(lum, lum, lum);
          }
        }
        if (isHero) {
          this.cellInst.setColorAt(localPanelBase + c, _colorA);
        } else {
          this.bgCellInst.setColorAt(localPanelBase + c, _colorA);
        }
      }
    }
    this.panelShadeInst.instanceMatrix.needsUpdate = true;
    this.panelCloudInst.instanceMatrix.needsUpdate = true;
    if (this.cellInst.instanceColor) {
      this.cellInst.instanceColor.needsUpdate = true;
    }
    if (this.bgCellInst.instanceColor) {
      this.bgCellInst.instanceColor.needsUpdate = true;
    }

    // 4. Equipment Skid Indicators
    const ilNorm = Math.min(1, d.Il / 10);
    this.inductorMat.emissiveIntensity = isThermal ? 0.45 + ilNorm * 1.15 : ilNorm * 0.32;
    this.mosfetMat.emissiveIntensity = isThermal ? 0.5 + d.D * 1.2 : 0.25 + d.D * 0.85;

    if (d.fault === 'open_string') {
      this.combinerBeaconMat.color.setHex(0xdc2626);
      this.combinerBeaconMat.emissive.setHex(0xdc2626);
    } else {
      this.combinerBeaconMat.color.setHex(0x10b981);
      this.combinerBeaconMat.emissive.setHex(0x10b981);
    }

    if (d.fault === 'mppt_stuck') {
      this.mpptStatusMat.color.setHex(0xdc2626);
      this.mpptStatusMat.emissive.setHex(0xdc2626);
    } else if (d.mpptEnabled) {
      this.mpptStatusMat.color.setHex(d.poDirection > 0 ? 0x10b981 : 0x06b6d4);
      this.mpptStatusMat.emissive.setHex(d.poDirection > 0 ? 0x10b981 : 0x06b6d4);
    } else {
      this.mpptStatusMat.color.setHex(0xf59e0b);
      this.mpptStatusMat.emissive.setHex(0xf59e0b);
    }

    const activeBars = Math.ceil((d.batterySoc / 100) * 4);
    for (let m = 0; m < 4; m++) {
      const mat = this.batterySocBarMats[m];
      if (d.fault === 'bms_thermal') {
        mat.color.setHex(0xef4444);
        mat.emissive.setHex(0xef4444);
      } else if (m < activeBars) {
        mat.color.setHex(0x10b981);
        mat.emissive.setHex(0x10b981);
      } else {
        mat.color.setHex(0x334155);
        mat.emissive.setHex(0x000000);
      }
    }
    this.batteryRackMat.emissiveIntensity = isThermal
      ? Math.min(1, Math.max(0.18, (d.batteryTempC - 24) / 34))
      : d.fault === 'bms_thermal'
      ? 0.35
      : 0;

    const loadHeat = Math.min(1, d.loadPowerW / 24000);
    this.loadCoilMat.emissiveIntensity = isThermal ? 0.35 + loadHeat * 1.1 : loadHeat * 0.45;

    // 5. Animate Power Flow Particles
    const speed = 0.08 + Math.min(1, d.fieldResult.totalActualPower / 55000) * 0.45;
    this.flowPhase = (this.flowPhase + delta * speed) % 1;
    const pScale = 0.35 + Math.min(1, d.fieldResult.totalActualPower / 45000) * 0.85;

    for (let i = 0; i < 40; i++) {
      const isB = i >= 20;
      const curve = this.fieldCurves[isB ? 1 : 0];
      const u = ((i % 20) / 20 + this.flowPhase) % 1;
      curve.getPointAt(u, _vec3C);
      const s = isB && d.fault === 'open_string' ? 0.01 : pScale;
      _mat4.makeTranslation(_vec3C.x, _vec3C.y, _vec3C.z);
      _mat4.scale(_vec3B.set(s, s, s));
      this.fieldFlowParticles.setMatrixAt(i, _mat4);
    }
    this.fieldFlowParticles.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < 18; i++) {
      const u = (i / 18 + this.flowPhase) % 1;
      this.storageCurve.getPointAt(u, _vec3C);
      _mat4.makeTranslation(_vec3C.x, _vec3C.y, _vec3C.z);
      _mat4.scale(_vec3B.set(pScale, pScale, pScale));
      this.storageFlowParticles.setMatrixAt(i, _mat4);
    }
    this.storageFlowParticles.instanceMatrix.needsUpdate = true;

    // 6. Camera transitions
    if (this.cameraTransitionActive) {
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.targetCamPos.x, 4.5, delta);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.targetCamPos.y, 4.5, delta);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.targetCamPos.z, 4.5, delta);
      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, this.targetControlsCenter.x, 4.5, delta);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, this.targetControlsCenter.y, 4.5, delta);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, this.targetControlsCenter.z, 4.5, delta);
      if (
        this.camera.position.distanceTo(this.targetCamPos) < 0.03 &&
        this.controls.target.distanceTo(this.targetControlsCenter) < 0.03
      ) {
        this.cameraTransitionActive = false;
      }
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);

    if (!this.firstFrameFired) {
      this.firstFrameFired = true;
      const cb = this.onFirstFrame;
      if (cb) {
        requestAnimationFrame(() => {
          if (!this.disposed) cb();
        });
      }
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    this.clearHover();
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.removeEventListener('pointerleave', this.handlePointerLeave);
    this.renderer.domElement.removeEventListener('pointercancel', this.handlePointerLeave);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.controls.dispose();
    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
        else mesh.material?.dispose();
      }
    });
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
