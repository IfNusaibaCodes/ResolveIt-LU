/* Issue form: validation, image preview, and report submission. */
document.addEventListener('DOMContentLoaded', () => {
  const form = document.querySelector('form');
  if (!form || !document.getElementById('title')) return;

  const title = document.getElementById('title');
  const category = document.getElementById('category');
  const locationField = document.getElementById('location');
  const description = document.getElementById('description');
  const imageInput = document.getElementById('image');
  const submitButton = form.querySelector('[type="submit"]');
  let selectedImage = null;
  let submitting = false;

  const notice = document.createElement('div');
  notice.className = 'mx-6 mt-5 rounded-lg px-4 py-3 text-sm';
  notice.hidden = true;
  notice.setAttribute('role', 'status');
  notice.setAttribute('aria-live', 'polite');
  form.parentElement.insertBefore(notice, form);

  const preview = document.createElement('div');
  preview.className = 'mt-3 flex flex-wrap items-start gap-3';
  preview.hidden = true;
  imageInput.parentElement.appendChild(preview);

  function showNotice(message, success = false) {
    notice.textContent = message;
    notice.className = `mx-6 mt-5 rounded-lg border px-4 py-3 text-sm ${success ? 'border-teal-200 bg-teal-50 text-teal-900' : 'border-red-200 bg-red-50 text-red-800'}`;
    notice.hidden = false;
  }

  function clearFieldErrors() {
    form.querySelectorAll('[data-error-for]').forEach(el => el.remove());
    form.querySelectorAll('[aria-invalid="true"]').forEach(el => el.removeAttribute('aria-invalid'));
  }

  function setError(field, message) {
    field.setAttribute('aria-invalid', 'true');
    const error = document.createElement('p');
    error.dataset.errorFor = field.id;
    error.className = 'mt-1 text-xs text-red-700';
    error.textContent = message;
    (field.closest('.space-y-2') || field.parentElement).appendChild(error);
  }

  function validate() {
    clearFieldErrors();
    let valid = true;
    [[title, 'Please enter an issue title.'], [category, 'Please select an issue category.'],
      [locationField, 'Please enter the issue location.'], [description, 'Please describe the issue.']]
      .forEach(([field, message]) => {
        if (!field.value.trim()) { setError(field, message); valid = false; }
      });
    if (!form.querySelector('input[type="radio"]:checked')) {
      const fieldset = form.querySelector('fieldset');
      const error = document.createElement('p');
      error.dataset.errorFor = 'area';
      error.className = 'text-xs text-red-700';
      error.textContent = 'Please select an area type.';
      fieldset.appendChild(error);
      valid = false;
    }
    if (!valid) {
      showNotice('Please correct the highlighted fields before submitting.');
      (form.querySelector('[aria-invalid="true"]') || title).focus();
    }
    return valid;
  }

  imageInput.addEventListener('change', () => {
    const file = imageInput.files?.[0];
    selectedImage = null;
    preview.replaceChildren();
    preview.hidden = true;
    if (!file) return;
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      imageInput.value = '';
      showNotice('Unsupported image type. Please choose JPG, JPEG, PNG, or WEBP.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      imageInput.value = '';
      showNotice('The image must be 5 MB or smaller.');
      return;
    }
    selectedImage = file;
    const img = document.createElement('img');
    img.src = URL.createObjectURL(file);
    img.alt = 'Preview of selected issue image';
    img.className = 'h-28 w-36 rounded-lg border border-stone-200 object-cover';
    img.onload = () => URL.revokeObjectURL(img.src);
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = 'Remove image';
    remove.className = 'rounded-lg border border-stone-300 px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-100';
    remove.addEventListener('click', () => {
      selectedImage = null;
      imageInput.value = '';
      preview.replaceChildren();
      preview.hidden = true;
    });
    preview.append(img, remove);
    preview.hidden = false;
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submitting || !validate()) return;
    submitting = true;
    if (submitButton) { submitButton.disabled = true; submitButton.textContent = 'Submitting…'; }

    let imageKey = null;
    try {
      const reports = window.ResolveItStore.readReports();
      const report = {
        id: `LU-${Date.now().toString(36).toUpperCase()}-${crypto.randomUUID ? crypto.randomUUID().slice(0, 6).toUpperCase() : Math.random().toString(36).slice(2, 8).toUpperCase()}`,
        title: title.value.trim(),
        areaType: form.querySelector('input[type="radio"]:checked').value === 'Yes' ? 'Inside Classroom' : 'Outside Classroom',
        category: category.value,
        location: locationField.value.trim(),
        description: description.value.trim(),
        imageKey: null,
        submittedAt: new Date().toISOString(),
        status: 'Pending'
      };

      if (selectedImage) {
        imageKey = report.id;
        await window.ResolveItStore.putImage(imageKey, selectedImage);
        report.imageKey = imageKey;
      }
      if (!window.ResolveItStore.saveReports([...reports, report])) {
        if (imageKey) await window.ResolveItStore.deleteImage(imageKey);
        throw new Error('Browser storage is full or unavailable. Please remove some browser data and try again.');
      }
      form.reset();
      selectedImage = null;
      preview.replaceChildren();
      preview.hidden = true;
      clearFieldErrors();
      showNotice(`Your report was submitted successfully. Report ID: ${report.id}`, true);
    } catch (error) {
      console.error(error);
      showNotice(error.message || 'Something went wrong. Please try again.');
    } finally {
      submitting = false;
      if (submitButton) { submitButton.disabled = false; submitButton.textContent = 'Submit Report'; }
    }
  });
});
