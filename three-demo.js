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
  new THREE.DodecahedronGeometry(.7, 0),
  new THREE.MeshBasicMaterial({ color: "#538d4e" })
);
scene.add(shape);

function addPanelsToFaces(shape, texture) {
  const positions = shape.geometry.getAttribute("position");
  const groups = new Map();

  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const edge1 = new THREE.Vector3();
  const edge2 = new THREE.Vector3();

  // Group the geometry's triangles by face.
  for (let i = 0; i < positions.count; i += 3) {
    a.fromBufferAttribute(positions, i);
    b.fromBufferAttribute(positions, i + 1);
    c.fromBufferAttribute(positions, i + 2);

    const normal = edge1
      .subVectors(b, a)
      .cross(edge2.subVectors(c, a))
      .normalize();

    const plane = normal.dot(a);
    const faceKey = [
      normal.x, normal.y, normal.z, plane
    ].map(value => value.toFixed(3)).join(",");

    if (!groups.has(faceKey)) {
      groups.set(faceKey, {
        normal: normal.clone(),
        points: new Map()
      });
    }

    const group = groups.get(faceKey);

    for (const point of [a, b, c]) {
      const pointKey = [
        point.x, point.y, point.z
      ].map(value => value.toFixed(4)).join(",");

      group.points.set(pointKey, point.clone());
    }
  }

  // Put one panel at the center of each face.
  for (const group of groups.values()) {
    const center = new THREE.Vector3();

    for (const point of group.points.values()) {
      center.add(point);
    }

    center.divideScalar(group.points.size);

    const panel = new THREE.Mesh(
      new THREE.CircleGeometry(0.7, 20),
      new THREE.MeshBasicMaterial({
        map: texture,
        side: THREE.DoubleSide
      })
    );

    panel.position
      .copy(center)
      .addScaledVector(group.normal, 0.02);

    panel.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 0, 1),
      group.normal
    );

    shape.add(panel);
  }

  console.log(`Created panels on ${groups.size} faces`);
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
