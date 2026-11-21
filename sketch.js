let gameState = "menu"; // menu -> select -> play
let playfield;
let inputManager;
let gameTimeline = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  playfield = new Playfield();
  inputManager = new InputManager();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  playfield.updateDimensions();
}

// Inside sketch.js

function draw() {
  background(20);

  if(gameState === "menu") {
    drawMainMenu();
  }
  else if (gameState === "select") {
    drawSongSelect();
  }
  else if (gameState === "play") {
    runGameplay();
  }
}

function drawMainMenu() {
  textAlign(CENTER, CENTER);
  fill(255);
  textSize(42);
  text("WEB-IDOL", width / 8, height * 0.2);

  fill(0, 255, 255);
  textSize(18);
  text("Press ENTER to Go to Song Select", width / 8, height * 0.32);
}

function drawSongSelect() {
  textAlign(CENTER, CENTER);
  fill(255);
  textSize(32);
  text("SELECT A TRACK", width / 2, height * 0.25);

  // Mock Song Card
  stroke(0, 255, 255);
  fill(35);
  rect(width / 2 - 180, height * 0.4, 360, 80, 8);

  noStroke();
  fill(255);
  textSize(20);
  text("Demo Track (Test Chart)", width / 2, height * 0.4 + 30);
  fill(180);
  textSize(14);
  text("Press SPACE to Play | Press ESC for Menu", width / 2, height * 0.4 + 58);
}

function runGameplay() {
  // Clamp deltaTime so loading spikes don't fast-forward notes
  let safeDelta = min(deltaTime, 50) / 1000;
  gameTimeline += safeDelta;

  // Poll current frame inputs
  inputManager.pollInputs();

  // Render game elements sequentially
  playfield.drawGrid();
  playfield.drawLanesFeedback(inputManager.states);
  playfield.drawNotes(demoChart, gameTimeline);
  playfield.drawVideoStage("Now Playing: Demo Track", gameTimeline, 10.0);

  // Top-left helper text to return to Song Select
  fill(150);
  textAlign(LEFT, TOP);
  textSize(12);
  text("Press ESC to Return to Song Select", 16, 16);
}

function keyPressed() {
  if (gameState === "menu" && (key === ENTER || key === " ")) {
    gameState = "select";
  }
  else if (gameState === "select") {
    if (key === " " || key === "Enter") {
      gameTimeline = 0;
      gameState = "play"
    } else if (keyCode === "Escape" || key === "Backspace" || keyCode === 27) {
      gameState = "menu";
    }
  }
  else if (gameState === "play") {
    if (key === "Escape" || key === "Backspace" || keyCode === 27){
    gameState = "select";
    }
  }
}