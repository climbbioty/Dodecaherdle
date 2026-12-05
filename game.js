function pickRandomWords(words, count) {
  const pool = [...new Set(
    words
      .map(word => word.trim().toUpperCase())
      .filter(word => /^[A-Z]{5}$/.test(word))
  )];

  // Shuffle the list.
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  return pool.slice(0, count);
}

let answers = [];
let faces = [];

let validWords = new Set();

const validWordsReady = fetch("./words.txt")
  .then(response => {
    if (!response.ok) throw new Error("Could not load words.txt");
    return response.text();
  })
  .then(text => {
    validWords = new Set(
      text
        .split(/\s+/)
        .map(word => word.trim().toUpperCase())
        .filter(word => /^[A-Z]{5}$/.test(word))
    );
  });

let answerWords = [];

const answerWordsReady = fetch("./answers.txt")
  .then(response => {
    if (!response.ok) throw new Error("Could not load answers.txt");
    return response.text();
  })
  .then(text => {
    answerWords = text
      .split(/\s+/)
      .map(word => word.trim().toUpperCase())
      .filter(word => /^[A-Z]{5}$/.test(word));
  });

const gameReady = Promise.all([
  validWordsReady,
  answerWordsReady
]).then(() => new Promise(resolve => {
  const dialog = document.querySelector("#difficulty-dialog");
  const limits = {
    easy: 20,
    medium: 17,
    hard: 16
  };

  dialog.showModal();

  dialog.querySelectorAll("[data-difficulty]").forEach(button => {
    button.addEventListener("click", () => {
      const difficulty = button.dataset.difficulty;

      maxGuesses = limits[difficulty];
      guessesUsed = 0;
      usedGuesses.clear();

      // Select the words after the player chooses a difficulty.
      answers = pickRandomWords(answerWords, 12);
      faces = answers.map(answer => ({
        answer,
        guesses: [],
        solved: false
      }));

      renderBoard();
      renderLetterKeyboard();

      status.textContent =
        `${difficulty[0].toUpperCase()}${difficulty.slice(1)} mode · ${maxGuesses} guesses`;

      dialog.close();
      resolve();
    }, { once: true });
  });
}));

let maxGuesses = 20;
let guessesUsed = 0;

const usedGuesses = new Set();

function isRepeatedGuess(word) {
  return usedGuesses.has(word.trim().toUpperCase());
}

const board = document.querySelector("#board");
const form = document.querySelector("#guess-form");
const input = document.querySelector("#guess-input");
const status = document.querySelector("#status");
const invalidMessage = document.querySelector("#invalid-message");

input.addEventListener("input", () => {
  input.value = input.value
    .replace(/[^a-z]/gi, "")
    .toUpperCase()
    .slice(0, 5);
});

function getLetterResult(letter, index, answer) {
  if (letter === answer[index]) return "correct";
  if (answer.includes(letter)) return "present";
  return "absent";
}

function renderBoard() {
  board.replaceChildren();

  faces.forEach((face, faceIndex) => {
    const panel = document.createElement("section");
    panel.className = `face${face.solved ? " solved" : ""}`;

    const heading = document.createElement("h2");
    heading.textContent = `Face ${faceIndex + 1}${face.solved ? " ✓" : ""}`;
    panel.append(heading);

    // Only this face's guesses appear here.
    face.guesses.forEach(guess => {
      const row = document.createElement("div");
      row.className = "row";

      [...guess].forEach((letter, index) => {
        const tile = document.createElement("span");
        tile.className = `tile ${getLetterResult(letter, index, face.answer)}`;
        tile.textContent = letter;
        row.append(tile);
      });

      panel.append(row);
    });

    board.append(panel);
  });

  renderLetterKeyboard();
}

function launchConfetti() {
  const canvas = document.createElement("canvas");

  Object.assign(canvas.style, {
    position: "fixed",
    inset: "0",
    width: "100%",
    height: "100%",
    pointerEvents: "none",
    zIndex: "9999"
  });

  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  document.body.append(canvas);

  const context = canvas.getContext("2d");
  const colors = ["#538d4e", "#b59f3b"];

  const pieces = Array.from({ length: 180 }, () => ({
    x: Math.random() * canvas.width,
    y: -Math.random() * canvas.height,
    width: 5 + Math.random() * 7,
    height: 8 + Math.random() * 9,
    speed: 2 + Math.random() * 4,
    drift: (Math.random() - 0.5) * 2,
    rotation: Math.random() * Math.PI,
    spin: (Math.random() - 0.5) * 0.12,
    color: colors[Math.floor(Math.random() * colors.length)]
  }));

  const startTime = performance.now();

  function animate(now) {
    context.clearRect(0, 0, canvas.width, canvas.height);

    for (const piece of pieces) {
      piece.y += piece.speed;
      piece.x += piece.drift;
      piece.rotation += piece.spin;

      context.save();
      context.translate(piece.x, piece.y);
      context.rotate(piece.rotation);
      context.fillStyle = piece.color;
      context.fillRect(
        -piece.width / 2,
        -piece.height / 2,
        piece.width,
        piece.height
      );
      context.restore();
    }

    if (now - startTime < 4500) {
      requestAnimationFrame(animate);
    } else {
      canvas.remove();
    }
  }

  requestAnimationFrame(animate);
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  await gameReady;

  const guess = input.value.trim().toUpperCase();

  if (!/^[A-Z]{5}$/.test(guess)) {
    status.textContent = "Please enter exactly five letters.";
    return;
  }

  if (!validWords.has(guess)) {
  invalidMessage.textContent = "That's not in the word list.";
  return;
}

   invalidMessage.textContent = "";

  if (guessesUsed >= maxGuesses) {
    status.textContent = "You have used all guesses.";
    window.dispatchEvent(new Event("game-over"));
    return;
  }

  if (isRepeatedGuess(guess)) {
  invalidMessage.textContent = "You already guessed that word.";
  return;
}

usedGuesses.add(guess);

  // Add this guess only to faces that are still unsolved.
  faces.forEach(face => {
    if (face.solved) return;

    face.guesses.push(guess);

    if (guess === face.answer) {
      face.solved = true;
    }
  });

    renderLetterKeyboard();

  window.dispatchEvent(new CustomEvent("wordle-state-change", {
  detail: faces.map(face => ({
    answer: face.answer,
    guesses: face.guesses
  }))
}));

  guessesUsed++;
  input.value = "";

  const solvedCount = faces.filter(face => face.solved).length;

  if (solvedCount === faces.length) {
  status.textContent = `You solved all 12 words in ${guessesUsed} guesses!`;
  launchConfetti();
  showEndScreen("You solved all 12!");
} else if (guessesUsed === maxGuesses) {
  status.textContent = `${solvedCount} of 12 solved. You used all guesses.`;
  showEndScreen("Out of guesses");
} else {
    status.textContent =
      `${solvedCount} of 12 solved · ${maxGuesses - guessesUsed} guesses left`;
  }
});

const identifiedCount = faces.filter(
  face => !face.solved && hasAllGreenPositions(face)
).length;

function hasAllGreenPositions(face) {
  return face.answer.split("").every((letter, index) =>
    face.guesses.some(guess => guess[index] === letter)
  );
}

function getGuessStatuses(guess, answer) {
  const result = Array(5).fill("absent");
  const remaining = answer.split("");

  // Find green letters first.
  for (let i = 0; i < 5; i++) {
    if (guess[i] === answer[i]) {
      result[i] = "correct";
      remaining[i] = null;
    }
  }

  // Then find yellow letters, handling repeated letters.
  for (let i = 0; i < 5; i++) {
    if (result[i] === "correct") continue;

    const match = remaining.indexOf(guess[i]);
    if (match !== -1) {
      result[i] = "present";
      remaining[match] = null;
    }
  }

  return result;
}

function getKeyboardStatus(letter, face) {
  const rank = {
    unused: 0,
    absent: 1,
    present: 2,
    correct: 3
  };

  let best = "unused";

  for (const guess of face.guesses) {
    const statuses = getGuessStatuses(guess, face.answer);

    for (let i = 0; i < 5; i++) {
      if (
        guess[i] === letter &&
        rank[statuses[i]] > rank[best]
      ) {
        best = statuses[i];
      }
    }
  }

  return best;
}

function renderLetterKeyboard() {
  const keyboard = document.querySelector("#letter-keyboard");
  if (!keyboard) return;

  const rows = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];
  keyboard.replaceChildren();

  for (const letters of rows) {
    const row = document.createElement("div");
    row.className = "keyboard-row";

    for (const letter of letters) {
      const key = document.createElement("button");
      key.type = "button";
      key.className = "letter-key";
      key.setAttribute("aria-label", `${letter} keyboard key`);

      const sections = document.createElement("span");
      sections.className = "key-sections";

      faces.forEach(face => {
        const section = document.createElement("span");
        section.className = `key-section ${getKeyboardStatus(letter, face)}`;
        sections.append(section);
      });

      const label = document.createElement("span");
      label.className = "key-letter";
      label.textContent = letter;

      key.append(sections, label);

      // Let the on-screen letter key type into the guess box.
      key.addEventListener("click", () => {
        input.value = (input.value + letter).slice(0, 5);
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.focus({ preventScroll: true });
      });

      row.append(key);
    }

    keyboard.append(row);
  }
}

document.querySelector("#restart-button").addEventListener("click", () => {
  location.reload();
});

function showEndScreen(title) {
  const panel = document.querySelector("#game-over");

  panel.querySelector("h2").textContent = title;
  panel.hidden = false;
  requestAnimationFrame(() => panel.classList.add("visible"));

  // Fades out the 3D view and disables its controls.
  window.dispatchEvent(new Event("game-over"));
}

document.querySelector("#new-game-button").addEventListener("click", () => {
  location.reload();
});
