class RhythmEngine {
  constructor() {
    this.score = 0;
    this.combo = 0;
    this.baseNoteValue = 0;
    this.counts = { perfect: 0, great: 0, good: 0, miss: 0};
    this.lastGrade = "";
    this.lastTiming = "";
    this.feedbackTimer = 0;
  }

  reset(chart) {
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.baseNoteValue = chart.length > 0 ? 1000000 / chart.length : 0;
    this.counts = { perfect: 0, great: 0, good: 0, miss: 0};
    this.lastGrade = "";
    this.lastTiming = "";
    this.feedbackTimer = 0;

    for (let note of chart) {
      note.hit = false;
      note.missed = false;
      if (note.type === "hold") {
        note.isHolding = false;
        note.releaseTimer = 0;
      }
    }
  }

  // Runs every frame during gameplay
  update(chart, timeline, inputStates, safeDelta) {
    this.updateHoldNotes(chart, timeline, inputStates, safeDelta);
    this.checkMissedNotes(chart, timeline);

    if (this.feedbackTimer > 0) {
      this.feedbackTimer -= safeDelta;
    }
  }

  handleLaneHit(lane, chart, timeline, inputStates) {
    for (let note of chart) {
      if (note.hit || note.missed) {
        continue;
      }

      let isCorrectLane = false;
      if (note.type === "tap" && note.laneIdx === lane) {
        isCorrectLane = true;
      } else if (note.type === "hold" && note.path.at(0).lane === lane) {
        isCorrectLane = true;
      } else if (note.type === "flick" && (lane === note.laneIdx || lane === note.laneIdx + 1)) {
        isCorrectLane = true;
      }

      if (!isCorrectLane) {
        continue;
      }

      let diff = timeline - note.time;
      let absDiff = Math.abs(diff);

      if (absDiff <= 0.15) {
        if (note.type === "flick") {
          let leftKeyDown = inputStates[note.laneIdx];
          let rightKeyDown = inputStates[note.laneIdx + 1];
          if (!leftKeyDown || !rightKeyDown) {
            break;
          }
        }

        let grade = "";
        if (absDiff <= 0.045) {
          grade = "PERFECT";
          this.score += this.baseNoteValue * 1.0;
          this.counts.perfect += 1;
        } else if (absDiff <= 0.1) {
          grade = "GREAT";
          this.score += this.baseNoteValue * .7;
          this.counts.great += 1;
        } else {
          this.score += this.baseNoteValue * 0.4;
          this.counts.good += 1;
        }

        let timing = "";
        if (grade !== "PERFECT") {
          timing = diff < 0 ? "EARLY" : "LATE";
        }

        if (note.type === "tap" || note.type === "flick") {
          note.hit = true;
          this.combo += 1;
        } else if (note.type === "hold") {
          note.isHolding = true;
        }

        if (note.type === "flick") {
          playHitSound(flickSfx, sfxVolume);
        } else {
          playHitSound (tapSfx, sfxVolume);
        }

        this.lastGrade = grade;
        this.lastTiming = timing;
        this.feedbackTimer = 0.6;
      }
      break;
    }
  }

  updateHoldNotes(chart, timeline, inputStates, safeDelta) {
    for (let note of chart) {
      if (!note.isHolding) {
        continue;
      }

      if (timeline >= note.time + note.duration) {
        note.isHolding = false;
        note.hit = true;
        this.combo += 1;
        if (this.combo > this.maxCombo) {
            this.maxCombo = this.combo;
        }
        this.score += this.baseNoteValue * 1.0
        this.counts.perfect += 1;
        this.lastGrade = "PERFECT";
        this.lastTiming = "";
        this.feedbackTimer = 0.6;
        continue;
      }

      let relTime = timeline - note.time;
      let holdingCorrectLane = false;

      for (let p = 0; p < note.path.length - 1; p++) {
        let nodeA = note.path.at(p);
        let nodeB = note.path.at(p + 1);

        if (relTime >= nodeA.relTime && relTime <= nodeB.relTime) {
          if (nodeA.lane === nodeB.lane) {
            holdingCorrectLane = inputStates[nodeA.lane];
          } else {
            let segmentDuration = nodeB.relTime - nodeA.relTime;
            let segmentProgress = (relTime - nodeA.relTime) / segmentDuration;
            holdingCorrectLane = segmentProgress < 0.5 ? inputStates[nodeA.lane] : inputStates[nodeB.lane];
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

        if (timeline >= note.time + note.duration - 0.15) {
          playHitSound(tapSfx, 0.5);
          note.hit = true;
          this.combo += 1;
          if (this.combo > this.maxCombo) this.maxCombo = this.combo;
          this.score += this.baseNoteValue * 1.0;
          this.counts.perfect += 1;
          this.lastGrade = "PERFECT";
        } else {
          note.missed = true;
          this.combo = 0;
          this.counts.miss += 1;
          this.lastGrade = "MISS";
        }

        this.lastTiming = "";
        this.feedbackTimer = 0.6;
      }
    }
  }

  checkMissedNotes(chart, timeline) {
    for (let note of chart) {
      if (note.hit || note.missed || note.isHolding) {
        continue;
      }

      if (timeline > note.time + 0.15) {
        note.missed = true;
        this.combo = 0;
        this.lastGrade = "MISS";
        this.lastTiming = "";
        this.feedbackTimer = 0.6;
      }
    }
  }

  getFinalScore() {
    return Math.round(this.score);
  }

  getRank() {
    let finalScore = this.getFinalScore();
    if (finalScore >= 950000) return "S";
    if (finalScore >= 850000) return "A";
    if (finalScore >= 750000) return "B";
    if (finalScore >= 600000) return "C";
    return "D";
  }
}

function playHitSound(soundObj, volume = 0.6) {
  if (!soundObj) return;
  let clone = soundObj.cloneNode();
  clone.volume = volume;
  clone.play().catch((err) => console.log("SFX error:", err));
}
