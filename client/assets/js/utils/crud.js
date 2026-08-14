document.addEventListener('DOMContentLoaded', () => {
    const addSpecBtn = document.getElementById('add-spec-btn');
    const specContainer = document.getElementById('specs-container');
    if (addSpecBtn && specContainer) {
        const getSpecIcon = (key) => {
            const k = key.toLowerCase().trim();
            if (k.includes('processor') || k.includes('cpu') || k.includes('chip') || k.includes('soc')) {
                return 'memory';
            }
            if (k.includes('display') || k.includes('screen') || k.includes('refresh') || k.includes('resolution')) {
                return 'smartphone';
            }
            if (k.includes('battery') || k.includes('power') || k.includes('charge') || k.includes('charging')) {
                return 'battery_charging_full';
            }
            if (k.includes('camera') || k.includes('lens') || k.includes('video') || k.includes('megapixels')) {
                return 'photo_camera';
            }
            return 'tune';
        };
        const updateSpecRowIcon = (inputEl) => {
            const wrapper = inputEl.closest('.admin-input-wrapper');
            if (!wrapper) return;
            const iconEl = wrapper.querySelector('.admin-input-icon');
            if (iconEl) {
                iconEl.textContent = getSpecIcon(inputEl.value);
            }
        };
        const createSpecRow = (keyVal = '', valueVal = '') => {
            const row = document.createElement('div');
            row.className = 'spec-row';
            row.style.display = 'flex';
            row.style.gap = '0.5rem';
            row.style.marginBottom = '0.5rem';
            row.style.width = '100%';
            const keyWrapper = document.createElement('div');
            keyWrapper.className = 'admin-input-wrapper';
            keyWrapper.style.flex = '1';
            const keyIconSpan = document.createElement('span');
            keyIconSpan.className = 'material-symbols-rounded admin-input-icon';
            keyIconSpan.textContent = getSpecIcon(keyVal);
            const keyInput = document.createElement('input');
            keyInput.type = 'text';
            keyInput.name = 'spec_keys[]';
            keyInput.className = 'admin-search-input';
            keyInput.value = keyVal;
            keyInput.placeholder = 'Key (e.g. Battery)';
            keyInput.style.maxWidth = 'none';
            keyInput.required = true;
            keyWrapper.appendChild(keyIconSpan);
            keyWrapper.appendChild(keyInput);
            const valWrapper = document.createElement('div');
            valWrapper.className = 'admin-input-wrapper';
            valWrapper.style.flex = '1';
            const valIconSpan = document.createElement('span');
            valIconSpan.className = 'material-symbols-rounded admin-input-icon';
            valIconSpan.textContent = 'label';
            const valInput = document.createElement('input');
            valInput.type = 'text';
            valInput.name = 'spec_values[]';
            valInput.className = 'admin-search-input';
            valInput.value = valueVal;
            valInput.placeholder = 'Value (e.g. 5000 mAh)';
            valInput.style.maxWidth = 'none';
            valInput.required = true;
            valWrapper.appendChild(valIconSpan);
            valWrapper.appendChild(valInput);
            const delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'btn-icon btn-delete remove-spec-btn';
            delBtn.style.flexShrink = '0';
            delBtn.setAttribute('aria-label', 'Remove specification row');
            const delIconSpan = document.createElement('span');
            delIconSpan.className = 'material-symbols-rounded';
            delIconSpan.textContent = 'delete';
            delBtn.appendChild(delIconSpan);
            row.appendChild(keyWrapper);
            row.appendChild(valWrapper);
            row.appendChild(delBtn);
            keyInput.addEventListener('input', () => {
                updateSpecRowIcon(keyInput);
            });
            return row;
        };
        specContainer.querySelectorAll('input[name="spec_keys[]"]').forEach(input => {
            input.addEventListener('input', () => {
                updateSpecRowIcon(input);
            });
        });
        addSpecBtn.addEventListener('click', () => {
            const row = createSpecRow();
            specContainer.appendChild(row);
        });
        specContainer.addEventListener('click', (e) => {
            if (e.target.closest('.remove-spec-btn')) {
                e.target.closest('.spec-row').remove();
            }
        });
    }
    const crudForms = document.querySelectorAll('.crud-form');
    crudForms.forEach(form => {
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const action = form.getAttribute('action');
            const redirectUrl = form.getAttribute('data-redirect');
            submitCrudForm(form, action, (data) => {
                showCrudAlert('success', data.message);
                if (redirectUrl) {
                    setTimeout(() => {
                        window.location.href = redirectUrl;
                    }, 1500);
                }
            });
        });
    });
    const nativeSelects = document.querySelectorAll('select.admin-search-input');
    nativeSelects.forEach(select => {
        if (select.dataset.customSelectInitialized) return;
        select.dataset.customSelectInitialized = 'true';
        select.style.display = 'none';
        const wrapper = document.createElement('div');
        wrapper.className = 'custom-select-wrapper';
        const trigger = document.createElement('div');
        trigger.className = 'custom-select-trigger';
        trigger.tabIndex = 0;
        trigger.setAttribute('role', 'combobox');
        trigger.setAttribute('aria-expanded', 'false');
        trigger.setAttribute('aria-haspopup', 'listbox');
        const selectedOption = select.options[select.selectedIndex] || select.options[0];
        trigger.textContent = selectedOption ? selectedOption.textContent : 'Select...';
        const optionsContainer = document.createElement('div');
        optionsContainer.className = 'custom-select-options';
        optionsContainer.setAttribute('role', 'listbox');
        const updateOptions = () => {
            optionsContainer.innerHTML = '';
            Array.from(select.options).forEach((opt, idx) => {
                const optEl = document.createElement('div');
                optEl.className = 'custom-select-option';
                optEl.setAttribute('role', 'option');
                optEl.setAttribute('aria-selected', opt.value === select.value ? 'true' : 'false');
                if (opt.value === select.value) {
                    optEl.classList.add('selected');
                }
                optEl.textContent = opt.textContent;
                optEl.dataset.value = opt.value;
                optEl.dataset.index = idx;
                optEl.addEventListener('click', (e) => {
                    e.stopPropagation();
                    select.value = opt.value;
                    select.dispatchEvent(new Event('change', { bubbles: true }));
                    trigger.textContent = opt.textContent;
                    wrapper.classList.remove('open');
                    trigger.setAttribute('aria-expanded', 'false');
                    optionsContainer.querySelectorAll('.custom-select-option').forEach(el => {
                        el.classList.remove('selected');
                        el.setAttribute('aria-selected', 'false');
                    });
                    optEl.classList.add('selected');
                    optEl.setAttribute('aria-selected', 'true');
                });
                optionsContainer.appendChild(optEl);
            });
        };
        updateOptions();
        select.addEventListener('change', () => {
            const activeOption = select.options[select.selectedIndex];
            if (activeOption) {
                trigger.textContent = activeOption.textContent;
                optionsContainer.querySelectorAll('.custom-select-option').forEach(el => {
                    if (el.dataset.value === select.value) {
                        el.classList.add('selected');
                        el.setAttribute('aria-selected', 'true');
                    } else {
                        el.classList.remove('selected');
                        el.setAttribute('aria-selected', 'false');
                    }
                });
            }
        });
        const toggleDropdown = () => {
            const isOpen = wrapper.classList.contains('open');
            document.querySelectorAll('.custom-select-wrapper').forEach(w => {
                w.classList.remove('open');
                const trg = w.querySelector('.custom-select-trigger');
                if (trg) trg.setAttribute('aria-expanded', 'false');
            });
            if (!isOpen) {
                wrapper.classList.add('open');
                trigger.setAttribute('aria-expanded', 'true');
            }
        };
        trigger.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleDropdown();
        });
        trigger.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                toggleDropdown();
            } else if (e.key === 'Escape') {
                wrapper.classList.remove('open');
                trigger.setAttribute('aria-expanded', 'false');
            } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                if (!wrapper.classList.contains('open')) {
                    toggleDropdown();
                    return;
                }
                const options = select.options;
                let nextIdx = select.selectedIndex + (e.key === 'ArrowDown' ? 1 : -1);
                if (nextIdx >= 0 && nextIdx < options.length) {
                    select.selectedIndex = nextIdx;
                    select.dispatchEvent(new Event('change', { bubbles: true }));
                }
            }
        });
        select.parentNode.insertBefore(wrapper, select.nextSibling);
        wrapper.appendChild(trigger);
        wrapper.appendChild(optionsContainer);
    });
    document.addEventListener('click', () => {
        document.querySelectorAll('.custom-select-wrapper').forEach(w => w.classList.remove('open'));
    });
});
function submitForm(formElement, endpoint, onSuccess) {
    const submitBtn = formElement.querySelector('button[type="submit"]');
    const alertContainer = document.getElementById('alert-container');
    if (alertContainer) {
        alertContainer.innerHTML = '';
    }
    const originalBtnHTML = submitBtn ? submitBtn.innerHTML : '';
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = `<span class="btn-loader"></span> Processing...`;
    }
    const formData = new FormData(formElement);
    const csrfToken = formElement.querySelector('input[name="csrf_token"]')?.value ||
                      document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
    fetch(endpoint, {
        method: 'POST',
        body: formData,
        headers: {
            'X-CSRF-Token': csrfToken || ''
        }
    })
    .then(async (response) => {
        const isJson = response.headers.get('content-type')?.includes('application/json');
        const data = isJson ? await response.json() : null;
        if (!response.ok) {
            const errorMsg = (data && data.message) ? data.message : `HTTP error: ${response.status}`;
            throw new Error(errorMsg);
        }
        return data;
    })
    .then((data) => {
        if (data && data.success) {
            onSuccess(data);
        } else {
            const errorMsg = data && data.message ? data.message : 'Action failed.';
            showAlert('error', errorMsg);
            if (submitBtn) restoreButtonState(submitBtn, originalBtnHTML);
        }
    })
    .catch((error) => {
        console.error('API Error:', error);
        showAlert('error', error.message || 'An unexpected error occurred. Please try again.');
        if (submitBtn) restoreButtonState(submitBtn, originalBtnHTML);
    });
}

function restoreButtonState(btn, originalHTML) {
    if (btn) {
        btn.disabled = false;
        btn.innerHTML = originalHTML;
    }
}

function showAlert(type, message) {
    if (window.showToast) {
        window.showToast(message, type);
        return;
    }
    const alertContainer = document.getElementById('alert-container');
    if (!alertContainer) {
        alert(message);
        return;
    }
    const icons = { success: 'check_circle', error: 'error', info: 'info' };
    const icon = icons[type] || 'info';
    const alertEl = document.createElement('div');
    alertEl.className = `alert alert-${type}`;
    alertEl.innerHTML = `<span class="alert-icon">${icon}</span><span>${message}</span>`;
    alertContainer.innerHTML = '';
    alertContainer.appendChild(alertEl);
}

const submitCrudForm = submitForm;
const restoreBtnState = restoreButtonState;
const showCrudAlert = showAlert;
