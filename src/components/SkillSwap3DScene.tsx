import { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * SkillSwap3DScene
 * A lightweight, interactive 3D visualization of the peer-to-peer credit exchange network.
 * - Floating glass-like spheres (representing members/skills)
 * - Dynamic connecting lines representing credit/season exchanges
 * - Smooth mouse-tracking via lerped rotation
 */
export const SkillSwap3DScene: React.FC<{ className?: string }> = ({ className }) => {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let width = container.clientWidth || 400;
    let height = container.clientHeight || 300;

    // Initialize Three.js Scene
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
    camera.position.z = 9;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const pointLight1 = new THREE.PointLight(0x818cf8, 120);
    pointLight1.position.set(5, 5, 5);
    scene.add(pointLight1);

    const pointLight2 = new THREE.PointLight(0x22d3ee, 80);
    pointLight2.position.set(-5, -3, 3);
    scene.add(pointLight2);

    // Create Group for all network objects
    const group = new THREE.Group();
    scene.add(group);

    // Colors: Indigo, Violet, Cyan, Emerald
    const colors = [0x6366f1, 0x8b5cf6, 0x06b6d4, 0x10b981, 0xf59e0b, 0xec4899];
    const spheres: { mesh: THREE.Mesh; baseY: number; speed: number; offset: number }[] = [];
    const points: THREE.Vector3[] = [];

    // Create 18 network nodes
    const sphereGeo = new THREE.SphereGeometry(0.16, 32, 32);
    for (let i = 0; i < 18; i++) {
      const colorHex = colors[i % colors.length];
      const material = new THREE.MeshPhysicalMaterial({
        color: colorHex,
        metalness: 0.25,
        roughness: 0.15,
        transmission: 0.35,
        transparent: true,
        opacity: 0.92,
        clearcoat: 1,
        clearcoatRoughness: 0.1,
      });
      const mesh = new THREE.Mesh(sphereGeo, material);

      // Distribute in a spherical-ish cloud
      const phi = Math.acos(-1 + (2 * i) / 18);
      const theta = Math.sqrt(18 * Math.PI) * phi;
      const radius = 2.8 + Math.random() * 0.8;
      const x = radius * Math.cos(theta) * Math.sin(phi) * 1.4;
      const y = radius * Math.sin(theta) * Math.sin(phi) * 0.75;
      const z = (Math.random() - 0.5) * 3.5;

      mesh.position.set(x, y, z);
      group.add(mesh);

      spheres.push({
        mesh,
        baseY: y,
        speed: 0.6 + Math.random() * 1.1,
        offset: Math.random() * Math.PI * 2,
      });
      points.push(new THREE.Vector3(x, y, z));
    }

    // Outer glowing ring (representing the marketplace orbit)
    const ringGeo = new THREE.TorusGeometry(4.4, 0.015, 16, 120);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xa5b4fc, transparent: true, opacity: 0.45 });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2.3;
    group.add(ring);

    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(4.9, 0.008, 16, 120), new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.25 }));
    ring2.rotation.y = Math.PI / 3;
    group.add(ring2);

    // Connecting lines between nearest neighbors
    const linePositions: number[] = [];
    points.forEach((p1, i) => {
      // Connect to 2 nearest neighbors
      const sorted = points
        .map((p2, j) => ({ j, dist: p1.distanceTo(p2) }))
        .filter(obj => obj.j !== i)
        .sort((a, b) => a.dist - b.dist)
        .slice(0, 2);
      sorted.forEach(({ j }) => {
        if (j > i) {
          linePositions.push(p1.x, p1.y, p1.z, points[j].x, points[j].y, points[j].z);
        }
      });
    });

    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
    const lineMat = new THREE.LineBasicMaterial({ color: 0x818cf8, transparent: true, opacity: 0.28 });
    const lines = new THREE.LineSegments(lineGeo, lineMat);
    group.add(lines);

    // Central core skill-credit gem (icosahedron)
    const coreGeo = new THREE.IcosahedronGeometry(0.72, 0);
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: 0x4f46e5,
      metalness: 0.15,
      roughness: 0.05,
      clearcoat: 1,
      transparent: true,
      opacity: 0.88,
    });
    const core = new THREE.Mesh(coreGeo, coreMat);
    group.add(core);

    // Interaction: Mouse tracking with smooth lerp
    let targetX = 0;
    let targetY = 0;
    let rafId = 0;

    const onMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      targetX = ((e.clientX - rect.left) / rect.width - 0.5) * 0.7;
      targetY = ((e.clientY - rect.top) / rect.height - 0.5) * -0.5;
    };
    window.addEventListener('mousemove', onMouseMove);

    const onResize = () => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w === 0 || h === 0) return;
      width = w;
      height = h;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    const startMs = performance.now();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = (performance.now() - startMs) * 0.001;

      // Rotate core & rings slowly
      core.rotation.y = t * 0.45;
      core.rotation.x = t * 0.18;
      ring.rotation.z = t * 0.12;
      ring2.rotation.z = -t * 0.08;

      // Bob spheres smoothly
      spheres.forEach(s => {
        s.mesh.position.y = s.baseY + Math.sin(t * s.speed + s.offset) * 0.22;
      });

      // Mouse-tracked group rotation (lerp)
      group.rotation.y += (targetX - group.rotation.y) * 0.045;
      group.rotation.x += (targetY - group.rotation.x) * 0.045;

      // Subtle idle float for whole group
      group.position.y = Math.sin(t * 0.5) * 0.12;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', onMouseMove);
      resizeObserver.disconnect();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach(m => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={mountRef} className={className} aria-hidden="true" />;
};

export default SkillSwap3DScene;
