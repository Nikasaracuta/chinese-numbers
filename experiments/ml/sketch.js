let video;
let handpose;
let hands = [];

let classifier;

let prediction = "---";

function setup() {
  createCanvas(640, 480).parent("canvasContainer");

  video = createCapture(VIDEO);
  video.size(640, 480);
  video.hide();

  // Load handpose
  handpose = ml5.handpose(video, () => {
    select("#status").html("Handpose ready");
  });

  handpose.on("predict", results => {
    hands = results;
  });

  // Create classifier
  classifier = ml5.neuralNetwork({
    task: "classification",
    debug: true
  });

  // Hook up save button
  const saveBtn = document.getElementById("saveBtn");
  if (saveBtn) {
    saveBtn.onclick = () => {
      classifier.save();
    };
  }

  createGestureButtons();
}

function draw() {
  image(video, 0, 0);

  if (hands.length > 0) {
    drawKeypoints();
  }

  fill(0);
  textSize(24);
  text(`Prediction: ${prediction}`, 10, height - 10);
}

function drawKeypoints() {
  const pts = hands[0].landmarks;
  fill(255, 0, 0);
  noStroke();
  pts.forEach(pt => ellipse(pt[0], pt[1], 10, 10));
}

function getInputs() {
  if (hands.length === 0) return null;
  return hands[0].landmarks.flat();
}

function addSample(label) {
  const inputs = getInputs();
  if (!inputs) return alert("No hand detected");

  classifier.addData(inputs, { label });
  console.log("Added sample for", label);
}

function train() {
  classifier.normalizeData();
  classifier.train({ epochs: 50 }, () => { }, () => {
    console.log("Training complete");
  });
}

function startPredicting() {
  classifyLoop();
}

function classifyLoop() {
  const inputs = getInputs();
  if (!inputs) return setTimeout(classifyLoop, 200);

  classifier.classify(inputs, (err, results) => {
    if (results && results[0]) {
      prediction = results[0].label;
    }
    classifyLoop();
  });
}

function createGestureButtons() {
  const container = select("#buttons");

  for (let i = 1; i <= 10; i++) {
    let btn = createButton("Add gesture " + i);
    btn.parent(container);
    btn.mousePressed(() => addSample(i.toString()));
  }
}
