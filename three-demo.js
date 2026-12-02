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
  new THREE.DodecahedronGeometry(1.5, 0),
  new THREE.MeshBasicMaterial({ color: "#538d4e" })
);
scene.add(shape);

function makeFaceTexture(label) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;

  const context = canvas.getContext("2d");
  context.fillStyle = "#202124";
  context.fillRect(0, 0, 512, 512);

  context.fillStyle = "white";
  context.font = "bold 48px Arial";
  context.textAlign = "center";
  context.fillText(label, 256, 80);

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
    const center = new THREE.Vector3();

    for (const point of group.points.values()) {
      center.add(point);
    }

    center.divideScalar(group.points.size);

    const panel = new THREE.Mesh(
      new THREE.CircleGeometry(0.7, 20),
      new THREE.MeshBasicMaterial({
        map: makeFaceTexture(`FACE ${index + 1}`),
        side: THREE.DoubleSide
      })
    );

    panel.position.copy(center).addScaledVector(group.normal, 0.02);
    panel.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 0, 1),
      group.normal
    );

    shape.add(panel);
  });

  console.log(`Created panels on ${groups.length} faces`);
}

addPanelsToFaces(shape, faceTexture);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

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
