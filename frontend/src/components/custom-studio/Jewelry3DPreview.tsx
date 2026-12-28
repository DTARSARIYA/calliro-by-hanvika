import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { HelpCircle, Minus, Pause, Play, Plus, RotateCcw } from 'lucide-react';

export interface PreviewCharm {
  id: string;
  name: string;
  symbol: string;
  image?: string;
}

interface Jewelry3DPreviewProps {
  isNecklace: boolean;
  material: 'Yellow Gold' | 'Rose Gold' | null;
  charms: PreviewCharm[];
}

type CameraPreset = 'perspective' | 'front' | 'side' | 'top';

const PRESET_POSITIONS: Record<CameraPreset, [number, number, number]> = {
  perspective: [0, 0.75, 5.8],
  front: [0, 0, 5.9],
  side: [5.3, 0.4, 1.5],
  top: [0, 5.4, 1.2],
};

function createTransparentTexture(
  src: string,
  onReady: (texture: THREE.Texture) => void
) {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(img, 0, 0, size, size);
    const imgData = ctx.getImageData(0, 0, size, size);
    const d = imgData.data;

    // Key out near-white studio background so the charm silhouette floats cleanly in 3D
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      if (r > 240 && g > 240 && b > 240) {
        d[i + 3] = 0;
      } else if (r > 228 && g > 228 && b > 228) {
        const dist = 255 - Math.min(r, g, b);
        d[i + 3] = Math.min(255, dist * 10);
      }
    }
    ctx.putImageData(imgData, 0, 0);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    onReady(tex);
  };
  img.src = src;
}

export function Jewelry3DPreview({
  isNecklace,
  material,
  charms,
}: Jewelry3DPreviewProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const goldMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const charmsGroupRef = useRef<THREE.Group | null>(null);

  const [autoRotate, setAutoRotate] = useState(true);
  const [activePreset, setActivePreset] = useState<CameraPreset>('perspective');
  const [zoomUi, setZoomUi] = useState(1);

  const goldHex = material === 'Rose Gold' ? 0xe4a59d : 0xe3ba5c;

  // Initialize Three.js WebGL scene once per necklace/bracelet mode
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 560;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xffffff);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(...PRESET_POSITIONS.perspective);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 2.8;
    controls.maxDistance = 12.5;
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 1.25;
    controlsRef.current = controls;

    // Studio Lighting
    const ambient = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfff7ea, 2.2);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xf3efe6, 1.1);
    fillLight.position.set(-5, 2, 3);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffffff, 1.3);
    rimLight.position.set(0, -4, -4);
    scene.add(rimLight);

    // Gold PBR Material
    const goldMat = new THREE.MeshStandardMaterial({
      color: goldHex,
      metalness: 0.96,
      roughness: 0.17,
      envMapIntensity: 1.35,
    });
    goldMatRef.current = goldMat;

    // Root jewelry group (scaled slightly smaller for balanced framing)
    const jewelryGroup = new THREE.Group();
    jewelryGroup.scale.setScalar(0.75);
    scene.add(jewelryGroup);

    // Build realistic 3D interlocking cable-link chain loop
    const radiusX = isNecklace ? 1.62 : 1.38;
    const radiusY = isNecklace ? 1.72 : 1.34;
    const linkCount = isNecklace ? 128 : 104;

    const linkGeo = new THREE.TorusGeometry(0.036, 0.011, 10, 22);
    for (let i = 0; i < linkCount; i++) {
      const t = (i / linkCount) * Math.PI * 2;
      const x = Math.sin(t) * radiusX;
      const y = Math.cos(t) * radiusY;
      // Subtle organic 3D depth curve so the loop has realistic volume
      const z = Math.sin(t * 2) * 0.045;

      const link = new THREE.Mesh(linkGeo, goldMat);
      link.position.set(x, y, z);
      link.castShadow = true;

      // Tangent angle along ellipse
      const dx = Math.cos(t) * radiusX;
      const dy = -Math.sin(t) * radiusY;
      const tangentAngle = Math.atan2(dy, dx);
      link.rotation.z = tangentAngle;
      link.rotation.x = i % 2 === 0 ? 0.25 : Math.PI / 2 + 0.25;
      link.scale.set(1.35, 0.85, 1);

      jewelryGroup.add(link);
    }

    // Bolo Clasp Sphere at top (12 o'clock)
    const boloSphere = new THREE.Mesh(new THREE.SphereGeometry(0.095, 28, 28), goldMat);
    boloSphere.position.set(0, radiusY + 0.02, 0.03);
    boloSphere.castShadow = true;
    jewelryGroup.add(boloSphere);

    // Hanging Bolo Tassel Chain + Gold Bar End
    const tailDrop = isNecklace ? 0.52 : 0.44;
    const tailLinks = 12;
    for (let i = 0; i < tailLinks; i++) {
      const ly = radiusY - 0.08 - (i / tailLinks) * tailDrop;
      const link = new THREE.Mesh(linkGeo, goldMat);
      link.position.set(0.04, ly, 0.06);
      link.rotation.z = Math.PI / 2;
      link.rotation.y = i % 2 === 0 ? 0 : Math.PI / 2;
      link.scale.set(1.2, 0.8, 1);
      jewelryGroup.add(link);
    }

    const barTip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, 0.22, 18),
      goldMat
    );
    barTip.position.set(0.04, radiusY - 0.08 - tailDrop - 0.11, 0.06);
    barTip.castShadow = true;
    jewelryGroup.add(barTip);

    // Group to hold dynamically attached 3D charms
    const charmsGroup = new THREE.Group();
    jewelryGroup.add(charmsGroup);
    charmsGroupRef.current = charmsGroup;

    // Resize handling
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 560;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Render loop
    let animId = 0;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, [isNecklace]);

  // Update gold material color live when Yellow Gold / Rose Gold changes
  useEffect(() => {
    if (goldMatRef.current) {
      goldMatRef.current.color.setHex(goldHex);
    }
  }, [goldHex]);

  // Sync auto-rotate toggle with OrbitControls
  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
    }
  }, [autoRotate]);

  // Update 3D charms hanging from the bottom arc of the chain whenever charms change
  useEffect(() => {
    const charmsGroup = charmsGroupRef.current;
    const goldMat = goldMatRef.current;
    if (!charmsGroup || !goldMat) return;

    while (charmsGroup.children.length > 0) {
      charmsGroup.remove(charmsGroup.children[0]);
    }

    if (charms.length === 0) return;

    const radiusX = isNecklace ? 1.62 : 1.38;
    const radiusY = isNecklace ? 1.72 : 1.34;
    const count = charms.length;

    // Center-out angles along the bottom arc (Math.PI is bottom center)
    const spreadStep = count <= 3 ? 0.24 : 0.21;
    const startAngle = Math.PI - ((count - 1) * spreadStep) / 2;

    charms.forEach((charm, idx) => {
      const t = startAngle + idx * spreadStep;
      const anchorX = Math.sin(t) * radiusX;
      const anchorY = Math.cos(t) * radiusY;
      const anchorZ = Math.sin(t * 2) * 0.045;

      const charmHolder = new THREE.Group();
      charmHolder.position.set(anchorX, anchorY, anchorZ);

      // Rotate slightly to hang naturally perpendicular to chain arc
      const hangTilt = (idx - (count - 1) / 2) * 0.14;
      charmHolder.rotation.z = hangTilt;

      // 3D Gold Jump Ring connecting charm to chain
      const jumpRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.045, 0.011, 10, 20),
        goldMat
      );
      jumpRing.position.set(0, -0.04, 0.02);
      jumpRing.rotation.y = Math.PI / 2;
      charmHolder.add(jumpRing);

      // 3D Gold Bail Bead
      const bail = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.026, 0.07, 16),
        goldMat
      );
      bail.position.set(0, -0.1, 0.02);
      charmHolder.add(bail);

      if (charm.image) {
        // 3D Layered Charm Medallion (front + solid gold thickness + back)
        const charmPlateGeo = new THREE.PlaneGeometry(0.42, 0.42);
        const charmMat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          transparent: true,
          alphaTest: 0.15,
          roughness: 0.25,
          metalness: 0.15,
          side: THREE.DoubleSide,
        });

        createTransparentTexture(charm.image, (tex) => {
          charmMat.map = tex;
          charmMat.needsUpdate = true;
        });

        // Subtle multi-slice 3D depth stack so side rotation shows real thickness
        const slices = [-0.012, 0, 0.012];
        slices.forEach((zOff) => {
          const mesh = new THREE.Mesh(charmPlateGeo, charmMat);
          mesh.position.set(0, -0.32, 0.02 + zOff);
          mesh.castShadow = true;
          charmHolder.add(mesh);
        });
      } else {
        // Fallback 3D faceted diamond/gold charm
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), goldMat);
        gem.position.set(0, -0.28, 0.02);
        charmHolder.add(gem);
      }

      charmsGroup.add(charmHolder);
    });
  }, [charms, isNecklace]);

  function applyPreset(preset: CameraPreset) {
    setActivePreset(preset);
    if (!cameraRef.current || !controlsRef.current) return;
    const [x, y, z] = PRESET_POSITIONS[preset];
    cameraRef.current.position.set(x / zoomUi, y / zoomUi, z / zoomUi);
    controlsRef.current.target.set(0, 0, 0);
    controlsRef.current.update();
  }

  function applyZoom(nextZoom: number) {
    const clamped = Math.max(0.45, Math.min(1.6, Number(nextZoom.toFixed(2))));
    setZoomUi(clamped);
    if (!cameraRef.current || !controlsRef.current) return;
    const dir = cameraRef.current.position.clone().sub(controlsRef.current.target).normalize();
    const baseDist = 5.85;
    cameraRef.current.position.copy(
      controlsRef.current.target.clone().add(dir.multiplyScalar(baseDist / clamped))
    );
    controlsRef.current.update();
  }

  function resetView() {
    setZoomUi(1);
    setActivePreset('perspective');
    if (cameraRef.current && controlsRef.current) {
      cameraRef.current.position.set(...PRESET_POSITIONS.perspective);
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
    }
  }

  return (
    <div className="relative h-full w-full select-none overflow-hidden bg-[#FFFFFF]">
      {/* WebGL 3D Canvas Container */}
      <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

      {/* Top-Left 360° Studio Indicator */}
      <div className="pointer-events-none absolute left-5 top-5 flex flex-col gap-1">
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#F3EFE6] bg-[#FFFFFF] px-3 py-1 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#5C4142] shadow-sm">
          360° 3D Preview
        </span>
        <span className="pl-1 text-[11px] text-[#5C4142]/70">
          Drag to rotate • Scroll to zoom
        </span>
      </div>

      {/* Top-Right Camera Angle Presets */}
      <div className="absolute right-5 top-5 flex items-center gap-1.5 rounded-full border border-[#F3EFE6] bg-[#FFFFFF] p-1 shadow-sm">
        {(
          [
            { id: 'perspective', label: '3/4' },
            { id: 'front', label: 'Front' },
            { id: 'side', label: 'Side' },
            { id: 'top', label: 'Top' },
          ] as { id: CameraPreset; label: string }[]
        ).map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => applyPreset(preset.id)}
            className={`rounded-full px-3 py-1 text-[11px] font-medium transition-colors ${
              activePreset === preset.id
                ? 'bg-[#5C4142] text-[#FFFFFF]'
                : 'text-[#5C4142] hover:bg-[#F3EFE6]'
            }`}
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Bottom-Left Auto-Rotate & Reset Controls */}
      <div className="absolute bottom-6 left-5 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setAutoRotate((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[11px] font-medium shadow-sm transition-colors ${
            autoRotate
              ? 'border-[#5C4142] bg-[#5C4142] text-[#FFFFFF]'
              : 'border-[#F3EFE6] bg-[#FFFFFF] text-[#5C4142] hover:border-[#5C4142]'
          }`}
        >
          {autoRotate ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          <span>{autoRotate ? 'Spinning' : 'Spin 360°'}</span>
        </button>

        <button
          type="button"
          onClick={resetView}
          aria-label="Reset 3D view"
          title="Reset 3D view"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-[#F3EFE6] bg-[#FFFFFF] text-[#5C4142] shadow-sm hover:border-[#5C4142]"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>

      {/* Bottom-Center Zoom Controls */}
      <div className="absolute bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-3">
        <div className="flex items-center gap-3 rounded-full border border-[#F3EFE6] bg-[#FFFFFF] px-4 py-2 shadow-sm">
          <button
            type="button"
            onClick={() => applyZoom(zoomUi - 0.15)}
            aria-label="Zoom out"
            className="text-[#5C4142] hover:opacity-75"
          >
            <Minus className="h-4 w-4" />
          </button>
          <input
            type="range"
            min="0.45"
            max="1.6"
            step="0.05"
            value={zoomUi}
            onChange={(e) => applyZoom(Number(e.target.value))}
            aria-label="Zoom level"
            className="w-28 accent-[#5C4142]"
          />
          <button
            type="button"
            onClick={() => applyZoom(zoomUi + 0.15)}
            aria-label="Zoom in"
            className="text-[#5C4142] hover:opacity-75"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <span
          title="Drag to rotate 360°, scroll or use +/- to zoom, and switch camera angles at top right"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-[#F3EFE6] bg-[#FFFFFF] text-[#5C4142] shadow-sm"
        >
          <HelpCircle className="h-4 w-4" />
        </span>
      </div>
    </div>
  );
}
