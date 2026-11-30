const BPM = 196;
const OFFSET = 0.15

function beat(beatNumber) {
  return OFFSET + (beatNumber * (60 / BPM));
}

const tenseiRockChart = [
  { time: beat(0), laneIdx: 0, type: "tap", hit: false, missed: false },
  { time: beat(1), laneIdx: 1, type: "tap", hit: false, missed: false },
  { time: beat(2), laneIdx: 2, isMultiLane: true, multiLaneCount: 2, type: "flick", hit: false, missed: false },
  {
    time: beat(4),
    duration: beat(6) - beat(4), // Holds for exactly 2 beats!
    type: "hold",
    path: [
      { relTime: 0, lane: 0 },
      { relTime: beat(1) - beat(0), lane: 2 },
      { relTime: beat(2) - beat(0), lane: 2 }
    ],
    hit: false,
    isHolding: false,
    missed: false
  }
];

 const songList = [
  {
    title: "Tensei Rock",
    audio: new Audio("assets/songs/tensei-rock.mp3"),
    chart: tenseiRockChart
  }
 ];
