import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Box, AlertTriangle, RotateCcw } from 'lucide-react';

export default function Room3DView({ products }) {
  const mountRef = useRef(null);
  const [webglError, setWebglError] = useState(false);
  const [wallColor, setWallColor] = useState('#f5f0e6');
  const [floorColor, setFloorColor] = useState('#8b6239');

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer;
    let animId;
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (!gl) {
        setWebglError(true);
        return;
      }

      const width = container.clientWidth || 720;
      const height = 440;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color('#0f172a');

      const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
      camera.position.set(7, 5.5, 8);
      camera.lookAt(0, 1, 0);

      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      // Lights
      const ambient = new THREE.AmbientLight(0xffffff, 0.8);
      scene.add(ambient);
      const dirLight = new THREE.DirectionalLight(0xfff4e0, 1.1);
      dirLight.position.set(5, 8, 6);
      scene.add(dirLight);

      // Floor
      const floorGeo = new THREE.BoxGeometry(10, 0.2, 8);
      const floorMat = new THREE.MeshStandardMaterial({ color: floorColor });
      const floor = new THREE.Mesh(floorGeo, floorMat);
      scene.add(floor);

      // Back & Left Walls
      const wallMat = new THREE.MeshStandardMaterial({ color: wallColor });
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(10, 4.5, 0.2), wallMat);
      backWall.position.set(0, 2.25, -4);
      scene.add(backWall);

      const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 4.5, 8), wallMat);
      leftWall.position.set(-5, 2.25, 0);
      scene.add(leftWall);

      // Sofa
      const sofaGroup = new THREE.Group();
      const sofaMat = new THREE.MeshStandardMaterial({ color: '#BA7517', roughness: 0.6 });
      const seat = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.6, 1.4), sofaMat);
      seat.position.set(0, 0.45, -2.5);
      const back = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.1, 0.35), sofaMat);
      back.position.set(0, 0.9, -3.05);
      sofaGroup.add(seat, back);
      scene.add(sofaGroup);

      // Coffee Table
      const table = new THREE.Mesh(
        new THREE.CylinderGeometry(0.9, 0.9, 0.12, 24),
        new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.2, roughness: 0.3 })
      );
      table.position.set(0, 0.65, -0.5);
      scene.add(table);

      // Floor Lamp
      const lampPole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.08, 3.2, 12),
        new THREE.MeshStandardMaterial({ color: '#d4af37', metalness: 0.7 })
      );
      lampPole.position.set(-2.6, 1.7, -2.7);
      const lampShade = new THREE.Mesh(
        new THREE.ConeGeometry(0.45, 0.5, 16),
        new THREE.MeshStandardMaterial({ color: '#fef3c7', emissive: '#f59e0b', emissiveIntensity: 0.35 })
      );
      lampShade.position.set(-2.6, 3.3, -2.7);
      scene.add(lampPole, lampShade);

      let angle = 0;
      const animate = () => {
        animId = requestAnimationFrame(animate);
        angle += 0.003;
        camera.position.x = Math.sin(angle) * 2 + 6;
        camera.lookAt(0, 1.2, -1);
        renderer.render(scene, camera);
      };
      animate();

      const handleResize = () => {
        if (!container) return;
        const w = container.clientWidth || 720;
        camera.aspect = w / height;
        camera.updateProjectionMatrix();
        renderer.setSize(w, height);
      };
      window.addEventListener('resize', handleResize);
      return () => {
        window.removeEventListener('resize', handleResize);
        cancelAnimationFrame(animId);
        renderer?.dispose();
      };
    } catch {
      setWebglError(true);
    }
  }, [wallColor, floorColor]);

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-5">
      <div className="bg-[#070d17] text-white rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#BA7517]/20 flex items-center justify-center">
            <Box className="w-5 h-5 text-[#BA7517]" />
          </div>
          <div>
            <h2 className="font-extrabold text-lg">3D Room Visualizer</h2>
            <p className="text-xs text-slate-300">Interactive Three.js walk-through with safe WebGL fallback</p>
          </div>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <label className="flex items-center gap-1.5">
            Wall:
            <input type="color" value={wallColor} onChange={(e) => setWallColor(e.target.value)} className="w-7 h-7 rounded cursor-pointer" />
          </label>
          <label className="flex items-center gap-1.5">
            Floor:
            <input type="color" value={floorColor} onChange={(e) => setFloorColor(e.target.value)} className="w-7 h-7 rounded cursor-pointer" />
          </label>
        </div>
      </div>

      {webglError ? (
        <div className="bg-white rounded-2xl border border-amber-200 p-8 text-center space-y-3">
          <AlertTriangle className="w-10 h-10 text-amber-600 mx-auto" />
          <h3 className="font-bold text-slate-900">3D WebGL Unavailable on This Device</h3>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Your browser or device has hardware acceleration disabled. Use the 2D CAD Blueprint tab for full room planning without WebGL.
          </p>
          <button
            onClick={() => setWebglError(false)}
            className="inline-flex items-center gap-1.5 bg-[#BA7517] text-white px-4 py-2 rounded-xl text-xs font-bold"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Retry 3D View
          </button>
        </div>
      ) : (
        <div ref={mountRef} className="w-full h-[440px] rounded-2xl overflow-hidden border border-slate-200 shadow-lg bg-slate-900" />
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {products.slice(0, 4).map((p) => (
          <div key={p.id} className="bg-white p-3 rounded-xl border border-slate-200 text-xs">
            <p className="font-bold text-slate-900 truncate">{p.title}</p>
            <p className="text-[#BA7517] font-extrabold mt-0.5">₹{Number(p.price).toLocaleString('en-IN')}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
