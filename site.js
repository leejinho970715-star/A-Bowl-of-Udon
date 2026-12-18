const scenes = [
  {
    art: 'hero.jpg', caption: '밤에만 문을 여는 우동집',
    title: ['하루의 끝에,', '동화 한 사발'],
    description: ['어른이 되어 다시 읽는 동화.', '다른 인물의 눈으로 보고, 내 경험으로 다시 써요.'],
    link: '동화 펼쳐보기', target: '#books'
  },
  {
    art: 'alley.jpg', caption: '비가 와도 불이 켜진 골목',
    title: ['오늘의 한 장면,', '내가 쓰는 다음 장'],
    description: ['비를 바라보는 오리와 우산을 내미는 이웃.', '다른 자리에서 보면 새로운 이야기가 열려요.'],
    link: '나만의 동화 짓기', target: '#make'
  }
];

function setLines(element, lines) {
  element.replaceChildren(lines[0], document.createElement('br'), lines[1]);
}

const sceneButtons = [...document.querySelectorAll('[data-scene]')];
sceneButtons.forEach((button, index) => {
  button.addEventListener('click', () => {
    const scene = scenes[index];
    document.getElementById('hero-art').src = scene.art;
    document.getElementById('hero-caption').textContent = scene.caption;
    setLines(document.getElementById('hero-title'), scene.title);
    setLines(document.getElementById('hero-description'), scene.description);
    const link = document.getElementById('hero-primary');
    link.href = scene.target;
    link.firstChild.textContent = `${scene.link} `;
    sceneButtons.forEach((control) => control.setAttribute('aria-pressed', String(control === button)));
  });
});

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
document.querySelector('.masthead').addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});

const bookshelf = Object.values(stories);
let quoteIndex = 0;
document.getElementById('new-quote').addEventListener('click', () => {
  quoteIndex = (quoteIndex + 1) % bookshelf.length;
  const story = bookshelf[quoteIndex];
  document.getElementById('quote').textContent = `“${story.quote}”`;
  document.getElementById('quote-source').textContent = `〈${story.title}〉에서`;
});

const reader = document.getElementById('reader');
const readerTitle = document.getElementById('reader-title');
const readerText = document.getElementById('reader-text');
const download = document.getElementById('save-tale');
const rewriteLink = document.getElementById('rewrite-tale');
let activeStoryId;

function openReader({ title, art, label, paragraphs, sourceId }) {
  activeStoryId = sourceId;
  readerTitle.textContent = title;
  document.getElementById('reader-art').src = art;
  document.getElementById('reader-label').textContent = label;
  readerText.replaceChildren(...paragraphs.map((text) => {
    const paragraph = document.createElement('p');
    paragraph.textContent = text;
    return paragraph;
  }));
  rewriteLink.hidden = !sourceId;
  download.hidden = Boolean(sourceId);
  reader.showModal();
  reader.scrollTop = 0;
  reader.querySelector('.close').focus({ preventScroll: true });
}

document.querySelectorAll('[data-story]').forEach((button) => {
  button.addEventListener('click', () => {
    const sourceId = button.dataset.story;
    openReader({ ...stories[sourceId], label: '우동한사발 동화', sourceId });
  });
});

const form = document.getElementById('tale-form');
const origin = document.getElementById('origin');
const viewpoint = document.getElementById('viewpoint');
const memory = document.getElementById('memory');
const choice = document.getElementById('choice');
const memoryHint = document.getElementById('memory-hint');

function updateViewpoints() {
  const story = stories[origin.value];
  const currentViewpoint = viewpoint.value;
  const placeholder = new Option(story ? '인물 고르기' : '동화를 먼저 골라 주세요', '', true, true);
  placeholder.disabled = true;
  viewpoint.replaceChildren(placeholder);
  viewpoint.disabled = !story;
  if (story) {
    Object.entries(story.viewpoints).forEach(([id, character]) => {
      viewpoint.add(new Option(character.name, id, false, id === currentViewpoint));
    });
  }
  memoryHint.textContent = story?.question ?? '동화를 고르면 장면에 맞는 질문이 나와요.';
}

window.addEventListener('pageshow', updateViewpoints);
origin.addEventListener('change', updateViewpoints);
memory.addEventListener('input', () => memory.setCustomValidity(''));

rewriteLink.addEventListener('click', () => {
  origin.value = activeStoryId;
  updateViewpoints();
  reader.close();
  origin.focus({ preventScroll: true });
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
  const character = story?.viewpoints[viewpoint.value];
  if (!character) return;

  const nextChoice = choice.value.trim();
  openReader({
    title: character.title,
    art: story.art,
    label: `〈${story.title}〉 · ${character.name}의 시선`,
    paragraphs: [
      character.opening,
      character.bridge,
      `“${remembered}”`,
      nextChoice || character.defaultEnding
    ]
  });
});

download.addEventListener('click', () => {
  const label = document.getElementById('reader-label').textContent;
  const paragraphs = [...readerText.children].map((paragraph) => paragraph.textContent);
  const contents = [readerTitle.textContent, label, ...paragraphs, '우동한사발 · 나만의 다음 장'].join('\n\n');
  const file = new Blob(['\ufeff', contents], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${readerTitle.textContent}.txt`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
});
