let BPM = 196;
let OFFSET = 0.15

function beat(beatNumber) {
  return OFFSET + (beatNumber * (60 / BPM));
}
// helpers, so i dont have to rewrite each notes info one million times
const tap = (b, lane) => ({ time: beat(b), laneIdx: lane, type: "tap", hit: false, missed: false });
const flick = (b, lane) => ({ time: beat(b), laneIdx: lane, isMultiLane: true, multiLaneCount: 2, type: "flick", hit: false, missed: false });
const hold = (b, durBeats, points) => ({
  time: beat(b),
  duration: durBeats * (60 / BPM),
  type: "hold",
  path: points.map(([relB, lane]) => ({ relTime: relB * (60 / BPM), lane })),
  hit: false,
  isHolding: false,
  missed: false
});

const tensaiRockChart = [
  tap(0.75, 1),
  tap(1.25, 2),
  tap(1.75, 1),
  flick(2.5, 1),
  tap(4, 2),
  tap(4.75, 1),
  tap(6, 1),
  tap(6.75, 2),
  tap(8.25, 1),
  hold(8.5, 1, [[0, 0], [1, 0]]),
  hold(9.75, 1.25, [[0, 1], [1.25, 2]]),
  tap(11, 3),
];

// file is read once, so this works
BPM = 120;
OFFSET = 0.1;
const tutorialChart = [
  tap(0.75, 1)
];

BPM = 200;
OFFSET = 0.15
const amanojakuChart = [
  tap(0.75, 1)
];

 const songList = [
  {
    title: "Amanojaku",
    audio: new Audio("assets/songs/amanojaku.mp3"),
    chart: amanojakuChart
  },
  {
    title: "Tensai Rock",
    audio: new Audio("assets/songs/tensei-rock.mp3"),
    thumbnailPath: "assets/cover_images/Tensai_Rock.webp",
    chart: tensaiRockChart
  },
  {
    title: "Tutorial",
    audio: new Audio("assets/songs/tutorial_test.mp3"),
    chart: tutorialChart
  }
 ];
