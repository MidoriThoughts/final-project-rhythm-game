class InputManager {
  constructor() {
    this.states = [false, false, false, false];
    this.activeRecHolds = {};

    this.laneMap = {
      "KeyD": 0,
      "KeyF": 1,
      "KeyJ": 2,
      "KeyK":3
    };

    window.addEventListener("keydown", (e) => {
      if (e.code in this.laneMap) {
        let lane = this.laneMap[e.code];

        if (!this.states[lane]) {
          this.states[lane] = true;

          if (gameState === "play") {
            if (recordMode) {
              let rawBeat = (gameTimeline - OFFSET) / (60 / BPM);
              let snappedBeat = Math.round(rawBeat * 4) / 4;
              this.activeRecHolds[lane] = snappedBeat;
            } else if (engine) {
            engine.handleLaneHit(lane, currentChart, gameTimeline, this.states);
            }
          }
        }
      }
    });

    window.addEventListener("keyup", (e) => {
      if (e.code in this.laneMap) {
        let lane = this.laneMap[e.code];
        this.states[this.laneMap[e.code]] = false;

        if (recordMode && this.activeRecHolds[lane] !== undefined) {
          let startBeat = this.activeRecHolds[lane];
          delete this.activeRecHolds[lane];

          let rawEnd = (gameTimeline - OFFSET) / (60 / BPM);
          let endBeat = Math.round(rawEnd * 4) / 4;
          let dur = endBeat - startBeat;

          let line = (dur >= 0.5)
            ? `hold(${startBeat}, ${dur}, Array.of([0, ${lane}], [${dur}, ${lane}])),`
            : `tap(${startBeat}, ${lane}),`;

          recordedNotes.push(line);
        }
      }
    });

    window.addEventListener("blur", () => {
      this.states = [false, false, false, false];
    });
  }

  pollInputs() {}
}
