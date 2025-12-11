// GLOBALS
let video;
let handpose;
let hands = [];

let classifier;

let currentNumber = 1;
const MAX_NUMBER = 10;

let isPredicting = false;

let mode = "tutorial";

// Intro 
let tutorialStarted = false; 

// Practice test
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
    const numEl = document.getElementById("tutorial-num");
    const pinEl = document.getElementById("tutorial-pinyin");
    const charEl = document.getElementById("tutorial-char");
    if (numEl) numEl.textContent = num;
    if (pinEl) pinEl.textContent = data.pinyin;
    if (charEl) charEl.textContent = data.char;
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
}

function draw() {
    background(0);
    if (video) image(video, 0, 0, width, height);
    if (hands.length > 0) drawKeypoints();
}


// MODEL INITIALIZATION 
function initModels() {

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


// START TUTORIAL 
function startTutorial() {
    if (tutorialStarted) return;
    tutorialStarted = true;

    const gate = document.getElementById("app-welcome-overlay");
    if (gate) gate.classList.add("hidden");

    const overlay = document.getElementById("overlay-elements");
    if (overlay) overlay.classList.remove("hidden");

    currentNumber = 1;
    const numEl = document.getElementById("currentNumber");
    const imgEl = document.getElementById("gestureImage");
    if (numEl) numEl.textContent = "1";
    if (imgEl) imgEl.src = "assets/images/1.png";
    updateChineseDisplay(1);

    initModels();
}

document.addEventListener("DOMContentLoaded", () => {
    const startBtn = document.getElementById("start-app");
    if (startBtn) startBtn.addEventListener("click", startTutorial);
});


// INPUT PROCESSING 
function getInputs() {
    if (!hands.length) return null;
    const pts = hands[0].landmarks;
    if (!pts || pts.length !== 21) return null;
    return pts.flat();
}

// CLASSIFICATION LOOP 
function classifyLoop() {
    if (!isPredicting) return;

    const inputs = getInputs();
    if (!inputs) {
        setTimeout(classifyLoop, 80);
        return;
    }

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


//PREDICTION
function handlePrediction(predictedLabel) {
    if (!tutorialStarted) return;
    if (mode === "tutorial") checkTutorial(predictedLabel);
    if (mode === "practice") checkPractice(predictedLabel);
}


// TUTORIAL
function checkTutorial(predictedLabel) {
    const expected = currentNumber.toString();
    const feedback = document.getElementById("feedback");
    const correctAnim = document.getElementById("correct-anim");
    const caption = document.querySelector(".gesture-caption");

    if (tutorialAdvanceLocked) return;

    if (predictedLabel === expected) {
        if (feedback) feedback.innerHTML = "";
        if (caption) caption.style.display = "block";
        if (correctAnim) {
            correctAnim.classList.add("visible");
            setTimeout(() => { correctAnim.classList.remove("visible"); }, 600);
        }

        tutorialAdvanceLocked = true;

        setTimeout(() => {
            currentNumber++;

            if (currentNumber > MAX_NUMBER) {
                finishTutorial();
                tutorialAdvanceLocked = false;
                return;
            }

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
        if (feedback) {
            feedback.innerHTML = `Try again :)<span class="feedback-tip">*tip rotate/change hand</span>`;
            feedback.style.color = "#111";
        }
        if (caption) caption.style.display = "none";
    }
}

function finishTutorial() {
    mode = "complete";

    const feedback = document.getElementById("feedback");
    if (feedback) {
        feedback.textContent = "🎉 Tutorial Completed!";
        feedback.style.color = "#ffeb3b";
    }

    const overlay = document.getElementById("completion-overlay");
    const practiceBtn = document.getElementById("practice-action");
    const title = document.getElementById("completion-title");
    const subtitle = document.getElementById("completion-subtitle");
    if (title) title.textContent = "Tutorial Completed";
    if (practiceBtn) practiceBtn.textContent = "Start Practice Test";
    if (subtitle) subtitle.style.display = "block";
    if (overlay) overlay.style.display = "flex";

    updateTutorialTrack(true);
}


// PRACTICE TEST
function startPractice() {
    const overlay = document.getElementById("completion-overlay");
    if (overlay) overlay.style.display = "none";

    mode = "practice";
    practiceCount = 0;
    practiceAdvanceLocked = false;

    const imgEl = document.getElementById("gestureImage");
    if (imgEl) imgEl.style.display = "none";

    const track = document.getElementById("tutorialTrack");
    if (track) track.style.display = "none";

    const leftCard = document.getElementById("overlay-text");
    if (leftCard) leftCard.style.display = "flex";
    const centerGesture = document.getElementById("center-gesture");
    if (centerGesture) centerGesture.style.display = "none";

    nextPracticeQuestion();
}

function nextPracticeQuestion() {
    practiceTarget = Math.floor(Math.random() * 10) + 1;
    practiceCount++;

    const numEl = document.getElementById("currentNumber");
    if (numEl) {
        numEl.textContent = `${practiceTarget} (Practice ${practiceCount}/${PRACTICE_TOTAL})`;
    }

    const feedback = document.getElementById("feedback");
    if (feedback) feedback.textContent = "";
    const caption = document.querySelector(".gesture-caption");
    if (caption) caption.style.display = "block";
    const leftCard = document.getElementById("overlay-text");
    if (leftCard) leftCard.style.display = "flex";
    const centerGesture = document.getElementById("center-gesture");
    if (centerGesture) centerGesture.style.display = "none";

    updateChineseDisplay(practiceTarget);
}

function checkPractice(predictedLabel) {
    const feedback = document.getElementById("feedback");
    const correctAnim = document.getElementById("correct-anim");
    const caption = document.querySelector(".gesture-caption");

    if (practiceAdvanceLocked) return;

    if (predictedLabel === practiceTarget.toString()) {
        if (feedback) feedback.innerHTML = "";
        if (caption) caption.style.display = "block";
        if (correctAnim) {
            correctAnim.classList.add("visible");
            setTimeout(() => { correctAnim.classList.remove("visible"); }, 600);
        }

        practiceAdvanceLocked = true;

        setTimeout(() => {
            if (practiceCount >= PRACTICE_TOTAL) {
                finishPractice();
            } else {
                nextPracticeQuestion();
            }

            setTimeout(() => { practiceAdvanceLocked = false; }, 150);
        }, 600);

    } else {
        if (feedback) {
            feedback.innerHTML = `Try again :)<span class="feedback-tip">*tip rotate/change hand</span>`;
            feedback.style.color = "#111";
        }
        if (caption) caption.style.display = "none";
    }
}

function finishPractice() {
    mode = "mastered";

    const feedback = document.getElementById("feedback");
    if (feedback) {
        feedback.textContent = "🏆 You’ve mastered Chinese hand counting!";
        feedback.style.color = "#ffeb3b";
    }
    const overlay = document.getElementById("completion-overlay");
    const title = document.getElementById("completion-title");
    const practiceBtn = document.getElementById("practice-action");
    const subtitle = document.getElementById("completion-subtitle");
    if (title) title.textContent = "Practice Completed";
    if (practiceBtn) practiceBtn.textContent = "Restart Test";
    if (subtitle) subtitle.style.display = "none";
    if (overlay) overlay.style.display = "flex";
}


// RESTART TUTORIAL 
function restartTutorial() {
    const overlay = document.getElementById("completion-overlay");
    if (overlay) overlay.style.display = "none";

    mode = "tutorial";
    currentNumber = 1;

    const imgEl = document.getElementById("gestureImage");
    if (imgEl) {
        imgEl.style.display = "block";
        imgEl.src = "assets/images/1.png";
    }

    const numEl = document.getElementById("currentNumber");
    if (numEl) numEl.textContent = "1";

    const feedback = document.getElementById("feedback");
    if (feedback) feedback.textContent = "";

    updateChineseDisplay(1);

    const track = document.getElementById("tutorialTrack");
    if (track) track.style.display = "flex";

    const caption = document.querySelector(".gesture-caption");
    if (caption) caption.style.display = "block";

    const leftCard = document.getElementById("overlay-text");
    if (leftCard) leftCard.style.display = "flex";

    const centerGesture = document.getElementById("center-gesture");
    if (centerGesture) centerGesture.style.display = "block";

    updateTutorialTrack();
}


// DRAW KEYPOINTS 
function drawKeypoints() {
    const pts = hands[0].landmarks;
    fill(255, 255, 255);
    noStroke();
    pts.forEach(pt => {
        ellipse(pt[0], pt[1], 8, 8);
    });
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
