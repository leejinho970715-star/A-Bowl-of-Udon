const inquiryForm = document.getElementById('contact-form');
const inquiryStatus = document.getElementById('contact-status');
const inquiryButton = inquiryForm.querySelector('button[type="submit"]');
const replyAddress = inquiryForm.elements.contact;
let pendingInquiry;

function showInquiryStatus(state, text) {
  inquiryStatus.dataset.state = state;
  inquiryStatus.textContent = text;
}

inquiryButton.disabled = false;
replyAddress.addEventListener('input', () => replyAddress.setCustomValidity(''));
inquiryForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (inquiryButton.disabled) return;

  const fields = Object.fromEntries([...new FormData(inquiryForm)].map(([key, value]) => [key, value.trim()]));
  const digits = fields.contact.replace(/\D/g, '');
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(fields.contact);
  const phone = /^[+\d().\s-]+$/u.test(fields.contact) && digits.length >= 7 && digits.length <= 15;
  if (!email && !phone) {
    replyAddress.setCustomValidity('이메일 주소나 전화번호를 확인해 주세요.');
    replyAddress.reportValidity();
    return;
  }
  if (!fields.name || !fields.message) {
    showInquiryStatus('error', '이름과 문의 내용을 적어 주세요.');
    return;
  }

  const snapshot = JSON.stringify(fields);
  if (pendingInquiry?.snapshot !== snapshot) pendingInquiry = { snapshot, id: crypto.randomUUID() };

  inquiryButton.disabled = true;
  showInquiryStatus('pending', '편지를 보내고 있어요.');
  try {
    const response = await fetch(inquiryForm.action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...fields, id: pendingInquiry.id }),
      signal: AbortSignal.timeout(15000)
    });
    if (response.status === 400) {
      showInquiryStatus('error', '이름, 연락처, 문의 내용을 한 번 더 확인해 주세요.');
      return;
    }
    if (!response.ok || (await response.json()).ok !== true) throw new Error('Inquiry not confirmed');
    inquiryForm.reset();
    pendingInquiry = undefined;
    showInquiryStatus('success', '편지가 도착했어요. 남겨 주신 연락처로 답장드릴게요.');
  } catch {
    showInquiryStatus('error', '편지를 보내지 못했어요. 적어 두신 내용은 남아 있으니 다시 보내 주세요.');
  } finally {
    inquiryButton.disabled = false;
  }
});
