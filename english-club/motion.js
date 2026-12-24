if (window.gsap && window.ScrollTrigger) {
  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);

  const media = gsap.matchMedia();
  media.add('(prefers-reduced-motion: no-preference)', () => {
    const progress = document.querySelector('.scroll-progress');
    const prompt = document.getElementById('prompt-content');
    gsap.set(progress, { display: 'block' });
    gsap.fromTo(progress, { scaleX: 0 }, {
      scaleX: 1,
      ease: 'none',
      scrollTrigger: { start: 0, end: 'max', scrub: true }
    });

    const intro = gsap.timeline({ defaults: { duration: .72, ease: 'power3.out', clearProps: 'transform,opacity' } })
      .from('.hero-copy > *', { y: 22, opacity: .25, stagger: .085 })
      .from('.hero-art', { y: 26, opacity: .3, scale: .95 }, .12)
      .from('.benefit', { y: 14, opacity: .35, stagger: .08 }, .4);
    const clay = document.querySelector('.hero-clay');
    if (clay) {
      intro.from(clay, { y: 32, scale: .74, rotation: -8, opacity: .35, duration: .9, ease: 'back.out(1.5)' }, .32)
        .to(clay, { y: -7, rotation: 1.5, duration: .65, ease: 'sine.inOut', repeat: 1, yoyo: true }, 1.23);
    }

    document.querySelectorAll('.section-band').forEach((section) => {
      const items = section.querySelectorAll('.section-heading, .step, .meetup-heading > p, .meetup-photo, .practice-copy, .prompt-card, .apply-intro-copy, .application-form, .faq-list');
      gsap.from(items, {
        y: 26,
        opacity: .24,
        duration: .75,
        stagger: .10,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: { trigger: section, start: 'top 82%', once: true }
      });
    });

    gsap.utils.toArray('.band-photo').forEach((photo) => {
      gsap.fromTo(photo, { yPercent: -4 }, {
        yPercent: 7,
        ease: 'none',
        scrollTrigger: { trigger: photo.parentElement, start: 'top bottom', end: 'bottom top', scrub: .65 }
      });
    });

    const animatePrompt = () => gsap.fromTo(prompt, { opacity: .4, y: 6 }, {
      opacity: 1, y: 0, duration: .3, ease: 'power2.out', overwrite: 'auto', clearProps: 'transform,opacity'
    });
    prompt.addEventListener('promptchange', animatePrompt);

    document.fonts.ready.then(() => ScrollTrigger.refresh());
    return () => prompt.removeEventListener('promptchange', animatePrompt);
  });

  media.add('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
    const hero = document.querySelector('.hero');
    const art = hero.querySelector('.hero-clay img, .hero-art > img');
    const moveX = gsap.quickTo(art, 'x', { duration: .65, ease: 'power3.out' });
    const moveY = gsap.quickTo(art, 'y', { duration: .65, ease: 'power3.out' });
    const follow = (event) => {
      const bounds = hero.getBoundingClientRect();
      moveX(((event.clientX - bounds.left) / bounds.width - .5) * 24);
      moveY(((event.clientY - bounds.top) / bounds.height - .5) * 18);
    };
    const reset = () => { moveX(0); moveY(0); };
    hero.addEventListener('pointermove', follow);
    hero.addEventListener('pointerleave', reset);
    return () => {
      hero.removeEventListener('pointermove', follow);
      hero.removeEventListener('pointerleave', reset);
    };
  });
}
