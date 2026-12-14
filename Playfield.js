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
