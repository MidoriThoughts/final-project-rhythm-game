let gameState = "menu"; // menu -> select -> play
let playfield;
let inputManager;
let gameTimeline = 0;
let currentChart = []
let combo = 0;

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
  text("SELECT A TRACK", width / 8, height * 0.25);

  // Mock Song Card
  stroke(0, 255, 255);
  fill(35);
  rect(width / 8 - 160, height * 0.4, 360, 80, 8);

  noStroke();
  fill(255);
  textSize(20);
  text("Demo Track (Test Chart)", width / 8 + 20, height * 0.4 + 30);
  fill(180);
  textSize(14);
  text("Press SPACE to Play | Press ESC for Menu", width / 8 + 20, height * 0.4 + 58);
}

function runGameplay() {
  // Clamp deltaTime so loading spikes don't fast-forward notes
  let safeDelta = min(deltaTime, 50) / 1000;
  let songDuration = 10.0
  gameTimeline += safeDelta;

  // Poll current frame inputs
  inputManager.pollInputs();
  updateHoldNotes();

  // Render game elements sequentially
  playfield.drawGrid();
  playfield.drawLanesFeedback(inputManager.states);
  playfield.drawNotes(currentChart, gameTimeline);
  playfield.drawVideoStage("Now Playing: Demo Track", gameTimeline, songDuration);

  // Top-left helper text to return to Song Select
  fill(150);
  textAlign(LEFT, TOP);
  textSize(12);
  text("Press ESC to Return to Song Select", 16, 16);

  // After song ends (update to result screen later)
  if (gameTimeline >= songDuration + 1.5) {
    gameState = "select";
  }
}

function keyPressed() {
  if (gameState === "menu" && (key === "Enter" || key === " ")) {
    gameState = "select";
  }
  else if (gameState === "select") {
    if (key === " " || key === "Enter") {
      currentChart = demoChart;
      gameTimeline = 0;
      resetChart(currentChart);
      gameState = "play"
    } else if (key === "Escape" || key === "Backspace" || keyCode === 27) {
      gameState = "menu";
    }
  }
  else if (gameState === "play") {
    if (key === "Escape" || key === "Backspace" || keyCode === 27){
    gameState = "select";
    }
  }
}

function resetChart(chart) {
  for (let note of chart) {
    note.hit = false;
    note.missed = false;
    if (note.type === "hold")
      note.isHolding = false;
  }
}

function handleLaneHit(lane) {
  if (gameState !== "play") {
    return;
  }

  for (let note of currentChart) {
    if (note.hit|| note.missed) {
      continue;
    }
    let isCorrectLane = false;

    if (note.type === "tap" && note.laneIdx === lane){
      isCorrectLane = true;
    }
    else if (note.type === "hold" && note.path.at(0).lane === lane) {
      isCorrectLane = true;
    }
    else if (note.type === "flick" && (lane === note.laneIdx || lane === note.laneIdx + 1)) {
      isCorrectLane = true;
    }

    if (!isCorrectLane) {
      continue;
    }

    let diff = gameTimeline - note.time;
    let absDiff = Math.abs(diff);

    if (absDiff <= 0.15) {
      let grade = "";

      if (note.type === "flick") {
        let leftKeyDown = inputManager.states[note.laneIdx];
        let rightKeyDown = inputManager.states[note.laneIdx + 1];
        if (!leftKeyDown || !rightKeyDown) {
          break;
        }
      }

      if (absDiff <= 0.045) {
        grade = "PERFECT";
      }
      else if (absDiff <= 0.1) {
        grade = "GREAT"
      }
      else {
        grade = "GOOD"
      }

      let timing = "";
      if (grade !== "PERFECT") {
        if (diff < 0) {
          timing = "EARLY";
        } else {
          timing = "LATE";
        }
      }

      if (note.type === "tap" || note.type === "flick") {
        note.hit = true;
        combo += 1;
      }
      else if (note.type === "hold") {
        note.isHolding = true;
      }

      console.log(grade, timing);
    }
    break;
  }
}

function updateHoldNotes() {
  for (let note of currentChart) {
    if (!note.isHolding) {
      continue;
    }

    if (gameTimeline >= note.time + note.duration) {
      note.isHolding = false;
      note.hit = true;
      console.log("HOLD COMPLETE")
      combo += 1;
      continue;
    }

    let relTime = gameTimeline - note.time;
    let holdingCorrectLane = false;

    for (let p = 0; p < note.path.length - 1; p++) {
      let nodeA = note.path.at(p);
      let nodeB = note.path.at(p + 1);

      if (relTime >= nodeA.relTime && relTime <= nodeB.relTime) {
        if (nodeA.lane === nodeB.lane) {
          //Straight hold
          holdingCorrectLane = inputManager.states[nodeA.lane];
        } else {
          //Curved/Swinging Note
          holdingCorrectLane = inputManager.states[nodeA.lane] || inputManager.states[nodeB.lane];
        }
        break;
      }
    }
    if (!holdingCorrectLane) {
      note.isHolding = false;
      note.missed = true;
      combo = 0;
      console.log("HOLD BROKEN!");
  }
  }
}