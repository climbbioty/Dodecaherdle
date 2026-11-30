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

const shape = new THREE.Mesh(
  new THREE.DodecahedronGeometry(1.5, 0),
  new THREE.MeshStandardMaterial({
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
