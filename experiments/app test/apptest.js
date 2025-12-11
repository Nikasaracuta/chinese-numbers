// Copied from app.js with identical logic but referenced by apptest.html

let video;
let handpose;
let hands = [];
let classifier;
let currentNumber = 1;
const MAX_NUMBER = 10;
let isPredicting = false;
let mode = "tutorial";
let practiceCount = 0;
const PRACTICE_TOTAL = 5;
let practiceTarget = null;
let tutorialAdvanceLocked = false;
let practiceAdvanceLocked = false;

const chineseNumbers = {
    1: { char: "一", pinyin: "yī" },
    2: { char: "二", pinyin: "èr" },
    3: { char: "三", pinyin: "sān" },
    4: { char: "四", pinyin: "sì" },
    5: { char: "五", pinyin: "wǔ" },
    6: { char: "六", pinyin: "liù" },
    7: { char: "七", pinyin: "qī" },
    8: { char: "八", pinyin: "bā" },
    9: { char: "九", pinyin: "jiǔ" },
    10: { char: "十", pinyin: "shí" }
};

function updateChineseDisplay(num) {
    const data = chineseNumbers[num];
    if (!data) return;
    const charEl = document.getElementById("tutorial-char");
    const pinEl = document.getElementById("tutorial-pinyin");
    if (charEl) charEl.textContent = data.char;
    if (pinEl) pinEl.textContent = data.pinyin;
}

function setup() {
    const canvas = createCanvas(640, 480);
    canvas.parent("canvasContainer");
    video = createCapture(VIDEO);
    video.size(640, 480);
    video.hide();
    renderTutorialTrack();
    updateTutorialTrack();
    updateChineseDisplay(1);
    initModels();
}

function draw() {
    background(0);
    if (video) image(video, 0, 0, width, height);
    if (hands.length > 0) drawKeypoints();
}

function initModels() {
    const status = document.getElementById("status");
    if (status) status.textContent = "Loading gesture model…";
    classifier = ml5.neuralNetwork({ task: "classification" });
    classifier.load("experiments/model/model.json", () => {
        if (status) status.textContent = "Model loaded. Loading handpose…";
        handpose = ml5.handpose(video, () => {
            if (status) status.textContent = "All models ready!";
            handpose.on("predict", result => { hands = result; });
            isPredicting = true;
            classifyLoop();
        });
    });
}

function getInputs() {
    if (!hands.length) return null;
    const pts = hands[0].landmarks;
    if (!pts || pts.length !== 21) return null;
    return pts.flat();
}

function classifyLoop() {
    if (!isPredicting) return;
    const inputs = getInputs();
    if (!inputs) { setTimeout(classifyLoop, 80); return; }
    classifier.classify(inputs, (err, results) => {
        if (results && results[0]) {
            const label = results[0].label;
            const conf = results[0].confidence;
            updateUiPrediction(label, conf);
            handlePrediction(label);
        }
        setTimeout(classifyLoop, 80);
    });
}

function handlePrediction(predictedLabel) {
    if (mode === "tutorial") checkTutorial(predictedLabel);
    if (mode === "practice") checkPractice(predictedLabel);
}

function checkTutorial(predictedLabel) {
    const expected = currentNumber.toString();
    const feedback = document.getElementById("feedback");
    if (tutorialAdvanceLocked) return;
    if (predictedLabel === expected) {
        if (feedback) { feedback.textContent = "✅ Correct!"; feedback.style.color = "#81c784"; }
        tutorialAdvanceLocked = true;
        setTimeout(() => {
            currentNumber++;
            if (currentNumber > MAX_NUMBER) { finishTutorial(); tutorialAdvanceLocked = false; return; }
            const numEl = document.getElementById("currentNumber");
            const imgEl = document.getElementById("gestureImage");
            if (numEl) numEl.textContent = currentNumber;
            if (imgEl) imgEl.src = `assets/images/${currentNumber}.png`;
            updateChineseDisplay(currentNumber);
            if (feedback) feedback.textContent = "";
            updateTutorialTrack();
            setTimeout(() => { tutorialAdvanceLocked = false; }, 150);
        }, 600);
    } else {
        if (feedback) { feedback.textContent = `Detected ${predictedLabel}, expecting ${expected}`; feedback.style.color = "#ef5350"; }
    }
}

function finishTutorial() {
    mode = "complete";
    const feedback = document.getElementById("feedback");
    if (feedback) { feedback.textContent = "🎉 Tutorial Completed!"; feedback.style.color = "#ffeb3b"; }
    const startBtn = document.getElementById("startPractice");
    if (startBtn) startBtn.style.display = "block";
    updateTutorialTrack(true);
}

function startPractice() {
    mode = "practice";
    practiceCount = 0;
    practiceAdvanceLocked = false;
    const imgEl = document.getElementById("gestureImage");
    if (imgEl) imgEl.style.display = "none";
    const track = document.getElementById("tutorialTrack");
    if (track) track.style.display = "none";
    nextPracticeQuestion();
}

function nextPracticeQuestion() {
    practiceTarget = Math.floor(Math.random() * 10) + 1;
    practiceCount++;
    const numEl = document.getElementById("currentNumber");
    if (numEl) numEl.textContent = `${practiceTarget} (Practice ${practiceCount}/${PRACTICE_TOTAL})`;
    const feedback = document.getElementById("feedback");
    if (feedback) feedback.textContent = "";
    updateChineseDisplay(practiceTarget);
}

function checkPractice(predictedLabel) {
    const feedback = document.getElementById("feedback");
    if (practiceAdvanceLocked) return;
    if (predictedLabel === practiceTarget.toString()) {
        if (feedback) { feedback.textContent = "✅ Correct!"; feedback.style.color = "#81c784"; }
        practiceAdvanceLocked = true;
        setTimeout(() => {
            if (practiceCount >= PRACTICE_TOTAL) { finishPractice(); }
            else { nextPracticeQuestion(); }
            setTimeout(() => { practiceAdvanceLocked = false; }, 150);
        }, 600);
    } else {
        if (feedback) { feedback.textContent = `Detected ${predictedLabel}, expecting ${practiceTarget}`; feedback.style.color = "#ef5350"; }
    }
}

function finishPractice() {
    mode = "mastered";
    const feedback = document.getElementById("feedback");
    if (feedback) { feedback.textContent = "🏆 You’ve mastered Chinese hand counting!"; feedback.style.color = "#ffeb3b"; }
    const restartBtn = document.getElementById("restartTutorial");
    if (restartBtn) restartBtn.style.display = "block";
}

function restartTutorial() {
    mode = "tutorial";
    currentNumber = 1;
    const imgEl = document.getElementById("gestureImage");
    if (imgEl) { imgEl.style.display = "block"; imgEl.src = "assets/images/1.png"; }
    const numEl = document.getElementById("currentNumber");
    if (numEl) numEl.textContent = "1";
    const feedback = document.getElementById("feedback");
    if (feedback) feedback.textContent = "";
    updateChineseDisplay(1);
    const startBtn = document.getElementById("startPractice");
    const restartBtn = document.getElementById("restartTutorial");
    if (startBtn) startBtn.style.display = "none";
    if (restartBtn) restartBtn.style.display = "none";
    const track = document.getElementById("tutorialTrack");
    if (track) track.style.display = "flex";
    updateTutorialTrack();
}

function drawKeypoints() {
    const pts = hands[0].landmarks;
    fill(255, 0, 0);
    noStroke();
    pts.forEach(pt => { ellipse(pt[0], pt[1], 8, 8); });
}

function updateUiPrediction(label, conf) {
    const predEl = document.getElementById("prediction");
    const confEl = document.getElementById("confidence");
    if (predEl) predEl.textContent = label;
    if (confEl) confEl.textContent = (conf * 100).toFixed(1) + "%";
}

function renderTutorialTrack() {
    const container = document.getElementById("tutorialTrack");
    if (!container) return;
    container.innerHTML = `
        <div class="track-item current" data-num="${currentNumber}">
            <img src="assets/images/${currentNumber}.png" />
            <div class="label">${currentNumber}</div>
        </div>
    `;
}

function updateTutorialTrack(allDone = false) {
    const container = document.getElementById("tutorialTrack");
    if (!container) return;
    if (allDone) {
        container.innerHTML = `
            <div class="track-item done">
                <img src="assets/images/10.png" />
                <div class="label">Completed</div>
            </div>
        `;
        return;
    }
    container.innerHTML = `
        <div class="track-item current">
            <img src="assets/images/${currentNumber}.png" />
            <div class="label">${currentNumber}</div>
        </div>
    `;
}
