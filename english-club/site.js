const menuToggle = document.querySelector('.menu-toggle');
if (menuToggle) {
  const menu = document.getElementById(menuToggle.getAttribute('aria-controls'));
  const navigation = menuToggle.parentElement;
  const menuIsOpen = () => menuToggle.getAttribute('aria-expanded') === 'true';
  const setMenuOpen = (open) => menuToggle.setAttribute('aria-expanded', String(open));

  navigation.classList.add('nav-inner--enhanced');
  menuToggle.hidden = false;
  menuToggle.addEventListener('click', () => setMenuOpen(!menuIsOpen()));
  menu.addEventListener('click', (event) => {
    if (event.target.closest('a') && menuIsOpen()) setMenuOpen(false);
  });
  document.addEventListener('click', (event) => {
    if (menuIsOpen() && !menu.contains(event.target) && !menuToggle.contains(event.target)) setMenuOpen(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menuIsOpen()) {
      setMenuOpen(false);
      menuToggle.focus();
    }
  });
  window.matchMedia('(max-width: 660px)').addEventListener('change', () => setMenuOpen(false));
}

const quickTop = document.querySelector('.quick-top');
if (quickTop) {
  const showQuickTop = () => quickTop.toggleAttribute('hidden', window.scrollY < 360);
  window.addEventListener('scroll', showQuickTop, { passive: true });
  showQuickTop();
  quickTop.addEventListener('click', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    requestAnimationFrame(() => document.querySelector('.site-header .brand').focus({ preventScroll: true }));
  });
}

const defaultFollowUpPrompts = [
  ['Favorite food', 'What meal always makes you feel at home?', 'A meal that feels like home is…'],
  ['Around town', 'Where would you take a friend who’s visiting your city for the first time?', 'I’d take them to… because…'],
  ['Little wins', 'What’s one small thing that went well this week?', 'One thing I was happy about was…'],
  ['Trying something new', 'What’s something you’d like to learn just for fun?', 'I’ve always wanted to try…'],
  ['Recommendations', 'What’s something you watched or read recently that you’d recommend?', 'I’d recommend… if you like…']
];

const nextButton = document.getElementById('next-prompt');
const copyButton = document.getElementById('copy-prompt');
const topic = document.getElementById('prompt-topic');
const question = document.getElementById('prompt-question');
const starter = document.getElementById('prompt-starter');
const status = document.getElementById('prompt-status');
const customDeck = document.getElementById('prompt-deck');
const prompts = [
  [topic.textContent, question.textContent, starter.textContent],
  ...(customDeck ? JSON.parse(customDeck.textContent) : defaultFollowUpPrompts)
];
let promptIndex = 0;

nextButton.hidden = false;
nextButton.addEventListener('click', () => {
  promptIndex = (promptIndex + 1) % prompts.length;
  const [nextTopic, nextQuestion, nextStarter] = prompts[promptIndex];
  topic.textContent = nextTopic;
  question.textContent = nextQuestion;
  starter.textContent = nextStarter;
  status.textContent = '';
  question.dispatchEvent(new Event('promptchange', { bubbles: true }));
});

if (navigator.clipboard?.writeText) {
  copyButton.hidden = false;
  copyButton.addEventListener('click', async () => {
    const currentQuestion = question.textContent;
    try {
      await navigator.clipboard.writeText(currentQuestion);
      if (question.textContent === currentQuestion) status.textContent = 'Question copied.';
    } catch {
      status.textContent = 'Select the question to copy it manually.';
    }
  });
}

const applicationForm = document.getElementById('application-form');
const applicationStatus = document.getElementById('application-status');
const submitApplication = applicationForm.querySelector('button[type="submit"]');
const contactField = applicationForm.elements.contact;
const contactLooksValid = (value) => {
  const digits = value.replace(/\D/g, '');
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(value) || (/^[+\d().\s-]+$/u.test(value) && digits.length >= 7 && digits.length <= 15);
};
let lastApplication;

submitApplication.disabled = false;
contactField.addEventListener('input', () => contactField.setCustomValidity(''));
applicationForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (submitApplication.disabled) return;

  const fields = Object.fromEntries(new FormData(applicationForm));
  for (const key of Object.keys(fields)) fields[key] = fields[key].trim();
  if (!contactLooksValid(fields.contact)) {
    contactField.setCustomValidity('Enter a valid email address or phone number.');
    contactField.reportValidity();
    return;
  }
  if (!fields.name || !fields.reason) {
    applicationStatus.dataset.state = 'error';
    applicationStatus.textContent = 'Please enter your name and a short reason for joining.';
    return;
  }

  const current = JSON.stringify(fields);
  if (lastApplication?.fields !== current) lastApplication = { fields: current, id: crypto.randomUUID() };

  submitApplication.disabled = true;
  applicationStatus.dataset.state = 'pending';
  applicationStatus.textContent = 'Sending your application…';
  try {
    const url = location.origin === 'https://a-bowl-of-udon.vercel.app'
      ? 'https://justtalk-club.vercel.app/api/apply'
      : applicationForm.action;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...fields, id: lastApplication.id }),
      signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) {
      applicationStatus.dataset.state = 'error';
      applicationStatus.textContent = response.status === 400
        ? 'Check all four fields and try again.'
        : 'We couldn’t send your application. Your answers are still here. Please try again.';
      return;
    }
    if ((await response.json()).ok !== true) throw new Error('Application was not confirmed.');
    applicationForm.reset();
    lastApplication = undefined;
    applicationStatus.dataset.state = 'success';
    applicationStatus.textContent = 'Application received. We’ll be in touch with meetup details.';
  } catch {
    applicationStatus.dataset.state = 'error';
    applicationStatus.textContent = 'We couldn’t send your application. Your answers are still here. Please try again.';
  } finally {
    submitApplication.disabled = false;
  }
});
