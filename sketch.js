let gameState = "menu"; // menu -> select -> play
let playfield;
let inputManager;
let gameTimeline = 0;
let combo = 0;
let lastGrade = "";
let lastTiming = "";
let feedbackTimer = 0;
let selectedSongIndex = 0
let currentSong = null;
let currentSongTitle = "";
let currentChart = [];
let songStarted = false
let audioStartTime = 0;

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
  background(247, 252, 249);

  if(gameState === "menu") {
    drawMainMenu();
  }
  else if (gameState === "select") {
    drawSongSelect();
  }
  else if (gameState === "play") {
    background(20);
    runGameplay();
  }
}

function drawMainMenu() {
  noStroke();
  fill(200)
  rect(0, 0, width / 8 + 230, height);

  textAlign(CENTER, CENTER);
  fill(20);
  textSize(42);
  text("WEB-IDOL", width / 7, height * 0.2);

  fill(255, 0, 51);
  textSize(18);
  text("Press ENTER to Go to Song Select", width / 7, height * 0.32);
}

function drawSongSelect() {
  noStroke();
  fill(200)
  rect(0, 0, width / 8 + 230, height);
  
  textAlign(CENTER, CENTER);
  fill(20);
  textSize(32);
  text("SELECT A TRACK", width / 7, height * 0.25);

  // Mock Song Card
  stroke(0, 255, 255);
  fill(35);
  rect(width / 8 - 160, height * 0.4, 360, 80, 8);

  noStroke();
  fill(255);
  textSize(20);
  text(songList[selectedSongIndex].title, width / 8 + 20, height * 0.4 + 30);
  fill(180);
  textSize(14);
  text("Press SPACE to Play | Press ESC for Menu", width / 8 + 20, height * 0.4 + 58);
}

function runGameplay() {
  // Clamp deltaTime so loading spikes don't fast-forward notes
  let safeDelta = min(deltaTime, 50) / 1000;
  let songDuration = currentSong.duration || 120.0;

  if (!songStarted) {
    gameTimeline += safeDelta;
    if (gameTimeline >= 0) {
      songStarted = true;
      currentSong.currentTime = 0;
      currentSong.play().then(() => {
        audioStartTime = millis() / 1000;
      });
    }
  } else if (currentSong.currentTime > 0) {
    gameTimeline = (millis() / 1000) - audioStartTime;
  }

  // Poll current frame inputs
  inputManager.pollInputs();
  updateHoldNotes();
  checkMissedNote();

  // Render game elements sequentially
  playfield.drawGrid();
  playfield.drawLanesFeedback(inputManager.states);
  playfield.drawNotes(currentChart, gameTimeline);
  playfield.drawVideoStage("Now Playing: " + currentSongTitle, gameTimeline, songDuration);

  if (combo > 0) {
    stroke(255, 0, 51);
    strokeWeight(5);
    fill(255);
    textAlign(LEFT, CENTER);
    textSize(48);
    text(combo + " COMBO", playfield.gridX + playfield.gridWidth + 120, playfield.judgeY - 500);
    noStroke();
  }

  if (feedbackTimer > 0) {
    feedbackTimer -= safeDelta;
    noStroke
    fill(0, 255, 255);
    textAlign(CENTER, CENTER);
    textSize(22);
    text(lastGrade, playfield.gridX + playfield.gridWidth / 2, playfield.judgeY - 70);

    textSize(14);
    fill(255, 180, 50);
    text(lastTiming, playfield.gridX + playfield.gridWidth / 2, playfield.judgeY - 45);
  }

  // Top-left helper text to return to Song Select
  fill(150);
  textAlign(LEFT, TOP);
  textSize(12);
  text("Press ESC to Return to Song Select", 16, 16);

  // After song ends (update to result screen later)
  if (gameTimeline >= songDuration + 1.5) {
    currentSong.pause();
    gameState = "select";
  }
}

function keyPressed() {
  if (gameState === "menu" && (key === "Enter" || key === " ")) {
    gameState = "select";
  }
  else if (gameState === "select") {
    if (key === " " || key === "Enter") {
      let chosen = songList[selectedSongIndex];
      currentSongTitle = chosen.title;
      currentSong = chosen.audio;
      currentChart = chosen.chart;
      songStarted = false;

      currentSong.pause();
      currentSong.currentTime = 0;
      gameTimeline = -2.0;
      resetChart(currentChart);
      gameState = "play"
    } else if (key === "Escape" || key === "Backspace" || keyCode === 27) {
      gameState = "menu";
    }
  }
  else if (gameState === "play") {
    if (key === "Escape" || key === "Backspace" || keyCode === 27){
    currentSong.pause();
    gameState = "select";
    }
  }
}

function resetChart(chart) {
  for (let note of chart) {
    combo = 0;
    note.hit = false;
    note.missed = false;
    lastGrade = "";
    lastTiming = "";
    feedbackTimer = 0;
    if (note.type === "hold") {
      note.isHolding = false;
    }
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

      lastGrade = grade;
      lastTiming = timing;
      feedbackTimer = 0.6;
    }
    break;
  }
}

function updateHoldNotes() {
  let safeDelta = min(deltaTime, 50) / 1000;

  for (let note of currentChart) {
    if (!note.isHolding) {
      continue;
    }

    if (gameTimeline >= note.time + note.duration) {
      note.isHolding = false;
      note.hit = true;
      console.log("HOLD COMPLETE")
      combo += 1;
      lastGrade = "PERFECT";
      lastTiming = "";
      feedbackTimer = 0.6;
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
          let segmentDuration = nodeB.relTime - nodeA.relTime;
          let segmentProgress = (relTime - nodeA.relTime) / segmentDuration;

          if (segmentProgress < 0.5) {
            holdingCorrectLane = inputManager.states[nodeA.lane];
          } else {
            holdingCorrectLane = inputManager.states[nodeB.lane];
          }
        }
        break;
      }
    }
    if (note.releaseTimer === undefined) {
      note.releaseTimer = 0;
    }

    if (holdingCorrectLane) {
      note.releaseTimer = 0;
    } else {
      note.releaseTimer += safeDelta;
    }

    if (note.releaseTimer > 0.20) {
      note.isHolding = false;
      note.missed = true;
      combo = 0;
      lastGrade = "MISS";
      lastTiming = "";
      feedbackTimer = 0.6;
      console.log("HOLD BROKEN!");
    }
  }
}

function checkMissedNote() {
  for (let note of currentChart) {
    if (note.hit || note.missed || (note.isHolding)) {
      continue;
    }

    if (gameTimeline > note.time + 0.15) {
      note.missed = true;
      lastGrade = "MISS"
      lastTiming = ""
      feedbackTimer = 0.6;
    }
  }
}