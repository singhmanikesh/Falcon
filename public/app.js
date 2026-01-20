const resultsDiv = document.getElementById('results');

// SSE
const eventSource = new EventSource('/events');

const emailEnabled = document.getElementById('email-enabled');
const emailAddress = document.getElementById('email-address');

emailEnabled.addEventListener('change', () => {
  emailAddress.disabled = !emailEnabled.checked;
});


function badgeClass(status) {
  if (status === 200) return 'ok';
  if (status === 301 || status === 302) return 'redirect';
  if (status === 401 || status === 403) return 'auth';
  return 'error';
}


// ----- MODAL SETUP -----
const modal = document.getElementById('image-modal');
const modalImage = document.getElementById('modal-image');

// Close modal on clicks
modal.addEventListener('click', () => {
  modal.classList.add('hidden');
  modalImage.src = '';
});

// 🔥 CLICK HANDLER (ADD IT HERE)
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('clickable-screenshot')) {
    modalImage.src = e.target.src;
    modal.classList.remove('hidden');
  }
  if (resultsDiv.children.length > 0) {
  document.getElementById('empty').style.display = 'none';
}

});

// ----- SSE RESULTS -----
eventSource.onmessage = (event) => {
  const data = JSON.parse(event.data);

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
};

// ----- START SCAN BUTTON -----
document.getElementById('start').onclick = async () => {
  resultsDiv.innerHTML = '';

  const urls = document.getElementById('urls')
    .value
    .split('\n')
    .map(u => u.trim())
    .filter(Boolean);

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
