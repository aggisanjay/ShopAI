import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { Box3, Sphere, Vector3 } from 'three';
import { gsap } from 'gsap';
import { createVariantController } from './shoeVariants.js';

function Sneaker({ variant, controls, onTurn, onReady, onFailure }) {
  const asset = useGLTF('/models/shoe.glb', '/draco/');
  const { gl, camera, size, invalidate } = useThree();
  const spin = useRef();
  const materials = useRef(null);
  const selected = useRef(variant);
  const bounds = useMemo(() => {
    const box = new Box3().setFromObject(asset.scene);
    return box.getBoundingSphere(new Sphere());
  }, [asset]);

  useLayoutEffect(() => {
    camera.zoom = Math.min(size.width / 2.09, size.height / 1.63);
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, size.width, size.height, invalidate]);

  useEffect(() => {
    let active = true;
    const canvas = gl.domElement;
    canvas.addEventListener('webglcontextlost', onFailure);
    createVariantController(asset).then((controller) => {
      if (!active) return;
      materials.current = controller;
      controller.apply(selected.current);
      invalidate();
      onReady();
    }).catch(() => { if (active) onFailure(); });
    return () => {
      active = false;
      materials.current = null;
      canvas.removeEventListener('webglcontextlost', onFailure);
    };
  }, [asset, gl, invalidate, onReady, onFailure]);

  useLayoutEffect(() => {
    selected.current = variant;
    if (!materials.current) return;
    materials.current.apply(variant);
    // Swapping materials shouldn't force the shopper to watch a full spin.
    const turn = gsap.fromTo(spin.current.position, { y: -.06 }, {
      y: 0, duration: .55, ease: 'back.out(2)', onUpdate: () => invalidate(),
    });
    invalidate();
    return () => turn.kill();
  }, [variant, invalidate]);

  useEffect(() => {
    const canvas = gl.domElement;
    const rotation = spin.current.rotation;
    let pointer = null;
    let lastX, lastTime, speed = 0;
    const turn = (y, duration = .5) => {
      gsap.to(rotation, { y, duration, ease: 'power3.out', overwrite: true, onUpdate: () => invalidate() });
    };
    controls.current = {
      rotate: (delta) => { onTurn(true); turn(rotation.y + delta); },
      reset: () => {
        onTurn(false);
        turn(Math.round(rotation.y / (2 * Math.PI)) * 2 * Math.PI);
      },
    };
    const down = (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      gsap.killTweensOf(rotation);
      canvas.setPointerCapture(e.pointerId);
      pointer = e.pointerId;
      lastX = e.clientX;
      lastTime = e.timeStamp;
      speed = 0;
    };
    const move = (e) => {
      if (pointer !== e.pointerId) return;
      const amount = (e.clientX - lastX) * 5 / Math.max(260, canvas.clientWidth);
      speed = amount / Math.max(8, e.timeStamp - lastTime);
      lastX = e.clientX;
      lastTime = e.timeStamp;
      rotation.y += amount;
      if (amount) onTurn(true);
      invalidate();
    };
    const release = (e) => {
      if (pointer !== e.pointerId) return;
      pointer = null;
      if (e.type === 'pointerup' && e.timeStamp - lastTime < 85 && speed) {
        turn(rotation.y + gsap.utils.clamp(-1.4, 1.4, speed * 120), .65);
      }
    };
    const events = { pointerdown: down, pointermove: move, pointerup: release, pointercancel: release, lostpointercapture: release };
    Object.entries(events).forEach(([name, fn]) => canvas.addEventListener(name, fn));
    return () => {
      controls.current = null;
      gsap.killTweensOf(rotation);
      Object.entries(events).forEach(([name, fn]) => canvas.removeEventListener(name, fn));
    };
  }, [controls, gl, invalidate, onTurn]);

  return (
    <group rotation={[.24, 0, .37]}>
      <group ref={spin}>
        <group rotation={[0, Math.PI + .32, 0]} scale={1 / bounds.radius}>
          <group position={new Vector3().sub(bounds.center)}>
            <primitive object={asset.scene} />
          </group>
        </group>
      </group>
    </group>
  );
}

export default function ShoeScene({ visible, ...props }) {
  return (
    <Canvas orthographic camera={{ position: [0, 0, 5], near: .1, far: 15 }}
      dpr={[1, 1.75]} frameloop={visible ? 'demand' : 'never'}
      gl={{ alpha: true, antialias: true }} aria-hidden="true">
      <hemisphereLight intensity={1.9} color="#ffffff" groundColor="#c5d0f2" />
      <directionalLight position={[-4, 6, 4]} intensity={2.75} />
      <directionalLight position={[2, 2, -4]} intensity={3.4} color="#e8f3ff" />
      <Suspense fallback={null}><Sneaker {...props} /></Suspense>
    </Canvas>
  );
}
