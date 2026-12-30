import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, Pause, Play, RotateCcw } from 'lucide-react';

type AmbiancePreset = 'balanced' | 'violet' | 'gold';

const _scratchVec = new THREE.Vector3();

function createSphereCoreTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 512, 256);
    grad.addColorStop(0, '#070720');
    grad.addColorStop(0.28, '#280854');
    grad.addColorStop(0.55, '#083a8c');
    grad.addColorStop(0.78, '#4a0082');
    grad.addColorStop(1, '#120826');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Subtle energy latitude and meridian lines
    ctx.strokeStyle = 'rgba(0, 123, 255, 0.35)';
    ctx.lineWidth = 1.2;
    for (let y = 24; y < 256; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(161, 0, 255, 0.35)';
    for (let x = 0; x < 512; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }

    // Diagonal luminous gold veins
    ctx.strokeStyle = 'rgba(255, 215, 0, 0.55)';
    ctx.lineWidth = 1.8;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      const startX = i * 92;
      ctx.moveTo(startX, 0);
      ctx.bezierCurveTo(startX + 45, 85, startX - 35, 170, startX + 30, 256);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

type PillarKind = 'innovations' | 'technology' | 'community';

function paintPillarCardCanvas(
  canvas: HTMLCanvasElement,
  title: string,
  subtitle: string,
  accentHex: string,
  secondaryHex: string,
  kind: PillarKind
): void {
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Deep cosmic obsidian base with radial accent halo
    const bg = ctx.createRadialGradient(256, 130, 10, 256, 180, 310);
    bg.addColorStop(0, `${accentHex}22`);
    bg.addColorStop(0.55, '#07071b');
    bg.addColorStop(1, '#040410');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 360);

    // Subtle futuristic coordinate lines
    ctx.strokeStyle = `${secondaryHex}22`;
    ctx.lineWidth = 1;
    for (let x = 32; x < 512; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 360);
      ctx.stroke();
    }
    for (let y = 32; y < 360; y += 48) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    // Inner hairline frame
    ctx.strokeStyle = `${accentHex}88`;
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, 476, 324);

    // Corner accent brackets
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 4;
    const b = 30;
    const m = 10;
    // TL
    ctx.beginPath(); ctx.moveTo(m, m + b); ctx.lineTo(m, m); ctx.lineTo(m + b, m); ctx.stroke();
    // TR
    ctx.beginPath(); ctx.moveTo(512 - m - b, m); ctx.lineTo(512 - m, m); ctx.lineTo(512 - m, m + b); ctx.stroke();
    // BL
    ctx.beginPath(); ctx.moveTo(m, 360 - m - b); ctx.lineTo(m, 360 - m); ctx.lineTo(m + b, 360 - m); ctx.stroke();
    // BR
    ctx.beginPath(); ctx.moveTo(512 - m - b, 360 - m); ctx.lineTo(512 - m, 360 - m); ctx.lineTo(512 - m, 360 - m - b); ctx.stroke();

    // Glowing icon center (256, 128)
    ctx.save();
    ctx.translate(256, 128);
    ctx.shadowColor = accentHex;
    ctx.shadowBlur = 20;
    ctx.strokeStyle = accentHex;
    ctx.fillStyle = accentHex;
    ctx.lineWidth = 3.5;

    if (kind === 'innovations') {
      // Diamond prism + orbital star ring
      ctx.beginPath();
      ctx.moveTo(0, -56);
      ctx.lineTo(44, 0);
      ctx.lineTo(0, 56);
      ctx.lineTo(-44, 0);
      ctx.closePath();
      ctx.stroke();

      ctx.strokeStyle = secondaryHex;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 74, 24, -0.35, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'technology') {
      // Hexagon microchip + glowing circuit nodes
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const ang = (Math.PI / 3) * i - Math.PI / 6;
        const px = Math.cos(ang) * 44;
        const py = Math.sin(ang) * 44;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();

      ctx.lineWidth = 2.5;
      const dirs = [0, 1, 2, 3, 4, 5];
      dirs.forEach((i) => {
        const ang = (Math.PI / 3) * i - Math.PI / 6;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * 44, Math.sin(ang) * 44);
        ctx.lineTo(Math.cos(ang) * 70, Math.sin(ang) * 70);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * 72, Math.sin(ang) * 72, 5, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Interconnected global triad network (Community)
      const nodes = [
        { x: 0, y: -48 },
        { x: -56, y: 30 },
        { x: 56, y: 30 },
        { x: 0, y: 4 },
      ];
      ctx.strokeStyle = secondaryHex;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(nodes[0].x, nodes[0].y);
      ctx.lineTo(nodes[1].x, nodes[1].y);
      ctx.lineTo(nodes[2].x, nodes[2].y);
      ctx.closePath();
      ctx.stroke();

      nodes.slice(0, 3).forEach((n) => {
        ctx.beginPath();
        ctx.moveTo(n.x, n.y);
        ctx.lineTo(nodes[3].x, nodes[3].y);
        ctx.stroke();
      });

      nodes.forEach((n, idx) => {
        ctx.fillStyle = idx === 3 ? '#FFD700' : accentHex;
        ctx.beginPath();
        ctx.arc(n.x, n.y, idx === 3 ? 13 : 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      });
    }
    ctx.restore();

    // Futuristic title
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFFFF';
    ctx.shadowColor = accentHex;
    ctx.shadowBlur = 14;
    ctx.font = '700 36px Orbitron, sans-serif';
    ctx.fillText(title, 256, 248, 430);

    // Subtitle
    ctx.shadowBlur = 4;
    ctx.fillStyle = accentHex;
    ctx.font = '600 18px "DM Sans", sans-serif';
    ctx.fillText(subtitle, 256, 298, 420);
  }
}

function createPillarCardTexture(
  title: string,
  subtitle: string,
  accentHex: string,
  secondaryHex: string,
  kind: PillarKind
): { tex: THREE.CanvasTexture; redraw: () => void } {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 360;
  paintPillarCardCanvas(canvas, title, subtitle, accentHex, secondaryHex, kind);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const redraw = () => {
    paintPillarCardCanvas(canvas, title, subtitle, accentHex, secondaryHex, kind);
    tex.needsUpdate = true;
  };
  return { tex, redraw };
}

export function HeroSphere3D() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const pausedRef = useRef(false);
  const presetRef = useRef<AmbiancePreset>('balanced');
  const resetReqRef = useRef(false);

  const [paused, setPaused] = useState(false);
  const [preset, setPreset] = useState<AmbiancePreset>('balanced');
  const [dockOpen, setDockOpen] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    presetRef.current = preset;
  }, [preset]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReduced =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Software WebGL probe (renderer string only, never userAgent)
    const isSoftwareGl = (() => {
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
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = false;
    renderer.setClearColor(0x050510, 0);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || 560;
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050510, 0.042);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.55, 11.2);
    camera.lookAt(0, 0, 0);

    // Balanced warm/cool studio + tri-color XENYX lights
    const hemi = new THREE.HemisphereLight(0x88b8ff, 0x260842, 1.35);
    scene.add(hemi);

    const goldKey = new THREE.DirectionalLight(0xffd700, 2.2);
    goldKey.position.set(5, 6, 5);
    scene.add(goldKey);

    const violetRim = new THREE.PointLight(0xa100ff, 18, 22);
    violetRim.position.set(-4.5, 2.5, 3);
    scene.add(violetRim);

    const blueFill = new THREE.PointLight(0x007bff, 16, 22);
    blueFill.position.set(4.5, -2, 3.5);
    scene.add(blueFill);

    // Shared materials
    const coreTexture = createSphereCoreTexture();
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: coreTexture,
      roughness: 0.18,
      metalness: 0.72,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      emissive: new THREE.Color(0x28064f),
      emissiveIntensity: 0.75,
    });

    const fresnelMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uColorA: { value: new THREE.Color(0xa100ff) },
        uColorB: { value: new THREE.Color(0x007bff) },
        uColorC: { value: new THREE.Color(0xffd700) },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPos;
        varying vec3 vLocalPos;
        void main() {
          vLocalPos = position;
          vNormal = normalize(normalMatrix * normal);
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mvPosition.xyz;
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        uniform vec3 uColorC;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        varying vec3 vLocalPos;
        void main() {
          vec3 viewDir = normalize(vViewPos);
          float fresnel = pow(1.0 - max(dot(vNormal, viewDir), 0.0), 2.5);
          float wave = sin(vLocalPos.y * 4.5 + uTime * 1.4) * 0.5 + 0.5;
          float goldBand = smoothstep(0.72, 0.98, sin(vLocalPos.x * 3.0 - uTime * 0.9));
          vec3 col = mix(uColorB, uColorA, wave);
          col = mix(col, uColorC, goldBand * 0.6);
          float alpha = clamp(fresnel * 0.95 + 0.12, 0.0, 0.95);
          gl_FragColor = vec4(col * (1.1 + fresnel * 0.65), alpha);
        }
      `,
    });

    const goldMat = new THREE.MeshPhysicalMaterial({
      color: 0xffd700,
      metalness: 0.95,
      roughness: 0.18,
      emissive: new THREE.Color(0x553b00),
      emissiveIntensity: 0.35,
    });

    const titaniumMat = new THREE.MeshPhysicalMaterial({
      color: 0x1a1c2d,
      metalness: 0.85,
      roughness: 0.25,
    });

    const matteObsidianMat = new THREE.MeshStandardMaterial({
      color: 0x111124,
      metalness: 0.45,
      roughness: 0.62,
    });

    const blueGlowMat = new THREE.MeshStandardMaterial({
      color: 0x007bff,
      emissive: new THREE.Color(0x007bff),
      emissiveIntensity: 0.95,
      metalness: 0.5,
      roughness: 0.2,
    });

    const violetGlowMat = new THREE.MeshStandardMaterial({
      color: 0xa100ff,
      emissive: new THREE.Color(0xa100ff),
      emissiveIntensity: 0.95,
      metalness: 0.5,
      roughness: 0.2,
    });

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x99ccff,
      metalness: 0.1,
      roughness: 0.08,
      transparent: true,
      opacity: 0.55,
      clearcoat: 1.0,
    });

    // Root cosmic group
    const universe = new THREE.Group();
    scene.add(universe);

    // Central luminous sphere
    const sphereGroup = new THREE.Group();
    universe.add(sphereGroup);

    const coreSphere = new THREE.Mesh(new THREE.SphereGeometry(1.38, 40, 32), coreMat);
    sphereGroup.add(coreSphere);

    const shellSphere = new THREE.Mesh(new THREE.SphereGeometry(1.52, 36, 28), fresnelMat);
    shellSphere.renderOrder = 2;
    sphereGroup.add(shellSphere);

    // Subtle brushed gold equator meridian collar
    const equatorRing = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.026, 14, 64), goldMat);
    equatorRing.rotation.x = Math.PI / 2;
    sphereGroup.add(equatorRing);

    // 3 Holographic orbital rings around the sphere (inside pillar orbit so rings never slice cards)
    const ring1 = new THREE.Mesh(
      new THREE.TorusGeometry(1.96, 0.022, 12, 80),
      violetGlowMat
    );
    ring1.rotation.set(1.2, 0.35, 0);
    universe.add(ring1);

    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(2.26, 0.018, 12, 88),
      blueGlowMat
    );
    ring2.rotation.set(0.65, -0.5, 0.45);
    universe.add(ring2);

    const ring3 = new THREE.Mesh(
      new THREE.TorusGeometry(2.56, 0.016, 12, 96),
      goldMat
    );
    ring3.rotation.set(1.45, 0.1, -0.25);
    universe.add(ring3);

    // Orbiting futuristic pillar medallions: INNOVATIONS, TECHNOLOGY, COMMUNITY
    const orbitSpecs: Array<{
      title: string;
      subtitle: string;
      accentHex: string;
      secondaryHex: string;
      kind: PillarKind;
      rimMat: THREE.Material;
      radius: number;
      speed: number;
      angleOffset: number;
      yBase: number;
    }> = [
      {
        title: 'INNOVATIONS',
        subtitle: 'VISION & FUTUR',
        accentHex: '#FFD700',
        secondaryHex: '#A100FF',
        kind: 'innovations',
        rimMat: goldMat,
        radius: 3.35,
        speed: 0.24,
        angleOffset: -0.35,
        yBase: 1.05,
      },
      {
        title: 'TECHNOLOGY',
        subtitle: 'EXPÉRIENCE 3D & WEB',
        accentHex: '#007BFF',
        secondaryHex: '#A100FF',
        kind: 'technology',
        rimMat: blueGlowMat,
        radius: 3.35,
        speed: 0.24,
        angleOffset: -0.35 + (Math.PI * 2) / 3,
        yBase: -1.15,
      },
      {
        title: 'COMMUNITY',
        subtitle: 'RÉSEAU MONDIAL',
        accentHex: '#A100FF',
        secondaryHex: '#FFD700',
        kind: 'community',
        rimMat: violetGlowMat,
        radius: 3.35,
        speed: 0.24,
        angleOffset: -0.35 + (Math.PI * 4) / 3,
        yBase: 1.45,
      },
    ];

    const loadedTextures: THREE.Texture[] = [];
    const textureRedraws: Array<() => void> = [];
    const frameGeo = new THREE.BoxGeometry(1.56, 1.1, 0.06);
    const faceGeo = new THREE.PlaneGeometry(1.46, 1.02);
    const barHGeo = new THREE.BoxGeometry(1.6, 0.036, 0.09);
    const barVGeo = new THREE.BoxGeometry(0.036, 1.14, 0.09);
    const nodeGeo = new THREE.OctahedronGeometry(0.055, 0);

    const orbitItems: Array<{
      group: THREE.Group;
      radius: number;
      speed: number;
      angleOffset: number;
      yBase: number;
    }> = orbitSpecs.map((spec) => {
      const g = new THREE.Group();

      // Brushed dark titanium chassis
      const chassis = new THREE.Mesh(frameGeo, titaniumMat);
      g.add(chassis);

      // Luminous accent frame rails
      const topBar = new THREE.Mesh(barHGeo, spec.rimMat);
      topBar.position.set(0, 0.55, 0);
      g.add(topBar);
      const bottomBar = new THREE.Mesh(barHGeo, spec.rimMat);
      bottomBar.position.set(0, -0.55, 0);
      g.add(bottomBar);
      const leftBar = new THREE.Mesh(barVGeo, spec.rimMat);
      leftBar.position.set(-0.78, 0, 0);
      g.add(leftBar);
      const rightBar = new THREE.Mesh(barVGeo, spec.rimMat);
      rightBar.position.set(0.78, 0, 0);
      g.add(rightBar);

      // Gold corner precision studs
      const corners = [
        [-0.78, 0.55],
        [0.78, 0.55],
        [-0.78, -0.55],
        [0.78, -0.55],
      ];
      corners.forEach(([cx, cy]) => {
        const stud = new THREE.Mesh(nodeGeo, goldMat);
        stud.position.set(cx, cy, 0.015);
        g.add(stud);
      });

      // Double-sided holographic pillar canvas face
      const { tex, redraw } = createPillarCardTexture(
        spec.title,
        spec.subtitle,
        spec.accentHex,
        spec.secondaryHex,
        spec.kind
      );
      loadedTextures.push(tex);
      textureRedraws.push(redraw);
      const faceMat = new THREE.MeshBasicMaterial({
        map: tex,
        toneMapped: false,
      });

      const front = new THREE.Mesh(faceGeo, faceMat);
      front.position.z = 0.036;
      g.add(front);

      const back = new THREE.Mesh(faceGeo, faceMat);
      back.position.z = -0.036;
      back.rotation.y = Math.PI;
      g.add(back);

      universe.add(g);
      return {
        group: g,
        radius: spec.radius,
        speed: spec.speed,
        angleOffset: spec.angleOffset,
        yBase: spec.yBase,
      };
    });

    // Instanced cosmic particle field
    const particleCount = 100;
    const particleGeo = new THREE.OctahedronGeometry(0.034, 0);
    const particleMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const particles = new THREE.InstancedMesh(particleGeo, particleMat, particleCount);
    particles.frustumCulled = false;

    const dummy = new THREE.Object3D();
    const colorPool = [
      new THREE.Color(0xa100ff),
      new THREE.Color(0x007bff),
      new THREE.Color(0xffd700),
      new THREE.Color(0xe2e8f0),
    ];

    for (let i = 0; i < particleCount; i++) {
      const r = 4.2 + Math.random() * 4.2;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      dummy.position.set(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.cos(phi) * 0.72,
        r * Math.sin(phi) * Math.sin(theta)
      );
      const s = 0.55 + Math.random() * 1.15;
      dummy.scale.setScalar(s);
      dummy.rotation.set(Math.random() * 3, Math.random() * 3, 0);
      dummy.updateMatrix();
      particles.setMatrixAt(i, dummy.matrix);
      particles.setColorAt(i, colorPool[i % colorPool.length]);
    }
    particles.instanceMatrix.needsUpdate = true;
    if (particles.instanceColor) particles.instanceColor.needsUpdate = true;
    particles.computeBoundingSphere();
    universe.add(particles);

    // Interactive pointer parallax + drag rotation
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let targetRotY = 0;
    let targetRotX = 0;
    let currentRotY = 0;
    let currentRotX = 0;
    let pointerX = 0;
    let pointerY = 0;

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointerX = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 0.35;
      pointerY = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 0.2;
      if (dragging) {
        targetRotY += (e.clientX - lastX) * 0.008;
        targetRotX = THREE.MathUtils.clamp(
          targetRotX + (e.clientY - lastY) * 0.005,
          -0.45,
          0.45
        );
        lastX = e.clientX;
        lastY = e.clientY;
      }
    };
    const onPointerUp = () => {
      dragging = false;
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const handleResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || 560;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Loop with mandatory software-WebGL pacing via afterDraw(tick)
    let frameId = 0;
    let disposed = false;
    let elapsed = 0;
    let lastTimestamp = performance.now();

    function applyPresetColors() {
      const p = presetRef.current;
      if (p === 'violet') {
        violetRim.intensity = 28;
        blueFill.intensity = 10;
        goldKey.intensity = 1.6;
        fresnelMat.uniforms.uColorA.value.setHex(0xc026d3);
        fresnelMat.uniforms.uColorB.value.setHex(0x6d28d9);
      } else if (p === 'gold') {
        violetRim.intensity = 12;
        blueFill.intensity = 8;
        goldKey.intensity = 3.2;
        fresnelMat.uniforms.uColorA.value.setHex(0xffd700);
        fresnelMat.uniforms.uColorB.value.setHex(0xa100ff);
      } else {
        violetRim.intensity = 18;
        blueFill.intensity = 16;
        goldKey.intensity = 2.2;
        fresnelMat.uniforms.uColorA.value.setHex(0xa100ff);
        fresnelMat.uniforms.uColorB.value.setHex(0x007bff);
      }
    }

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush?.();
      const poll = () => {
        if (disposed) return;
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function renderStep() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
      lastTimestamp = now;

      if (!pausedRef.current && !prefersReduced) {
        elapsed += dt;
      }

      if (resetReqRef.current) {
        targetRotX = 0;
        targetRotY = 0;
        resetReqRef.current = false;
      }

      applyPresetColors();

      currentRotY = THREE.MathUtils.damp(currentRotY, targetRotY + pointerX, 5, dt);
      currentRotX = THREE.MathUtils.damp(currentRotX, targetRotX + pointerY, 5, dt);

      universe.rotation.y = currentRotY;
      universe.rotation.x = currentRotX;

      coreSphere.rotation.y = elapsed * 0.35;
      coreSphere.rotation.x = Math.sin(elapsed * 0.25) * 0.14;
      equatorRing.rotation.z = elapsed * 0.4;
      fresnelMat.uniforms.uTime.value = elapsed;

      ring1.rotation.z = elapsed * 0.32;
      ring2.rotation.z = -elapsed * 0.26;
      ring3.rotation.z = elapsed * 0.19;

      particles.rotation.y = -elapsed * 0.06;

      for (let i = 0; i < orbitItems.length; i++) {
        const it = orbitItems[i];
        const a = it.angleOffset + elapsed * it.speed;
        _scratchVec.set(
          Math.cos(a) * it.radius,
          it.yBase + Math.sin(elapsed * 1.1 + i * 1.7) * 0.24,
          Math.sin(a) * it.radius * 0.58
        );
        it.group.position.copy(_scratchVec);
        it.group.lookAt(0, it.group.position.y * 0.2, 11.2);
        it.group.rotation.z = Math.sin(elapsed * 0.7 + i) * 0.04;
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(renderStep);
      } else {
        frameId = requestAnimationFrame(renderStep);
      }
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    if (document.fonts && typeof document.fonts.ready?.then === 'function') {
      document.fonts.ready.then(() => {
        if (disposed) return;
        textureRedraws.forEach((fn) => fn());
      });
    }
    renderStep();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      window.removeEventListener('resize', handleResize);
      coreTexture.dispose();
      loadedTextures.forEach((t) => t.dispose());
      frameGeo.dispose();
      faceGeo.dispose();
      barHGeo.dispose();
      barVGeo.dispose();
      nodeGeo.dispose();
      coreMat.dispose();
      fresnelMat.dispose();
      goldMat.dispose();
      titaniumMat.dispose();
      matteObsidianMat.dispose();
      blueGlowMat.dispose();
      violetGlowMat.dispose();
      glassMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglFailed) {
    return (
      <div className="relative flex items-center justify-center w-full h-full min-h-[420px]">
        <div
          className="relative w-64 h-64 sm:w-80 sm:h-80 rounded-full xenyx-spin-slow"
          style={{
            background:
              'radial-gradient(circle at 35% 30%, rgba(255,215,0,0.45), rgba(161,0,255,0.5) 45%, rgba(0,123,255,0.45) 75%, #050510 100%)',
            boxShadow: '0 0 80px rgba(161,0,255,0.4)',
          }}
        />
        <div className="absolute w-80 h-80 sm:w-96 sm:h-96 rounded-full border border-[#FFD700]/45 xenyx-spin-reverse" />
      </div>
    );
  }

  return (
    <div className="relative w-full h-full min-h-[400px] sm:min-h-[520px] lg:min-h-[580px]">
      <div
        ref={mountRef}
        data-testid="hero-3d-canvas"
        className="w-full h-full cursor-grab active:cursor-grabbing"
        aria-label="Sphère 3D interactive XENYX INFINYX PRIME entourée d’anneaux holographiques et des piliers Innovations, Technology et Community"
      />

      {/* Collapsible compact bottom dock (solid rgba surface, no backdrop-filter over WebGL) */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          aria-expanded={dockOpen}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[11px] tracking-[0.12em] text-slate-200 bg-[#0b0b1f]/90 border border-white/15 hover:border-[#FFD700]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Contrôles 3D</span>
          {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
        </button>

        {dockOpen && (
          <div className="mt-1.5 flex flex-wrap items-center justify-center gap-2 px-3 py-2 bg-[#0a0a1c]/95 border border-[#A100FF]/40 shadow-2xl">
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? 'Reprendre la rotation' : 'Mettre en pause la rotation'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-100 bg-white/5 hover:bg-white/10 border border-white/10 whitespace-nowrap cursor-pointer"
            >
              {paused ? <Play className="w-3.5 h-3.5 text-[#FFD700]" /> : <Pause className="w-3.5 h-3.5 text-[#007BFF]" />}
              {paused ? 'Reprendre' : 'Pause'}
            </button>

            <button
              type="button"
              onClick={() => {
                resetReqRef.current = true;
              }}
              aria-label="Réinitialiser la vue 3D"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-100 bg-white/5 hover:bg-white/10 border border-white/10 whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#FFD700]" />
              Recentrer
            </button>

            <div className="h-4 w-px bg-white/15" aria-hidden="true" />

            {(
              [
                { id: 'balanced', label: 'Équilibre' },
                { id: 'violet', label: 'Violet' },
                { id: 'gold', label: 'Or' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPreset(opt.id)}
                className={`px-2.5 py-1.5 text-xs transition-colors whitespace-nowrap cursor-pointer ${
                  preset === opt.id
                    ? 'bg-[#A100FF]/35 text-white border border-[#FFD700]/65'
                    : 'text-slate-300 hover:text-white border border-transparent'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
