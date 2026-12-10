import * as THREE from "three";
import type { ArmPose, AvatarPose, FacialExpression } from "../data/signPoses";

interface FingerRig {
  proximal: THREE.Group;
  distal: THREE.Group;
  baseSpreadZ: number;
  isThumb: boolean;
}

interface ArmRig {
  shoulder: THREE.Group;
  elbow: THREE.Group;
  wrist: THREE.Group;
  palmCenter: THREE.Object3D;
  fingers: FingerRig[];
}

export interface SignAvatarRig {
  root: THREE.Group;
  torso: THREE.Group;
  headGroup: THREE.Group;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  leftEyelid: THREE.Mesh;
  rightEyelid: THREE.Mesh;
  mouthMesh: THREE.Mesh;
  rightArm: ArmRig;
  leftArm: ArmRig;
  dispose: () => void;
}

const _tmpRightPos = new THREE.Vector3();
const _tmpLeftPos = new THREE.Vector3();

function createFinger(
  length1: number,
  length2: number,
  radius: number,
  skinMat: THREE.Material,
  jointMat: THREE.Material,
  tipMat: THREE.Material,
  baseSpreadZ: number,
  isThumb: boolean
): FingerRig {
  const proximal = new THREE.Group();
  proximal.rotation.z = baseSpreadZ;

  // Knuckle joint with darker crease contrast
  const knuckle = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.12, 12, 10),
    jointMat
  );
  knuckle.castShadow = true;
  proximal.add(knuckle);

  const seg1Geo = new THREE.CapsuleGeometry(radius, length1, 6, 12);
  seg1Geo.translate(0, -length1 / 2, 0);
  const seg1 = new THREE.Mesh(seg1Geo, skinMat);
  seg1.castShadow = true;
  proximal.add(seg1);

  const distal = new THREE.Group();
  distal.position.set(0, -length1, 0);
  proximal.add(distal);

  const midJoint = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 0.98, 10, 8),
    jointMat
  );
  distal.add(midJoint);

  const seg2Geo = new THREE.CapsuleGeometry(radius * 0.9, length2, 6, 12);
  seg2Geo.translate(0, -length2 / 2, 0);
  const seg2 = new THREE.Mesh(seg2Geo, skinMat);
  seg2.castShadow = true;
  distal.add(seg2);

  // High-contrast bright fingertip cap + nail cue so each finger tip stands out clearly
  const tipGeo = new THREE.SphereGeometry(radius * 0.88, 10, 8);
  const tip = new THREE.Mesh(tipGeo, tipMat);
  tip.position.set(0, -length2 - radius * 0.35, 0);
  distal.add(tip);

  return { proximal, distal, baseSpreadZ, isThumb };
}

function createArm(
  side: "right" | "left",
  jacketMat: THREE.Material,
  skinMat: THREE.Material,
  cuffMat: THREE.Material,
  jointMat: THREE.Material,
  tipMat: THREE.Material
): ArmRig {
  const sign = side === "right" ? -1 : 1;

  const shoulder = new THREE.Group();
  shoulder.position.set(sign * 0.255, 1.38, 0);

  const shoulderCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.072, 18, 14),
    jacketMat
  );
  shoulderCap.castShadow = true;
  shoulder.add(shoulderCap);

  const upperArmLen = 0.28;
  const upperArmGeo = new THREE.CapsuleGeometry(0.056, upperArmLen, 8, 16);
  upperArmGeo.translate(0, -upperArmLen / 2, 0);
  const upperArm = new THREE.Mesh(upperArmGeo, jacketMat);
  upperArm.castShadow = true;
  shoulder.add(upperArm);

  const elbow = new THREE.Group();
  elbow.position.set(0, -upperArmLen - 0.015, 0);
  shoulder.add(elbow);

  const elbowJoint = new THREE.Mesh(
    new THREE.SphereGeometry(0.05, 16, 12),
    jacketMat
  );
  elbowJoint.castShadow = true;
  elbow.add(elbowJoint);

  const forearmLen = 0.24;
  const sleeveLen = 0.15;
  const sleeveGeo = new THREE.CylinderGeometry(0.05, 0.044, sleeveLen, 16);
  sleeveGeo.translate(0, -sleeveLen / 2, 0);
  const sleeve = new THREE.Mesh(sleeveGeo, jacketMat);
  sleeve.castShadow = true;
  elbow.add(sleeve);

  const cuffGeo = new THREE.CylinderGeometry(0.046, 0.046, 0.025, 16);
  cuffGeo.translate(0, -sleeveLen - 0.012, 0);
  const cuff = new THREE.Mesh(cuffGeo, cuffMat);
  elbow.add(cuff);

  const bareArmGeo = new THREE.CapsuleGeometry(
    0.038,
    forearmLen - sleeveLen,
    6,
    14
  );
  bareArmGeo.translate(0, -sleeveLen - (forearmLen - sleeveLen) / 2, 0);
  const bareArm = new THREE.Mesh(bareArmGeo, skinMat);
  bareArm.castShadow = true;
  elbow.add(bareArm);

  const wrist = new THREE.Group();
  wrist.position.set(0, -forearmLen - 0.015, 0);
  elbow.add(wrist);

  const wristJoint = new THREE.Mesh(
    new THREE.SphereGeometry(0.036, 14, 12),
    jointMat
  );
  wrist.add(wristJoint);

  // Enlarged, high-legibility palm (approx 32% larger than v1 for clear handshapes)
  const palmWidth = 0.106;
  const palmHeight = 0.114;
  const palmDepth = 0.034;

  const palmGeo = new THREE.BoxGeometry(palmWidth, palmHeight, palmDepth);
  palmGeo.translate(0, -palmHeight * 0.52, 0);
  const palm = new THREE.Mesh(palmGeo, skinMat);
  palm.castShadow = true;
  wrist.add(palm);

  // Subtle darker inner palm patch so palm-facing vs back-of-hand orientation is instantly obvious
  const innerPalmGeo = new THREE.BoxGeometry(
    palmWidth * 0.72,
    palmHeight * 0.65,
    0.006
  );
  const innerPalm = new THREE.Mesh(innerPalmGeo, jointMat);
  innerPalm.position.set(0, -palmHeight * 0.54, palmDepth * 0.5 + 0.002);
  wrist.add(innerPalm);

  const palmCenter = new THREE.Object3D();
  palmCenter.position.set(0, -palmHeight * 0.72, 0);
  wrist.add(palmCenter);

  // 5 generous, well-spaced articulated fingers with bright tip caps
  const fingerConfigs: Array<{
    x: number;
    y: number;
    z: number;
    l1: number;
    l2: number;
    r: number;
    spread: number;
    isThumb: boolean;
  }> = [
    {
      x: -sign * 0.056,
      y: -0.036,
      z: 0.016,
      l1: 0.044,
      l2: 0.038,
      r: 0.0145,
      spread: sign * 0.75,
      isThumb: true,
    },
    {
      x: -sign * 0.04,
      y: -palmHeight - 0.002,
      z: 0,
      l1: 0.054,
      l2: 0.042,
      r: 0.0128,
      spread: sign * 0.09,
      isThumb: false,
    },
    {
      x: -sign * 0.013,
      y: -palmHeight - 0.004,
      z: 0,
      l1: 0.059,
      l2: 0.045,
      r: 0.0132,
      spread: sign * 0.02,
      isThumb: false,
    },
    {
      x: sign * 0.015,
      y: -palmHeight - 0.002,
      z: 0,
      l1: 0.053,
      l2: 0.041,
      r: 0.0124,
      spread: -sign * 0.05,
      isThumb: false,
    },
    {
      x: sign * 0.042,
      y: -palmHeight + 0.004,
      z: 0,
      l1: 0.044,
      l2: 0.034,
      r: 0.0114,
      spread: -sign * 0.14,
      isThumb: false,
    },
  ];

  const fingers: FingerRig[] = fingerConfigs.map((cfg) => {
    const f = createFinger(
      cfg.l1,
      cfg.l2,
      cfg.r,
      skinMat,
      jointMat,
      tipMat,
      cfg.spread,
      cfg.isThumb
    );
    f.proximal.position.set(cfg.x, cfg.y, cfg.z);
    wrist.add(f.proximal);
    return f;
  });

  return { shoulder, elbow, wrist, palmCenter, fingers };
}

export function createSignAvatarRig(): SignAvatarRig {
  const root = new THREE.Group();

  // High-contrast studio palette against deep charcoal stage (#0f172a)
  const jacketMat = new THREE.MeshStandardMaterial({
    color: 0x334155, // Tailored slate blazer that separates from #0f172a backdrop
    roughness: 0.82,
    metalness: 0.05,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.65,
    metalness: 0.02,
  });
  const cuffMat = new THREE.MeshStandardMaterial({
    color: 0x60a5fa, // Subtle cobalt trim on sleeve cuff for clear wrist landmark
    roughness: 0.42,
    metalness: 0.2,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xf3c6a5, // Luminous warm skin tone for high contrast against dark studio
    roughness: 0.48,
    metalness: 0.02,
  });
  const skinJointMat = new THREE.MeshStandardMaterial({
    color: 0xc98862, // Deeper knuckle & palm-crease tone for depth & articulation
    roughness: 0.56,
    metalness: 0.02,
  });
  const tipMat = new THREE.MeshStandardMaterial({
    color: 0xfff5ec, // Bright fingertip highlight so extended vs curled fingers read cleanly
    roughness: 0.34,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.85,
    metalness: 0.04,
  });
  const featureMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.35,
    metalness: 0.1,
  });
  const scleraMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.22,
    metalness: 0.0,
  });
  const pedestalMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.36,
    metalness: 0.45,
  });
  const rimRingMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    roughness: 0.28,
    metalness: 0.6,
  });

  // Grounded studio plinth (bottom-center pivot at y = 0)
  const baseDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.5, 0.05, 48),
    pedestalMat
  );
  baseDisc.position.y = 0.025;
  baseDisc.receiveShadow = true;
  root.add(baseDisc);

  const accentRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.465, 0.008, 12, 64),
    rimRingMat
  );
  accentRing.rotation.x = Math.PI / 2;
  accentRing.position.y = 0.05;
  root.add(accentRing);

  const stand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.18, 0.84, 24),
    jacketMat
  );
  stand.position.y = 0.47;
  stand.castShadow = true;
  stand.receiveShadow = true;
  root.add(stand);

  const torso = new THREE.Group();
  torso.position.y = 0.88;
  root.add(torso);

  const chest = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.155, 0.54, 24),
    jacketMat
  );
  chest.position.y = 0.27;
  chest.castShadow = true;
  chest.receiveShadow = true;
  torso.add(chest);

  const shouldersBar = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.068, 0.4, 8, 18),
    jacketMat
  );
  shouldersBar.rotation.z = Math.PI / 2;
  shouldersBar.position.y = 0.5;
  shouldersBar.castShadow = true;
  torso.add(shouldersBar);

  const shirtInsert = new THREE.Mesh(
    new THREE.ConeGeometry(0.095, 0.22, 16),
    shirtMat
  );
  shirtInsert.rotation.x = Math.PI;
  shirtInsert.position.set(0, 0.45, 0.14);
  torso.add(shirtInsert);

  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.064, 0.12, 18),
    skinMat
  );
  neck.position.set(0, 0.58, 0);
  neck.castShadow = true;
  torso.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.72, 0);
  torso.add(headGroup);

  const cranium = new THREE.Mesh(
    new THREE.SphereGeometry(0.125, 28, 22),
    skinMat
  );
  cranium.scale.set(0.92, 1.12, 0.98);
  cranium.castShadow = true;
  headGroup.add(cranium);

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(
      0.129,
      24,
      18,
      0,
      Math.PI * 2,
      0,
      Math.PI * 0.58
    ),
    hairMat
  );
  hairCap.scale.set(0.95, 1.08, 1.02);
  hairCap.position.set(0, 0.02, -0.01);
  hairCap.rotation.x = -0.22;
  headGroup.add(hairCap);

  const nose = new THREE.Mesh(
    new THREE.ConeGeometry(0.016, 0.042, 10),
    skinJointMat
  );
  nose.rotation.x = Math.PI * 0.38;
  nose.position.set(0, -0.008, 0.12);
  headGroup.add(nose);

  const eyeY = 0.025;
  const eyeX = 0.044;
  const eyeZ = 0.105;

  for (const side of [-1, 1]) {
    const sclera = new THREE.Mesh(
      new THREE.SphereGeometry(0.017, 14, 12),
      scleraMat
    );
    sclera.scale.set(1.1, 0.82, 0.65);
    sclera.position.set(side * eyeX, eyeY, eyeZ);
    headGroup.add(sclera);

    const pupil = new THREE.Mesh(
      new THREE.SphereGeometry(0.009, 12, 10),
      featureMat
    );
    pupil.position.set(side * eyeX, eyeY, eyeZ + 0.009);
    headGroup.add(pupil);
  }

  const leftEyelid = new THREE.Mesh(
    new THREE.BoxGeometry(0.036, 0.018, 0.012),
    skinMat
  );
  leftEyelid.position.set(eyeX, eyeY + 0.011, eyeZ + 0.007);
  leftEyelid.scale.y = 0.1;
  headGroup.add(leftEyelid);

  const rightEyelid = new THREE.Mesh(
    new THREE.BoxGeometry(0.036, 0.018, 0.012),
    skinMat
  );
  rightEyelid.position.set(-eyeX, eyeY + 0.011, eyeZ + 0.007);
  rightEyelid.scale.y = 0.1;
  headGroup.add(rightEyelid);

  const leftBrow = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.008, 0.012),
    hairMat
  );
  leftBrow.position.set(eyeX, 0.056, 0.11);
  headGroup.add(leftBrow);

  const rightBrow = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.008, 0.012),
    hairMat
  );
  rightBrow.position.set(-eyeX, 0.056, 0.11);
  headGroup.add(rightBrow);

  const mouthMesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.006, 0.032, 4, 10),
    featureMat
  );
  mouthMesh.rotation.z = Math.PI / 2;
  mouthMesh.position.set(0, -0.052, 0.106);
  headGroup.add(mouthMesh);

  const rightArm = createArm(
    "right",
    jacketMat,
    skinMat,
    cuffMat,
    skinJointMat,
    tipMat
  );
  rightArm.shoulder.position.y = 0.5;
  torso.add(rightArm.shoulder);

  const leftArm = createArm(
    "left",
    jacketMat,
    skinMat,
    cuffMat,
    skinJointMat,
    tipMat
  );
  leftArm.shoulder.position.y = 0.5;
  torso.add(leftArm.shoulder);

  const dispose = () => {
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
  };

  return {
    root,
    torso,
    headGroup,
    leftBrow,
    rightBrow,
    leftEyelid,
    rightEyelid,
    mouthMesh,
    rightArm,
    leftArm,
    dispose,
  };
}

export function getHandsFocusTarget(
  rig: SignAvatarRig,
  out: THREE.Vector3
): THREE.Vector3 {
  rig.rightArm.palmCenter.getWorldPosition(_tmpRightPos);
  rig.leftArm.palmCenter.getWorldPosition(_tmpLeftPos);

  // Check if left hand is raised near signing space (chest/face height > 1.04m)
  const leftActive = _tmpLeftPos.y > 1.04;
  if (leftActive) {
    out.copy(_tmpRightPos).lerp(_tmpLeftPos, 0.45);
  } else {
    out.copy(_tmpRightPos);
  }
  return out;
}

function dampArm(
  arm: ArmRig,
  target: ArmPose,
  side: "right" | "left",
  dt: number
) {
  const lambda = 12;
  arm.shoulder.rotation.x = THREE.MathUtils.damp(
    arm.shoulder.rotation.x,
    target.shoulder[0],
    lambda,
    dt
  );
  arm.shoulder.rotation.y = THREE.MathUtils.damp(
    arm.shoulder.rotation.y,
    target.shoulder[1],
    lambda,
    dt
  );
  arm.shoulder.rotation.z = THREE.MathUtils.damp(
    arm.shoulder.rotation.z,
    target.shoulder[2],
    lambda,
    dt
  );

  arm.elbow.rotation.x = THREE.MathUtils.damp(
    arm.elbow.rotation.x,
    target.elbow[0],
    lambda,
    dt
  );
  arm.elbow.rotation.y = THREE.MathUtils.damp(
    arm.elbow.rotation.y,
    target.elbow[1],
    lambda,
    dt
  );

  arm.wrist.rotation.x = THREE.MathUtils.damp(
    arm.wrist.rotation.x,
    target.wrist[0],
    lambda,
    dt
  );
  arm.wrist.rotation.y = THREE.MathUtils.damp(
    arm.wrist.rotation.y,
    target.wrist[1],
    lambda,
    dt
  );
  arm.wrist.rotation.z = THREE.MathUtils.damp(
    arm.wrist.rotation.z,
    target.wrist[2],
    lambda,
    dt
  );

  const sign = side === "right" ? -1 : 1;
  const thumbSpread = target.thumbSpread ?? 0.35;

  arm.fingers.forEach((finger, idx) => {
    const curl = target.fingers[idx] ?? 0.2;
    const fLambda = 15;
    if (finger.isThumb) {
      finger.proximal.rotation.x = THREE.MathUtils.damp(
        finger.proximal.rotation.x,
        -curl * 0.88,
        fLambda,
        dt
      );
      finger.proximal.rotation.z = THREE.MathUtils.damp(
        finger.proximal.rotation.z,
        sign * (0.28 + thumbSpread * 0.72),
        fLambda,
        dt
      );
      finger.distal.rotation.x = THREE.MathUtils.damp(
        finger.distal.rotation.x,
        -curl * 0.78,
        fLambda,
        dt
      );
    } else {
      finger.proximal.rotation.x = THREE.MathUtils.damp(
        finger.proximal.rotation.x,
        -curl * 1.48,
        fLambda,
        dt
      );
      finger.distal.rotation.x = THREE.MathUtils.damp(
        finger.distal.rotation.x,
        -curl * 1.38,
        fLambda,
        dt
      );
    }
  });
}

export function updateSignAvatarRig(
  rig: SignAvatarRig,
  pose: AvatarPose,
  expression: FacialExpression,
  delta: number,
  elapsed: number
) {
  const dt = Math.min(delta, 0.05);

  dampArm(rig.rightArm, pose.rightArm, "right", dt);
  dampArm(rig.leftArm, pose.leftArm, "left", dt);

  const breath = Math.sin(elapsed * 1.6) * 0.012;
  const targetTorsoX = (pose.torsoLean?.[0] ?? 0) + breath;
  const targetTorsoY = pose.torsoLean?.[1] ?? 0;

  rig.torso.rotation.x = THREE.MathUtils.damp(
    rig.torso.rotation.x,
    targetTorsoX,
    8,
    dt
  );
  rig.torso.rotation.y = THREE.MathUtils.damp(
    rig.torso.rotation.y,
    targetTorsoY,
    8,
    dt
  );

  const headX = pose.headTilt?.[0] ?? 0;
  const headY = pose.headTilt?.[1] ?? 0;
  const headZ = pose.headTilt?.[2] ?? 0;
  rig.headGroup.rotation.x = THREE.MathUtils.damp(
    rig.headGroup.rotation.x,
    headX,
    9,
    dt
  );
  rig.headGroup.rotation.y = THREE.MathUtils.damp(
    rig.headGroup.rotation.y,
    headY,
    9,
    dt
  );
  rig.headGroup.rotation.z = THREE.MathUtils.damp(
    rig.headGroup.rotation.z,
    headZ,
    9,
    dt
  );

  let browY = 0.056;
  let browTilt = 0;
  let mouthScaleX = 1;
  let mouthScaleY = 1;

  if (expression === "question") {
    browY = 0.068;
    browTilt = 0.14;
    mouthScaleX = 0.78;
    mouthScaleY = 1.4;
  } else if (expression === "emphasis") {
    browY = 0.048;
    browTilt = -0.22;
    mouthScaleX = 1.05;
    mouthScaleY = 0.85;
  } else if (expression === "warm") {
    browY = 0.061;
    browTilt = 0.06;
    mouthScaleX = 1.28;
    mouthScaleY = 1.1;
  }

  rig.leftBrow.position.y = THREE.MathUtils.damp(
    rig.leftBrow.position.y,
    browY,
    10,
    dt
  );
  rig.rightBrow.position.y = THREE.MathUtils.damp(
    rig.rightBrow.position.y,
    browY,
    10,
    dt
  );
  rig.leftBrow.rotation.z = THREE.MathUtils.damp(
    rig.leftBrow.rotation.z,
    browTilt,
    10,
    dt
  );
  rig.rightBrow.rotation.z = THREE.MathUtils.damp(
    rig.rightBrow.rotation.z,
    -browTilt,
    10,
    dt
  );

  rig.mouthMesh.scale.x = THREE.MathUtils.damp(
    rig.mouthMesh.scale.x,
    mouthScaleX,
    10,
    dt
  );
  rig.mouthMesh.scale.y = THREE.MathUtils.damp(
    rig.mouthMesh.scale.y,
    mouthScaleY,
    10,
    dt
  );

  const blinkCycle = elapsed % 4.2;
  const isBlinking = blinkCycle > 4.04;
  const lidScaleY = isBlinking ? 1.0 : 0.08;
  rig.leftEyelid.scale.y = THREE.MathUtils.damp(
    rig.leftEyelid.scale.y,
    lidScaleY,
    28,
    dt
  );
  rig.rightEyelid.scale.y = THREE.MathUtils.damp(
    rig.rightEyelid.scale.y,
    lidScaleY,
    28,
    dt
  );
}
