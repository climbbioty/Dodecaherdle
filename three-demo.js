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

const facePanel = new THREE.Mesh(
  new THREE.CircleGeometry(1, 20),
  new THREE.MeshBasicMaterial({
    map: faceTexture,
    side: THREE.DoubleSide
  })
);

// Example values only: replace these with the center and normal
// of the face you want to cover.
const faceCenter = new THREE.Vector3(1, 1, 1);
const faceNormal = new THREE.Vector3(nx, ny, nz).normalize();

facePanel.position
  .copy(faceCenter)
  .addScaledVector(faceNormal, 0.02); // lift it slightly off the surface

facePanel.quaternion.setFromUnitVectors(
  new THREE.Vector3(0, 0, 1), // panel's original direction
  faceNormal
);

shape.add(facePanel); // makes the panel move with the shape
scene.add(facePanel);

const shape = new THREE.Mesh(
  new THREE.DodecahedronGeometry(1.5, 0),
  new THREE.MeshBasicMaterial({
    color: "#538d4e",
    roughness: 0.6,
    flatShading: false
  })
);

scene.add(shape);

scene.add(new THREE.HemisphereLight("#ffffff", "#444444", 2));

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

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

renderer.domElement.addEventListener("pointerdown", event => {
  // Convert the click to coordinates from -1 to +1.
  const bounds = renderer.domElement.getBoundingClientRect();

  pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
  pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1;

  // Send a ray from the camera through that point.
  raycaster.setFromCamera(pointer, camera);

  // Find which 3D objects the ray hits.
  const hits = raycaster.intersectObject(shape);

  if (hits.length > 0) {
    const hit = hits[0];
    const faceNormal = hit.face.normal
      .clone()
      .transformDirection(shape.matrixWorld);

    console.log("Clicked face direction:", faceNormal);
  }
});
