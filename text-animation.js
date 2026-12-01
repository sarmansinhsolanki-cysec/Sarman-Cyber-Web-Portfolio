(function () {
  const heading = document.querySelector(".name-line");
  const copy = document.querySelector(".hero-subtitle");
  const eyebrow = document.querySelector(".eyebrow");
  const scrollIntro = document.querySelector(".intro-copy.scroll-reveal");
  const skillTitles = Array.from(document.querySelectorAll(".skill-title-reveal"));
  const skillsHeading = document.querySelector(".skills-heading-reveal");
  const ctfHeadingLines = Array.from(document.querySelectorAll(".ctf-heading-line"));
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Keep all content readable if a CDN or animation script is unavailable.
  if (reducedMotion) return;
  if (!window.gsap || !window.SplitText || !heading || !copy || !eyebrow) {
    if (scrollIntro) scrollIntro.style.visibility = "visible";
    return;
  }

  const { gsap, SplitText, ScrollTrigger } = window;
  if (ScrollTrigger) gsap.registerPlugin(ScrollTrigger, SplitText);
  else gsap.registerPlugin(SplitText);

  document.fonts.ready.then(() => {
    const eyebrowTl = gsap.timeline({ delay: 0.2 });
    eyebrowTl.from(eyebrow, { y: 12, autoAlpha: 0, duration: 0.65, ease: "power3.out" });

    SplitText.create(heading, {
      type: "chars,words,lines",
      mask: "lines",
      aria: "auto",
      onSplit(self) {
        return gsap.from(self.chars, {
          yPercent: 110, autoAlpha: 0, duration: 0.9, ease: "power4.out", stagger: 0.055
        });
      }
    });

    SplitText.create(copy, {
      type: "words",
      mask: "words",
      autoSplit: true,
      aria: "auto",
      onSplit(self) {
        return gsap.from(self.words, {
          yPercent: 115, autoAlpha: 0, duration: 0.72, ease: "power3.out", stagger: 0.075, delay: 0.5
        });
      }
    });

    if (scrollIntro && ScrollTrigger) {
      SplitText.create(scrollIntro, {
        type: "words,lines",
        autoSplit: true,
        aria: "auto",
        onSplit(self) {
          return gsap.from(self.words, {
            y: 18,
            autoAlpha: 0,
            duration: 0.68,
            ease: "power3.out",
            stagger: 0.045,
            scrollTrigger: { trigger: scrollIntro, start: "top 78%", once: true }
          });
        }
      });
    }

    if (ScrollTrigger && SplitText.create) {
      if (skillsHeading) {
        SplitText.create(skillsHeading, {
          type: "words",
          autoSplit: true,
          aria: "auto",
          onSplit(self) {
            const timeline = gsap.timeline({
              scrollTrigger: { trigger: skillsHeading, start: "top 82%", once: true }
            });
            timeline.from(self.words, {
              y: 18,
              autoAlpha: 0,
              duration: 0.68,
              ease: "power3.out",
              stagger: 0.08
            });
            return timeline;
          }
        });
      }
      skillTitles.forEach((title) => {
        SplitText.create(title, {
          type: "words",
          mask: "words",
          autoSplit: true,
          aria: "auto",
          onSplit(self) {
            const timeline = gsap.timeline({
              scrollTrigger: { trigger: title, start: "top 84%", once: true }
            });
            timeline.from(self.words, {
              yPercent: 110,
              autoAlpha: 0,
              duration: 0.68,
              ease: "power3.out",
              stagger: 0.045
            });
            return timeline;
          }
        });
      });
    }
    if (ScrollTrigger && ctfHeadingLines.length) {
      const ctfHeading = ctfHeadingLines[0].closest(".ctf-heading-reveal");
      const revealCtfLines = gsap.timeline({
        scrollTrigger: { trigger: ctfHeading, start: "top 82%", once: true }
      });
      ctfHeadingLines.forEach((line, index) => {
        revealCtfLines.from(line, {
          y: 24,
          autoAlpha: 0,
          duration: 0.7,
          ease: "power3.out"
        }, index === 0 ? 0 : "+=0.38");
      });
    }
    if (!ScrollTrigger) console.warn("GSAP ScrollTrigger did not load; skill titles remain visible without scroll animation.");
  }).catch(() => {
    [heading, copy, eyebrow, scrollIntro, ...skillTitles, ...ctfHeadingLines].filter(Boolean).forEach((element) => {
      element.style.visibility = "visible";
      element.style.opacity = "1";
    });
  });
})();
