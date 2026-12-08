const BPM = 196;
const OFFSET = 0.15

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

const tenseiRockChart = [
  tap(0, 0),
  tap(1, 1),
  tap(2, 3),
  tap(2.25, 2),
  tap(4, 0),
  flick(4.25, 1),
  tap(9.75, 0),
  tap(11.25, 0),
  hold(12.25, 3, [[0, 0], [1, 1], [2, 2], [3, 3]]),
  tap(16, 2),
  tap(17.5, 3),
  tap(19.25, 3),
];

 const songList = [
  {
    title: "Tensei Rock",
    audio: new Audio("assets/songs/tensei-rock.mp3"),
    chart: tenseiRockChart
  }
 ];
