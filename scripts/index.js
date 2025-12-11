

gsap.registerPlugin(MorphSVGPlugin, ScrollTrigger, Observer, TextPlugin);

const tl = gsap.timeline({ repeat: -1 });
tl.to("#morphArabic", { duration: 3, morphSVG: "#morphKanji", ease: "power2.inOut" })
    .to("#morphArabic", { duration: 3, morphSVG: "#morphHand", ease: "power2.inOut" })
    .to("#morphArabic", { duration: 3, morphSVG: "#morphArabic", ease: "power2.inOut" });

gsap.utils.toArray(".scroll-gallery img").forEach((card) => {
    gsap.to(card, {
        opacity: 1,
        y: 0,
        scale: 1,
        ease: "power2.out",
        scrollTrigger: {
            trigger: card,
            start: "top 80%",
            end: "bottom 30%",
            scrub: true,
            toggleActions: "play reverse play reverse",
        },
    });
});

const carousel = document.getElementById('number-carousel');
const cards = carousel.querySelectorAll('.carousel-card');
const radius = 240;
const progress = { value: 0 };

Observer.create({
    target: carousel,
    type: "wheel,pointer",
    onPress: () => (carousel.style.cursor = 'grabbing'),
    onRelease: () => (carousel.style.cursor = 'grab'),
    onChange: (self) => {
        gsap.killTweensOf(progress);
        const delta = self.event.type === 'wheel' ? self.deltaY * -0.0005 : self.deltaX * 0.05;
        gsap.to(progress, { duration: 1.2, ease: 'power3.out', value: `+=${delta}` });
    },
});

const meanings = [
    "Unity and beginnings",
    "Balance and harmony",
    "Growth and creativity",
    "Death or misfortune",
    "Balance and adaptability",
    "Smoothness and success",
    "Togetherness and feelings",
    "Prosperity and wealth",
    "Longevity and eternity",
    "Perfection and completeness",
];

const updateCarousel = () => {
    cards.forEach((card, index) => {
        const theta = index / cards.length - progress.value;
        const x = -Math.sin(theta * Math.PI * 2) * radius;
        const z = Math.cos(theta * Math.PI * 2) * radius;
        card.style.transform = `translate3d(${x}px, 0px, ${z}px) rotateY(${360 * -theta}deg)`;
        card.style.background = 'rgba(0, 0, 10, 0.7)';
    });
};

gsap.ticker.add(updateCarousel);

cards.forEach((card, i) => {
    const meaningEl = card.querySelector('.meaning');
    card.addEventListener('click', () => {
        cards.forEach((c) => gsap.to(c.querySelector('.meaning'), { opacity: 0, duration: 0.3 }));
        gsap.to(meaningEl, {
            text: meanings[i],
            opacity: 1,
            duration: 0.8,
            ease: "power2.out",
        });
    });
    card.addEventListener("mouseenter", () => {
        gsap.to(cursor, { scale: 1.5, duration: 0.3, ease: "power2.out" });
        gsap.fromTo(cursor, { opacity: 1 }, {
            opacity: 0,
            scale: 2.5,
            duration: 0.6,
            ease: "power1.out",
            onComplete: () => gsap.to(cursor, { scale: 1, opacity: 1, duration: 0.3 }),
        });
    });
    card.addEventListener("mouseleave", () => {
        gsap.to(cursor, { scale: 1, duration: 0.3 });
    });
});

const cursor = document.querySelector('.cursor');
document.addEventListener('mousemove', (e) => {
    gsap.to(cursor, { x: e.clientX, y: e.clientY, duration: 0.15 });
});

document.querySelector('.explore-btn').addEventListener('click', () => {
    document.getElementById('gallery').scrollIntoView({ behavior: 'smooth' });
});

// App loader block
let appLoaded = false;
let handSketch = null;
const gate = document.getElementById('app-welcome-overlay');
const startBtn = document.getElementById('start-app');

function loadHandApp() {
    if (appLoaded) return;
    return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'scripts/app.js';
        script.onload = () => {
            appLoaded = true;
            if (!handSketch && window.p5) {
                handSketch = new p5();
            }
            resolve();
        };
        script.onerror = reject;
        document.body.appendChild(script);
    });
}

startBtn.addEventListener('click', async () => {
    startBtn.disabled = true;
    startBtn.textContent = 'Starting...';
    try {
        await loadHandApp();
        gate.classList.add('hidden');
        if (window.startTutorial) window.startTutorial();
    } catch (err) {
        console.error(err);
        startBtn.textContent = 'Try Again';
        startBtn.disabled = false;
    }
});
