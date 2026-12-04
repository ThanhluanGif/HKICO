import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useReducedMotion } from 'motion/react';
import type { BotMood } from './BotMascot3D';

export type SteamMascotModelType = 'owl' | 'bot';

interface SteamMascot3DCanvasProps {
  modelType?: SteamMascotModelType;
  mood?: BotMood;
  size?: number;
  interactive?: boolean;
  onInteract?: () => void;
  className?: string;
  ariaLabel?: string;
}

/**
 * Real-time interactive Three.js WebGL 3D Mascot (Owl Companion & STEAM AI Bot).
 * Supports 360° pointer drag rotation, mouse-tracking head gaze, periodic blinking,
 * floating orbital STEAM gems, and playful jump+spin reaction when clicked.
 */
export const SteamMascot3DCanvas: React.FC<SteamMascot3DCanvasProps> = ({
  modelType = 'owl',
  mood = 'idle',
  size = 132,
  interactive = true,
  onInteract,
  className = '',
  ariaLabel = 'Linh vật 3D tương tác SteamLab TL — kéo để xoay 360 độ hoặc chạm để tương tác',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const [webglUnsupported, setWebglUnsupported] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const moodRef = useRef<BotMood>(mood);
  moodRef.current = mood;
  const onInteractRef = useRef(onInteract);
  onInteractRef.current = onInteract;

  // Interactive pointer / spin state shared with animation loop
  const interactionRef = useRef({
    dragging: false,
    movedDistance: 0,
    lastX: 0,
    lastY: 0,
    targetYaw: 0.18,
    targetPitch: 0.05,
    currentYaw: 0.18,
    currentPitch: 0.05,
    pointerNormX: 0,
    pointerNormY: 0,
    jumpImpulse: 0,
    spinBoost: 0,
    blinkTimer: 0,
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnsupported(true);
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(size, size);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    camera.position.set(0, 0.38, 4.35);
    camera.lookAt(0, 0.1, 0);

    // Three-point SteamLab studio lighting (Navy shadow + Cyan fill + Orange rim)
    const ambient = new THREE.AmbientLight(0xffffff, 1.35);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.9);
    keyLight.position.set(2.5, 4.2, 4.5);
    scene.add(keyLight);

    const cyanRim = new THREE.PointLight(0x0099d6, 3.6, 12);
    cyanRim.position.set(-2.6, 1.2, 2.0);
    scene.add(cyanRim);

    const orangeRim = new THREE.PointLight(0xff8800, 3.0, 12);
    orangeRim.position.set(2.6, -0.5, 1.8);
    scene.add(orangeRim);

    // Master character root (rotates via drag + float)
    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const headGroup = new THREE.Group();
    const leftLimbGroup = new THREE.Group();
    const rightLimbGroup = new THREE.Group();
    const orbitRingGroup = new THREE.Group();
    const eyeLeftGroup = new THREE.Group();
    const eyeRightGroup = new THREE.Group();

    let energyCoreMat: THREE.MeshStandardMaterial | null = null;
    const disposableGeos: THREE.BufferGeometry[] = [];
    const disposableMats: THREE.Material[] = [];

    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposableGeos.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      disposableMats.push(m);
      return m;
    };

    // Palette materials matching SteamLab TL + HKICO
    const navyMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x0b2242, roughness: 0.34, metalness: 0.22 })
    );
    const royalBlueMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x164e8c, roughness: 0.3, metalness: 0.18 })
    );
    const creamMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45, metalness: 0.05 })
    );
    const orangeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xff8800,
        roughness: 0.28,
        metalness: 0.28,
        emissive: 0x7c2d12,
        emissiveIntensity: 0.15,
      })
    );
    const goldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        roughness: 0.22,
        metalness: 0.65,
      })
    );
    const cyanGlowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0099d6,
        emissiveIntensity: 1.4,
        roughness: 0.2,
        metalness: 0.3,
      })
    );
    energyCoreMat = cyanGlowMat;

    const pupilMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x091529, roughness: 0.15, metalness: 0.4 })
    );

    // Subtle holographic base halo underneath character
    const floorRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.95, 0.032, 12, 48)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x0099d6,
          emissive: 0x0099d6,
          emissiveIntensity: 0.75,
          transparent: true,
          opacity: 0.7,
        })
      )
    );
    floorRing.rotation.x = Math.PI / 2;
    floorRing.position.y = -1.06;
    scene.add(floorRing);

    if (modelType === 'owl') {
      // Rounded 3D Owl Torso
      const torso = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.68, 28, 24)),
        navyMat
      );
      torso.scale.set(1.0, 1.08, 0.92);
      torso.position.set(0, -0.22, 0);
      rootGroup.add(torso);

      // Soft cream chest shield
      const belly = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.51, 24, 20)),
        creamMat
      );
      belly.scale.set(0.92, 0.96, 0.62);
      belly.position.set(0, -0.24, 0.34);
      rootGroup.add(belly);

      // Glowing Cyan STEAM chest emblem
      const chestGem = new THREE.Mesh(
        trackGeo(new THREE.OctahedronGeometry(0.14, 0)),
        cyanGlowMat
      );
      chestGem.position.set(0, -0.18, 0.67);
      rootGroup.add(chestGem);

      // Feet
      [-0.25, 0.25].forEach((xPos) => {
        const foot = new THREE.Mesh(
          trackGeo(new THREE.CapsuleGeometry(0.11, 0.16, 8, 12)),
          orangeMat
        );
        foot.rotation.x = Math.PI / 2;
        foot.position.set(xPos, -0.92, 0.15);
        rootGroup.add(foot);
      });

      // Articulated Wings
      const wingGeo = trackGeo(new THREE.SphereGeometry(0.28, 18, 16));
      const leftWing = new THREE.Mesh(wingGeo, royalBlueMat);
      leftWing.scale.set(0.52, 1.4, 0.8);
      leftWing.position.set(-0.14, -0.25, 0);
      leftLimbGroup.position.set(-0.62, -0.02, 0.04);
      leftLimbGroup.add(leftWing);
      rootGroup.add(leftLimbGroup);

      const rightWing = new THREE.Mesh(wingGeo, royalBlueMat);
      rightWing.scale.set(0.52, 1.4, 0.8);
      rightWing.position.set(0.14, -0.25, 0);
      rightLimbGroup.position.set(0.62, -0.02, 0.04);
      rightLimbGroup.add(rightWing);
      rootGroup.add(rightLimbGroup);

      // Articulated 3D Head Group
      headGroup.position.set(0, 0.56, 0.04);
      rootGroup.add(headGroup);

      const head = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.58, 28, 24)),
        navyMat
      );
      head.scale.set(1.06, 0.94, 0.98);
      headGroup.add(head);

      // Expressive ear tufts
      [-0.4, 0.4].forEach((xPos, idx) => {
        const tuft = new THREE.Mesh(
          trackGeo(new THREE.ConeGeometry(0.15, 0.34, 14)),
          orangeMat
        );
        tuft.position.set(xPos, 0.45, -0.02);
        tuft.rotation.z = idx === 0 ? 0.42 : -0.42;
        headGroup.add(tuft);
      });

      // STEAM Pilot Goggles + Glowing Eyes
      const goggleBridge = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.22, 0.08, 0.1)),
        orangeMat
      );
      goggleBridge.position.set(0, 0.08, 0.54);
      headGroup.add(goggleBridge);

      const buildOwlEye = (xOffset: number, holder: THREE.Group) => {
        holder.position.set(xOffset, 0.07, 0.48);
        const rim = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(0.19, 0.045, 14, 28)),
          orangeMat
        );
        const sclera = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.165, 18, 16)),
          creamMat
        );
        sclera.scale.set(1, 1, 0.45);
        const pupil = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.085, 14, 14)),
          pupilMat
        );
        pupil.position.set(0, 0, 0.065);
        const sparkle = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.03, 10, 10)),
          cyanGlowMat
        );
        sparkle.position.set(0.035, 0.035, 0.115);

        holder.add(rim, sclera, pupil, sparkle);
        headGroup.add(holder);
      };
      buildOwlEye(-0.22, eyeLeftGroup);
      buildOwlEye(0.22, eyeRightGroup);

      // Golden Beak
      const beak = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.11, 0.22, 4)),
        goldMat
      );
      beak.rotation.x = Math.PI * 0.6;
      beak.rotation.y = Math.PI * 0.25;
      beak.position.set(0, -0.09, 0.58);
      headGroup.add(beak);
    } else {
      // Model 2: Interactive 3D Tech AI Robot
      const torso = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.45, 0.35, 12, 24)),
        creamMat
      );
      torso.position.set(0, -0.28, 0);
      rootGroup.add(torso);

      const chestBand = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.47, 0.46, 0.24, 24)),
        navyMat
      );
      chestBand.position.set(0, -0.22, 0);
      rootGroup.add(chestBand);

      const chestCore = new THREE.Mesh(
        trackGeo(new THREE.OctahedronGeometry(0.14, 0)),
        cyanGlowMat
      );
      chestCore.position.set(0, -0.22, 0.47);
      rootGroup.add(chestCore);

      // Articulated Robot Arms
      const armGeo = trackGeo(new THREE.CapsuleGeometry(0.12, 0.42, 8, 16));
      const leftArm = new THREE.Mesh(armGeo, royalBlueMat);
      leftArm.position.set(-0.08, -0.22, 0);
      leftLimbGroup.position.set(-0.56, -0.1, 0);
      leftLimbGroup.add(leftArm);
      rootGroup.add(leftLimbGroup);

      const rightArm = new THREE.Mesh(armGeo, royalBlueMat);
      rightArm.position.set(0.08, -0.22, 0);
      rightLimbGroup.position.set(0.56, -0.1, 0);
      rightLimbGroup.add(rightArm);
      rootGroup.add(rightLimbGroup);

      // Robot Head
      headGroup.position.set(0, 0.52, 0);
      rootGroup.add(headGroup);

      const headShell = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.55, 28, 24)),
        creamMat
      );
      headShell.scale.set(1.12, 0.88, 0.96);
      headGroup.add(headShell);

      // Visor screen
      const visor = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.76, 0.34, 0.2)),
        navyMat
      );
      visor.position.set(0, 0.02, 0.42);
      headGroup.add(visor);

      const eyeGeo = trackGeo(new THREE.SphereGeometry(0.095, 16, 16));
      const leftEye = new THREE.Mesh(eyeGeo, cyanGlowMat);
      leftEye.scale.set(1, 1.2, 0.5);
      eyeLeftGroup.position.set(-0.18, 0.03, 0.52);
      eyeLeftGroup.add(leftEye);
      headGroup.add(eyeLeftGroup);

      const rightEye = new THREE.Mesh(eyeGeo, cyanGlowMat);
      rightEye.scale.set(1, 1.2, 0.5);
      eyeRightGroup.position.set(0.18, 0.03, 0.52);
      eyeRightGroup.add(rightEye);
      headGroup.add(eyeRightGroup);

      // Ear caps & Glowing Antenna
      [-0.6, 0.6].forEach((xPos) => {
        const ear = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.12, 0.12, 0.12, 16)),
          orangeMat
        );
        ear.rotation.z = Math.PI / 2;
        ear.position.set(xPos, 0.02, 0);
        headGroup.add(ear);
      });

      const stem = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.28, 10)),
        navyMat
      );
      stem.position.set(0, 0.58, 0);
      headGroup.add(stem);

      const tipOrb = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.11, 16, 16)),
        orangeMat
      );
      tipOrb.position.set(0, 0.74, 0);
      headGroup.add(tipOrb);
    }

    // Orbiting STEAM / HKICO Gems around mascot
    const orbitGemColors = [0x0099d6, 0xff8800, 0xf59e0b];
    orbitGemColors.forEach((hex, idx) => {
      const gem = new THREE.Mesh(
        trackGeo(new THREE.OctahedronGeometry(0.09, 0)),
        trackMat(
          new THREE.MeshStandardMaterial({
            color: hex,
            emissive: hex,
            emissiveIntensity: 0.7,
            roughness: 0.2,
            metalness: 0.4,
          })
        )
      );
      const angle = (idx / orbitGemColors.length) * Math.PI * 2;
      gem.position.set(Math.cos(angle) * 1.15, (idx - 1) * 0.22, Math.sin(angle) * 1.15);
      orbitRingGroup.add(gem);
    });
    orbitRingGroup.rotation.z = 0.18;
    rootGroup.add(orbitRingGroup);

    // Track global window cursor for responsive head gaze even before hover
    const handleGlobalMove = (ev: PointerEvent) => {
      if (!interactive) return;
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const nx = THREE.MathUtils.clamp((ev.clientX - cx) / 280, -1, 1);
      const ny = THREE.MathUtils.clamp((ev.clientY - cy) / 240, -1, 1);
      interactionRef.current.pointerNormX = nx;
      interactionRef.current.pointerNormY = ny;
    };
    window.addEventListener('pointermove', handleGlobalMove, { passive: true });

    let frameId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      const state = interactionRef.current;
      const currentMood = moodRef.current;

      // Update glow color according to mood
      if (energyCoreMat) {
        if (currentMood === 'happy') {
          energyCoreMat.color.setHex(0x34d399);
          energyCoreMat.emissive.setHex(0x10b981);
          energyCoreMat.emissiveIntensity = 1.6;
        } else if (currentMood === 'locked') {
          energyCoreMat.color.setHex(0xfbbf24);
          energyCoreMat.emissive.setHex(0xf59e0b);
          energyCoreMat.emissiveIntensity = 1.45;
        } else if (currentMood === 'thinking') {
          energyCoreMat.color.setHex(0x22d3ee);
          energyCoreMat.emissive.setHex(0x0099d6);
          energyCoreMat.emissiveIntensity = 1.5 + Math.sin(t * 7) * 0.4;
        } else {
          energyCoreMat.color.setHex(0x38bdf8);
          energyCoreMat.emissive.setHex(0x0099d6);
          energyCoreMat.emissiveIntensity = 1.25;
        }
      }

      if (!prefersReducedMotion) {
        // Spring-back yaw & pitch gently when not dragging
        if (!state.dragging) {
          state.targetYaw += (0.12 - state.targetYaw) * Math.min(1, dt * 1.4);
          state.targetPitch += (0.04 - state.targetPitch) * Math.min(1, dt * 1.4);
        }

        // Joyful spin boost on click
        if (state.spinBoost > 0.01) {
          state.currentYaw += state.spinBoost * dt * 10;
          state.spinBoost *= Math.max(0, 1 - dt * 4.2);
        } else {
          state.currentYaw += (state.targetYaw - state.currentYaw) * Math.min(1, dt * 8);
        }
        state.currentPitch += (state.targetPitch - state.currentPitch) * Math.min(1, dt * 8);

        // Jump bounce decay
        const jumpOffset = state.jumpImpulse > 0.005 ? Math.sin(state.jumpImpulse * Math.PI) * 0.34 : 0;
        if (state.jumpImpulse > 0) {
          state.jumpImpulse = Math.max(0, state.jumpImpulse - dt * 1.9);
        }

        rootGroup.rotation.y = state.currentYaw + Math.sin(t * 1.1) * 0.06;
        rootGroup.rotation.x = state.currentPitch;
        rootGroup.position.y = Math.sin(t * 2.2) * 0.075 + jumpOffset;

        // Cursor-tracking subtle head turn
        const gazeYaw = state.pointerNormX * 0.28;
        const gazePitch = state.pointerNormY * 0.16;
        headGroup.rotation.y += (gazeYaw - headGroup.rotation.y) * Math.min(1, dt * 7);
        headGroup.rotation.x += (gazePitch - headGroup.rotation.x) * Math.min(1, dt * 7);

        // Wing / Arm wave animation
        const flapAmp = currentMood === 'happy' || state.jumpImpulse > 0.05 ? 0.42 : 0.12;
        const flapSpeed = currentMood === 'happy' || state.jumpImpulse > 0.05 ? 9.5 : 3.2;
        leftLimbGroup.rotation.z = 0.22 + Math.sin(t * flapSpeed) * flapAmp;
        rightLimbGroup.rotation.z = -0.22 - Math.sin(t * flapSpeed) * flapAmp;

        // Orbiting STEAM crystals
        orbitRingGroup.rotation.y = t * (currentMood === 'thinking' ? 1.9 : 0.85);
        floorRing.scale.setScalar(1 + Math.sin(t * 2.2) * 0.04);

        // Periodic natural eye blink every ~3.4s
        state.blinkTimer += dt;
        const blinkPhase = state.blinkTimer % 3.6;
        const eyeScaleY = blinkPhase > 3.45 ? 0.12 : 1;
        eyeLeftGroup.scale.y += (eyeScaleY - eyeLeftGroup.scale.y) * Math.min(1, dt * 22);
        eyeRightGroup.scale.y = eyeLeftGroup.scale.y;
      }

      renderer?.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('pointermove', handleGlobalMove);
      for (const geo of disposableGeos) geo.dispose();
      for (const mat of disposableMats) mat.dispose();
      renderer?.dispose();
    };
  }, [modelType, size, interactive, prefersReducedMotion]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const st = interactionRef.current;
    st.dragging = true;
    st.movedDistance = 0;
    st.lastX = e.clientX;
    st.lastY = e.clientY;
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = interactionRef.current;
    if (!interactive || !st.dragging) return;
    const dx = e.clientX - st.lastX;
    const dy = e.clientY - st.lastY;
    st.lastX = e.clientX;
    st.lastY = e.clientY;
    st.movedDistance += Math.hypot(dx, dy);
    st.targetYaw += dx * 0.018;
    st.currentYaw = st.targetYaw;
    st.targetPitch = THREE.MathUtils.clamp(st.targetPitch + dy * 0.012, -0.55, 0.55);
    st.currentPitch = st.targetPitch;
  };

  const handlePointerUp = () => {
    const st = interactionRef.current;
    if (!st.dragging) return;
    const wasClick = st.movedDistance < 8;
    st.dragging = false;
    setIsDragging(false);

    if (wasClick && interactive) {
      st.jumpImpulse = 1;
      st.spinBoost = 1.4;
      onInteractRef.current?.();
    }
  };

  if (webglUnsupported) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`inline-flex items-center justify-center rounded-2xl bg-gradient-to-br from-[#0B2242] to-[#0099D6] text-white font-extrabold text-xs ${className}`}
        aria-label={ariaLabel}
      >
        3D STTL
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={ariaLabel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={(e) => {
        if (interactive && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          interactionRef.current.jumpImpulse = 1;
          interactionRef.current.spinBoost = 1.4;
          onInteractRef.current?.();
        }
      }}
      style={{
        width: size,
        height: size,
        touchAction: 'none',
      }}
      className={`relative select-none ${
        interactive ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : ''
      } ${className}`}
    />
  );
};
