(function () {
  const navToggle = document.getElementById('nav-toggle');
  const navLinks = document.getElementById('nav-links');
  if (navToggle && navLinks) {
    navToggle.addEventListener('click', () => {
      navLinks.classList.toggle('is-open');
    });
  }

  document.querySelectorAll('.nav-dropdown-toggle').forEach((toggle) => {
    toggle.addEventListener('click', function () {
      this.parentElement.classList.toggle('is-open');
    });
  });

  const copyBtn = document.getElementById('copy-referral');
  const referralInput = document.getElementById('referral-link');
  if (copyBtn && referralInput) {
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(referralInput.value);
        const prev = copyBtn.textContent;
        copyBtn.textContent = 'Copied';
        setTimeout(() => { copyBtn.textContent = prev; }, 1200);
      } catch (error) {
        referralInput.select();
      }
    });
  }

  const forms = document.querySelectorAll('form[data-submit-type]');
  forms.forEach((form) => {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const payload = Object.fromEntries(new FormData(form).entries());
      const endpoint = form.dataset.endpoint;
      const method = form.dataset.method || 'POST';
      const successMessage = form.dataset.success || 'Submitted successfully.';
      const statusEl = form.querySelector('[data-status]');
      const submitBtn = form.querySelector('button[type="submit"]');

      if (submitBtn) submitBtn.disabled = true;
      if (statusEl) {
        statusEl.textContent = 'Submitting...';
        statusEl.className = 'form-status is-loading';
      }

      try {
        const response = await fetch(endpoint, {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await response.json();

        if (\!response.ok) {
          throw new Error(data.error || 'Request failed.');
        }

        if (statusEl) {
          statusEl.textContent = data.message || successMessage;
          statusEl.className = 'form-status is-success';
        } else {
          window.alert(data.message || successMessage);
        }
        form.reset();
      } catch (error) {
        if (statusEl) {
          statusEl.textContent = error.message || 'Something went wrong.';
          statusEl.className = 'form-status is-error';
        } else {
          window.alert(error.message || 'Something went wrong.');
        }
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  });
})();
