class Playfield {
  constructor() {
    this.updateDimensions();
  }

  updateDimensions() {
    this.gridWidth = min(width * 0.32, 340);
    this.laneWidth = this.gridWidth / 4;
    this.gridX = width * 0.06;
    this.judgeY = height * 0.83;
    this.noteHeight = height * 0.032;
    this.scrollSpeed = height * 0.45;

    this.playerX = this.gridX + this.gridWidth + 40;
    this.playerY = 0;
    this.playerW = width - this.playerX;
    this.playerH = height;

  }

  drawVideoStage(songTitle, timeline, duration) {
    noStroke();
    fill(30, 35, 45);
    rect(this.playerX, this.playerY, this.playerW, this.playerH);

    if (playerFrameImg) {
      image(playerFrameImg, this.playerX, this.playerY, this.playerW, this.playerH);
    }

    let barX = this.playerX;
    let barW = this.playerW;
    let barH = Math.max(6, height * 0.02);
    let barY = height * 0.87; // Tweak 0.91 slightly if needed to sit right on top of the bottom bar

    noStroke();
    fill(195);
    rect(barX, barY, barW, barH);

    let progress = constrain(timeline / duration, 0, 1);
    let fillW = barW * progress;
    fill(230, 40, 60);
    rect(barX, barY, fillW, barH);

    if (scrubberDotImg) {
      let dotSize = barH * 3.4;
      imageMode(CENTER);
      image(scrubberDotImg, barX + fillW, barY + barH / 2, dotSize, dotSize);
      imageMode(CORNER);
    }
  }

  formatTime(seconds) {
    let mins = floor(max(0, seconds) / 60);
    let secs = floor(max(0, seconds) % 60);
    return mins + ":" + nf(secs, 2);
  }

  drawGrid() {
    //Left olive-green margin
    noStroke();
    fill(33, 66, 31);
    rect(0, 0, this.gridX, height);

    // Main dark forest-green lanes
    fill(12, 40, 10);
    rect(this.gridX, 0, this.gridWidth, height);

    // Subtle inner lane dividers (lanes 1, 2, 3)
    stroke(55, 66, 53);
    strokeWeight(2);
    for (let i = 1; i < 4; i++) {
      let x = this.gridX + i * this.laneWidth;
      line(x, 0, x, height);
    }

    // Bright white outer edges
    stroke(217);
    strokeWeight(3);
    line(this.gridX, 0, this.gridX, height);
    line(this.gridX + this.gridWidth, 0, this.gridX + this.gridWidth, height);

    // Cyan Judgment Line
    noStroke();
    fill(47, 170, 219);
    rect(this.gridX, this.judgeY - 5, this.gridWidth, 10);

    // 6. D, F, J, K Key Labels 
    let keys = ["D", "F", "J", "K"];
    fill(200, 240, 200, 210);
    textAlign(CENTER, CENTER);
    textSize(24);
    for (let i = 0; i < 4; i++) {
      let centerX = this.gridX + (i + 0.5) * this.laneWidth;
      text(keys[i], centerX, this.judgeY + 36);
    }
  }

  drawLanesFeedback(inputStates) {
    noStroke();
    for (let i = 0; i < 4; i++) {
      if (inputStates.at(i)) {
        fill(0, 255, 255, 40);
        rect(this.gridX + i * this.laneWidth, 0, this.laneWidth, this.judgeY);
        fill(0, 255, 255);
        rect(this.gridX + i * this.laneWidth, this.judgeY - this.noteHeight / 2, this.laneWidth, this.noteHeight);
      }
    }
  }

  drawNotes(chart, timeline) {
    for (let i = 0; i < chart.length; i++) {
      let note = chart.at(i);

      if (note.hit) {
        continue;
      }

      let timeDelta = note.time - timeline;
      let y = this.judgeY - (timeDelta * this.scrollSpeed);

      if (note.hit == true && note.type !== "hold")
        continue;

      if (note.type === "tap") {
        let x = this.gridX + (note.laneIdx * this.laneWidth) + 6;
        let w = this.laneWidth - 12;
        if (tapeNoteImg) {
          image(tapeNoteImg, x, y - this.noteHeight / 2, w, this.noteHeight);
        } else {
          fill(110, 235, 105);
          rect(x, y - this.noteHeight / 2, w, this.noteHeight, 6);
        }
      } else if (note.type === "flick") {
        let x = this.gridX + (note.laneIdx * this.laneWidth) + 6;
        let w = (this.laneWidth * 2) - 12;
        if (flickNoteImg) {
          let flickH = this.noteHeight * 1.9;
          image(flickNoteImg, x, y - flickH + (this.noteHeight / 2), w, flickH);
        }
      } else if (note.type === "hold") {
        let totalSteps = 50;
        let leftEdgePoints = Array.of();
        let rightEdgePoints = Array.of();
        let startRelTime = (note.isHolding || note.missed) ? constrain(timeline - note.time, 0, note.duration) : 0;
        let activeDuration = note.duration - startRelTime;

        if (activeDuration <= 0) {
          continue;
        }

        for (let step = 0; step <= totalSteps; step++) {
          let t = step / totalSteps;
          let currentRelTime = startRelTime + (t * activeDuration);
          let currentAbsTime = note.time + currentRelTime;
          let currentLane = note.path.at(0).lane;

          for (let p = 0; p < note.path.length - 1; p++) {
            let nodeA = note.path.at(p);
            let nodeB = note.path.at(p + 1);

            if (currentRelTime >= nodeA.relTime && currentRelTime <= nodeB.relTime) {
              let segmentDuration = nodeB.relTime - nodeA.relTime;
              let segmentProgress = segmentDuration > 0 ? (currentRelTime - nodeA.relTime) / segmentDuration : 0;
              let smoothProgress = (1 - cos(segmentProgress * PI)) / 2;
              currentLane = lerp(nodeA.lane, nodeB.lane, smoothProgress);
              break;
            }
          }

          let yPos = this.judgeY - ((currentAbsTime - timeline) * this.scrollSpeed);
          let xLeft = this.gridX + (currentLane * this.laneWidth) + 5;
          let xRight = xLeft + this.laneWidth - 10;

          leftEdgePoints.push({ x: xLeft, y: yPos });
          rightEdgePoints.push({ x: xRight, y: yPos });
        }

        noStroke();
        if (note.isHolding) {
          fill(100, 255, 190, 180);
        } else if (note.missed) {
          fill(120, 120, 120, 100);
        } else {
          fill(0, 255, 150, 100);
        }

        beginShape(QUAD_STRIP);
        for (let step = 0; step <= totalSteps; step++) {
          vertex(leftEdgePoints.at(step).x, leftEdgePoints.at(step).y);
          vertex(rightEdgePoints.at(step).x, rightEdgePoints.at(step).y);
        }
        endShape();

        stroke(0, 255, 150);
        strokeWeight(3);
        noFill();

        beginShape();
        for (let step = 0; step <= totalSteps; step++) {
          vertex(leftEdgePoints.at(step).x, leftEdgePoints.at(step).y);
        }
        endShape();

        beginShape();
        for (let step = 0; step <= totalSteps; step++) {
          vertex(rightEdgePoints.at(step).x, rightEdgePoints.at(step).y);
        }
        endShape();

        noStroke();
        if (!note.isHolding && !note.missed) {
          let startY = this.judgeY - ((note.time - timeline) * this.scrollSpeed);
          if (startY > -50 && startY < height + 50) {
            fill(0, 255, 150);
            let startLane = note.path.at(0).lane;
            rect(this.gridX + (startLane * this.laneWidth) + 5, startY - this.noteHeight / 2, this.laneWidth - 10, this.noteHeight, 5);
          }
        }

        let endAbsTime = note.time + note.duration;
        let endY = this.judgeY - ((endAbsTime - timeline) * this.scrollSpeed);
        if (endY > -50 && endY < height + 50) {
          fill(0, 255, 180);
          let endLane = note.path.at(note.path.length - 1).lane;
          rect(this.gridX + (endLane * this.laneWidth) + 5, endY - this.noteHeight / 2, this.laneWidth - 10, this.noteHeight, 5);
        }
      } else {
          fill (185, 95, 245);
          rect(x, y - this.noteHeight / 2, w, this.noteHeight, 6);
        }
    }
  }
}
