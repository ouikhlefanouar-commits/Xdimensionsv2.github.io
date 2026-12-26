import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  TURBINE_LAYOUT_11,
  WindEnvironment,
  WindFarmResult,
} from '../simulation/windPhysics';

export type WindCameraPreset = 'overview' | 'front-row' | 'top-down' | 'selected-turbine';

export interface WindSceneHoverPayload {
  turbineIndex: number | null;
  x: number;
  y: number;
}

export interface WindSceneLiveState {
  environment: WindEnvironment;
  farm: WindFarmResult;
  selectedTurbineIndex: number;
  isolateSelected: boolean;
  showStreamlines: boolean;
  isPlaying: boolean;
}

interface TurbineRig {
  index: number;
  root: THREE.Group;
  onshoreBase: THREE.Group;
  offshoreBase: THREE.Group;
  towerMesh: THREE.Mesh;
  yawGroup: THREE.Group;
  rotorGroup: THREE.Group;
  bladePivotGroups: THREE.Group[];
  bodyMeshes: THREE.Mesh[];
  solidMats: THREE.Material[];
  glassMats: THREE.Material[];
  beaconMat: THREE.MeshStandardMaterial;
  selectionRing: THREE.Mesh;
  selectionMat: THREE.MeshBasicMaterial;
  hitProxy: THREE.Mesh;
  phaseOffset: number;
  isGlass: boolean;
}

// Reusable math objects (zero GC inside animation loop)
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _pointer = new THREE.Vector2();
const _dummyColor = new THREE.Color();

function createAerodynamicBladeGeometry(length: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.34);
  shape.quadraticCurveTo(0.45, -0.44, 0.86, -0.06);
  shape.quadraticCurveTo(0.48, 0.24, 0, 0.26);
  shape.quadraticCurveTo(-0.34, 0.16, -0.32, -0.05);
  shape.quadraticCurveTo(-0.28, -0.26, 0, -0.34);

  const extrudeSettings: THREE.ExtrudeGeometryOptions = {
    steps: 14,
    depth: length,
    bevelEnabled: false,
  };
  const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);

  // Taper and twist the blade along Z (which becomes Y after rotation)
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = THREE.MathUtils.clamp(z / length, 0, 1);

    // Cylindrical root near hub, widest airfoil chord at ~20%, sleek tip at 100%
    const chordScale =
      t < 0.18
        ? THREE.MathUtils.lerp(0.65, 1.48, t / 0.18)
        : THREE.MathUtils.lerp(1.48, 0.24, Math.pow((t - 0.18) / 0.82, 0.9));
    const thickScale = THREE.MathUtils.lerp(1.15, 0.22, t);
    const twistAngle = THREE.MathUtils.lerp(0.28, -0.08, t);
    const cosT = Math.cos(twistAngle);
    const sinT = Math.sin(twistAngle);

    const sx = x * chordScale;
    const sy = y * thickScale;
    const rx = sx * cosT - sy * sinT;
    const ry = sx * sinT + sy * cosT;
    // Slight pre-coning / backward sweep away from tower
    const sweep = -Math.pow(t, 1.8) * 0.55;

    pos.setXYZ(i, rx, z, ry + sweep);
  }
  geo.computeVertexNormals();
  return geo;
}

function createTerrainHeight(x: number, z: number): number {
  const ridge = Math.sin(x * 0.032 + 0.4) * 1.45 + Math.cos(z * 0.048 - 0.3) * 1.15;
  const roll = Math.sin((x + z) * 0.022) * 0.9;
  const flattenCenter = THREE.MathUtils.smoothstep(Math.hypot(x, z), 28, 78);
  return ridge * (0.28 + flattenCenter * 0.72) + roll * 0.45;
}

function createProceduralGridTexture(isOffshore: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    if (isOffshore) {
      ctx.fillStyle = '#183654';
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 420; i++) {
        const y = (i / 420) * 512;
        ctx.strokeStyle =
          i % 4 === 0 ? 'rgba(232,220,200,0.08)' : 'rgba(65,120,165,0.14)';
        ctx.lineWidth = i % 7 === 0 ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(170, y + Math.sin(i) * 8, 340, y - Math.cos(i) * 8, 512, y);
        ctx.stroke();
      }
    } else {
      // Warm arid Moroccan hillside sand & subtle rock texture
      ctx.fillStyle = '#C9B390';
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 2400; i++) {
        const rx = Math.random() * 512;
        const ry = Math.random() * 512;
        const rad = 1 + Math.random() * 4;
        ctx.fillStyle =
          i % 3 === 0
            ? 'rgba(130,104,68,0.16)'
            : i % 3 === 1
            ? 'rgba(238,225,200,0.18)'
            : 'rgba(176,144,98,0.12)';
        ctx.beginPath();
        ctx.arc(rx, ry, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(isOffshore ? 16 : 12, isOffshore ? 16 : 12);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class WindSceneManager {
  private container: HTMLElement;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private pmremGenerator: THREE.PMREMGenerator;
  private resizeObserver: ResizeObserver;

  private onshoreGroup: THREE.Group;
  private offshoreGroup: THREE.Group;
  private oceanGeo: THREE.PlaneGeometry;
  private oceanBaseZ: Float32Array;
  private turbines: TurbineRig[] = [];
  private hitProxies: THREE.Object3D[] = [];
  private streamlineGroup: THREE.Group;
  private streamlines: Array<{
    mesh: THREE.Mesh;
    laneX: number;
    laneY: number;
    offset: number;
    speedScale: number;
  }> = [];

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private fog: THREE.FogExp2;

  private liveState: WindSceneLiveState;
  private onSelectTurbine: (idx: number) => void;
  private onHoverTurbine: (payload: WindSceneHoverPayload) => void;
  private liquidGlassMat!: THREE.MeshPhysicalMaterial;
  private liquidGlassEdgeMat!: THREE.MeshPhysicalMaterial;

  private raycaster = new THREE.Raycaster();
  private lastHoverCheck = 0;
  private wheelZoomEnabled = false;
  private frameId = 0;
  private disposed = false;
  private lastTime = performance.now();
  private elapsedSec = 0;

  // Smooth camera transition
  private camTransitioning = false;
  private camGoalPos = new THREE.Vector3(0, 44, 88);
  private camGoalTarget = new THREE.Vector3(0, 12, 0);
  private onFirstFrame?: () => void;
  private firstFrameFired = false;

  constructor(
    container: HTMLElement,
    initialState: WindSceneLiveState,
    onSelectTurbine: (idx: number) => void,
    onHoverTurbine: (payload: WindSceneHoverPayload) => void,
    onFirstFrame?: () => void,
  ) {
    this.container = container;
    this.liveState = initialState;
    this.onSelectTurbine = onSelectTurbine;
    this.onHoverTurbine = onHoverTurbine;
    this.onFirstFrame = onFirstFrame;

    this.isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.5));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const isOff = initialState.environment === 'offshore';
    this.scene.background = new THREE.Color(isOff ? 0x1e3554 : 0xdccbb0);
    this.fog = new THREE.FogExp2(isOff ? 0x29466a : 0xd8c6aa, 0.0048);
    this.scene.fog = this.fog;

    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = this.pmremGenerator.fromScene(
      new RoomEnvironment(),
      0.04,
    ).texture;

    this.camera = new THREE.PerspectiveCamera(44, width / height, 0.5, 520);
    this.camera.position.set(0, 44, 88);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 12, 0);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.enableZoom = this.wheelZoomEnabled;
    this.controls.minDistance = 18;
    this.controls.maxDistance = 190;
    this.controls.maxPolarAngle = Math.PI * 0.485;
    this.controls.addEventListener('start', () => {
      this.camTransitioning = false;
    });

    // Studio warm/cool outdoor 3-point lighting rig
    this.hemiLight = new THREE.HemisphereLight(0xf3e8d5, 0x2c4260, 0.92);
    this.hemiLight.position.set(0, 90, 0);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffe7bd, 1.85);
    this.sunLight.position.set(62, 74, 48);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 260;
    const d = 75;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.04;
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(0x9fbce2, 0.72);
    this.rimLight.position.set(-55, 42, -55);
    this.scene.add(this.rimLight);

    // Build Onshore & Offshore Environments
    this.onshoreGroup = new THREE.Group();
    this.offshoreGroup = new THREE.Group();
    this.oceanGeo = new THREE.PlaneGeometry(340, 340, 56, 56);
    this.oceanBaseZ = new Float32Array(
      this.oceanGeo.attributes.position.array.length / 3,
    );
    this.buildEnvironments();
    this.scene.add(this.onshoreGroup);
    this.scene.add(this.offshoreGroup);

    // Build EXACTLY 11 composite multi-part Wind Turbines
    this.buildElevenTurbines();

    // Build Animated 3D Wind Streamlines
    this.streamlineGroup = new THREE.Group();
    this.buildWindStreamlines();
    this.scene.add(this.streamlineGroup);

    // Apply initial environment visibility & lighting
    this.applyEnvironmentVisuals(initialState.environment);

    // Events: double-click ONLY selects/isolates so orbiting stays butter-smooth
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerLeave);
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.addEventListener('dblclick', this.handleDoubleClick);
    this.renderer.domElement.addEventListener('pointerleave', this.handlePointerLeave);
    this.renderer.domElement.addEventListener('pointercancel', this.handlePointerLeave);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.lastTime = performance.now();
    this.tick();
  }

  private buildEnvironments() {
    // --- ONSHORE: Rolling Moroccan Desert/Coastal Hills + Access Road + Substation ---
    const landTex = createProceduralGridTexture(false);
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    landTex.anisotropy = maxAniso;

    const terrainGeo = new THREE.PlaneGeometry(360, 360, 72, 72);
    const tPos = terrainGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < tPos.count; i++) {
      const vx = tPos.getX(i);
      const vy = tPos.getY(i);
      // Plane is rotated -PI/2 around X, so local Y maps to world -Z
      tPos.setZ(i, createTerrainHeight(vx, -vy));
    }
    terrainGeo.computeVertexNormals();
    const terrainMat = new THREE.MeshStandardMaterial({
      map: landTex,
      roughness: 0.92,
      metalness: 0.02,
      color: 0xd9c6a5,
    });
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    terrainMesh.rotation.x = -Math.PI / 2;
    terrainMesh.receiveShadow = true;
    this.onshoreGroup.add(terrainMesh);

    // Subtle dirt service road connecting turbines
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0x9b8362,
      roughness: 0.95,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const roadFront = new THREE.Mesh(new THREE.BoxGeometry(96, 0.25, 3.2), roadMat);
    roadFront.position.set(0, 0.08, -15.5);
    roadFront.receiveShadow = true;
    this.onshoreGroup.add(roadFront);

    const roadBack = new THREE.Mesh(new THREE.BoxGeometry(82, 0.25, 3.0), roadMat);
    roadBack.position.set(0, 0.08, 16.5);
    roadBack.receiveShadow = true;
    this.onshoreGroup.add(roadBack);

    // Onshore substation pad & transformer building
    const subGroup = new THREE.Group();
    const subBase = new THREE.Mesh(
      new THREE.BoxGeometry(12, 0.6, 8),
      new THREE.MeshStandardMaterial({ color: 0x5c6470, roughness: 0.85, metalness: 0.1 }),
    );
    subBase.position.y = 0.3;
    const subHouse = new THREE.Mesh(
      new THREE.BoxGeometry(6.5, 3.6, 4.2),
      new THREE.MeshStandardMaterial({ color: 0xe8dcc8, roughness: 0.6, metalness: 0.05 }),
    );
    subHouse.position.set(-1.6, 2.1, 0);
    subHouse.castShadow = true;
    const subRoof = new THREE.Mesh(
      new THREE.BoxGeometry(7.0, 0.4, 4.7),
      new THREE.MeshStandardMaterial({ color: 0x1f2a44, roughness: 0.4, metalness: 0.5 }),
    );
    subRoof.position.set(-1.6, 4.05, 0);
    const xfmr = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 2.4, 2.6),
      new THREE.MeshStandardMaterial({ color: 0xc6a75e, roughness: 0.35, metalness: 0.72 }),
    );
    xfmr.position.set(3.4, 1.5, 0);
    subGroup.add(subBase, subHouse, subRoof, xfmr);
    subGroup.position.set(0, createTerrainHeight(0, 38), 38);
    this.onshoreGroup.add(subGroup);

    // Distant Moroccan rocky ridges ring using InstancedMesh
    const rockGeo = new THREE.DodecahedronGeometry(1, 0);
    const rockMat = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0.04 });
    const rockCount = 46;
    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
    const mat4 = new THREE.Matrix4();
    const quat = new THREE.Quaternion();
    const pos = new THREE.Vector3();
    const scl = new THREE.Vector3();
    for (let i = 0; i < rockCount; i++) {
      const ang = (i / rockCount) * Math.PI * 2;
      const dist = 62 + ((i * 29) % 58);
      const rx = Math.cos(ang) * dist;
      const rz = Math.sin(ang) * dist;
      const ry = createTerrainHeight(rx, rz) - 0.3;
      const s = 1.6 + ((i * 13) % 10) * 0.45;
      pos.set(rx, ry, rz);
      scl.set(s * 1.4, s * (0.65 + (i % 3) * 0.18), s);
      quat.setFromEuler(new THREE.Euler(0, ang * 1.7, 0));
      mat4.compose(pos, quat, scl);
      rocks.setMatrixAt(i, mat4);
      _dummyColor.setHex(i % 2 === 0 ? 0xa58d6b : 0x8a7558);
      rocks.setColorAt(i, _dummyColor);
    }
    rocks.instanceMatrix.needsUpdate = true;
    if (rocks.instanceColor) rocks.instanceColor.needsUpdate = true;
    rocks.computeBoundingSphere();
    this.onshoreGroup.add(rocks);

    // --- OFFSHORE: Animated Navy Atlantic Ocean + Substation Platform ---
    const seaTex = createProceduralGridTexture(true);
    seaTex.anisotropy = maxAniso;
    const oPos = this.oceanGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < oPos.count; i++) {
      this.oceanBaseZ[i] = oPos.getZ(i);
    }
    const seaMat = new THREE.MeshPhysicalMaterial({
      map: seaTex,
      color: 0x16395d,
      roughness: 0.24,
      metalness: 0.18,
      clearcoat: 0.65,
      clearcoatRoughness: 0.2,
    });
    const seaMesh = new THREE.Mesh(this.oceanGeo, seaMat);
    seaMesh.rotation.x = -Math.PI / 2;
    seaMesh.receiveShadow = true;
    this.offshoreGroup.add(seaMesh);

    // Offshore Jacket Substation Platform
    const offSub = new THREE.Group();
    const legMat = new THREE.MeshStandardMaterial({ color: 0xe6b422, roughness: 0.42, metalness: 0.65 });
    for (const lx of [-4.2, 4.2]) {
      for (const lz of [-3.2, 3.2]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 10, 12), legMat);
        leg.position.set(lx, 1.8, lz);
        offSub.add(leg);
      }
    }
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(11.5, 1.1, 8.8),
      new THREE.MeshStandardMaterial({ color: 0x1f2a44, roughness: 0.42, metalness: 0.58 }),
    );
    deck.position.y = 6.9;
    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(7.8, 3.8, 5.4),
      new THREE.MeshStandardMaterial({ color: 0xe8dcc8, roughness: 0.5, metalness: 0.12 }),
    );
    cabin.position.y = 9.35;
    cabin.castShadow = true;
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(11.8, 0.35, 9.1),
      new THREE.MeshStandardMaterial({ color: 0xc6a75e, roughness: 0.35, metalness: 0.72 }),
    );
    rail.position.y = 7.65;
    const helipad = new THREE.Mesh(
      new THREE.CylinderGeometry(2.1, 2.1, 0.18, 24),
      new THREE.MeshStandardMaterial({ color: 0x9333ea, roughness: 0.45, metalness: 0.25 }),
    );
    helipad.position.set(2.4, 11.35, 0);
    offSub.add(deck, cabin, rail, helipad);
    offSub.position.set(0, 0, 38);
    this.offshoreGroup.add(offSub);
  }

  private buildElevenTurbines() {
    const bladeGeo = createAerodynamicBladeGeometry(11.8);
    const bladeMat = new THREE.MeshStandardMaterial({
      color: 0xf4f0e8,
      roughness: 0.28,
      metalness: 0.1,
    });
    const towerMat = new THREE.MeshStandardMaterial({
      color: 0xede6da,
      roughness: 0.34,
      metalness: 0.22,
    });
    const nacelleMat = new THREE.MeshStandardMaterial({
      color: 0xf4eee2,
      roughness: 0.32,
      metalness: 0.18,
    });
    const accentBandMat = new THREE.MeshStandardMaterial({
      color: 0x1f2a44,
      roughness: 0.42,
      metalness: 0.55,
    });
    const hubGoldMat = new THREE.MeshStandardMaterial({
      color: 0xc6a75e,
      roughness: 0.28,
      metalness: 0.74,
    });
    const concreteMat = new THREE.MeshStandardMaterial({
      color: 0x8f887d,
      roughness: 0.9,
      metalness: 0.05,
    });
    const monopileYellowMat = new THREE.MeshStandardMaterial({
      color: 0xe3a91e,
      roughness: 0.38,
      metalness: 0.62,
    });
    const foamMat = new THREE.MeshBasicMaterial({
      color: 0xe8f1f8,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });

    // Translucent iPhone-inspired Liquid Glass materials for non-focused turbines
    this.liquidGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xdfe9f5,
      emissive: 0x8ea9cb,
      emissiveIntensity: 0.14,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    this.liquidGlassEdgeMat = new THREE.MeshPhysicalMaterial({
      color: 0xc6a75e,
      emissive: 0x9333ea,
      emissiveIntensity: 0.08,
      roughness: 0.12,
      metalness: 0.35,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });

    for (const pos of TURBINE_LAYOUT_11) {
      const root = new THREE.Group();
      root.position.set(pos.x, 0, pos.z);

      // 1. Onshore Concrete Pedestal Foundation
      const onshoreBase = new THREE.Group();
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.3, 1.2, 16), concreteMat);
      pad.position.y = 0.5;
      pad.receiveShadow = true;
      pad.castShadow = true;
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.85, 0.7, 16), accentBandMat);
      collar.position.y = 1.25;
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.8, 0.25), accentBandMat);
      door.position.set(0, 2.3, 1.15);
      onshoreBase.add(pad, collar, door);
      root.add(onshoreBase);

      // 2. Offshore Yellow Monopile Transition Piece + Waterline Foam Collar
      const offshoreBase = new THREE.Group();
      const mono = new THREE.Mesh(
        new THREE.CylinderGeometry(1.38, 1.65, 6.2, 20),
        monopileYellowMat,
      );
      mono.position.y = 1.6;
      const platform = new THREE.Mesh(
        new THREE.CylinderGeometry(2.45, 2.45, 0.38, 20),
        accentBandMat,
      );
      platform.position.y = 4.25;
      const foam = new THREE.Mesh(new THREE.RingGeometry(1.55, 3.55, 28), foamMat);
      foam.rotation.x = -Math.PI / 2;
      foam.position.y = 0.14;
      offshoreBase.add(mono, platform, foam);
      root.add(offshoreBase);

      // 3. Tapered Tubular Tower (bottom center grounded)
      const towerHeight = 22.0;
      const towerMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.62, 1.24, towerHeight, 22),
        towerMat,
      );
      towerMesh.position.y = 1.4 + towerHeight / 2;
      towerMesh.castShadow = true;
      towerMesh.receiveShadow = true;
      root.add(towerMesh);

      // Subtle navy tower stripe
      const stripe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 0.99, 0.95, 22),
        accentBandMat,
      );
      stripe.position.y = 11.2;
      root.add(stripe);

      // 4. Nacelle Yaw Group (rotates around Y to face wind)
      const yawGroup = new THREE.Group();
      yawGroup.position.y = 23.6;

      // Sculpted nacelle body
      const nacelle = new THREE.Mesh(new THREE.BoxGeometry(2.15, 2.05, 5.2), nacelleMat);
      nacelle.position.set(0, 0.15, -0.45);
      nacelle.castShadow = true;
      // Rear cooling fin housing
      const cooler = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.65, 1.8), accentBandMat);
      cooler.position.set(0, 1.32, -1.55);
      // Aviation safety beacon
      const beaconMat = new THREE.MeshStandardMaterial({
        color: 0x9333ea,
        emissive: 0x9333ea,
        emissiveIntensity: 0.7,
        roughness: 0.2,
      });
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), beaconMat);
      beacon.position.set(0, 1.75, -1.9);

      // 5. Aerodynamic Rotor Hub + 3 Pitchable Tapered Blades
      const rotorGroup = new THREE.Group();
      rotorGroup.position.set(0, 0.12, 2.42);

      const spinner = new THREE.Mesh(
        new THREE.ConeGeometry(0.95, 2.25, 18),
        hubGoldMat,
      );
      spinner.rotation.x = Math.PI / 2;
      spinner.position.z = 0.85;
      rotorGroup.add(spinner);

      const hubBall = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 16), nacelleMat);
      rotorGroup.add(hubBall);

      const bladePivotGroups: THREE.Group[] = [];
      for (let b = 0; b < 3; b++) {
        const spoke = new THREE.Group();
        spoke.rotation.z = (b * Math.PI * 2) / 3;

        const pitchPivot = new THREE.Group();
        const bladeMesh = new THREE.Mesh(bladeGeo, bladeMat);
        bladeMesh.castShadow = true;
        pitchPivot.add(bladeMesh);
        spoke.add(pitchPivot);
        rotorGroup.add(spoke);
        bladePivotGroups.push(pitchPivot);
      }

      yawGroup.add(nacelle, cooler, beacon, rotorGroup);
      root.add(yawGroup);

      // Selection highlight ring at base
      const selectionMat = new THREE.MeshBasicMaterial({
        color: 0x9333ea,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const selectionRing = new THREE.Mesh(
        new THREE.RingGeometry(3.5, 4.45, 36),
        selectionMat,
      );
      selectionRing.rotation.x = -Math.PI / 2;
      selectionRing.position.y = 0.42;
      root.add(selectionRing);

      // Invisible simplified raycast proxy for snappy hover/click
      const hitProxy = new THREE.Mesh(
        new THREE.CylinderGeometry(4.5, 4.5, 32, 10),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      hitProxy.position.y = 16;
      hitProxy.userData = { turbineIndex: pos.index };
      root.add(hitProxy);
      this.hitProxies.push(hitProxy);

      // Track all visual body meshes so we can swap between solid PBR and Liquid Glass cleanly
      const bodyMeshes: THREE.Mesh[] = [];
      const solidMats: THREE.Material[] = [];
      const glassMats: THREE.Material[] = [];
      const trackBody = (m: THREE.Mesh, isAccent = false) => {
        bodyMeshes.push(m);
        solidMats.push(m.material as THREE.Material);
        glassMats.push(isAccent ? this.liquidGlassEdgeMat : this.liquidGlassMat);
      };
      trackBody(pad);
      trackBody(collar, true);
      trackBody(door, true);
      trackBody(mono, true);
      trackBody(platform, true);
      trackBody(towerMesh);
      trackBody(stripe, true);
      trackBody(nacelle);
      trackBody(cooler, true);
      trackBody(spinner, true);
      trackBody(hubBall);
      bladePivotGroups.forEach((pv) => {
        const bm = pv.children[0] as THREE.Mesh;
        if (bm) trackBody(bm);
      });

      this.scene.add(root);
      this.turbines.push({
        index: pos.index,
        root,
        onshoreBase,
        offshoreBase,
        towerMesh,
        yawGroup,
        rotorGroup,
        bladePivotGroups,
        bodyMeshes,
        solidMats,
        glassMats,
        beaconMat,
        selectionRing,
        selectionMat,
        hitProxy,
        phaseOffset: pos.index * 0.57,
        isGlass: false,
      });
    }
  }

  private buildWindStreamlines() {
    const ribbonGeo = new THREE.CylinderGeometry(0.08, 0.08, 12.5, 6);
    ribbonGeo.rotateX(Math.PI / 2);

    const ribbonMat = new THREE.MeshBasicMaterial({
      color: 0xf4e8d2,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    });

    for (let i = 0; i < 38; i++) {
      const mesh = new THREE.Mesh(ribbonGeo, ribbonMat);
      const laneX = -52 + ((i * 19.3) % 104);
      const laneY = 10 + ((i * 7.1) % 24);
      const offset = ((i * 13.7) % 110) - 55;
      this.streamlineGroup.add(mesh);
      this.streamlines.push({
        mesh,
        laneX,
        laneY,
        offset,
        speedScale: 0.78 + (i % 5) * 0.14,
      });
    }
  }

  private applyEnvironmentVisuals(env: WindEnvironment) {
    const isOff = env === 'offshore';
    this.onshoreGroup.visible = !isOff;
    this.offshoreGroup.visible = isOff;

    if (isOff) {
      this.scene.background = new THREE.Color(0x1f3655);
      this.fog.color.setHex(0x233d60);
      this.fog.density = 0.0044;
      this.hemiLight.color.setHex(0xe8dcc8);
      this.hemiLight.groundColor.setHex(0x15314f);
      this.hemiLight.intensity = 0.96;
      this.sunLight.color.setHex(0xffdfab);
      this.sunLight.intensity = 1.9;
    } else {
      this.scene.background = new THREE.Color(0xdccbb0);
      this.fog.color.setHex(0xd6c4a6);
      this.fog.density = 0.0042;
      this.hemiLight.color.setHex(0xf6ecd8);
      this.hemiLight.groundColor.setHex(0x9b825d);
      this.hemiLight.intensity = 0.95;
      this.sunLight.color.setHex(0xffe6bd);
      this.sunLight.intensity = 1.95;
    }

    for (const rig of this.turbines) {
      const pos = TURBINE_LAYOUT_11[rig.index];
      rig.onshoreBase.visible = !isOff;
      rig.offshoreBase.visible = isOff;
      rig.root.position.y = isOff ? 0 : createTerrainHeight(pos.x, pos.z);
    }
  }

  private applyIsolationMaterials() {
    const { isolateSelected, selectedTurbineIndex } = this.liveState;
    for (const rig of this.turbines) {
      const shouldBeGlass = isolateSelected && rig.index !== selectedTurbineIndex;
      if (rig.isGlass === shouldBeGlass) continue;
      rig.isGlass = shouldBeGlass;
      for (let i = 0; i < rig.bodyMeshes.length; i++) {
        const mesh = rig.bodyMeshes[i];
        mesh.material = shouldBeGlass ? rig.glassMats[i] : rig.solidMats[i];
        mesh.castShadow = !shouldBeGlass && !this.isSoftwareGl;
      }
      rig.beaconMat.transparent = shouldBeGlass;
      rig.beaconMat.opacity = shouldBeGlass ? 0.25 : 1.0;
    }
  }

  public updateLiveState(nextState: WindSceneLiveState) {
    const envChanged = nextState.environment !== this.liveState.environment;
    const isoChanged =
      nextState.isolateSelected !== this.liveState.isolateSelected ||
      nextState.selectedTurbineIndex !== this.liveState.selectedTurbineIndex;
    this.liveState = nextState;
    if (envChanged) {
      this.applyEnvironmentVisuals(nextState.environment);
    }
    if (isoChanged) {
      this.applyIsolationMaterials();
    }
    this.streamlineGroup.visible = nextState.showStreamlines;
  }

  public setWheelZoomEnabled(enabled: boolean) {
    this.wheelZoomEnabled = enabled;
    this.controls.enableZoom = enabled;
  }

  public zoomBy(factor: number) {
    const offset = this.camera.position.clone().sub(this.controls.target);
    const nextDist = THREE.MathUtils.clamp(offset.length() * factor, 18, 190);
    offset.setLength(nextDist);
    this.camGoalPos.copy(this.controls.target).add(offset);
    this.camGoalTarget.copy(this.controls.target);
    this.camTransitioning = true;
  }

  public focusCamera(preset: WindCameraPreset, turbineIndex = 0) {
    if (preset === 'overview') {
      this.camGoalPos.set(0, 44, 88);
      this.camGoalTarget.set(0, 12, 0);
    } else if (preset === 'front-row') {
      this.camGoalPos.set(-48, 22, -46);
      this.camGoalTarget.set(4, 17, -14);
    } else if (preset === 'top-down') {
      this.camGoalPos.set(0, 118, 18);
      this.camGoalTarget.set(0, 4, 0);
    } else if (preset === 'selected-turbine') {
      const t = TURBINE_LAYOUT_11[turbineIndex] || TURBINE_LAYOUT_11[0];
      const baseY =
        this.liveState.environment === 'offshore'
          ? 0
          : createTerrainHeight(t.x, t.z);
      this.camGoalPos.set(t.x + 22, baseY + 28, t.z + 30);
      this.camGoalTarget.set(t.x, baseY + 18, t.z);
    }
    this.camTransitioning = true;
  }

  private handleResize() {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 320);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  private raycastTurbine(clientX: number, clientY: number): number | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    _pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(_pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.hitProxies, false);
    if (hits.length > 0 && typeof hits[0].object.userData.turbineIndex === 'number') {
      return hits[0].object.userData.turbineIndex as number;
    }
    return null;
  }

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
      this.handlePointerLeave();
      return;
    }
    const now = performance.now();
    if (now - this.lastHoverCheck < 45) return;
    this.lastHoverCheck = now;
    const idx = this.raycastTurbine(e.clientX, e.clientY);
    this.renderer.domElement.style.cursor = idx !== null ? 'pointer' : 'grab';
    this.onHoverTurbine({
      turbineIndex: idx,
      x: e.clientX,
      y: e.clientY,
    });
  };

  private handleDoubleClick = (e: MouseEvent) => {
    const idx = this.raycastTurbine(e.clientX, e.clientY);
    if (idx !== null) {
      this.onSelectTurbine(idx);
      this.focusCamera('selected-turbine', idx);
    }
  };

  private handlePointerLeave = () => {
    this.lastHoverCheck = 0;
    this.renderer.domElement.style.cursor = 'grab';
    this.onHoverTurbine({ turbineIndex: null, x: 0, y: 0 });
  };

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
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

    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;

    if (this.liveState.isPlaying) {
      this.elapsedSec += dt;
    }

    const { farm, selectedTurbineIndex, environment, isPlaying } = this.liveState;

    // 1. Animate ocean surface ripples in offshore mode
    if (environment === 'offshore') {
      const waveAmp = 0.25 + Math.min(1.15, farm.freeStreamWindMs * 0.065);
      const pos = this.oceanGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        const zWave =
          Math.sin(vx * 0.08 + this.elapsedSec * 1.4) * waveAmp * 0.6 +
          Math.cos(vy * 0.11 + this.elapsedSec * 1.1) * waveAmp * 0.4;
        pos.setZ(i, this.oceanBaseZ[i] + zWave);
      }
      pos.needsUpdate = true;
    }

    // 2. Update all 11 wind turbines (yaw into wind, RPM spin, blade pitch, beacon, ring)
    // Yaw aligns rotor front (+Z in local rig) into incoming wind vector
    const targetYaw = ((farm.windDirDeg + 180) * Math.PI) / 180;
    for (const rig of this.turbines) {
      const tData = farm.turbines[rig.index];
      if (!tData) continue;

      rig.yawGroup.rotation.y = THREE.MathUtils.damp(
        rig.yawGroup.rotation.y,
        targetYaw,
        2.4,
        dt,
      );

      if (isPlaying) {
        const radPerSec = (tData.rpm * Math.PI * 2) / 60;
        // Slight visual boost so low speeds remain noticeably alive
        rig.rotorGroup.rotation.z -= radPerSec * dt * 2.2;
      }

      const targetPitch = (tData.pitchDeg * Math.PI) / 180;
      for (const pivot of rig.bladePivotGroups) {
        pivot.rotation.y = THREE.MathUtils.damp(
          pivot.rotation.y,
          targetPitch,
          3.0,
          dt,
        );
      }

      // Beacon hue encodes state: gold generating, purple cut-out/selected, dim idle
      if (tData.status === 'cut-out') {
        rig.beaconMat.color.setHex(0xdc2626);
        rig.beaconMat.emissive.setHex(0xdc2626);
        rig.beaconMat.emissiveIntensity = 1.2;
      } else if (tData.status === 'below-cut-in') {
        rig.beaconMat.color.setHex(0x64748b);
        rig.beaconMat.emissive.setHex(0x64748b);
        rig.beaconMat.emissiveIntensity = 0.25;
      } else if (rig.index === selectedTurbineIndex) {
        rig.beaconMat.color.setHex(0x9333ea);
        rig.beaconMat.emissive.setHex(0x9333ea);
        rig.beaconMat.emissiveIntensity = 1.3;
      } else {
        rig.beaconMat.color.setHex(0xc6a75e);
        rig.beaconMat.emissive.setHex(0xc6a75e);
        rig.beaconMat.emissiveIntensity = 0.7;
      }

      const targetOpacity = rig.index === selectedTurbineIndex ? 0.85 : 0;
      rig.selectionMat.opacity = THREE.MathUtils.damp(
        rig.selectionMat.opacity,
        targetOpacity,
        5.0,
        dt,
      );
    }

    // 3. Animate wind streamlines traveling in live wind direction
    const dirRad = (farm.windDirDeg * Math.PI) / 180;
    const travelX = Math.sin(dirRad);
    const travelZ = Math.cos(dirRad);
    const perpX = -travelZ;
    const perpZ = travelX;
    const flowSpeed = Math.max(2, farm.freeStreamWindMs * 2.2);

    this.streamlineGroup.visible = this.liveState.showStreamlines && farm.freeStreamWindMs > 0.5;
    if (this.streamlineGroup.visible) {
      for (const s of this.streamlines) {
        if (isPlaying) {
          s.offset += flowSpeed * s.speedScale * dt;
          if (s.offset > 62) s.offset -= 124;
        }
        s.mesh.position.set(
          travelX * s.offset + perpX * s.laneX,
          s.laneY,
          travelZ * s.offset + perpZ * s.laneX,
        );
        s.mesh.rotation.y = dirRad;
      }
    }

    // 4. Smooth camera transition
    if (this.camTransitioning) {
      this.camera.position.lerp(this.camGoalPos, 1 - Math.exp(-3.8 * dt));
      this.controls.target.lerp(this.camGoalTarget, 1 - Math.exp(-4.2 * dt));
      if (
        this.camera.position.distanceTo(this.camGoalPos) < 0.25 &&
        this.controls.target.distanceTo(this.camGoalTarget) < 0.25
      ) {
        this.camTransitioning = false;
      }
    }

    _targetPos.copy(this.camera.position);
    _targetLook.copy(this.controls.target);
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
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    this.handlePointerLeave();
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerLeave);
    this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.removeEventListener('dblclick', this.handleDoubleClick);
    this.renderer.domElement.removeEventListener('pointerleave', this.handlePointerLeave);
    this.renderer.domElement.removeEventListener('pointercancel', this.handlePointerLeave);
    this.controls.dispose();
    this.pmremGenerator.dispose();
    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).geometry) {
        (obj as THREE.Mesh).geometry.dispose();
      }
      const mat = (obj as THREE.Mesh).material;
      if (mat) {
        if (Array.isArray(mat)) {
          mat.forEach((m) => m.dispose());
        } else {
          mat.dispose();
        }
      }
    });
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }
}
