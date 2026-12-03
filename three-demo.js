import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const container = document.querySelector("#three-container");

const scene = new THREE.Scene();
scene.background = new THREE.Color("#121213");

const camera = new THREE.PerspectiveCamera(
  60,
  container.clientWidth / container.clientHeight,
  0.1,
  100
);
camera.position.set(3, 3, 5);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(container.clientWidth, container.clientHeight);
container.appendChild(renderer.domElement);

const faceCanvas = document.createElement("canvas");
faceCanvas.width = 512;
faceCanvas.height = 512;

const context = faceCanvas.getContext("2d");
context.fillStyle = "#202124";
context.fillRect(0, 0, 512, 512);

context.fillStyle = "white";
context.font = "bold 48px Arial";
context.textAlign = "center";
context.fillText("FACE 1", 256, 80);

const faceTexture = new THREE.CanvasTexture(faceCanvas);

const shape = new THREE.Mesh(
  new THREE.DodecahedronGeometry(1, 0),
  new THREE.MeshBasicMaterial({
    color: "#538d4e",
    transparent: true,
    opacity: 0,
    depthWrite: false,
    colorWrite: false
  })
);
scene.add(shape);

let dragging = false;
let lastX = 0;
let lastY = 0;

renderer.domElement.addEventListener("pointerdown", event => {
  dragging = true;
  lastX = event.clientX;
  lastY = event.clientY;
  renderer.domElement.setPointerCapture(event.pointerId);
});

renderer.domElement.addEventListener("pointermove", event => {
  if (!dragging) return;

  const dx = event.clientX - lastX;
  const dy = event.clientY - lastY;

  shape.rotation.z += dx * 0.01; // horizontal drag spins around z
  shape.rotation.x += dy * 0.01; // vertical drag tilts around x

  lastX = event.clientX;
  lastY = event.clientY;
});

renderer.domElement.addEventListener("pointerup", () => {
  dragging = false;
});

renderer.domElement.addEventListener("pointercancel", () => {
  dragging = false;
});

function makeFaceTexture(label, angle = 0) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;

  const context = canvas.getContext("2d");
  context.fillStyle = "#202124";
  context.fillRect(0, 0, 512, 512);

  context.fillStyle = "white";
  context.font = "bold 48px Arial";
  context.textAlign = "center";

  context.save();
  context.translate(256, 256);
  context.rotate(-angle);
  context.fillText(label, 0, -176);
  context.restore();

  return new THREE.CanvasTexture(canvas);
}

function addPanelsToFaces(shape) {
  const geometry = shape.geometry;
  const positions = geometry.getAttribute("position");
  const index = geometry.index;
  const triangleCount = index ? index.count : positions.count;
  const groups = [];

  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();

  for (let i = 0; i < triangleCount; i += 3) {
    const ia = index ? index.getX(i) : i;
    const ib = index ? index.getX(i + 1) : i + 1;
    const ic = index ? index.getX(i + 2) : i + 2;

    a.fromBufferAttribute(positions, ia);
    b.fromBufferAttribute(positions, ib);
    c.fromBufferAttribute(positions, ic);

    const normal = new THREE.Vector3()
      .crossVectors(
        new THREE.Vector3().subVectors(b, a),
        new THREE.Vector3().subVectors(c, a)
      )
      .normalize();

    const plane = normal.dot(a);

    // Find an existing face group with nearly the same normal and plane.
    let group = groups.find(
      face =>
        face.normal.dot(normal) > 0.9999 &&
        Math.abs(face.plane - plane) < 0.001
    );

    if (!group) {
      group = {
        normal: normal.clone(),
        plane,
        points: new Map()
      };
      groups.push(group);
    }

    for (const point of [a, b, c]) {
      const key = `${point.x.toFixed(5)},${point.y.toFixed(5)},${point.z.toFixed(5)}`;
      group.points.set(key, point.clone());
    }
  }

groups.forEach((group, index) => {
  const points = [...group.points.values()];

  const center = new THREE.Vector3();
  for (const point of points) center.add(point);
  center.divideScalar(points.length);

  // Make axes across this pentagonal face, then sort its corners.
  const axisU = points[0].clone().sub(center).normalize();
  const axisV = new THREE.Vector3()
    .crossVectors(group.normal, axisU)
    .normalize();

  points.sort((p, q) => {
    const dp = p.clone().sub(center);
    const dq = q.clone().sub(center);

    const angleP = Math.atan2(dp.dot(axisV), dp.dot(axisU));
    const angleQ = Math.atan2(dq.dot(axisV), dq.dot(axisU));

    return angleP - angleQ;
  });

  // Use the first pentagon edge as the alignment edge.
  const edgeStart = points[0];
  const edgeEnd = points[1];
  const edgeDirection = edgeEnd.clone().sub(edgeStart).normalize();
  const edgeMidpoint = edgeStart.clone().add(edgeEnd).multiplyScalar(0.5);

  // The icosagon's apothem matches the pentagon's apothem.
  const apothem = edgeMidpoint.distanceTo(center);
  const icosagonRadius = apothem / Math.cos(Math.PI / 20);

  const panel = new THREE.Mesh(
  new THREE.CircleGeometry(icosagonRadius, 20),
  new THREE.MeshBasicMaterial({
    side: THREE.DoubleSide
  })
);

  // CircleGeometry's first edge runs between angles 0° and 18°.
  const localEdge = new THREE.Vector3(
    Math.cos(Math.PI / 10) - 1,
    Math.sin(Math.PI / 10),
    0
  ).normalize();

  const localZ = new THREE.Vector3(0, 0, 1);
  const localY = new THREE.Vector3().crossVectors(localZ, localEdge);

  const worldY = new THREE.Vector3().crossVectors(
    group.normal,
    edgeDirection
  );

  const localRotation = new THREE.Matrix4().makeBasis(
    localEdge,
    localY,
    localZ
  );

  const worldRotation = new THREE.Matrix4().makeBasis(
    edgeDirection,
    worldY,
    group.normal
  );

  const localQuaternion = new THREE.Quaternion()
    .setFromRotationMatrix(localRotation)
    .invert();

  const worldQuaternion = new THREE.Quaternion()
    .setFromRotationMatrix(worldRotation);

  panel.quaternion.copy(worldQuaternion).multiply(localQuaternion);

  const spinAxis = new THREE.Vector3(0, 0, 1);

// Project the z-axis onto this face to get its text-up direction.
const targetUp = spinAxis
  .clone()
  .addScaledVector(group.normal, -spinAxis.dot(group.normal));

if (targetUp.lengthSq() < 1e-8) {
  targetUp.set(0, 1, 0)
    .addScaledVector(group.normal, -group.normal.y);
}

targetUp.normalize();

const currentUp = new THREE.Vector3(0, 1, 0)
  .applyQuaternion(panel.quaternion);

const textAngle = Math.atan2(
  group.normal.dot(
    new THREE.Vector3().crossVectors(currentUp, targetUp)
  ),
  currentUp.dot(targetUp)
);

panel.material.map = makeFaceTexture(`FACE ${index + 1}`, textAngle);
panel.material.needsUpdate = true;

  panel.position
    .copy(center)
    .addScaledVector(group.normal, 0.002);

  shape.add(panel);
});

  console.log(`Created panels on ${groups.length} faces`);
}

addPanelsToFaces(shape);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.enableRotate = false;
controls.enablePan = false;

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}

animate();

window.addEventListener("resize", () => {
  const width = container.clientWidth;
  const height = container.clientHeight;

  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
});
