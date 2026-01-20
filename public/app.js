const resultsDiv = document.getElementById('results');
const emptyState = document.getElementById('empty');
const emptyTitle = document.getElementById('empty-title');
const emptySubtitle = document.getElementById('empty-subtitle');

// SSE
const eventSource = new EventSource('/events');

// Email config
const emailEnabled = document.getElementById('email-enabled');
const emailAddress = document.getElementById('email-address');

emailEnabled.addEventListener('change', () => {
  emailAddress.disabled = !emailEnabled.checked;
});

// ----- STATUS TRACKING -----
let totalTargets = 0;
let receivedResults = 0;

// ----- BADGE CLASS -----
function badgeClass(status) {
  if (status === 200) return 'ok';
  if (status === 301 || status === 302) return 'redirect';
  if (status === 401 || status === 403) return 'auth';
  return 'error';
}

// ----- MODAL SETUP -----
const modal = document.getElementById('image-modal');
const modalImage = document.getElementById('modal-image');

modal.addEventListener('click', () => {
  modal.classList.add('hidden');
  modalImage.src = '';
});

// Screenshot click
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('clickable-screenshot')) {
    modalImage.src = e.target.src;
    modal.classList.remove('hidden');
  }
});

// ----- SSE RESULTS -----
eventSource.onmessage = (event) => {
  const data = JSON.parse(event.data);
  receivedResults++;

  const div = document.createElement('div');
  div.className = 'result';

  div.innerHTML = `
    <strong>${data.url}</strong>
    <span class="badge ${badgeClass(data.status)}">${data.status}</span>
    <div>${data.title || ''}</div>
    ${
      data.screenshot
        ? `<img src="/${data.screenshot}" class="clickable-screenshot">`
        : ''
    }
  `;

  resultsDiv.prepend(div);

  // Hide empty state once results appear
  if (resultsDiv.children.length > 0) {
    emptyState.style.display = 'none';
  }

  // 🔁 OPTIONAL: Scan completed state
  if (receivedResults === totalTargets) {
    emptyState.style.display = 'block';
    emptyTitle.textContent = 'Scan Completed';
    emptySubtitle.textContent = 'Review the results below';
  }
};

// ----- START SCAN BUTTON -----
document.getElementById('start').onclick = async () => {
  resultsDiv.innerHTML = '';
  receivedResults = 0;

  const urls = document.getElementById('urls')
    .value
    .split('\n')
    .map(u => u.trim())
    .filter(Boolean);

  if (urls.length === 0) return;

  totalTargets = urls.length;

  // 🔥 Change Ready → Scanning
  emptyState.style.display = 'block';
  emptyTitle.textContent = 'Scanning…';
  emptySubtitle.textContent = 'Targets are being processed';

  await fetch('/scan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      urls,
      email: {
        enabled: emailEnabled.checked,
        address: emailAddress.value
      }
    })
  });
};
