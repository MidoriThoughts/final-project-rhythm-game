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
let activeModal = null;
let musicVolume = 0.5;
let sfxVolume = 0.5;
let audioOffset = 0.0;
let draggingSlider = null;


let recordMode = false; // debug mode
let recordedNotes = [];
let recordSpeed = 1.5;

let menuBgImg, menuSidebarImg, menuBtnImg;
let playerFrameImg, scrubberDotImg;
let typoRoundFont;
let tapeNoteImg, flickNoteImg;
let settingsModalImg, creditsModalImg;
let menuArtImg;

let tapSfx;
let flickSfx;

async function setup() {
  createCanvas(windowWidth, windowHeight);

  typoRoundFont = await loadFont("assets/fonts/Typo_Round_Regular_Demo.otf");
  textFont(typoRoundFont);

  menuBgImg = await loadImage("assets/ui/main-menu/main-menu-bg.png");
  menuSidebarImg = await loadImage("assets/ui/main-menu/sidebar.png");
  menuBtnImg = await loadImage("assets/ui/main-menu/main-menu-button.png");
  playerFrameImg = await loadImage("assets/ui/main-menu/VideoPlayerFrame.png");
  scrubberDotImg = await loadImage("assets/ui/main-menu/scrubber.png");
  settingsModalImg = await loadImage("assets/ui/main-menu/settings/settings.png");
  creditsModalImg = await loadImage("assets/ui/main-menu/credits/credits.png");
  tapeNoteImg = await loadImage("assets/ui/gameplay/tap.png");
  flickNoteImg = await loadImage("assets/ui/gameplay/flick.png");
  menuArtImg = await loadImage("assets/character/hero_art.png");

  playfield = new Playfield();
  inputManager = new InputManager();
  engine = new RhythmEngine();

  tapSfx = new Audio("assets/sfx/tap.wav");
  flickSfx = new Audio("assets/sfx/flick.wav");

  for (let song of songList) {
    if (song.thumbnailPath) {
      song.thumbnail = await loadImage(song.thumbnailPath);
    }
    if (song.stageArtPath) {
      song.stageArt = await loadImage(song.stageArtPath);
    }
  }
  
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  if (playfield) {
    playfield.updateDimensions();
  }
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
  if (menuArtImg) {
    let viewX = ui.sidebarW;
    let viewY = height * 0.06;
    let viewW = width - ui.sidebarW;
    let viewH = height * 0.832;

    let scale = Math.min(viewW / menuArtImg.width, viewH / menuArtImg.height);
    let drawW = menuArtImg.width * scale;
    let drawH = menuArtImg.height * scale;

    let drawX = viewX + (viewW - drawW) / 2;
    let drawY = viewY + (viewH - drawH) / 2;

    imageMode(CORNER);
    image(menuArtImg, drawX, drawY, drawW, drawH);
  }

  drawPlayerChrome(ui.sidebarW);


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

  drawActiveModal();
}

function mousePressed() {
  if (gameState === "menu") {
    let ui = getMenuLayout();

    // If Settings or Credits modal is open, handle sliders, Reset button, or outside-click close
        if (activeModal) {
      let s = getSliderMetrics();
      // Close if clicking outside the green card OR clicking the top-right "X"
      let inCard = (mouseX >= s.cardX && mouseX <= s.cardX + s.cardW && mouseY >= s.cardY && mouseY <= s.cardY + s.cardH);
      let onCloseX = (mouseX >= s.cardX + s.cardW - 60 && mouseY <= s.cardY + 60);

      if (!inCard || onCloseX) {
        activeModal = null;
        return;
      }

      if (activeModal === "settings") {
        if (mouseX >= s.padX - 20 && mouseX <= s.padX + s.trackW + 20) {
          if (Math.abs(mouseY - s.yMusic) < 22) draggingSlider = "music";
          else if (Math.abs(mouseY - s.ySfx) < 22) draggingSlider = "sfx";
          else if (Math.abs(mouseY - s.yOffset) < 22) draggingSlider = "offset";
          updateSliderValue();
        }

        // Check Reset Settings button at the bottom of the green card
        if (mouseY >= s.cardY + s.cardH * 0.78 && mouseY <= s.cardY + s.cardH * 0.94) {
          musicVolume = 1.0;
          sfxVolume = 1.0;
          audioOffset = 0.0;
          localStorage.removeItem("webIdolTutorialDone");
          highScores = {};
          localStorage.removeItem("webIdolHighScores");
        }
      }
      return;
    }

    // Check all 3 Main Menu buttons: 0 = play, 1 = settings, 2 = credits
    for (let i = 0; i < 3; i++) {
      let btnY = ui.startY + i * (ui.btnH + ui.gap);
      if (mouseX >= ui.btnX && mouseX <= ui.btnX + ui.btnW && mouseY >= btnY && mouseY <= btnY + ui.btnH) {
        if (i === 0) handleMenuPlay();
        else if (i === 1) activeModal = "settings";
        else if (i === 2) activeModal = "credits";
      }
    }
  } else if (gameState === "select") {
    let ui = getMenuLayout();
    let listStartY = height * 0.18;

    for (let i = 0; i < songList.length; i++) {
      let btnY = listStartY + i * (ui.btnH + ui.gap);
      if (mouseX >= ui.btnX && mouseX <= ui.btnX + ui.btnW && mouseY >= btnY && mouseY <= btnY + ui.btnH) {
        if (selectedSongIndex === i) {
          startSelectedSong();
        } else {
          selectedSongIndex = i;
        }
      }
    }
    let diffs = ["EASY", "HARD"];
    let tabW = width * 0.13 + 22;
    let tabH = height * 0.062;
    let tabStartY = height * 0.72;
    let tabGap = height * 0.02;

    for (let d = 0; d < diffs.length; d++) {
      if (diffs[d] === "EASY") {
        continue;
      }

      let tabY = tabStartY + d * (tabH + tabGap);
      if (mouseX >= ui.sidebarW - 6 && mouseX <= ui.sidebarW + tabW && mouseY >= tabY && mouseY <= tabY + tabH) {
        selectedDifficulty = diffs[d];
      }
    }
  }
}

function updateSliderValue() {
  if (!draggingSlider) return;
  let s = getSliderMetrics();
  let pct = constrain((mouseX - s.padX) / s.trackW, 0, 1);

  if (draggingSlider === "music") musicVolume = pct;
  else if (draggingSlider === "sfx") sfxVolume = pct;
  else if (draggingSlider === "offset") audioOffset = Math.round(((pct * 0.40) - 0.20) * 100) / 100;
}


function mouseDragged() {
  updateSliderValue();
}

function mouseReleased() {
  draggingSlider = null;
}

let selectedDifficulty = "HARD"; // "EASY", "HARD"

function drawSongSelect() {
  let ui = getMenuLayout();
  cursor(ARROW);

  background(22, 34, 42);

  let activeSong = songList[selectedSongIndex];
  let isCleared = (highScores[activeSong.title] || 0) > 0;
  let displayImg = (isCleared && activeSong.stageArt) ? activeSong.stageArt : activeSong.thumbnail;
  if (displayImg) {    
    let viewX = ui.sidebarW;
    let viewY = height * 0.06;
    let viewW = width - ui.sidebarW;
    let viewH = height * 0.832;

    let scale = Math.min(viewW / displayImg.width, viewH / displayImg.height);
    let drawW = displayImg.width * scale;
    let drawH = displayImg.height * scale;

    let drawX = viewX + (viewW - drawW) / 2;
    let drawY = viewY + (viewH - drawH) / 2;

    image(displayImg, drawX, drawY, drawW, drawH);
  }

  noStroke();
  fill(96, 138, 72);
  rect(0, 0, ui.sidebarW, height);

  stroke(130, 210, 80);
  strokeWeight(0);
  line(ui.sidebarW, 0, ui.sidebarW, height);

  let borderW = 18;
  fill(130, 210, 80); // Bright lime green outer strip
  rect(ui.sidebarW - borderW, 0, borderW, height);

  drawPlayerChrome(ui.sidebarW);

  noStroke();
  fill(255);
  textAlign(CENTER, CENTER);
  textSize(ui.btnH * 0.34);
  text("select a track", ui.sidebarW / 2, height * 0.08);

  fill(220, 245, 200);
  textSize(14);
  text("ESC: Menu  |  SPACE: Play", ui.sidebarW / 2, height * 0.13);

  let listStartY = height * 0.18;
  imageMode(CORNER);

  for (let i = 0; i < songList.length; i++) {
    let btnY = listStartY + i * (ui.btnH + ui.gap);
    let isSelected = (i === selectedSongIndex);
    let isHovered = (mouseX >= ui.btnX && mouseX <= ui.btnX + ui.btnW && mouseY >= btnY && mouseY <= btnY + ui.btnH);

    if (isHovered) {
      cursor(HAND);
    }

    let drawX = isHovered ? ui.btnX + 5 : ui.btnX;

    if (isHovered) {
      tint(235, 255, 235);
    } else if (isSelected) {
      tint(255, 255, 235);
    } else {
      tint(185, 205, 185);
    }

    image(menuBtnImg, drawX, btnY, ui.btnW, ui.btnH);
    noTint();

    let songTitle = songList[i].title;
    let bestScore = highScores[songTitle] || 0;

    fill(75, 145, 75);
    noStroke();
    textSize(ui.btnH * 0.30);
    text(songTitle, drawX + ui.btnW / 2, btnY + ui.btnH * 0.38);

    fill(95, 135, 95);
    textSize(ui.btnH * 0.18);
    text("BEST: " + nf(bestScore, 7), drawX + ui.btnW / 2, btnY + ui.btnH * 0.72);
  }

  let diffs = ["EASY", "HARD"];
  let diffColors = [
    color(90, 210, 120),  // Easy = Green
    color(245, 75, 110)   // Hard = Pink/Red
  ];

  let tabW = width * 0.13;
  let tabH = height * 0.062;
  let tabStartY = height * 0.72; // Positioned near the bottom above the scrubber bar
  let tabGap = height * 0.02;

  for (let d = 0; d < diffs.length; d++) {
    let tabY = tabStartY + d * (tabH + tabGap);
    let isLocked = (diffs[d] === "EASY");
    let isActive = (selectedDifficulty === diffs[d]);
    let tabX = ui.sidebarW; // Starts flush at the green sidebar edge
    let activeW = isActive ? tabW + 22 : tabW;
    let isTabHovered = (mouseX >= tabX && mouseX <= tabX + activeW && mouseY >= tabY && mouseY <= tabY + tabH);

    if (isTabHovered && !isLocked) {
      cursor(HAND);
    }

    stroke(255);
    strokeWeight(isActive ? 3 : 1.5);
    fill(isLocked ? color(130, 140, 135) : diffColors[d]);
    rect(tabX, tabY, activeW, tabH, 0, 12, 12, 0);

    noStroke();
    fill(255);
    textAlign(CENTER, CENTER);
    textSize(tabH * 0.38);
    text(diffs[d], tabX + activeW / 2, tabY + tabH / 2);
  }
}


function runGameplay() {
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
    gameTimeline = ((millis() / 1000) - audioStartTime) + audioOffset;
  }

  inputManager.pollInputs();
  engine.update(currentChart, gameTimeline, inputManager.states, safeDelta);

  playfield.drawGrid();
  playfield.drawLanesFeedback(inputManager.states);
  playfield.drawNotes(currentChart, gameTimeline);


  let activeArt = songList[selectedSongIndex].stageArt;
  if (activeArt) {
    let viewX = playfield.gridX + playfield.gridWidth;
    let viewY = height * 0.06;
    let viewW = width - viewX;
    let viewH = height * 0.832;
    
    let scale = Math.min(viewW / activeArt.width, viewH / activeArt.height);
    let drawW = activeArt.width * scale;
    let drawH = activeArt.height * scale;

    let drawX = viewX + (viewW - drawW) / 2;
    let drawY = viewY + (viewH - drawH) / 2;

    imageMode(CORNER);
    image(activeArt, drawX, drawY, drawW, drawH);
  }

  drawPlayerChrome(playfield.gridX + playfield.gridWidth, gameTimeline, songDuration);

  if (engine.combo > 0) {
    stroke(255, 0, 51);
    strokeWeight(5);
    fill(255);
    textAlign(LEFT, CENTER);
    textSize(48);
    text(engine.combo + " COMBO", playfield.gridX + playfield.gridWidth + 50, playfield.judgeY - 565);
    noStroke();
  }

  noStroke();
  fill(255);
  textAlign(LEFT, TOP);
  textSize(20);
  text("SCORE: " + nf(engine.getFinalScore(), 7), playfield.gridX + playfield.gridWidth + 24, 12);

  fill(0, 255, 255);
  textSize(24);
  text("RANK: " + engine.getRank(), playfield.gridX + playfield.gridWidth + 24, 40);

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

  fill(150);
  textAlign(LEFT, TOP);
  textSize(12);
  text("Press ESC to Return to Song Select", 16, 16);

  if (recordMode) {
    let activeSong = songList[selectedSongIndex];
    let currBeat = ((gameTimeline - (activeSong.offset || 0.15)) / (60 / (activeSong.bpm || 196))).toFixed(2);
    fill(255, 220, 80);
    textSize(20);
    text("BEAT: " + currBeat, 16, 40);
  }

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
      highScores[currentSongTitle] = finalScore;
      localStorage.setItem("webIdolHighScores", JSON.stringify(highScores));
    }
  }
}

function keyPressed() {
  if (gameState === "menu" && (key === "Enter" || key === " ")) {
    handleMenuPlay();
  } 
  else if (gameState === "select") {
    if (key === " " || key === "Enter") {
      startSelectedSong();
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

function drawPlayerChrome(startX, timeline = 0, songDuration = 1) {
  let pw = width - startX;

  if (playerFrameImg) {
    image(playerFrameImg, startX, 0, pw, height);
  }

  let barH = Math.max(6, height * 0.012);
  let barY = height * 0.892;
  let progress = constrain(timeline / songDuration, 0, 1);
  let fillW = pw * progress;

  noStroke();
  fill(230, 40, 60);
  rect(startX, barY, fillW, barH);

  if (scrubberDotImg) {
    let dotSize = barH * 3.4;
    imageMode(CENTER);
    image(scrubberDotImg, startX + fillW, barY + barH / 2, dotSize, dotSize);
    imageMode(CORNER);
  }
}

function startSelectedSong() {
  let chosen = songList[selectedSongIndex];
  currentSongTitle = chosen.title;
  currentSong = chosen.audio;
  currentSong.volume = musicVolume;
  currentChart = chosen.chart;

  currentSong.pause();
  currentSong.currentTime = 0;
  gameTimeline = -2.0
  songStarted = false;
  audioStartTime = 0;
  

  engine.reset(currentChart);
  gameState = "play";
}

function handleMenuPlay() {
  let hasPlayed = localStorage.getItem("webIdolTutorialDone");

  if (!hasPlayed) {
    localStorage.setItem("webIdolTutorialDone", "true");

    let tutIndex = songList.findIndex((s) => s.title.toLowerCase().includes("tutorial"));
    if (tutIndex !== -1) {
      selectedSongIndex = tutIndex;
      startSelectedSong();
      return;
    }
  }

  gameState = "select";
}

function getSliderMetrics() {
  return {
    cardX: width * 0.318,
    cardY: height * 0.278,
    cardW: width * 0.365,
    cardH: height * 0.535,
    padX: width * 0.369,
    trackW: width * 0.262,
    yMusic: height * 0.366,
    ySfx: height * 0.457,
    yOffset: height * 0.55
  };
}

function drawActiveModal() {
  if (!activeModal) return;

  if (activeModal === "credits") {
    if (creditsModalImg) image(creditsModalImg, 0, 0, width, height);
    return;
  }

  if (activeModal === "settings") {
    noTint();
    if (settingsModalImg) image(settingsModalImg, 0, 0, width, height);

    let s = getSliderMetrics();
    const drawKnob = (pct, rowY) => {
      let knobX = s.padX + s.trackW * pct;
      if (scrubberDotImg) {
        imageMode(CENTER);
        image(scrubberDotImg, knobX, rowY, 28, 28);
        imageMode(CORNER);
      }
    };

    drawKnob(musicVolume, s.yMusic);
    drawKnob(sfxVolume, s.ySfx);
    drawKnob((audioOffset + 0.20) / 0.40, s.yOffset);
  }
}
