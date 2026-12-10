/* =====================================================
   SNAKE GAME - script.js
   Only basic JavaScript: variables, arrays, functions,
   if-else, loops and event listeners.
   ===================================================== */


/* ---------- 1. GET HTML ELEMENTS ----------
   We find each element once and store it in a variable. */
const startScreen = document.getElementById("startScreen");
const gameScreen = document.getElementById("gameScreen");
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");        // "pen" used to draw on the canvas

const scoreText = document.getElementById("score");
const bestGameText = document.getElementById("bestGame");
const bestStartText = document.getElementById("bestStart");
const levelText = document.getElementById("levelText");

const message = document.getElementById("message");
const messageText = document.getElementById("messageText");
const gameOverBox = document.getElementById("gameOverBox");
const finalScoreText = document.getElementById("finalScore");
const finalBestText = document.getElementById("finalBest");
const newBestText = document.getElementById("newBest");

const pauseBtn = document.getElementById("pauseBtn");


/* ---------- 2. GAME VARIABLES ---------- */
const gridSize = 20;      // board is 20 x 20 boxes
const boxSize = 20;       // each box is 20 pixels (20 x 20 = 400 pixels)

let snake = [];           // array of boxes: snake[0] is the head
let food = { x: 0, y: 0 };

let dx = 1;               // direction the snake is moving right now
let dy = 0;               // (dx = left/right, dy = up/down)
let newDx = 1;            // direction the player has asked for
let newDy = 0;

let score = 0;
let highScore = 0;

let difficulty = "Medium";
let speed = 130;          // time between two moves (milliseconds)

let gameLoop = null;      // stores the timer of the game
let isRunning = false;    // true while a game is on (even if paused)
let isPaused = false;
let soundOn = true;
let audioCtx = null;      // used for sound


/* ---------- 3. SCREENS ---------- */

// Show only one screen: "start" or "game"
function showScreen(name) {
    if (name === "start") {
        startScreen.classList.remove("hidden");
        gameScreen.classList.add("hidden");
    } else {
        startScreen.classList.add("hidden");
        gameScreen.classList.remove("hidden");
    }
}

// Show a message on top of the board (before start / paused)
function showMessage(text) {
    messageText.textContent = text;
    message.classList.remove("hidden");
}

function hideMessage() {
    message.classList.add("hidden");
}


/* ---------- 4. HIGH SCORE (Local Storage) ---------- */

// Read the saved high score when the page opens
function loadHighScore() {
    const saved = localStorage.getItem("snakeHighScore");
    if (saved !== null) {
        highScore = Number(saved);       // saved value is text, convert to number
    } else {
        highScore = 0;
    }
    updateScore();
}

// Show score and high score on the screen
function updateScore() {
    scoreText.textContent = score;
    bestGameText.textContent = highScore;
    bestStartText.textContent = highScore;
}


/* ---------- 5. DIFFICULTY ---------- */

// Smaller speed number = snake moves faster
function setDifficulty(level) {
    difficulty = level;

    if (level === "Easy") {
        speed = 200;
    } else if (level === "Medium") {
        speed = 130;
    } else {
        speed = 80;      // Hard
    }

    levelText.textContent = level;

    // Highlight the chosen button (loop through all 3 buttons)
    const buttons = document.querySelectorAll(".level-btn");
    for (let i = 0; i < buttons.length; i++) {
        if (buttons[i].dataset.level === level) {
            buttons[i].classList.add("selected");
        } else {
            buttons[i].classList.remove("selected");
        }
    }
}


/* ---------- 6. SOUND ---------- */

// Make a short beep. freq = pitch, duration = seconds
function playSound(freq, duration) {
    if (soundOn === false) {
        return;
    }
    // Create the audio system the first time (needs a user click first)
    if (audioCtx === null) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    const osc = audioCtx.createOscillator();    // makes the tone
    const volume = audioCtx.createGain();       // controls loudness
    osc.type = "square";
    osc.frequency.value = freq;
    volume.gain.value = 0.08;
    osc.connect(volume);
    volume.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
}

// Sound ON / OFF button
function toggleSound() {
    soundOn = !soundOn;      // true becomes false, false becomes true
    const buttons = document.querySelectorAll(".sound-btn");
    for (let i = 0; i < buttons.length; i++) {
        if (soundOn) {
            buttons[i].textContent = "Sound: ON";
        } else {
            buttons[i].textContent = "Sound: OFF";
        }
    }
}


/* ---------- 7. FOOD ---------- */

// Put food at a random empty box
function makeFood() {
    let onSnake = true;

    // keep trying until the food is NOT on the snake
    while (onSnake) {
        food.x = Math.floor(Math.random() * gridSize);   // random 0 to 19
        food.y = Math.floor(Math.random() * gridSize);

        onSnake = false;
        for (let i = 0; i < snake.length; i++) {
            if (snake[i].x === food.x && snake[i].y === food.y) {
                onSnake = true;
            }
        }
    }
}


/* ---------- 8. DRAWING ---------- */

function drawGame() {
    // 1) background
    ctx.fillStyle = "#0b1220";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 2) light grid lines (loop)
    ctx.strokeStyle = "#16223d";
    ctx.lineWidth = 1;
    for (let i = 1; i < gridSize; i++) {
        ctx.beginPath();
        ctx.moveTo(i * boxSize, 0);
        ctx.lineTo(i * boxSize, canvas.height);
        ctx.moveTo(0, i * boxSize);
        ctx.lineTo(canvas.width, i * boxSize);
        ctx.stroke();
    }

    // 3) food (red glowing circle)
    ctx.shadowBlur = 15;
    ctx.shadowColor = "#ff4d4d";
    ctx.fillStyle = "#ff4d4d";
    ctx.beginPath();
    ctx.arc(food.x * boxSize + boxSize / 2, food.y * boxSize + boxSize / 2, boxSize / 2 - 3, 0, Math.PI * 2);
    ctx.fill();

    // 4) snake (loop through every box of the snake array)
    ctx.shadowColor = "#39ff14";
    for (let i = 0; i < snake.length; i++) {
        if (i === 0) {
            ctx.fillStyle = "#b6ff9e";      // head is lighter
        } else {
            ctx.fillStyle = "#39ff14";      // body is neon green
        }
        ctx.fillRect(snake[i].x * boxSize + 1, snake[i].y * boxSize + 1, boxSize - 2, boxSize - 2);
    }
    ctx.shadowBlur = 0;                     // turn glow off
}


/* ---------- 9. SNAKE MOVEMENT ---------- */

// This function runs again and again (every "speed" milliseconds)
function moveSnake() {
    // use the direction the player asked for
    dx = newDx;
    dy = newDy;

    // new head = old head + direction
    const head = { x: snake[0].x + dx, y: snake[0].y + dy };

    // Wall collision: head went outside the board
    if (head.x < 0 || head.x >= gridSize || head.y < 0 || head.y >= gridSize) {
        gameOver();
        return;
    }

    // Did the head reach the food?
    const ateFood = (head.x === food.x && head.y === food.y);

    snake.unshift(head);          // add new head at the front of the array
    if (ateFood === false) {
        snake.pop();              // not eaten: remove tail, so length stays same
    }                             // eaten: tail is kept, so snake grows by 1

    // Self collision: does the head touch any body box?
    for (let i = 1; i < snake.length; i++) {
        if (snake[i].x === head.x && snake[i].y === head.y) {
            gameOver();
            return;
        }
    }

    if (ateFood) {
        score = score + 10;       // +10 points
        playSound(700, 0.1);
        makeFood();
        updateScore();
    }

    drawGame();
}


// Change direction (called by keyboard and mobile buttons)
function changeDirection(direction) {
    if (isRunning === false || isPaused) {
        return;
    }
    // The snake cannot turn back directly (e.g. right -> left)
    if (direction === "up" && dy !== 1) {
        newDx = 0;
        newDy = -1;
    } else if (direction === "down" && dy !== -1) {
        newDx = 0;
        newDy = 1;
    } else if (direction === "left" && dx !== 1) {
        newDx = -1;
        newDy = 0;
    } else if (direction === "right" && dx !== -1) {
        newDx = 1;
        newDy = 0;
    }
}


/* ---------- 10. GAME CONTROL FUNCTIONS ---------- */

// Put everything back to the starting position (score 0, small snake)
function resetSnake() {
    snake = [
        { x: 10, y: 10 },       // head
        { x: 9, y: 10 },
        { x: 8, y: 10 }         // tail
    ];
    dx = 1;
    dy = 0;
    newDx = 1;
    newDy = 0;
    score = 0;
    makeFood();
    updateScore();
    drawGame();
}

// START: begin a new game
function startGame() {
    if (isRunning) {
        return;                 // game is already on, do nothing
    }
    resetSnake();
    isRunning = true;
    isPaused = false;
    pauseBtn.textContent = "Pause";
    hideMessage();
    gameOverBox.classList.add("hidden");

    clearInterval(gameLoop);                   // stop any old timer first
    gameLoop = setInterval(moveSnake, speed);  // call moveSnake repeatedly
}

// PAUSE: freeze the game
function pauseGame() {
    if (isRunning === false || isPaused) {
        return;
    }
    isPaused = true;
    clearInterval(gameLoop);                   // stop the timer
    pauseBtn.textContent = "Resume";
    showMessage("PAUSED");
}

// RESUME: continue after pause
function resumeGame() {
    if (isRunning === false || isPaused === false) {
        return;
    }
    isPaused = false;
    pauseBtn.textContent = "Pause";
    hideMessage();
    clearInterval(gameLoop);
    gameLoop = setInterval(moveSnake, speed);  // start the timer again
}

// One button for both Pause and Resume
function togglePause() {
    if (isPaused) {
        resumeGame();
    } else {
        pauseGame();
    }
}

// RESTART: stop the current game and start a fresh one immediately
function restartGame() {
    clearInterval(gameLoop);
    isRunning = false;
    startGame();
}

// RESET: stop the game, clear score AND saved high score
function resetGame() {
    clearInterval(gameLoop);
    isRunning = false;
    isPaused = false;
    highScore = 0;
    localStorage.removeItem("snakeHighScore");  // delete saved high score
    pauseBtn.textContent = "Pause";
    gameOverBox.classList.add("hidden");
    resetSnake();
    showMessage("Game reset. Press START");
}

// Go back to the start screen
function goToMenu() {
    clearInterval(gameLoop);
    isRunning = false;
    isPaused = false;
    pauseBtn.textContent = "Pause";
    gameOverBox.classList.add("hidden");
    updateScore();
    showScreen("start");
}

// Open the game screen (when PLAY is clicked)
function openGame() {
    showScreen("game");
    resetSnake();
    showMessage("Press START to play");
}

// GAME OVER: snake hit the wall or itself
function gameOver() {
    clearInterval(gameLoop);
    isRunning = false;
    playSound(150, 0.5);

    // save new high score if the player beat the old one
    if (score > highScore) {
        highScore = score;
        localStorage.setItem("snakeHighScore", highScore);
        newBestText.classList.remove("hidden");
    } else {
        newBestText.classList.add("hidden");
    }

    updateScore();
    finalScoreText.textContent = score;
    finalBestText.textContent = highScore;
    drawGame();
    hideMessage();
    gameOverBox.classList.remove("hidden");
}


/* ---------- 11. EVENT LISTENERS ----------
   They connect buttons / keys with the functions above. */

// Main buttons
document.getElementById("playBtn").addEventListener("click", openGame);
document.getElementById("startBtn").addEventListener("click", startGame);
document.getElementById("pauseBtn").addEventListener("click", togglePause);
document.getElementById("restartBtn").addEventListener("click", restartGame);
document.getElementById("resetBtn").addEventListener("click", resetGame);
document.getElementById("menuBtn").addEventListener("click", goToMenu);
document.getElementById("menuBtn2").addEventListener("click", goToMenu);
document.getElementById("playAgainBtn").addEventListener("click", restartGame);

// Sound buttons (there is one on each screen)
const soundButtons = document.querySelectorAll(".sound-btn");
for (let i = 0; i < soundButtons.length; i++) {
    soundButtons[i].addEventListener("click", toggleSound);
}

// Difficulty buttons
const levelButtons = document.querySelectorAll(".level-btn");
for (let i = 0; i < levelButtons.length; i++) {
    levelButtons[i].addEventListener("click", function () {
        setDifficulty(levelButtons[i].dataset.level);
    });
}

// Mobile arrow buttons
const dirButtons = document.querySelectorAll(".dir-btn");
for (let i = 0; i < dirButtons.length; i++) {
    dirButtons[i].addEventListener("click", function () {
        changeDirection(dirButtons[i].dataset.dir);
    });
}

// Keyboard controls
document.addEventListener("keydown", function (event) {
    const key = event.key;

    if (key === "ArrowUp" || key === "w" || key === "W") {
        changeDirection("up");
    } else if (key === "ArrowDown" || key === "s" || key === "S") {
        changeDirection("down");
    } else if (key === "ArrowLeft" || key === "a" || key === "A") {
        changeDirection("left");
    } else if (key === "ArrowRight" || key === "d" || key === "D") {
        changeDirection("right");
    } else if (key === " ") {
        togglePause();              // Space = pause / resume
    }

    // stop the page from scrolling when arrows / space are pressed
    if (key.indexOf("Arrow") === 0 || key === " ") {
        event.preventDefault();
    }
});

// Every button click: play a small click sound and remove focus
// (so pressing Space later does not "click" the same button again)
document.addEventListener("click", function (event) {
    if (event.target.tagName === "BUTTON") {
        playSound(450, 0.05);
        event.target.blur();
    }
});


/* ---------- 12. START THE PAGE ---------- */
loadHighScore();         // read saved high score
setDifficulty("Medium"); // default difficulty
resetSnake();            // draw first picture on the board
