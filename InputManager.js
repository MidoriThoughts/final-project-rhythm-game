class InputManager {
  constructor() {
    this.states = [false, false, false, false];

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

          if (gameState === "play" && engine) {
            engine.handleLaneHit(lane, currentChart, gameTimeline, this.states);
          }
        }
      }
    });

    window.addEventListener("keyup", (e) => {
      if (e.code in this.laneMap) {
        this.states[this.laneMap[e.code]] = false;
      }
    });

    window.addEventListener("blur", () => {
      this.states = [false, false, false, false];
    });
  }

  pollInputs() {}
}
