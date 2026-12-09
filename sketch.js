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
let recordMode = false;
let recordedNotes = [];
let recordSpeed = 0.75;

let menuBgImg, menuSidebarImg, menuBtnImg;
let typoRoundFont;

async function setup() {
  createCanvas(windowWidth, windowHeight);

  typoRoundFont = await loadFont("assets/fonts/Typo_Round_Regular_Demo.otf");
  textFont(typoRoundFont);

  menuBgImg = await loadImage("assets/ui/main-menu/main-menu-bg.png");
  menuSidebarImg = await loadImage("assets/ui/main-menu/sidebar.png");
  menuBtnImg = await loadImage("assets/ui/main-menu/main-menu-button.png");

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

function getMenuLayout() {
  let sidebarW = width * (558 / 1920);
  let btnW = width * (516 / 1920);
  let btnH = height * (128 / 1080);
  let gap = height * (42 / 1080);
  let btnX = (sidebarW - btnW) / 2;
  let startY = height * (275 / 1080);

  return { sidebarW, btnW, btnH, gap, btnX, startY };
}

function drawMainMenu() {
  let ui = getMenuLayout();

  image(menuBgImg, 0, 0, width, height);
  image(menuSidebarImg, 0, 0, ui.sidebarW, height);

  let btnLabels = ["play", "settings", "credits", "locked"];
  imageMode(CORNER);
  textAlign(CENTER, CENTER);
  textSize(ui.btnH * 0.34);

  for (let i = 0; i < btnLabels.length; i++) {
    let btnY = ui.startY + i * (ui.btnH + ui.gap);
    let isHovered = (mouseX >= ui.btnX && mouseX <= ui.btnX + ui.btnW && mouseY >= btnY && mouseY <= btnY + ui.btnH);
    let isLocked = (btnLabels[i] === "locked");

    let drawX = (!isLocked && isHovered) ? ui.btnX + 8 : ui.btnX;

    if (isLocked) {
      tint(160, 180, 160);
    } else if (isHovered) {
      tint(230, 255, 230);
    } else {
      noTint();
    }

    image(menuBtnImg, drawX, btnY, ui.btnW, ui.btnH);
    noTint();

    fill(isLocked ? 100 : 75, isLocked ? 120 : 145, isLocked ? 100 : 75);
    noStroke();
    text(isLocked ? "🔒" : btnLabels[i], drawX + ui.btnW / 2, btnY + ui.btnH / 2);
  }
}

function mousePressed() {
  if (gameState === "menu") {
    let ui = getMenuLayout();
    let playY = ui.startY;

    if (mouseX >= ui.btnX && mouseX <= ui.btnX + ui.btnW && mouseY >= playY && mouseY <= playY + ui.btnH) {
      gameState = "select";
    }
  }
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
      currentSong.playbackRate = recordMode ? recordSpeed : 1.0;
      currentSong.play().then(() => {
        audioStartTime = millis() / 1000;
      });
    }
  } else if (audioStartTime > 0) {
    let speed = recordMode ? recordSpeed : 1.0;
    gameTimeline = ((millis() / 1000) - audioStartTime) * speed;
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