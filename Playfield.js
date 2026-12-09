class Playfield {
  constructor() {
    this.updateDimensions();
  }

  updateDimensions() {
    // Left-aligned 4-key highway
    this.gridWidth = min(width * 0.32, 340);
    this.laneWidth = this.gridWidth / 4;
    this.gridX = width * 0.06;
    this.judgeY = height * 0.83;
    this.noteHeight = height * 0.032;
    this.scrollSpeed = height * 0.45;

    // Right-side Retro Video Player Window
    this.playerX = this.gridX + this.gridWidth + (width * 0.04);
    this.playerY = height * 0.08;
    this.playerW = width - this.playerX - (width * 0.06);
    this.playerH = height * 0.84;
  }

  drawVideoStage(songTitle, timeline, songDuration) {
    stroke(120);
    strokeWeight(2);
    fill(30);
    rect(this.playerX, this.playerY, this.playerW, this.playerH, 4);

    let headerH = 36;
    fill(50);
    rect(this.playerX, this.playerY, this.playerW, headerH, 4, 4, 0, 0);

    noStroke();
    fill(255);
    textAlign(LEFT, CENTER);
    textSize(14);
    text(songTitle, this.playerX + 12, this.playerY + headerH / 2);

    fill(200, 60, 60);
    rect(this.playerX + this.playerW - 28, this.playerY + 8, 20, 20, 2);

    let scrubH = 32;
    let stageY = this.playerY + headerH;
    let stageH = this.playerH - headerH - scrubH;
    fill(18);
    rect(this.playerX + 2, stageY, this.playerW - 4, stageH);

    fill(100);
    textAlign(CENTER, CENTER);
    textSize(16);
    text("[ Mascot + MV Background Stage ]", this.playerX + this.playerW / 2, stageY + stageH / 2);

    let scrubY = this.playerY + this.playerH - scrubH;
    fill(40);
    rect(this.playerX, scrubY, this.playerW, scrubH, 0, 0, 4, 4);

    let barX = this.playerX + 16;
    let barW = this.playerW - 80;
    let barY = scrubY + scrubH / 2;
    stroke(90);
    strokeWeight(4);
    line(barX, barY, barX + barW, barY);

    let progress = constrain(timeline / songDuration, 0, 1);
    stroke(255, 50, 80);
    line(barX, barY, barX + (barW * progress), barY);

    noStroke();
    fill(255, 50, 80);
    circle(barX + (barW * progress), barY, 12);

    fill(200);
    textAlign(RIGHT, CENTER);
    textSize(12);
    text(this.formatTime(timeline), this.playerX + this.playerW - 12, barY);
  }

  formatTime(seconds) {
    let mins = floor(max(0, seconds) / 60);
    let secs = floor(max(0, seconds) % 60);
    return mins + ":" + nf(secs, 2);
  }

  drawGrid() {
    noStroke();
    fill(15, 15, 20, 220);
    rect(this.gridX, 0, this.gridWidth, height);

    stroke(60);
    strokeWeight(2);
    for (let i = 0; i <= 4; i++) {
      let x = this.gridX + i * this.laneWidth;
      line(x, 0, x, height);
    }

    stroke(0, 255, 255);
    strokeWeight(4);
    line(this.gridX, this.judgeY, this.gridX + this.gridWidth, this.judgeY);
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
        if (y > -50 && y < height + 50) {
          noStroke();
          fill(255);
          let x = this.gridX + note.laneIdx * this.laneWidth + 5;
          rect(x, y - this.noteHeight / 2, this.laneWidth - 10, this.noteHeight, 5);
        }
      } 
      else if (note.type === "flick") {
        if (y > -50 && y < height + 50) {
          noStroke();
          fill(255, 50, 150);
          let startX = this.gridX + note.laneIdx * this.laneWidth + 5;
          let flickWidth = (this.laneWidth * note.multiLaneCount) - 10;
          rect(startX, y - this.noteHeight / 2, flickWidth, this.noteHeight, 5);
          fill(255);
          textAlign(CENTER, CENTER);
          textSize(max(10, height * 0.018));
          text("▲ DUAL FLICK ▲", startX + (flickWidth / 2), y);
        }
      } 
            else if (note.type === "hold") {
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
      }
    }
  }
}
