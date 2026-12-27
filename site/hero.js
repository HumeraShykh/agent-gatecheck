import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

const canvas = document.getElementById("hero-canvas");
const stage = document.getElementById("hero-stage");

const state = {
  gateOn: false,
  mouseX: 0,
  mouseY: 0,
  targetX: 0,
  targetY: 0,
};

const COLORS = {
  off: new THREE.Color("#ff6b5a"),
  on: new THREE.Color("#3dffc2"),
  attack: new THREE.Color("#ffb14a"),
  core: new THREE.Color("#d7fff2"),
};

function makeRenderer() {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x0c1014, 1);
  return renderer;
}

function shieldGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 1.35);
  shape.bezierCurveTo(0.95, 1.15, 1.2, 0.45, 1.15, -0.15);
  shape.bezierCurveTo(1.05, -0.85, 0.45, -1.35, 0, -1.55);
  shape.bezierCurveTo(-0.45, -1.35, -1.05, -0.85, -1.15, -0.15);
  shape.bezierCurveTo(-1.2, 0.45, -0.95, 1.15, 0, 1.35);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 3,
  });
  geo.center();
  return geo;
}

function createScene() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
  camera.position.set(0, 0.15, 6.4);

  const root = new THREE.Group();
  scene.add(root);

  const ambient = new THREE.AmbientLight(0x8fb8aa, 0.55);
  const key = new THREE.PointLight(0x3dffc2, 18, 18);
  key.position.set(2.4, 2.2, 3.4);
  const rim = new THREE.PointLight(0xff6b5a, 10, 16);
  rim.position.set(-2.8, -1.4, 2.2);
  scene.add(ambient, key, rim);

  const shieldMat = new THREE.MeshPhysicalMaterial({
    color: 0x14352c,
    metalness: 0.55,
    roughness: 0.22,
    transmission: 0.08,
    thickness: 0.9,
    transparent: true,
    opacity: 0.88,
    emissive: 0x1a4a3c,
    emissiveIntensity: 0.18,
    side: THREE.DoubleSide,
  });
  const shield = new THREE.Mesh(shieldGeometry(), shieldMat);
  shield.scale.setScalar(1.18);
  shield.rotation.y = 0.42;
  shield.rotation.x = -0.08;
  root.add(shield);

  const edge = new THREE.LineSegments(
    new THREE.EdgesGeometry(shield.geometry, 18),
    new THREE.LineBasicMaterial({ color: 0x3dffc2, transparent: true, opacity: 0.55 }),
  );
  shield.add(edge);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.85, 0.025, 12, 96),
    new THREE.MeshBasicMaterial({ color: 0x3dffc2, transparent: true, opacity: 0.7 }),
  );
  ring.rotation.x = Math.PI / 2.4;
  root.add(ring);

  const ring2 = ring.clone();
  ring2.scale.setScalar(1.18);
  ring2.material = ring.material.clone();
  ring2.material.opacity = 0.28;
  root.add(ring2);

  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.28, 1),
    new THREE.MeshStandardMaterial({
      color: 0xd7fff2,
      emissive: 0x3dffc2,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    }),
  );
  root.add(core);

  const grid = new THREE.GridHelper(14, 28, 0x1d3a32, 0x12241f);
  grid.position.y = -2.15;
  grid.material.transparent = true;
  grid.material.opacity = 0.35;
  scene.add(grid);

  const stars = new THREE.BufferGeometry();
  const starCount = 220;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i += 1) {
    starPos[i * 3] = (Math.random() - 0.5) * 16;
    starPos[i * 3 + 1] = (Math.random() - 0.5) * 10;
    starPos[i * 3 + 2] = (Math.random() - 0.5) * 10 - 2;
  }
  stars.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  scene.add(
    new THREE.Points(
      stars,
      new THREE.PointsMaterial({ color: 0x9ad7c4, size: 0.025, transparent: true, opacity: 0.7 }),
    ),
  );

  const attacks = [];
  const attackCount = window.innerWidth < 700 ? 18 : 32;
  for (let i = 0; i < attackCount; i += 1) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 10, 10),
      new THREE.MeshBasicMaterial({ color: COLORS.attack }),
    );
    const trail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 0.55, 6),
      new THREE.MeshBasicMaterial({ color: 0xff8a4a, transparent: true, opacity: 0.55 }),
    );
    trail.rotation.x = Math.PI / 2;
    mesh.add(trail);
    scene.add(mesh);
    attacks.push(resetAttack({ mesh, vel: new THREE.Vector3(), life: 0 }, true));
  }

  return { scene, camera, root, shield, shieldMat, edge, ring, ring2, core, key, rim, attacks };
}

function resetAttack(attack, scatter = false) {
  const side = Math.random() > 0.5 ? 1 : -1;
  attack.mesh.position.set(
    side * (3.6 + Math.random() * 1.8),
    (Math.random() - 0.5) * 2.6,
    (Math.random() - 0.5) * 1.6,
  );
  if (scatter) attack.mesh.position.x *= 0.4 + Math.random();
  attack.vel.set(-side * (0.035 + Math.random() * 0.03), (Math.random() - 0.5) * 0.01, (Math.random() - 0.5) * 0.01);
  attack.life = 0;
  attack.deflected = false;
  attack.mesh.visible = true;
  return attack;
}

function resize(renderer, camera) {
  const width = stage.clientWidth;
  const height = stage.clientHeight;
  renderer.setSize(width, height, false);
  camera.aspect = width / Math.max(height, 1);
  camera.updateProjectionMatrix();
}

function applyGateLook(world, t) {
  const on = state.gateOn;
  const pulse = 0.5 + Math.sin(t * 2.2) * 0.5;
  world.shieldMat.emissive.copy(on ? COLORS.on : COLORS.off);
  world.shieldMat.emissiveIntensity = on ? 0.22 + pulse * 0.12 : 0.16 + pulse * 0.1;
  world.shieldMat.color.set(on ? 0x12382e : 0x3a1c1a);
  world.edge.material.color.copy(on ? COLORS.on : COLORS.off);
  world.ring.material.color.copy(on ? COLORS.on : COLORS.off);
  world.ring2.material.color.copy(on ? COLORS.on : COLORS.off);
  world.core.material.emissive.copy(on ? COLORS.on : COLORS.off);
  world.key.color.copy(on ? COLORS.on : COLORS.off);
  world.rim.intensity = on ? 4 : 14;
}

function stepAttacks(world) {
  for (const attack of world.attacks) {
    attack.life += 1;
    attack.mesh.position.add(attack.vel);
    attack.mesh.lookAt(attack.mesh.position.clone().add(attack.vel));

    const dist = attack.mesh.position.length();
    if (state.gateOn && !attack.deflected && dist < 1.55) {
      attack.vel.x *= -1.15;
      attack.vel.y += (Math.random() - 0.5) * 0.04;
      attack.vel.z += (Math.random() - 0.5) * 0.04;
      attack.deflected = true;
      attack.mesh.material.color.set("#3dffc2");
      attack.mesh.scale.setScalar(1.8);
      setTimeout(() => attack.mesh.scale.setScalar(1), 180);
    }
    if (!state.gateOn) {
      attack.mesh.material.color.set(dist < 1.2 ? "#ff6b5a" : "#ffb14a");
    }
    if (attack.life > 160 || Math.abs(attack.mesh.position.x) > 5.2) {
      resetAttack(attack);
      attack.mesh.material.color.copy(COLORS.attack);
    }
  }
}

export function setGateOn(on) {
  state.gateOn = Boolean(on);
}

export function startHero() {
  if (!canvas || !stage) return;
  let renderer;
  try {
    renderer = makeRenderer();
  } catch (err) {
    stage.classList.add("no-webgl");
    return;
  }

  const world = createScene();
  const clock = new THREE.Clock();
  state.gateOn = document.body.classList.contains("gate-on");
  resize(renderer, world.camera);

  const onPointer = (event) => {
    const rect = stage.getBoundingClientRect();
    state.targetX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    state.targetY = ((event.clientY - rect.top) / rect.height) * 2 - 1;
  };
  stage.addEventListener("pointermove", onPointer);
  window.addEventListener("resize", () => resize(renderer, world.camera));

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function frame() {
    const t = clock.getElapsedTime();
    state.mouseX += (state.targetX - state.mouseX) * 0.06;
    state.mouseY += (state.targetY - state.mouseY) * 0.06;
    world.root.rotation.y = state.mouseX * 0.22 + (reduce ? 0 : Math.sin(t * 0.35) * 0.18);
    world.root.rotation.x = -state.mouseY * 0.12;
    world.ring.rotation.z = t * 0.35;
    world.ring2.rotation.z = -t * 0.22;
    world.core.rotation.y = t * 0.8;
    applyGateLook(world, t);
    if (!reduce) stepAttacks(world);
    renderer.render(world.scene, world.camera);
    requestAnimationFrame(frame);
  }
  frame();
}
