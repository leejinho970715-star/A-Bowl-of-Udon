const scenes = [
  {
    caption: '밤에만 문을 여는 우동집',
    title: ['하루의 끝에,', '동화 한 사발'],
    description: ['어른이 되어 다시 읽는 동화.', '다른 인물의 눈으로 보고, 내 경험으로 다시 써요.'],
    link: '동화 펼쳐보기', target: '#books'
  },
  {
    caption: '비가 와도 불이 켜진 골목',
    title: ['오늘의 한 장면,', '내가 쓰는 다음 장'],
    description: ['비를 바라보는 오리와 우산을 내미는 이웃.', '다른 자리에서 보면 새로운 이야기가 열려요.'],
    link: '나만의 동화 짓기', target: '#make'
  }
];

function setLines(element, lines) {
  element.replaceChildren(lines[0], document.createElement('br'), lines[1]);
}

const sceneButtons = [...document.querySelectorAll('[data-scene]')];
const sceneImages = [...document.querySelectorAll('.hero-art')];
const hero = document.querySelector('.hero');
const scenePlay = document.getElementById('scene-play');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let currentScene = 0;
let autoplay = !reducedMotion.matches;
let heroVisible = true;
let pointerOverControl = false;
let heroSwipeStart;
let sceneTimer;
let captionMotion;

function showScene(index) {
  if (index === currentScene) return;
  currentScene = index;
  const scene = scenes[index];
  sceneImages.forEach((image, position) => image.classList.toggle('is-current', index === position));
  sceneButtons.forEach((control, position) => control.setAttribute('aria-pressed', String(index === position)));
  document.getElementById('hero-caption').textContent = scene.caption;
  setLines(document.getElementById('hero-title'), scene.title);
  setLines(document.getElementById('hero-description'), scene.description);
  const link = document.getElementById('hero-primary');
  link.href = scene.target;
  link.firstChild.textContent = `${scene.link} `;
  captionMotion?.cancel();
  if (!reducedMotion.matches) {
    captionMotion = document.querySelector('.hero-copy').animate([
      { opacity: .45, transform: 'translateY(12px)' },
      { opacity: 1, transform: 'translateY(0)' }
    ], { duration: 640, easing: 'ease-out' });
  }
}

function syncSceneTimer() {
  window.clearInterval(sceneTimer);
  if (autoplay && heroVisible && !pointerOverControl && !heroSwipeStart && !hero.matches(':focus-within') && !document.hidden) {
    sceneTimer = window.setInterval(() => showScene((currentScene + 1) % scenes.length), 3000);
  }
}

function setAutoplay(playing) {
  autoplay = playing;
  scenePlay.setAttribute('aria-label', playing ? '배너 자동 재생 멈추기' : '배너 자동 재생 시작하기');
  scenePlay.firstElementChild.textContent = playing ? 'Ⅱ' : '▷';
  syncSceneTimer();
}

sceneButtons.forEach((button, index) => {
  button.addEventListener('click', () => {
    showScene(index);
    syncSceneTimer();
  });
});
scenePlay.hidden = false;
scenePlay.addEventListener('click', () => setAutoplay(!autoplay));
hero.querySelectorAll('a, button').forEach((control) => {
  control.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'mouse') {
      pointerOverControl = true;
      syncSceneTimer();
    }
  });
  control.addEventListener('pointerleave', () => {
    pointerOverControl = false;
    syncSceneTimer();
  });
});
hero.addEventListener('pointerdown', (event) => {
  if (event.pointerType !== 'touch' || !event.isPrimary || event.target.closest('a, button')) return;
  heroSwipeStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
  syncSceneTimer();
});
window.addEventListener('pointerup', (event) => {
  if (heroSwipeStart?.id !== event.pointerId) return;
  const distanceX = event.clientX - heroSwipeStart.x;
  const distanceY = event.clientY - heroSwipeStart.y;
  if (Math.abs(distanceX) >= 44 && Math.abs(distanceX) > Math.abs(distanceY) * 1.35) {
    const direction = distanceX < 0 ? 1 : -1;
    showScene((currentScene + direction + scenes.length) % scenes.length);
  }
  heroSwipeStart = undefined;
  syncSceneTimer();
});
window.addEventListener('pointercancel', (event) => {
  if (heroSwipeStart?.id !== event.pointerId) return;
  heroSwipeStart = undefined;
  syncSceneTimer();
});
hero.addEventListener('focusin', syncSceneTimer);
hero.addEventListener('focusout', () => window.requestAnimationFrame(syncSceneTimer));
document.addEventListener('visibilitychange', syncSceneTimer);
reducedMotion.addEventListener('change', (event) => setAutoplay(!event.matches));
setAutoplay(autoplay);

const masthead = document.querySelector('.masthead');
function updateMasthead() {
  masthead.classList.toggle('is-scrolled', window.scrollY > 16);
}
window.addEventListener('scroll', updateMasthead, { passive: true });
updateMasthead();

if ('IntersectionObserver' in window) {
  const heroObserver = new IntersectionObserver(([entry]) => {
    heroVisible = entry.isIntersecting;
    syncSceneTimer();
  });
  heroObserver.observe(hero);

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      if (isIntersecting) {
        target.classList.add('is-revealed');
        revealObserver.unobserve(target);
      }
    });
  }, { threshold: .06 });
  document.querySelectorAll('[data-reveal]').forEach((section) => {
    if (!reducedMotion.matches && section.getBoundingClientRect().top > window.innerHeight) {
      section.classList.add('has-reveal');
      revealObserver.observe(section);
    }
  });
}

const menu = document.querySelector('.menu-toggle');
const nav = document.getElementById('site-nav');

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('is-open', open);
}

menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') === 'false'));
nav.addEventListener('click', (event) => {
  if (event.target.closest('a')) setMenu(false);
});
masthead.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});

const bookshelf = Object.values(stories);
let quoteIndex = 0;
let quoteMotion;
document.getElementById('new-quote').addEventListener('click', () => {
  quoteIndex = (quoteIndex + 1) % bookshelf.length;
  const story = bookshelf[quoteIndex];
  document.getElementById('quote').textContent = `“${story.quote}”`;
  document.getElementById('quote-source').textContent = `〈${story.title}〉에서`;
  quoteMotion?.cancel();
  if (!reducedMotion.matches) {
    quoteMotion = document.querySelector('.quote-note').animate([
      { opacity: .25, transform: 'translateY(16px) rotate(2.5deg) scale(.985)' },
      { opacity: 1, transform: 'translateY(-3px) rotate(-1.4deg) scale(1)', offset: .7 },
      { opacity: 1, transform: 'none' }
    ], { duration: 570, easing: 'cubic-bezier(.2, .7, .25, 1)' });
  }
});

const reader = document.getElementById('reader');
const readerTitle = document.getElementById('reader-title');
const readerText = document.getElementById('reader-text');
const leftPage = readerText.querySelector('.reader-left');
const rightPage = readerText.querySelector('.reader-right');
const download = document.getElementById('save-tale');
const rewriteLink = document.getElementById('rewrite-tale');
const exportStatus = document.getElementById('reader-status');
const readerCover = document.getElementById('reader-cover');
const readerLeftIllustration = document.getElementById('reader-left-illustration');
const readerIllustration = document.getElementById('reader-illustration');
const leftCopy = document.getElementById('left-copy');
const rightCopy = document.getElementById('right-copy');
const leftFolio = document.getElementById('left-folio');
const rightFolio = document.getElementById('right-folio');
const readerEnd = document.getElementById('reader-end');
const readerProgress = document.getElementById('reader-progress');
const previousPage = document.getElementById('previous-page');
const nextPage = document.getElementById('next-page');
const turningLeaf = document.getElementById('turning-leaf');
const narrowReader = window.matchMedia('(max-width: 680px), (max-width: 940px) and (max-height: 500px)');
let activeStoryId;
let activeEdition;
let activePages = [];
let currentLeaf = 0;
let turnMotion;
let gestureStart;
let backdropPress = false;

function pagesPerView() {
  return narrowReader.matches ? 1 : 2;
}

function renderPassage(element, index, figure) {
  const page = activePages[index];
  const picture = activeEdition && page?.illustration;
  figure.hidden = !picture;
  if (picture && figure.firstElementChild.getAttribute('src') !== picture) {
    figure.firstElementChild.src = picture;
  }
  if (!activeEdition || !page) {
    element.textContent = page ?? '';
    return;
  }

  const heading = document.createElement('h3');
  heading.className = 'chapter-title';
  heading.textContent = `${index + 1}장 ${page.title}`;
  element.replaceChildren(heading, ...page.paragraphs.map(({ text, personal }) => {
    const paragraph = document.createElement('p');
    paragraph.textContent = text;
    paragraph.classList.toggle('personal-passage', Boolean(personal));
    return paragraph;
  }));
}

function renderPages() {
  const single = narrowReader.matches;
  const step = pagesPerView();
  const firstLeaf = Math.floor(currentLeaf / step) * step;
  const opening = firstLeaf === 0;
  const rightIndex = single ? firstLeaf - 1 : firstLeaf;
  const leftIndex = firstLeaf - 1;
  leftPage.hidden = single && !opening;
  rightPage.hidden = single && opening;
  readerCover.hidden = !opening;
  leftCopy.hidden = single || opening;
  renderPassage(leftCopy, single ? -1 : leftIndex, readerLeftIllustration);
  leftFolio.textContent = opening ? '' : String(leftIndex + 1);
  rightCopy.hidden = rightIndex < 0 || rightIndex >= activePages.length;
  renderPassage(rightCopy, rightIndex, readerIllustration);
  rightFolio.textContent = rightCopy.hidden ? '' : String(rightIndex + 1);
  readerEnd.hidden = !rightCopy.hidden;
  const total = Math.ceil((activePages.length + 1) / step);
  const position = Math.floor(currentLeaf / step) + 1;
  readerProgress.textContent = `${position} / ${total} ${single ? '쪽' : '펼침'}`;
  previousPage.setAttribute('aria-disabled', String(opening));
  nextPage.setAttribute('aria-disabled', String(position === total));
  readerText.scrollTop = 0;
}

function turnPage(direction) {
  const step = pagesPerView();
  const next = Math.floor(currentLeaf / step) * step + direction * step;
  if (next < 0 || next > activePages.length) return;

  turnMotion?.cancel();
  turningLeaf.hidden = true;
  if (!reducedMotion.matches) {
    const previousCopy = narrowReader.matches || direction > 0 ? rightCopy : leftCopy;
    turningLeaf.replaceChildren(...Array.from(previousCopy.childNodes, (node) => node.cloneNode(true)));
    turningLeaf.classList.toggle('from-left', direction < 0);
    turningLeaf.hidden = false;
    const pageAngle = direction * (narrowReader.matches ? -14 : -122);
    const animation = turningLeaf.animate([
      { opacity: 1, transform: 'rotateY(0deg)' },
      { opacity: .9, offset: .48 },
      { opacity: 0, transform: `rotateY(${pageAngle}deg)` }
    ], { duration: 680, easing: 'cubic-bezier(.22, .75, .25, 1)' });
    turnMotion = animation;
    animation.onfinish = () => { turningLeaf.hidden = true; };
  }
  currentLeaf = next;
  renderPages();
}

narrowReader.addEventListener('change', () => {
  if (!reader.open) return;
  turnMotion?.cancel();
  turningLeaf.hidden = true;
  // Keep the leaf as the reading position when a rotation changes the number of visible pages.
  renderPages();
});
previousPage.addEventListener('click', () => turnPage(-1));
nextPage.addEventListener('click', () => turnPage(1));
reader.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    turnPage(event.key === 'ArrowLeft' ? -1 : 1);
  }
});

readerText.addEventListener('pointerdown', (event) => {
  if (event.isPrimary && event.button === 0) {
    gestureStart = { x: event.clientX, y: event.clientY, id: event.pointerId };
  }
});
readerText.addEventListener('pointerup', (event) => {
  if (gestureStart?.id !== event.pointerId) return;
  const distanceX = event.clientX - gestureStart.x;
  const distanceY = event.clientY - gestureStart.y;
  if (Math.abs(distanceX) > 46 && Math.abs(distanceX) > Math.abs(distanceY) * 1.45) {
    turnPage(distanceX < 0 ? 1 : -1);
  }
  gestureStart = undefined;
});
readerText.addEventListener('pointercancel', () => { gestureStart = undefined; });
reader.addEventListener('pointerdown', (event) => { backdropPress = event.target === reader; });
reader.addEventListener('click', (event) => {
  if (backdropPress && event.target === reader) reader.close();
  backdropPress = false;
});
reader.addEventListener('close', () => {
  turnMotion?.cancel();
  turningLeaf.hidden = true;
  gestureStart = undefined;
});

function openReader({ title, art, label, paragraphs, sourceId, edition }) {
  activeStoryId = sourceId;
  activeEdition = edition ? { title, art, label, ...edition } : null;
  activePages = edition?.chapters ?? paragraphs;
  currentLeaf = 0;
  reader.classList.toggle('personal-reader', Boolean(activeEdition));
  readerTitle.textContent = title;
  document.getElementById('cover-title').textContent = title;
  document.getElementById('reader-art').src = edition?.cover ?? art;
  document.getElementById('cover-series').hidden = !activeEdition;
  const byline = document.getElementById('cover-byline');
  byline.hidden = !activeEdition;
  byline.textContent = edition?.character ?? '';
  document.getElementById('reader-label').textContent = label;
  renderPages();
  rewriteLink.hidden = !sourceId;
  download.hidden = Boolean(sourceId);
  download.disabled = false;
  download.firstChild.textContent = 'PDF로 저장하기 ';
  exportStatus.hidden = true;
  exportStatus.textContent = '';
  reader.showModal();
  reader.scrollTop = 0;
  readerText.scrollTop = 0;
  reader.querySelector('.close').focus({ preventScroll: true });
}

document.querySelectorAll('[data-story]').forEach((button) => {
  const card = button.closest('.book');
  card.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch' || reducedMotion.matches) return;
    const bounds = card.getBoundingClientRect();
    const horizontal = (event.clientX - bounds.left) / bounds.width - .5;
    const vertical = (event.clientY - bounds.top) / bounds.height - .5;
    button.style.setProperty('--card-pitch', `${-vertical * 8}deg`);
    button.style.setProperty('--card-yaw', `${horizontal * 9}deg`);
  });
  card.addEventListener('pointerleave', () => {
    button.style.removeProperty('--card-pitch');
    button.style.removeProperty('--card-yaw');
  });
  button.addEventListener('click', () => {
    const sourceId = button.dataset.story;
    openReader({ ...stories[sourceId], label: '우동한사발 동화', sourceId });
  });
});

const form = document.getElementById('tale-form');
const origin = form.elements.origin;
const viewpointPicker = document.getElementById('viewpoint-picker');
const viewpointOptions = document.getElementById('viewpoint-options');
const viewpointPrompt = viewpointOptions.firstElementChild;
const memory = document.getElementById('memory');
const choice = document.getElementById('choice');
const memoryHint = document.getElementById('memory-hint');

function updateViewpoints() {
  const story = stories[origin.value];
  const currentViewpoint = form.querySelector('[name="viewpoint"]:checked')?.value;
  viewpointPicker.disabled = !story;
  if (story) {
    const options = Object.entries(story.viewpoints).map(([id, character]) => {
      const label = document.createElement('label');
      label.className = 'viewpoint-option';
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = 'viewpoint';
      input.value = id;
      input.required = true;
      input.checked = id === currentViewpoint;
      const caption = document.createElement('span');
      caption.textContent = character.name;
      label.append(input, caption);
      return label;
    });
    viewpointOptions.replaceChildren(...options);
  } else {
    viewpointOptions.replaceChildren(viewpointPrompt);
  }
  memoryHint.textContent = story?.question ?? '동화를 고르면 장면에 맞는 질문이 나와요.';
}

window.addEventListener('pageshow', updateViewpoints);
form.addEventListener('change', (event) => {
  if (event.target.name === 'origin') updateViewpoints();
});
memory.addEventListener('input', () => memory.setCustomValidity(''));

rewriteLink.addEventListener('click', () => {
  origin.value = activeStoryId;
  updateViewpoints();
  reader.close();
  form.querySelector('[name="origin"]:checked')?.focus({ preventScroll: true });
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const remembered = memory.value.trim();
  if (!remembered) {
    memory.setCustomValidity('떠오른 경험을 한 문장 이상 적어 주세요.');
    memory.reportValidity();
    return;
  }

  const story = stories[origin.value];
  const viewpoint = form.elements.viewpoint?.value;
  const character = story?.viewpoints[viewpoint];
  if (!character) return;

  const nextChoice = choice.value.trim();
  openReader({
    title: character.title,
    art: story.art,
    label: `〈${story.title}〉 · ${character.name}의 시선`,
    edition: composeIllustratedEdition(character, viewpoint, remembered, nextChoice)
  });
});

download.addEventListener('click', async () => {
  const edition = activeEdition;
  if (!edition || download.disabled) return;
  download.disabled = true;
  download.firstChild.textContent = 'PDF 만드는 중… ';
  exportStatus.hidden = false;
  exportStatus.textContent = '표지와 삽화를 담고 있어요.';
  try {
    const { downloadStorybook } = await import('./storybook-pdf.js?v=3');
    await downloadStorybook(edition);
    if (activeEdition === edition) exportStatus.textContent = 'PDF 다운로드를 시작했어요.';
  } catch (error) {
    if (activeEdition === edition) exportStatus.textContent = 'PDF를 만들지 못했어요. 잠시 후 다시 시도해 주세요.';
    console.error('Storybook export failed', error);
  } finally {
    if (activeEdition === edition) {
      download.disabled = false;
      download.firstChild.textContent = 'PDF로 저장하기 ';
    }
  }
});
