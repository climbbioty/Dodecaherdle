const answers = [
  "CRANE", "PLANT", "SHORE", "LIGHT",
  "BREAD", "MUSIC", "STONE", "GRAPE",
  "CLOUD", "TRAIN", "SMILE", "NIGHT"
];

const maxGuesses = 20;
const guesses = [];

const board = document.querySelector("#board");
const form = document.querySelector("#guess-form");
const input = document.querySelector("#guess-input");
const status = document.querySelector("#status");

function getLetterResult(letter, index, answer) {
  if (letter === answer[index]) return "correct";
  if (answer.includes(letter)) return "present";
  return "absent";
}

function renderBoard() {
  board.replaceChildren();

  answers.forEach((answer, faceIndex) => {
    const face = document.createElement("section");
    face.className = "face";

    const heading = document.createElement("h2");
    heading.textContent = `Face ${faceIndex + 1}`;
    face.append(heading);

    guesses.forEach(guess => {
      const row = document.createElement("div");
      row.className = "row";

      [...guess].forEach((letter, index) => {
        const tile = document.createElement("span");
        tile.className = `tile ${getLetterResult(letter, index, answer)}`;
        tile.textContent = letter;
        row.append(tile);
      });

      face.append(row);
    });

    board.append(face);
  });
}

form.addEventListener("submit", event => {
  event.preventDefault();

  const guess = input.value.trim().toUpperCase();

  if (!/^[A-Z]{5}$/.test(guess)) {
    status.textContent = "Please enter exactly five letters.";
    return;
  }

  if (guesses.length >= maxGuesses) {
    status.textContent = "You have used all 20 guesses.";
    return;
  }

  guesses.push(guess);
  input.value = "";

  const solvedCount = answers.filter(
    answer => guesses.includes(answer)
  ).length;

  if (solvedCount === answers.length) {
    status.textContent = `You solved all 12 words in ${guesses.length} guesses!`;
  } else {
    status.textContent =
      `${solvedCount} of 12 solved · ${maxGuesses - guesses.length} guesses left`;
  }

  renderBoard();
});

renderBoard();
