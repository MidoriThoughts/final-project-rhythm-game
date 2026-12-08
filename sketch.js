let gameState = "menu"; // menu -> select -> play
let playfield;
let inputManager;
let engine;
let gameTimeline = 0;
let selectedSongIndex = 0
let currentSong = null;
let currentSongTitle = "";
let currentChart = [];
let songStarted = false
let audioStartTime = 0;
let highScores = JSON.parse(localStorage.getItem("webIdolHighScores")) || {};
let recordMode = true;
let recordedNotes = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  playfield = new Playfield();
  inputManager = new InputManager();
  engine = new RhythmEngine();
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

  let songTitle = songList[selectedSongIndex].title;

  noStroke();
  fill(255);
  textSize(20);
  text(songList[selectedSongIndex].title, width / 8 + 20, height * 0.4 + 28);

  fill(180);
  textSize(14);
  text("Press SPACE to Play | Press ESC for Menu", width / 8 + 20, height * 0.4 + 58);

  let bestScore = highScores[songTitle] || 0;
  fill(16, 18, 16);
  textSize(14);
  text("Best Score: " + nf(bestScore, 7), width / 20, height * 0.4 - 15);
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
  } else if (audioStartTime > 0) {
    gameTimeline = (millis() / 1000) - audioStartTime;
  }

  // Poll current frame inputs
  inputManager.pollInputs();
  engine.update(currentChart, gameTimeline, inputManager.states, safeDelta);

  // Render game elements sequentially
  playfield.drawGrid();
  playfield.drawLanesFeedback(inputManager.states);
  playfield.drawNotes(currentChart, gameTimeline);
  playfield.drawVideoStage("Now Playing: " + currentSongTitle, gameTimeline, songDuration);

  if (engine.combo > 0) {
    stroke(255, 0, 51);
    strokeWeight(5);
    fill(255);
    textAlign(LEFT, CENTER);
    textSize(48);
    text(engine.combo + " COMBO", playfield.gridX + playfield.gridWidth + 120, playfield.judgeY - 500);
    noStroke();
  }

  noStroke();
  fill(255);
  textAlign(LEFT, TOP);
  textSize(20);
  text("SCORE: " + nf(engine.getFinalScore(), 7), playfield.gridX + playfield.gridWidth + 24, 24);

  fill(0, 255, 255);
  textSize(24);
  text("RANK: " + engine.getRank(), playfield.gridX + playfield.gridWidth + 24, 52);

  if (engine.feedbackTimer > 0) {
    noStroke();
    fill(0, 255, 255);
    textAlign(CENTER, CENTER);
    textSize(22);
    text(engine.lastGrade, playfield.gridX + playfield.gridWidth / 2, playfield.judgeY - 70);

    textSize(14);
    fill(255, 180, 50);
    text(engine.lastTiming, playfield.gridX + playfield.gridWidth / 2, playfield.judgeY - 45);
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

    if (recordMode) {
      console.log(recordedNotes.join("\n"));
      recordedNotes = [];
    }

    let finalScore = engine.getFinalScore();
    let previousBest = highScores[currentSongTitle] || 0;

    if (finalScore > previousBest) {
      highScores[currentSongTitle] = score;
      localStorage.setItem("webIdolHighScores", JSON.stringify(highScores));
    }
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

      currentSong.pause();
      currentSong.currentTime = 0;
      gameTimeline = -2.0;
      songStarted = false;
      audioStartTime = 0;
      
      engine.reset(currentChart);
      gameState = "play";
    } else if (key === "Escape" || key === "Backspace" || keyCode === 27) {
      gameState = "menu";
    }
  } 
  else if (gameState === "play") {
    if (key === "Escape" || key === "Backspace" || keyCode === 27) {
      currentSong.pause();
      if (recordMode && recordedNotes.length > 0) {
        console.log("--- RECORDED CHART ---\n" + recordedNotes.join("\n"));
        recordedNotes = [];
      }
      gameState = "select";
    }
  }
}