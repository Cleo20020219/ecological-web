import * as THREE from "./vendor/three.module.min.js";

export function createFairyScene(container) {
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-2, 2, 1.9, -1.9, 0.1, 30);
  camera.position.set(0, 1.9, 8);
  camera.lookAt(0, 1.72, 0);
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.setAttribute("aria-hidden", "true");
  container.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xfff5df, 0xb7d1ad, 2.15));
  const key = new THREE.DirectionalLight(0xfff0d5, 2.4);
  key.position.set(3, 5, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xd7efb9, 1.1);
  rim.position.set(-4, 3, -2);
  scene.add(rim);

  const group = parent => {
    const object = new THREE.Group();
    parent.add(object);
    return object;
  };
  const root = group(scene);
  const material = (color, options = {}) => new THREE.MeshStandardMaterial({
    color, roughness: 0.72, ...options
  });
  const skin = material(0xeab18d, { roughness: 0.8 });
  const blush = material(0xd88978);
  const hair = material(0x71452c);
  const hairLight = material(0xa87446);
  const gold = material(0xc79c48, { metalness: 0.35, roughness: 0.42 });
  const green = material(0x739359);
  const darkGreen = material(0x456a49);
  const pale = material(0xe5e8bf);
  const cream = material(0xf0e5c9);
  const dark = material(0x402e24);
  const white = material(0xfff4df);
  const iris = material(0x6f7543, { roughness: 0.35 });
  const pupil = material(0x2d2421, { roughness: 0.32 });
  const sphere = new THREE.SphereGeometry(1, 32, 24);
  const vector = a => new THREE.Vector3(...a);

  function mesh(parent, geometry, mat, pos = [0, 0, 0], scale = [1, 1, 1]) {
    const object = new THREE.Mesh(geometry, mat);
    object.position.set(...pos);
    object.scale.set(...scale);
    parent.add(object);
    return object;
  }
  function oval(parent, mat, pos, scale) {
    return mesh(parent, sphere, mat, pos, scale);
  }
  function tube(parent, points, radius, mat, segments = 28) {
    const curve = new THREE.CatmullRomCurve3(points.map(vector));
    return mesh(parent, new THREE.TubeGeometry(curve, segments, radius, 8, false), mat);
  }
  function rod(parent, a, b, r1, r2, mat) {
    const start = vector(a);
    const end = vector(b);
    const direction = end.clone().sub(start);
    const object = mesh(parent, new THREE.CylinderGeometry(r2, r1, direction.length(), 20), mat);
    object.position.copy(start).addScaledVector(direction, 0.5);
    object.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    return object;
  }
  function leaf(parent, pos, size, mat, angle = 0) {
    const object = oval(parent, mat, pos, [size * 0.34, size, size * 0.15]);
    object.rotation.z = angle;
    return object;
  }

  // Hair and face are grouped so the head can turn independently.
  const head = group(root);
  head.position.y = 2.83;
  oval(head, hair, [0, 0.01, -0.18], [0.46, 0.48, 0.37]);
  oval(head, hair, [0, -0.35, -0.25], [0.39, 0.55, 0.22]);
  oval(head, skin, [0, 0, 0.025], [0.385, 0.43, 0.34]);
  for (const side of [-1, 1]) {
    const ear = oval(head, skin, [side * 0.38, -0.02, 0], [0.105, 0.15, 0.075]);
    ear.rotation.z = -side * 0.35;
    oval(head, gold, [side * 0.42, -0.14, 0.025], [0.035, 0.045, 0.035]);
    oval(head, blush, [side * 0.245, -0.11, 0.275], [0.095, 0.045, 0.025]);
  }
  const cap = mesh(head, new THREE.SphereGeometry(1, 48, 28, 0, Math.PI * 2, 0, Math.PI * 0.53),
    hair, [0, 0.14, -0.035], [0.445, 0.37, 0.40]);
  cap.rotation.z = -0.08;
  oval(head, hair, [0, 0.35, -0.26], [0.25, 0.22, 0.21]);
  for (const side of [-1, 1]) {
    for (let n = 0; n < 4; n += 1) {
      const x = side * (0.31 + n * 0.035);
      const z = -0.06 - n * 0.075;
      tube(head, [[x, 0.17, z], [x + side * 0.08, -0.15, z + 0.02],
        [x + side * 0.02, -0.45, z], [x + side * 0.10, -0.65, z - 0.03]], 0.055, hair);
      tube(head, [[x + side * 0.02, 0.15, z + 0.05], [x + side * 0.07, -0.16, z + 0.065],
        [x + side * 0.045, -0.39, z + 0.05], [x + side * 0.08, -0.58, z + 0.03]], 0.009, hairLight);
    }
  }
  tube(head, [[-0.37, 0.17, 0.15], [-0.18, 0.31, 0.30], [0.04, 0.35, 0.31],
    [0.28, 0.25, 0.22]], 0.075, hair);
  tube(head, [[-0.33, 0.23, 0.21], [-0.14, 0.36, 0.28], [0.07, 0.38, 0.26],
    [0.25, 0.29, 0.22]], 0.014, hairLight);
  const ornament = group(head);
  ornament.position.set(-0.33, 0.31, 0.15);
  for (let i = 0; i < 5; i += 1) {
    const a = i * Math.PI * 0.4;
    const item = leaf(ornament, [Math.sin(a) * 0.065, Math.cos(a) * 0.065, 0.015], 0.095, green, -a);
    item.rotation.y = -0.12;
  }
  oval(ornament, gold, [0, 0, 0.048], [0.041, 0.041, 0.03]);
  const eyes = group(head);
  eyes.position.y = 0.055;
  for (const side of [-1, 1]) {
    const x = side * 0.15;
    oval(eyes, white, [x, 0, 0.306], [0.113, 0.137, 0.061]);
    oval(eyes, iris, [x, -0.007, 0.359], [0.065, 0.091, 0.026]);
    oval(eyes, pupil, [x, -0.005, 0.378], [0.035, 0.058, 0.018]);
    oval(eyes, white, [x - 0.019, 0.035, 0.394], [0.019, 0.022, 0.009]);
    tube(head, [[x - 0.09, 0.22, 0.253], [x, 0.25, 0.27], [x + 0.075, 0.22, 0.25]], 0.018, hair);
  }
  oval(head, skin, [0, -0.057, 0.347], [0.042, 0.061, 0.054]);
  const mouth = oval(head, material(0x834b42), [0, -0.185, 0.328], [0.062, 0.014, 0.018]);
  tube(head, [[-0.071, -0.174, 0.325], [0, -0.194, 0.35], [0.071, -0.174, 0.325]], 0.009, blush);

  rod(root, [0, 2.35, 0], [0, 2.55, 0], 0.12, 0.11, skin);
  const bodiceProfile = [
    [0.22, 1.65], [0.23, 1.76], [0.25, 1.91], [0.30, 2.12],
    [0.31, 2.25], [0.24, 2.34], [0.12, 2.39]
  ].map(p => new THREE.Vector2(...p));
  mesh(root, new THREE.LatheGeometry(bodiceProfile, 48), darkGreen, [0, 0, 0], [1, 1, 0.72]);
  for (const side of [-1, 1]) {
    const collar = leaf(root, [side * 0.12, 2.30, 0.18], 0.13, cream, side * 0.75);
    collar.rotation.x = -0.28;
    tube(root, [[side * 0.17, 2.24, 0.18], [side * 0.12, 2.04, 0.20],
      [side * 0.08, 1.82, 0.17]], 0.012, gold);
  }
  oval(root, gold, [0, 2.24, 0.215], [0.048, 0.06, 0.025]);
  const belt = mesh(root, new THREE.CylinderGeometry(0.24, 0.25, 0.075, 48), gold, [0, 1.72, 0], [1, 1, 0.76]);
  oval(root, gold, [0, 1.72, 0.19], [0.065, 0.052, 0.028]);

  // Scalloped skirt layers with a fine gold edge.
  function skirtLayer(top, bottom, upperRadius, lowerRadius, mat, phase) {
    const positions = [];
    const indices = [];
    const edge = [];
    const n = 96;
    const rows = 8;
    for (let j = 0; j <= rows; j += 1) {
      const t = j / rows;
      for (let i = 0; i <= n; i += 1) {
        const a = i / n * Math.PI * 2;
        const fold = 1 + Math.sin(a * 12 + phase) * (0.035 + t * 0.045);
        const r = (upperRadius + (lowerRadius - upperRadius) * t) * fold;
        const y = top + (bottom - top) * t + Math.cos(a * 8 + phase) * 0.055 * t * t;
        const x = Math.sin(a) * r;
        const z = Math.cos(a) * r * 0.76;
        positions.push(x, y, z);
        if (j === rows) edge.push([x, y, z]);
        if (j < rows && i < n) {
          const k = j * (n + 1) + i;
          indices.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    mesh(root, geo, mat);
    tube(root, edge, 0.009, gold, 128);
  }
  const skirtMats = [pale, green, pale].map(m => {
    const copy = m.clone();
    copy.side = THREE.DoubleSide;
    return copy;
  });
  skirtLayer(1.56, 0.73, 0.25, 0.70, skirtMats[0], 0);
  skirtLayer(1.72, 1.13, 0.24, 0.59, skirtMats[1], 1.7);
  skirtLayer(1.75, 1.43, 0.24, 0.44, skirtMats[2], 0.8);
  for (const side of [-1, 1]) {
    rod(root, [side * 0.15, 0.92, 0], [side * 0.16, 0.26, 0.02], 0.105, 0.078, skin);
    oval(root, darkGreen, [side * 0.16, 0.18, 0.09], [0.10, 0.09, 0.21]);
    tube(root, [[side * 0.16 - 0.07, 0.27, 0.10], [side * 0.16, 0.29, 0.14],
      [side * 0.16 + 0.07, 0.27, 0.10]], 0.014, gold);
  }

  const arms = [];
  for (const side of [-1, 1]) {
    const shoulder = group(root);
    shoulder.position.set(side * 0.29, 2.25, 0.01);
    oval(shoulder, cream, [0, -0.13, 0], [0.14, 0.23, 0.14]);
    rod(shoulder, [0, -0.20, 0], [0, -0.43, 0], 0.085, 0.075, skin);
    const elbow = group(shoulder);
    elbow.position.y = -0.43;
    oval(elbow, skin, [0, 0, 0], [0.078, 0.078, 0.078]);
    rod(elbow, [0, 0, 0], [0, -0.36, 0], 0.075, 0.052, skin);
    const hand = group(elbow);
    hand.position.y = -0.36;
    oval(hand, skin, [0, -0.075, 0], [0.075, 0.105, 0.045]);
    for (let f = 0; f < 4; f += 1) {
      const x = (f - 1.5) * 0.032;
      const finger = oval(hand, skin, [x, -0.165 - Math.sin(f / 3 * Math.PI) * 0.022, 0],
        [0.019, 0.070, 0.021]);
      finger.rotation.z = (f - 1.5) * 0.1;
    }
    const thumb = oval(hand, skin, [-side * 0.074, -0.07, 0], [0.025, 0.073, 0.025]);
    thumb.rotation.z = side * 0.55;
    arms.push({ side, shoulder, elbow, hand });
  }

  const wingGroups = [];
  const wingMat = material(0xc7dba0, {
    side: THREE.DoubleSide, transparent: true, opacity: 0.52, depthWrite: false, roughness: 0.35
  });
  function addWing(parent, side, dx, dy, width) {
    const positions = [];
    const indices = [];
    const edges = [[], []];
    const segments = 30;
    const length = Math.hypot(dx, dy);
    const px = -dy / length;
    const py = dx / length;
    function point(t, across) {
      const w = Math.pow(Math.sin(Math.PI * t), 0.8) * width * across;
      return [dx * t + px * w, dy * t + py * w, -0.10 * Math.sin(Math.PI * t) - 0.08 * t];
    }
    for (let i = 0; i <= segments; i += 1) {
      const t = i / segments;
      for (const across of [-1, 0, 1]) positions.push(...point(t, across));
      edges[0].push(point(t, -1));
      edges[1].push(point(t, 1));
      if (i < segments) {
        const k = i * 3;
        indices.push(k, k + 3, k + 1, k + 1, k + 3, k + 4,
          k + 1, k + 4, k + 2, k + 2, k + 4, k + 5);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    mesh(parent, geo, wingMat);
    edges.forEach(edge => tube(parent, edge, 0.009, gold, 36));
    tube(parent, Array.from({ length: 12 }, (_, i) => point(i / 11, 0)), 0.012, gold);
    for (let i = 1; i <= 4; i += 1) {
      const t = i / 6;
      for (const direction of [-1, 1]) {
        tube(parent, [point(t - 0.08, 0), point(t + 0.02, direction * 0.5),
          point(Math.min(0.98, t + 0.12), direction)], 0.005, gold, 12);
      }
    }
  }
  for (const side of [-1, 1]) {
    const wing = group(root);
    wing.position.set(side * 0.16, 2.10, -0.28);
    addWing(wing, side, side * 1.03, 1.07, 0.25);
    addWing(wing, side, side * 0.94, -0.13, 0.19);
    wingGroups.push({ side, wing });
  }

  const dustCount = 80;
  const dustPositions = new Float32Array(dustCount * 3);
  const dustSeeds = Array.from({ length: dustCount }, (_, i) => ({
    x: Math.sin(i * 17.13) * 0.4, y: Math.cos(i * 7.7) * 0.35,
    z: Math.sin(i * 4.1) * 0.18, drift: (i % 9) / 9
  }));
  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
  const dustMaterial = new THREE.PointsMaterial({ color: 0xd5a744, size: 0.045, transparent: true, opacity: 0 });
  const dust = new THREE.Points(dustGeometry, dustMaterial);
  scene.add(dust);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let speaking = false;
  let speechAmount = 0;
  let previousMotionTime = null;
  let departure = null;
  let frame = 0;
  let start = null;
  let lastFrame = -Infinity;
  let disposed = false;

  function resize() {
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    const aspect = width / height;
    const halfHeight = 1.87;
    camera.left = -halfHeight * aspect;
    camera.right = halfHeight * aspect;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();

  function draw(time) {
    if (disposed) return;
    frame = requestAnimationFrame(draw);
    if (time - lastFrame < 30) return;
    lastFrame = time;
    if (start === null) start = time;
    const t = (time - start) / 1000;
    const dt = previousMotionTime === null ? 0.03 : Math.min(0.1, (time - previousMotionTime) / 1000);
    previousMotionTime = time;
    speechAmount += ((speaking ? 1 : 0) - speechAmount) * (1 - Math.exp(-dt * 12));
    const entrance = reduced ? 0 : Math.max(0, 1 - t / 0.75) ** 2;
    const blinkPhase = t % 4.1;
    const blink = reduced ? 1 : Math.max(0.06, Math.min(1, Math.abs(blinkPhase - 3.7) / 0.095));
    eyes.scale.y = blink;
    const syllable = (0.5 + 0.5 * Math.sin(t * 12.5)) * (0.65 + 0.35 * Math.sin(t * 4.1));
    mouth.scale.y = 0.014 + (reduced ? 0 : 0.017 * speechAmount * syllable);
    head.rotation.y = reduced ? 0 : Math.sin(t * 1.1) * 0.10;
    head.rotation.z = reduced ? 0 : Math.sin(t * 0.8) * 0.035;
    root.position.x = entrance * 0.7;
    root.position.y = (reduced ? 0 : Math.sin(t * 2.1) * 0.045) - entrance * 0.3;
    root.rotation.y = (reduced ? 0 : Math.sin(t * 0.8) * 0.09) - entrance * 0.3;
    for (const { side, wing } of wingGroups) {
      wing.rotation.y = side * (reduced ? 0 : Math.sin(t * 3.2) * 0.24);
      wing.rotation.z = side * (reduced ? 0 : Math.sin(t * 3.2) * 0.035);
    }
    for (const { side, shoulder, elbow, hand } of arms) {
      if (side === 1) {
        const lower = reduced ? 0 : Math.min(1, Math.max(0, (t - 3.2) / 2.2));
        const ease = lower * lower * (3 - 2 * lower);
        const wave = reduced ? 0 : Math.sin(t * 3) * (1 - ease);
        shoulder.rotation.z = 2.22 * (1 - ease) + 0.32 * ease + wave * 0.12;
        elbow.rotation.z = 0.50 * (1 - ease) + 0.19 * ease + wave * 0.14;
        hand.rotation.z = (Math.PI - 2.72) * (1 - ease);
      } else {
        shoulder.rotation.z = -0.32;
        elbow.rotation.z = -0.19;
      }
    }
    if (departure !== null) {
      const p = Math.min(1, (time - departure) / 1000);
      root.position.set(p * 1.2, p * 1.5, 0);
      root.rotation.y = p * 1.2;
      root.scale.setScalar(Math.max(0.05, 1 - p * 0.91));
      dustMaterial.opacity = Math.sin(p * Math.PI) * 0.9;
      for (let i = 0; i < dustCount; i += 1) {
        const seed = dustSeeds[i];
        dustPositions[i * 3] = p * 1.2 + seed.x * (1 + p);
        dustPositions[i * 3 + 1] = 1.8 + p * 0.3 + seed.y - seed.drift * p;
        dustPositions[i * 3 + 2] = seed.z;
      }
      dustGeometry.attributes.position.needsUpdate = true;
    }
    renderer.render(scene, camera);
  }
  frame = requestAnimationFrame(draw);

  return {
    setSpeaking(value) { speaking = Boolean(value); },
    depart() { speaking = false; departure = performance.now(); },
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      const geometries = new Set();
      const materials = new Set();
      scene.traverse(object => {
        if (object.geometry) geometries.add(object.geometry);
        if (object.material) {
          (Array.isArray(object.material) ? object.material : [object.material]).forEach(mat => materials.add(mat));
        }
      });
      geometries.forEach(geometry => geometry.dispose());
      materials.forEach(mat => mat.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    }
  };
}
