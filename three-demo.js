import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const guessInput = document.querySelector("#guess-input");

const container = document.querySelector("#three-container");

const scene = new THREE.Scene();
scene.background = new THREE.Color("#121213");

const camera = new THREE.PerspectiveCamera(
  60,
  container.clientWidth / container.clientHeight,
  0.1,
  100
);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(container.clientWidth, container.clientHeight);
container.appendChild(renderer.domElement);

window.addEventListener("game-over", () => {
  controls.enabled = false;
  renderer.domElement.classList.add("fade-out");
});

const faceDisplays = [];

function getLetterColors(guess, answer) {
  const colors = Array(5).fill("#3a3a3c");
  const remaining = answer.split("");

  // Mark exact matches first.
  for (let i = 0; i < 5; i++) {
    if (guess[i] === answer[i]) {
      colors[i] = "#538d4e";
      remaining[i] = null;
    }
  }

  // Mark letters that occur elsewhere in the answer.
  for (let i = 0; i < 5; i++) {
    if (colors[i] === "#538d4e") continue;

    const match = remaining.indexOf(guess[i]);
    if (match !== -1) {
      colors[i] = "#b59f3b";
      remaining[match] = null;
    }
  }

  return colors;
}

function getAccumulatedClues(guesses, answer) {
  const greens = Array(5).fill("");
  const yellows = new Set();

  for (const guess of guesses) {
    const colors = getLetterColors(guess, answer);

    for (let i = 0; i < 5; i++) {
      if (colors[i] === "#538d4e") {
        greens[i] = guess[i];
      } else if (colors[i] === "#b59f3b") {
        yellows.add(guess[i]);
      }
    }
  }

  // A letter found green no longer needs to be listed as yellow.
  for (const letter of greens) {
    if (letter) yellows.delete(letter);
  }

  return { greens, yellows: [...yellows] };
}

function createFaceDisplay(faceNumber) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1024;

  const display = {
    faceNumber,
    canvas,
    context: canvas.getContext("2d"),
    texture: new THREE.CanvasTexture(canvas)
  };

  drawFaceDisplay(display, { guesses: [], answer: "" });
  return display;
}

function drawFaceDisplay(display, state) {
  const { context, texture, faceNumber } = display;
  const center = 512;
  const radius = 470;
  const edgeCount = 20;
  const step = (Math.PI * 2) / edgeCount;
  const edgeLength = 2 * radius * Math.sin(step / 2);
  const tileSize = edgeLength / 5;

  context.clearRect(0, 0, 1024, 1024);
  context.fillStyle = "#001630";
  context.fillRect(0, 0, 1024, 1024);

  context.beginPath();
context.arc(center, 125, 46, 0, Math.PI * 2);
context.fillStyle = "#538d4e";
context.fill();

context.fillStyle = "#ffffff";
context.font = "bold 46px Arial";
context.textAlign = "center";
context.textBaseline = "middle";
context.fillText(String(faceNumber), center, 125);

  context.fillStyle = "white";
  context.font = "bold 36px Arial";
  context.textAlign = "center";
  const clues = getAccumulatedClues(state.guesses, state.answer);

const clueTileSize = 62;
const clueGap = 8;
const clueRowWidth = clueTileSize * 5 + clueGap * 4;
const clueStartX = center - clueRowWidth / 2;
const clueY = center - clueTileSize / 2 - 12;

for (let i = 0; i < 5; i++) {
  const x = clueStartX + i * (clueTileSize + clueGap);

  context.fillStyle = clues.greens[i] ? "#538d4e" : "#3a3a3c";
  context.fillRect(x, clueY, clueTileSize, clueTileSize);

  context.strokeStyle = "#777";
  context.strokeRect(x, clueY, clueTileSize, clueTileSize);

  if (clues.greens[i]) {
    context.fillStyle = "white";
    context.font = "bold 40px Arial";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(
      clues.greens[i],
      x + clueTileSize / 2,
      clueY + clueTileSize / 2
    );
  }
}

const fullyIdentified = clues.greens.every(Boolean);
const exactWordGuessed = state.guesses.some(
  guess => guess === state.answer
);

if (fullyIdentified && !exactWordGuessed) {
  context.fillStyle = "#b59f3b";
  context.font = "bold 24px Arial";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(
    "IDENTIFIED, NOT SOLVED",
    center,
    center + 55
  );
} else if (clues.yellows.length > 0) {
  const yellowTileSize = 48;
  const yellowGap = 8;
  const yellowRowWidth =
    clues.yellows.length * yellowTileSize +
    (clues.yellows.length - 1) * yellowGap;

  const yellowStartX = center - yellowRowWidth / 2;
  const yellowY = center + 30;

  clues.yellows.forEach((letter, i) => {
    const x = yellowStartX + i * (yellowTileSize + yellowGap);

    context.fillStyle = "#b59f3b";
    context.fillRect(x, yellowY, yellowTileSize, yellowTileSize);

    context.fillStyle = "white";
    context.font = "bold 32px Arial";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(
      letter,
      x + yellowTileSize / 2,
      yellowY + yellowTileSize / 2
    );
  });
}

  state.guesses.slice(0, edgeCount).forEach((guess, edgeIndex) => {
const clockwiseEdgeIndex = (edgeCount - edgeIndex) % edgeCount;
const startAngle = clockwiseEdgeIndex * step;
    const endAngle = startAngle + step;

    // Canvas y coordinates point down, so negate the sine.
    const x1 = center + radius * Math.cos(startAngle);
    const y1 = center - radius * Math.sin(startAngle);
    const x2 = center + radius * Math.cos(endAngle);
    const y2 = center - radius * Math.sin(endAngle);

    const midX = (x1 + x2) / 2;
    const midY = (y1 + y2) / 2;
    const inwardX = center - midX;
    const inwardY = center - midY;
    const inwardLength = Math.hypot(inwardX, inwardY);

    const unitInwardX = inwardX / inwardLength;
const unitInwardY = inwardY / inwardLength;

const rowX = midX + unitInwardX * tileSize * 0.55;
const rowY = midY + unitInwardY * tileSize * 0.55;

// The letters' bottoms point inward; the row stays along the edge.
const textAngle = Math.atan2(inwardY, inwardX) - Math.PI / 2;
const colors = getLetterColors(guess, state.answer);

context.save();
context.translate(rowX, rowY);
context.rotate(textAngle);

    for (let i = 0; i < 5; i++) {
      const x = -edgeLength / 2 + tileSize * (i + 0.06);
      const size = tileSize * 0.88;

      context.fillStyle = colors[i];
      context.fillRect(x, -size / 2, size, size);

      context.fillStyle = "white";
      context.font = `bold ${tileSize * 0.55}px Arial`;
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(guess[i], x + size / 2, 0);
    }

    context.restore();
  });

  texture.needsUpdate = true;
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

const display = createFaceDisplay(index + 1);
faceDisplays.push(display);

const panel = new THREE.Mesh(
  new THREE.CircleGeometry(icosagonRadius, 20),
  new THREE.MeshBasicMaterial({
    map: display.texture,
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

  if (index === 0) {
  const faceNormal = group.normal.clone().normalize();
  const faceUp = new THREE.Vector3(0, 1, 0)
    .applyQuaternion(panel.quaternion)
    .normalize();

  camera.position.copy(faceNormal).multiplyScalar(2);
  camera.up.copy(faceUp);
  camera.lookAt(0, 0, 0);
}

  panel.position
    .copy(center)
    .addScaledVector(group.normal, 0.002);

  shape.add(panel);
});

}

const shape = new THREE.Mesh(
  new THREE.DodecahedronGeometry(1, 0),
  new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
    colorWrite: false
  })
);

scene.add(shape);

addPanelsToFaces(shape);

function rollShape(degrees) {
  const towardCamera = new THREE.Vector3();
  camera.getWorldDirection(towardCamera);
  towardCamera.negate();

  const angle = THREE.MathUtils.degToRad(degrees);
  const turn = new THREE.Quaternion()
    .setFromAxisAngle(towardCamera, angle);

  shape.quaternion.premultiply(turn).normalize();
}

let dragging = false;
let lastX = 0;
let lastY = 0;
const dragSpeed = 0.0075;

renderer.domElement.addEventListener("pointerdown", event => {
  dragging = true;
  lastX = event.clientX;
  lastY = event.clientY;
  renderer.domElement.setPointerCapture(event.pointerId);
  requestAnimationFrame(() => {
  guessInput?.focus({ preventScroll: true });
});
});

[
  "roll-left",
  "roll-right",
  "turn-left",
  "turn-right",
  "turn-up",
  "turn-down"
].forEach(id => {
  document.querySelector(`#${id}`)?.addEventListener("click", () => {
    requestAnimationFrame(() => {
      guessInput?.focus({ preventScroll: true });
    });
  });
});

renderer.domElement.addEventListener("pointermove", event => {
  if (!dragging) return;

  const dx = event.clientX - lastX;
  const dy = event.clientY - lastY;

  camera.updateMatrixWorld();

  const cameraRight = new THREE.Vector3(1, 0, 0)
    .applyQuaternion(camera.quaternion)
    .normalize();

  const cameraUp = new THREE.Vector3(0, 1, 0)
    .applyQuaternion(camera.quaternion)
    .normalize();

  const horizontalTurn = new THREE.Quaternion()
    .setFromAxisAngle(cameraUp, dx * dragSpeed);

  const verticalTurn = new THREE.Quaternion()
    .setFromAxisAngle(cameraRight, dy * dragSpeed);

  shape.quaternion
    .premultiply(horizontalTurn)
    .premultiply(verticalTurn)
    .normalize();

  lastX = event.clientX;
  lastY = event.clientY;
});

renderer.domElement.addEventListener("pointerup", () => {
  dragging = false;
});

renderer.domElement.addEventListener("pointercancel", () => {
  dragging = false;
});

document.querySelector("#roll-left").addEventListener("click", () => {
  rollShape(18);
});

document.querySelector("#roll-right").addEventListener("click", () => {
  rollShape(-18);
});

const turnStep = THREE.MathUtils.degToRad(15);

function turnShapeOnScreenAxis(cameraAxis, angle) {
  camera.updateMatrixWorld();

  const worldAxis = cameraAxis
    .clone()
    .applyQuaternion(camera.quaternion)
    .normalize();

  const turn = new THREE.Quaternion().setFromAxisAngle(worldAxis, angle);
  shape.quaternion.premultiply(turn).normalize();
}

document.querySelector("#turn-left").addEventListener("click", () => {
  turnShapeOnScreenAxis(new THREE.Vector3(0, 1, 0), turnStep);
});

document.querySelector("#turn-right").addEventListener("click", () => {
  turnShapeOnScreenAxis(new THREE.Vector3(0, 1, 0), -turnStep);
});

document.querySelector("#turn-up").addEventListener("click", () => {
  turnShapeOnScreenAxis(new THREE.Vector3(1, 0, 0), -turnStep);
});

document.querySelector("#turn-down").addEventListener("click", () => {
  turnShapeOnScreenAxis(new THREE.Vector3(1, 0, 0), turnStep);
});

const arrowButtons = {
  ArrowLeft: "turn-left",
  ArrowRight: "turn-right",
  ArrowUp: "turn-up",
  ArrowDown: "turn-down",
  "[": "roll-left",
  "]": "roll-right"
};

window.addEventListener("keydown", event => {
  const typingInField =
    event.target instanceof HTMLElement &&
    event.target.matches("input, textarea, select, [contenteditable='true']");

  const rotationKeys = [
    "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "[", "]"
  ];

  if (typingInField && !rotationKeys.includes(event.key)) return;

  const buttonId = arrowButtons[event.key];
  if (!buttonId) return;

  event.preventDefault();
  document.querySelector(`#${buttonId}`)?.click();
});

window.addEventListener("wordle-state-change", event => {
  event.detail.forEach((faceState, index) => {
    if (faceDisplays[index]) {
      drawFaceDisplay(faceDisplays[index], faceState);
    }
  });
});

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.enableRotate = false;
controls.enablePan = false;

controls.target.set(0, 0, 0);
controls.update();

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

window.addEventListener("game-over", () => {
  shape.visible = false;
});
