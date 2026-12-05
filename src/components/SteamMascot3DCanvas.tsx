import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useReducedMotion } from 'motion/react';
import type { BotMood } from './BotMascot3D';
import type { MascotId } from '../utils/weeklyLoginAndMascots';

export type SteamMascotModelType = MascotId;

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
 * Real-time interactive Three.js WebGL 3D Mascot (8 distinct 3D characters).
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
    renderer.toneMappingExposure = 1.18;

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    camera.position.set(0, 0.36, 4.45);
    camera.lookAt(0, 0.08, 0);

    // Three-point studio lighting tailored per mascot
    const ambient = new THREE.AmbientLight(0xffffff, 1.4);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.95);
    keyLight.position.set(2.5, 4.2, 4.5);
    scene.add(keyLight);

    const rimColorLeft =
      modelType === 'golden_dragon'
        ? 0xf59e0b
        : modelType === 'crystal_unicorn'
          ? 0xec4899
          : modelType === 'santa_reindeer'
            ? 0xef4444
            : modelType === 'mecha_dino'
              ? 0x10b981
              : 0x0099d6;

    const rimColorRight =
      modelType === 'crystal_unicorn'
        ? 0x8b5cf6
        : modelType === 'santa_reindeer'
          ? 0x10b981
          : 0xff8800;

    const leftRim = new THREE.PointLight(rimColorLeft, 3.6, 12);
    leftRim.position.set(-2.6, 1.2, 2.0);
    scene.add(leftRim);

    const rightRim = new THREE.PointLight(rimColorRight, 3.0, 12);
    rightRim.position.set(2.6, -0.4, 1.8);
    scene.add(rightRim);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const headGroup = new THREE.Group();
    const leftLimbGroup = new THREE.Group();
    const rightLimbGroup = new THREE.Group();
    const orbitRingGroup = new THREE.Group();
    const eyeLeftGroup = new THREE.Group();
    const eyeRightGroup = new THREE.Group();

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

    const makeStdMat = (params: THREE.MeshStandardMaterialParameters) =>
      trackMat(new THREE.MeshStandardMaterial(params));

    // Shared materials
    const navyMat = makeStdMat({ color: 0x0b2242, roughness: 0.34, metalness: 0.22 });
    const royalBlueMat = makeStdMat({ color: 0x164e8c, roughness: 0.3, metalness: 0.18 });
    const creamMat = makeStdMat({ color: 0xf8fafc, roughness: 0.42, metalness: 0.05 });
    const orangeMat = makeStdMat({
      color: 0xff8800,
      roughness: 0.28,
      metalness: 0.28,
      emissive: 0x7c2d12,
      emissiveIntensity: 0.15,
    });
    const goldMat = makeStdMat({
      color: 0xf59e0b,
      roughness: 0.2,
      metalness: 0.72,
      emissive: 0x92400e,
      emissiveIntensity: 0.18,
    });
    const cyanGlowMat = makeStdMat({
      color: 0x38bdf8,
      emissive: 0x0099d6,
      emissiveIntensity: 1.4,
      roughness: 0.2,
      metalness: 0.3,
    });
    const pupilMat = makeStdMat({ color: 0x091529, roughness: 0.15, metalness: 0.4 });
    const blushMat = makeStdMat({
      color: 0xfb7185,
      emissive: 0xf43f5e,
      emissiveIntensity: 0.25,
      roughness: 0.5,
    });

    const energyCoreMat = cyanGlowMat;

    // Holographic base halo underneath character
    const floorRingColor =
      modelType === 'golden_dragon'
        ? 0xf59e0b
        : modelType === 'crystal_unicorn'
          ? 0xd946ef
          : modelType === 'santa_reindeer'
            ? 0xef4444
            : modelType === 'mecha_dino'
              ? 0x10b981
              : modelType === 'astro_shiba'
                ? 0xf97316
                : 0x0099d6;

    const floorRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.95, 0.032, 12, 48)),
      makeStdMat({
        color: floorRingColor,
        emissive: floorRingColor,
        emissiveIntensity: 0.8,
        transparent: true,
        opacity: 0.72,
      })
    );
    floorRing.rotation.x = Math.PI / 2;
    floorRing.position.y = -1.06;
    scene.add(floorRing);

    const addCuteEye = (
      xOffset: number,
      yOffset: number,
      zOffset: number,
      holder: THREE.Group,
      irisMat: THREE.Material = pupilMat,
      sparkleMat: THREE.Material = creamMat,
      radius = 0.115
    ) => {
      holder.position.set(xOffset, yOffset, zOffset);
      const eyeBall = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(radius, 16, 16)), irisMat);
      eyeBall.scale.set(1, 1.08, 0.6);
      const sparkle = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(radius * 0.32, 10, 10)),
        sparkleMat
      );
      sparkle.position.set(radius * 0.3, radius * 0.32, radius * 0.56);
      holder.add(eyeBall, sparkle);
      headGroup.add(holder);
    };

    if (modelType === 'owl') {
      const torso = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.68, 28, 24)), navyMat);
      torso.scale.set(1.0, 1.08, 0.92);
      torso.position.set(0, -0.22, 0);
      rootGroup.add(torso);

      const belly = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.51, 24, 20)), creamMat);
      belly.scale.set(0.92, 0.96, 0.62);
      belly.position.set(0, -0.24, 0.34);
      rootGroup.add(belly);

      const chestGem = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.14, 0)), cyanGlowMat);
      chestGem.position.set(0, -0.18, 0.67);
      rootGroup.add(chestGem);

      [-0.25, 0.25].forEach((xPos) => {
        const foot = new THREE.Mesh(
          trackGeo(new THREE.CapsuleGeometry(0.11, 0.16, 8, 12)),
          orangeMat
        );
        foot.rotation.x = Math.PI / 2;
        foot.position.set(xPos, -0.92, 0.15);
        rootGroup.add(foot);
      });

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

      headGroup.position.set(0, 0.56, 0.04);
      rootGroup.add(headGroup);

      const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.58, 28, 24)), navyMat);
      head.scale.set(1.06, 0.94, 0.98);
      headGroup.add(head);

      [-0.4, 0.4].forEach((xPos, idx) => {
        const tuft = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.15, 0.34, 14)), orangeMat);
        tuft.position.set(xPos, 0.45, -0.02);
        tuft.rotation.z = idx === 0 ? 0.42 : -0.42;
        headGroup.add(tuft);
      });

      const goggleBridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.08, 0.1)), orangeMat);
      goggleBridge.position.set(0, 0.08, 0.54);
      headGroup.add(goggleBridge);

      const buildOwlEye = (xOffset: number, holder: THREE.Group) => {
        holder.position.set(xOffset, 0.07, 0.48);
        const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.19, 0.045, 14, 28)), orangeMat);
        const sclera = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.165, 18, 16)), creamMat);
        sclera.scale.set(1, 1, 0.45);
        const pupil = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.085, 14, 14)), pupilMat);
        pupil.position.set(0, 0, 0.065);
        const sparkle = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.03, 10, 10)), cyanGlowMat);
        sparkle.position.set(0.035, 0.035, 0.115);
        holder.add(rim, sclera, pupil, sparkle);
        headGroup.add(holder);
      };
      buildOwlEye(-0.22, eyeLeftGroup);
      buildOwlEye(0.22, eyeRightGroup);

      const beak = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.11, 0.22, 4)), goldMat);
      beak.rotation.x = Math.PI * 0.6;
      beak.rotation.y = Math.PI * 0.25;
      beak.position.set(0, -0.09, 0.58);
      headGroup.add(beak);
    } else if (modelType === 'bot') {
      const torso = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.45, 0.35, 12, 24)), creamMat);
      torso.position.set(0, -0.28, 0);
      rootGroup.add(torso);

      const chestBand = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.47, 0.46, 0.24, 24)),
        navyMat
      );
      chestBand.position.set(0, -0.22, 0);
      rootGroup.add(chestBand);

      const chestCore = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.14, 0)), cyanGlowMat);
      chestCore.position.set(0, -0.22, 0.47);
      rootGroup.add(chestCore);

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

      headGroup.position.set(0, 0.52, 0);
      rootGroup.add(headGroup);

      const headShell = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.55, 28, 24)), creamMat);
      headShell.scale.set(1.12, 0.88, 0.96);
      headGroup.add(headShell);

      const visor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.34, 0.2)), navyMat);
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

      [-0.6, 0.6].forEach((xPos) => {
        const ear = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.12, 0.12, 0.12, 16)),
          orangeMat
        );
        ear.rotation.z = Math.PI / 2;
        ear.position.set(xPos, 0.02, 0);
        headGroup.add(ear);
      });

      const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.28, 10)), navyMat);
      stem.position.set(0, 0.58, 0);
      headGroup.add(stem);

      const tipOrb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 16, 16)), orangeMat);
      tipOrb.position.set(0, 0.74, 0);
      headGroup.add(tipOrb);
    } else if (modelType === 'cyber_cat') {
      // Mèo Công Nghệ Neon 3D
      const catBodyMat = makeStdMat({ color: 0x0f2a4a, roughness: 0.28, metalness: 0.35 });
      const neonTealMat = makeStdMat({
        color: 0x2dd4bf,
        emissive: 0x14b8a6,
        emissiveIntensity: 1.35,
        roughness: 0.2,
      });

      const torso = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.42, 0.4, 12, 22)), catBodyMat);
      torso.position.set(0, -0.32, 0);
      rootGroup.add(torso);

      // Collar + golden bell
      const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.36, 0.055, 12, 28)), neonTealMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, 0.04, 0);
      rootGroup.add(collar);

      const bell = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.12, 16, 16)), goldMat);
      bell.position.set(0, 0.0, 0.42);
      rootGroup.add(bell);

      // Paws
      const pawGeo = trackGeo(new THREE.CapsuleGeometry(0.12, 0.34, 8, 14));
      const leftPaw = new THREE.Mesh(pawGeo, creamMat);
      leftPaw.position.set(-0.08, -0.18, 0.06);
      leftLimbGroup.position.set(-0.48, -0.16, 0.06);
      leftLimbGroup.add(leftPaw);
      rootGroup.add(leftLimbGroup);

      const rightPaw = new THREE.Mesh(pawGeo, creamMat);
      rightPaw.position.set(0.08, -0.18, 0.06);
      rightLimbGroup.position.set(0.48, -0.16, 0.06);
      rightLimbGroup.add(rightPaw);
      rootGroup.add(rightLimbGroup);

      // Curving Cyber Tail
      const tail = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.34, 0.06, 10, 24, Math.PI * 1.15)), neonTealMat);
      tail.position.set(0.28, -0.45, -0.42);
      tail.rotation.y = 0.7;
      rootGroup.add(tail);

      // Head
      headGroup.position.set(0, 0.52, 0);
      rootGroup.add(headGroup);

      const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.56, 26, 24)), creamMat);
      head.scale.set(1.12, 0.94, 0.96);
      headGroup.add(head);

      // Pointy glowing cat ears
      [-0.36, 0.36].forEach((xPos, idx) => {
        const earOuter = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.22, 0.42, 4)), catBodyMat);
        earOuter.position.set(xPos, 0.5, 0);
        earOuter.rotation.z = idx === 0 ? 0.32 : -0.32;
        earOuter.rotation.y = Math.PI / 4;
        const earInner = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.12, 0.24, 4)), neonTealMat);
        earInner.position.set(xPos * 0.98, 0.49, 0.08);
        earInner.rotation.z = idx === 0 ? 0.32 : -0.32;
        earInner.rotation.y = Math.PI / 4;
        headGroup.add(earOuter, earInner);
      });

      // Visor + Glowing Cat Eyes
      const mask = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.3, 0.16)), catBodyMat);
      mask.position.set(0, 0.05, 0.44);
      headGroup.add(mask);

      addCuteEye(-0.2, 0.06, 0.53, eyeLeftGroup, neonTealMat, creamMat, 0.1);
      addCuteEye(0.2, 0.06, 0.53, eyeRightGroup, neonTealMat, creamMat, 0.1);

      const nose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 12, 12)), blushMat);
      nose.position.set(0, -0.09, 0.55);
      headGroup.add(nose);
    } else if (modelType === 'astro_shiba') {
      // Cún Shiba Phi Hành Gia 3D
      const shibaFurMat = makeStdMat({ color: 0xea8c34, roughness: 0.45, metalness: 0.05 });
      const suitWhiteMat = makeStdMat({ color: 0xf1f5f9, roughness: 0.26, metalness: 0.15 });
      const glassHelmetMat = makeStdMat({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.28,
        roughness: 0.06,
        metalness: 0.15,
      });

      // Spacesuit torso
      const torso = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.46, 0.36, 12, 22)), suitWhiteMat);
      torso.position.set(0, -0.32, 0);
      rootGroup.add(torso);

      const chestPack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.28, 0.18)), navyMat);
      chestPack.position.set(0, -0.24, 0.44);
      rootGroup.add(chestPack);

      const chestGem = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.08, 14, 14)), orangeMat);
      chestGem.position.set(0, -0.24, 0.54);
      rootGroup.add(chestGem);

      // Jetpack on back
      const jetpack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.52, 0.28)), orangeMat);
      jetpack.position.set(0, -0.24, -0.46);
      rootGroup.add(jetpack);

      const armGeo = trackGeo(new THREE.CapsuleGeometry(0.13, 0.36, 8, 14));
      const leftArm = new THREE.Mesh(armGeo, suitWhiteMat);
      leftArm.position.set(-0.08, -0.18, 0);
      leftLimbGroup.position.set(-0.54, -0.14, 0.04);
      leftLimbGroup.add(leftArm);
      rootGroup.add(leftLimbGroup);

      const rightArm = new THREE.Mesh(armGeo, suitWhiteMat);
      rightArm.position.set(0.08, -0.18, 0);
      rightLimbGroup.position.set(0.54, -0.14, 0.04);
      rightLimbGroup.add(rightArm);
      rootGroup.add(rightLimbGroup);

      // Shiba Head inside Helmet
      headGroup.position.set(0, 0.54, 0);
      rootGroup.add(headGroup);

      const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.48, 26, 22)), shibaFurMat);
      head.scale.set(1.06, 0.96, 0.96);
      headGroup.add(head);

      const muzzle = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.28, 20, 18)), creamMat);
      muzzle.scale.set(1.15, 0.85, 0.78);
      muzzle.position.set(0, -0.1, 0.32);
      headGroup.add(muzzle);

      const nose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.07, 12, 12)), pupilMat);
      nose.position.set(0, -0.05, 0.52);
      headGroup.add(nose);

      // Pointy Shiba ears
      [-0.3, 0.3].forEach((xPos, idx) => {
        const ear = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.16, 0.32, 12)), shibaFurMat);
        ear.position.set(xPos, 0.42, 0.02);
        ear.rotation.z = idx === 0 ? 0.35 : -0.35;
        headGroup.add(ear);
      });

      addCuteEye(-0.18, 0.06, 0.44, eyeLeftGroup, pupilMat, creamMat, 0.085);
      addCuteEye(0.18, 0.06, 0.44, eyeRightGroup, pupilMat, creamMat, 0.085);

      // Transparent astronaut helmet dome + orange collar ring
      const helmetRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.46, 0.06, 12, 28)), orangeMat);
      helmetRing.rotation.x = Math.PI / 2;
      helmetRing.position.set(0, -0.38, 0);
      headGroup.add(helmetRing);

      const helmetDome = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.7, 28, 24)),
        glassHelmetMat
      );
      helmetDome.position.set(0, 0.06, 0.02);
      headGroup.add(helmetDome);
    } else if (modelType === 'mecha_dino') {
      // Khủng Long Blockly 3D
      const dinoGreenMat = makeStdMat({ color: 0x10b981, roughness: 0.32, metalness: 0.16 });
      const dinoBellyMat = makeStdMat({ color: 0xd1fae5, roughness: 0.48, metalness: 0.04 });
      const spikeGlowMat = makeStdMat({
        color: 0xfacc15,
        emissive: 0xeab308,
        emissiveIntensity: 0.85,
        roughness: 0.25,
      });

      const torso = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.6, 24, 22)), dinoGreenMat);
      torso.scale.set(0.96, 1.08, 1.02);
      torso.position.set(0, -0.28, 0);
      rootGroup.add(torso);

      const belly = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.44, 22, 20)), dinoBellyMat);
      belly.scale.set(0.92, 0.96, 0.6);
      belly.position.set(0, -0.3, 0.34);
      rootGroup.add(belly);

      // Cute Dino Tail
      const tail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.28, 0.82, 16)), dinoGreenMat);
      tail.rotation.x = -Math.PI * 0.42;
      tail.position.set(0, -0.52, -0.72);
      rootGroup.add(tail);

      // Dorsal Spikes
      [-0.25, -0.05, 0.15].forEach((yPos, idx) => {
        const spike = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.11, 0.26, 6)), spikeGlowMat);
        spike.position.set(0, yPos, -0.55 - idx * 0.03);
        spike.rotation.x = -Math.PI * 0.45;
        rootGroup.add(spike);
      });

      const armGeo = trackGeo(new THREE.CapsuleGeometry(0.11, 0.28, 8, 12));
      const leftArm = new THREE.Mesh(armGeo, dinoGreenMat);
      leftArm.position.set(-0.06, -0.14, 0.12);
      leftLimbGroup.position.set(-0.54, -0.16, 0.2);
      leftLimbGroup.add(leftArm);
      rootGroup.add(leftLimbGroup);

      const rightArm = new THREE.Mesh(armGeo, dinoGreenMat);
      rightArm.position.set(0.06, -0.14, 0.12);
      rightLimbGroup.position.set(0.54, -0.16, 0.2);
      rightLimbGroup.add(rightArm);
      rootGroup.add(rightLimbGroup);

      headGroup.position.set(0, 0.56, 0.06);
      rootGroup.add(headGroup);

      const head = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 0.72, 0.84)), dinoGreenMat);
      headGroup.add(head);

      const snout = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.44, 0.42)), dinoGreenMat);
      snout.position.set(0, -0.1, 0.5);
      headGroup.add(snout);

      // Head spikes
      [-0.18, 0.18].forEach((zOff) => {
        const topSpike = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.11, 0.26, 6)), spikeGlowMat);
        topSpike.position.set(0, 0.48, zOff);
        headGroup.add(topSpike);
      });

      // Coder Glasses + Eyes
      [-0.24, 0.24].forEach((xPos) => {
        const frame = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.16, 0.035, 10, 24)), navyMat);
        frame.position.set(xPos, 0.12, 0.45);
        headGroup.add(frame);
      });
      addCuteEye(-0.24, 0.12, 0.43, eyeLeftGroup, pupilMat, cyanGlowMat, 0.095);
      addCuteEye(0.24, 0.12, 0.43, eyeRightGroup, pupilMat, cyanGlowMat, 0.095);
    } else if (modelType === 'crystal_unicorn') {
      // Kỳ Lân Pha Lê Cầu Vồng 3D
      const pearlMat = makeStdMat({ color: 0xfdf4ff, roughness: 0.22, metalness: 0.12 });
      const pinkMat = makeStdMat({ color: 0xf472b6, emissive: 0xdb2777, emissiveIntensity: 0.3, roughness: 0.28 });
      const violetMat = makeStdMat({ color: 0xa78bfa, emissive: 0x7c3aed, emissiveIntensity: 0.35, roughness: 0.25 });
      const hornMat = makeStdMat({
        color: 0xfde047,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.9,
        roughness: 0.18,
        metalness: 0.65,
      });

      const torso = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.58, 26, 22)), pearlMat);
      torso.scale.set(0.95, 1.04, 1.0);
      torso.position.set(0, -0.28, 0);
      rootGroup.add(torso);

      const heartGem = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.16, 0)), pinkMat);
      heartGem.position.set(0, -0.22, 0.56);
      rootGroup.add(heartGem);

      // Crystal wings
      const wingGeo = trackGeo(new THREE.SphereGeometry(0.28, 16, 16));
      const leftWing = new THREE.Mesh(wingGeo, violetMat);
      leftWing.scale.set(0.35, 1.35, 0.85);
      leftWing.position.set(-0.18, -0.12, -0.1);
      leftLimbGroup.position.set(-0.52, -0.1, -0.12);
      leftLimbGroup.add(leftWing);
      rootGroup.add(leftLimbGroup);

      const rightWing = new THREE.Mesh(wingGeo, pinkMat);
      rightWing.scale.set(0.35, 1.35, 0.85);
      rightWing.position.set(0.18, -0.12, -0.1);
      rightLimbGroup.position.set(0.52, -0.1, -0.12);
      rightLimbGroup.add(rightWing);
      rootGroup.add(rightLimbGroup);

      headGroup.position.set(0, 0.54, 0.04);
      rootGroup.add(headGroup);

      const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.54, 28, 24)), pearlMat);
      head.scale.set(1.02, 0.96, 1.06);
      headGroup.add(head);

      // Spiraled Golden Crystal Horn
      const horn = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.12, 0.58, 12)), hornMat);
      horn.position.set(0, 0.64, 0.22);
      horn.rotation.x = 0.22;
      headGroup.add(horn);

      // Cute ears
      [-0.34, 0.34].forEach((xPos, idx) => {
        const ear = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.13, 0.32, 12)), pearlMat);
        ear.position.set(xPos, 0.44, -0.02);
        ear.rotation.z = idx === 0 ? 0.38 : -0.38;
        headGroup.add(ear);
      });

      // Rainbow pastel mane puffs
      const maneColors = [pinkMat, violetMat, cyanGlowMat];
      maneColors.forEach((mMat, i) => {
        const puff = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 14, 14)), mMat);
        puff.position.set(-0.12 + i * 0.12, 0.44 - i * 0.08, -0.35 - i * 0.08);
        headGroup.add(puff);
      });

      addCuteEye(-0.2, 0.04, 0.49, eyeLeftGroup, violetMat, creamMat, 0.11);
      addCuteEye(0.2, 0.04, 0.49, eyeRightGroup, violetMat, creamMat, 0.11);

      // Rosy cheeks
      [-0.31, 0.31].forEach((xPos) => {
        const cheek = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.07, 12, 12)), blushMat);
        cheek.scale.set(1.2, 0.7, 0.5);
        cheek.position.set(xPos, -0.1, 0.44);
        headGroup.add(cheek);
      });
    } else if (modelType === 'santa_reindeer') {
      // Tuần Lộc Noel Phép Thuật 3D
      const cocoaMat = makeStdMat({ color: 0x8b5a2b, roughness: 0.48, metalness: 0.06 });
      const tanMat = makeStdMat({ color: 0xfde68a, roughness: 0.5, metalness: 0.04 });
      const santaRedMat = makeStdMat({
        color: 0xdc2626,
        emissive: 0x7f1d1d,
        emissiveIntensity: 0.25,
        roughness: 0.32,
      });
      const rubyNoseMat = makeStdMat({
        color: 0xff2a2a,
        emissive: 0xef4444,
        emissiveIntensity: 1.6,
        roughness: 0.18,
      });
      const pineGreenMat = makeStdMat({ color: 0x15803d, roughness: 0.36 });

      const torso = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.6, 26, 22)), cocoaMat);
      torso.scale.set(0.98, 1.05, 0.94);
      torso.position.set(0, -0.3, 0);
      rootGroup.add(torso);

      const belly = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.44, 22, 18)), tanMat);
      belly.scale.set(0.9, 0.95, 0.6);
      belly.position.set(0, -0.32, 0.32);
      rootGroup.add(belly);

      // Festive Green Scarf + Gold Bell
      const scarf = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.42, 0.085, 12, 28)), pineGreenMat);
      scarf.rotation.x = Math.PI / 2;
      scarf.position.set(0, 0.06, 0);
      rootGroup.add(scarf);

      const jingleBell = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 16, 16)), goldMat);
      jingleBell.position.set(0, 0.02, 0.48);
      rootGroup.add(jingleBell);

      const armGeo = trackGeo(new THREE.CapsuleGeometry(0.12, 0.35, 8, 14));
      const leftHoof = new THREE.Mesh(armGeo, cocoaMat);
      leftHoof.position.set(-0.08, -0.18, 0.06);
      leftLimbGroup.position.set(-0.52, -0.15, 0.05);
      leftLimbGroup.add(leftHoof);
      rootGroup.add(leftLimbGroup);

      const rightHoof = new THREE.Mesh(armGeo, cocoaMat);
      rightHoof.position.set(0.08, -0.18, 0.06);
      rightLimbGroup.position.set(0.52, -0.15, 0.05);
      rightLimbGroup.add(rightHoof);
      rootGroup.add(rightLimbGroup);

      headGroup.position.set(0, 0.54, 0.04);
      rootGroup.add(headGroup);

      const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.54, 26, 22)), cocoaMat);
      head.scale.set(1.04, 0.95, 1.0);
      headGroup.add(head);

      const snout = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.28, 20, 18)), tanMat);
      snout.scale.set(1.15, 0.84, 0.8);
      snout.position.set(0, -0.12, 0.36);
      headGroup.add(snout);

      // Glowing Rudolph Red Nose!
      const redNose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.13, 18, 18)), rubyNoseMat);
      redNose.position.set(0, -0.06, 0.6);
      headGroup.add(redNose);

      // Golden Antlers
      [-0.34, 0.34].forEach((xPos, idx) => {
        const antlerMain = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.06, 0.54, 10)), goldMat);
        antlerMain.position.set(xPos, 0.56, -0.02);
        antlerMain.rotation.z = idx === 0 ? 0.42 : -0.42;
        const antlerBranch = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.042, 0.28, 8)), goldMat);
        antlerBranch.position.set(xPos * 1.38, 0.64, 0.04);
        antlerBranch.rotation.z = idx === 0 ? -0.35 : 0.35;
        headGroup.add(antlerMain, antlerBranch);
      });

      // Santa Hat on top!
      const hatBrim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.35, 0.08, 12, 24)), creamMat);
      hatBrim.rotation.x = Math.PI / 2;
      hatBrim.position.set(0, 0.42, 0);
      const hatCone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.32, 0.54, 16)), santaRedMat);
      hatCone.position.set(0.06, 0.68, -0.04);
      hatCone.rotation.z = -0.24;
      const hatPom = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.1, 14, 14)), creamMat);
      hatPom.position.set(0.2, 0.94, -0.05);
      headGroup.add(hatBrim, hatCone, hatPom);

      addCuteEye(-0.2, 0.07, 0.48, eyeLeftGroup, pupilMat, creamMat, 0.095);
      addCuteEye(0.2, 0.07, 0.48, eyeRightGroup, pupilMat, creamMat, 0.095);
    } else {
      // golden_dragon — Rồng Vàng Hoàng Kim 3D (Day 7 Mythic Mascot!)
      const imperialGoldMat = makeStdMat({
        color: 0xfbbf24,
        emissive: 0xb45309,
        emissiveIntensity: 0.25,
        roughness: 0.2,
        metalness: 0.68,
      });
      const crimsonMat = makeStdMat({
        color: 0xdc2626,
        emissive: 0x991b1b,
        emissiveIntensity: 0.35,
        roughness: 0.28,
        metalness: 0.3,
      });
      const dragonFireEyeMat = makeStdMat({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 1.7,
        roughness: 0.15,
      });

      const torso = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.62, 28, 24)), imperialGoldMat);
      torso.scale.set(0.98, 1.08, 0.94);
      torso.position.set(0, -0.28, 0);
      rootGroup.add(torso);

      const belly = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.46, 22, 18)), crimsonMat);
      belly.scale.set(0.88, 0.96, 0.56);
      belly.position.set(0, -0.28, 0.34);
      rootGroup.add(belly);

      const pearlGem = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.17, 0)), cyanGlowMat);
      pearlGem.position.set(0, -0.22, 0.63);
      rootGroup.add(pearlGem);

      // Majestic Dragon Wings (left & right articulated)
      const wingGeo = trackGeo(new THREE.ConeGeometry(0.36, 0.82, 4));
      const leftWing = new THREE.Mesh(wingGeo, crimsonMat);
      leftWing.rotation.z = Math.PI * 0.42;
      leftWing.position.set(-0.28, 0.02, -0.18);
      leftLimbGroup.position.set(-0.5, -0.08, -0.14);
      leftLimbGroup.add(leftWing);
      rootGroup.add(leftLimbGroup);

      const rightWing = new THREE.Mesh(wingGeo, crimsonMat);
      rightWing.rotation.z = -Math.PI * 0.42;
      rightWing.position.set(0.28, 0.02, -0.18);
      rightLimbGroup.position.set(0.5, -0.08, -0.14);
      rightLimbGroup.add(rightWing);
      rootGroup.add(rightLimbGroup);

      // Dragon Tail
      const tail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.22, 0.84, 14)), imperialGoldMat);
      tail.rotation.x = -Math.PI * 0.42;
      tail.position.set(0, -0.52, -0.7);
      rootGroup.add(tail);

      headGroup.position.set(0, 0.56, 0.05);
      rootGroup.add(headGroup);

      const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.56, 28, 24)), imperialGoldMat);
      head.scale.set(1.06, 0.92, 1.04);
      headGroup.add(head);

      const snout = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.34, 0.38)), imperialGoldMat);
      snout.position.set(0, -0.12, 0.46);
      headGroup.add(snout);

      // Golden Crown Halo & Dragon Horns
      const crownRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.24, 0.045, 10, 24)), crimsonMat);
      crownRing.rotation.x = Math.PI / 2;
      crownRing.position.set(0, 0.56, 0.04);
      const crownGem = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.11, 0)), cyanGlowMat);
      crownGem.position.set(0, 0.65, 0.2);
      headGroup.add(crownRing, crownGem);

      [-0.36, 0.36].forEach((xPos, idx) => {
        const horn = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.1, 0.46, 12)), crimsonMat);
        horn.position.set(xPos, 0.52, -0.08);
        horn.rotation.z = idx === 0 ? 0.38 : -0.38;
        horn.rotation.x = -0.22;
        headGroup.add(horn);
      });

      addCuteEye(-0.21, 0.08, 0.5, eyeLeftGroup, dragonFireEyeMat, creamMat, 0.11);
      addCuteEye(0.21, 0.08, 0.5, eyeRightGroup, dragonFireEyeMat, creamMat, 0.11);
    }

    // Orbiting STEAM / Festival Gems around mascot
    const orbitGemColors =
      modelType === 'golden_dragon'
        ? [0xfbbf24, 0xef4444, 0x38bdf8]
        : modelType === 'crystal_unicorn'
          ? [0xf472b6, 0xa78bfa, 0x38bdf8]
          : modelType === 'santa_reindeer'
            ? [0xef4444, 0x22c55e, 0xfbbf24]
            : [0x0099d6, 0xff8800, 0xf59e0b];

    orbitGemColors.forEach((hex, idx) => {
      const gem = new THREE.Mesh(
        trackGeo(new THREE.OctahedronGeometry(0.088, 0)),
        makeStdMat({
          color: hex,
          emissive: hex,
          emissiveIntensity: 0.78,
          roughness: 0.2,
          metalness: 0.4,
        })
      );
      const angle = (idx / orbitGemColors.length) * Math.PI * 2;
      gem.position.set(Math.cos(angle) * 1.15, (idx - 1) * 0.22, Math.sin(angle) * 1.15);
      orbitRingGroup.add(gem);
    });
    orbitRingGroup.rotation.z = 0.18;
    rootGroup.add(orbitRingGroup);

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
        if (!state.dragging) {
          state.targetYaw += (0.12 - state.targetYaw) * Math.min(1, dt * 1.4);
          state.targetPitch += (0.04 - state.targetPitch) * Math.min(1, dt * 1.4);
        }

        if (state.spinBoost > 0.01) {
          state.currentYaw += state.spinBoost * dt * 10;
          state.spinBoost *= Math.max(0, 1 - dt * 4.2);
        } else {
          state.currentYaw += (state.targetYaw - state.currentYaw) * Math.min(1, dt * 8);
        }
        state.currentPitch += (state.targetPitch - state.currentPitch) * Math.min(1, dt * 8);

        const jumpOffset = state.jumpImpulse > 0.005 ? Math.sin(state.jumpImpulse * Math.PI) * 0.34 : 0;
        if (state.jumpImpulse > 0) {
          state.jumpImpulse = Math.max(0, state.jumpImpulse - dt * 1.9);
        }

        rootGroup.rotation.y = state.currentYaw + Math.sin(t * 1.1) * 0.06;
        rootGroup.rotation.x = state.currentPitch;
        rootGroup.position.y = Math.sin(t * 2.2) * 0.075 + jumpOffset;

        const gazeYaw = state.pointerNormX * 0.28;
        const gazePitch = state.pointerNormY * 0.16;
        headGroup.rotation.y += (gazeYaw - headGroup.rotation.y) * Math.min(1, dt * 7);
        headGroup.rotation.x += (gazePitch - headGroup.rotation.x) * Math.min(1, dt * 7);

        const flapAmp = currentMood === 'happy' || state.jumpImpulse > 0.05 ? 0.42 : 0.13;
        const flapSpeed = currentMood === 'happy' || state.jumpImpulse > 0.05 ? 9.5 : 3.2;
        leftLimbGroup.rotation.z = 0.22 + Math.sin(t * flapSpeed) * flapAmp;
        rightLimbGroup.rotation.z = -0.22 - Math.sin(t * flapSpeed) * flapAmp;

        orbitRingGroup.rotation.y = t * (currentMood === 'thinking' ? 1.9 : 0.9);
        floorRing.scale.setScalar(1 + Math.sin(t * 2.2) * 0.04);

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
