const prompts = [
  ['Weekend plans', 'What does a perfect Saturday look like for you?', 'My perfect Saturday would start with…'],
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
let promptIndex = 0;

nextButton.hidden = false;
nextButton.addEventListener('click', () => {
  promptIndex = (promptIndex + 1) % prompts.length;
  const [nextTopic, nextQuestion, nextStarter] = prompts[promptIndex];
  topic.textContent = nextTopic;
  question.textContent = nextQuestion;
  starter.textContent = nextStarter;
  status.textContent = '';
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
