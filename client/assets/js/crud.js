document.addEventListener('DOMContentLoaded', () => {
    // Dynamic specifications list builder for Products Add/Edit pages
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
            
            const keyIcon = getSpecIcon(keyVal);
            
            row.innerHTML = `
                <div class="admin-input-wrapper" style="flex: 1;">
                    <span class="material-symbols-rounded admin-input-icon">${keyIcon}</span>
                    <input type="text" name="spec_keys[]" class="admin-search-input" value="${keyVal}" placeholder="Key (e.g. Battery)" style="max-width: none;" required>
                </div>
                <div class="admin-input-wrapper" style="flex: 1;">
                    <span class="material-symbols-rounded admin-input-icon">label</span>
                    <input type="text" name="spec_values[]" class="admin-search-input" value="${valueVal}" placeholder="Value (e.g. 5000 mAh)" style="max-width: none;" required>
                </div>
                <button type="button" class="btn-icon btn-delete remove-spec-btn" style="flex-shrink: 0;">
                    <span class="material-symbols-rounded">delete</span>
                </button>
            `;

            // Listen to key changes to update icon dynamically
            const keyInput = row.querySelector('input[name="spec_keys[]"]');
            keyInput.addEventListener('input', () => {
                updateSpecRowIcon(keyInput);
            });

            return row;
        };

        // Attach dynamic icon listener to existing rows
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

    // Bind generic AJAX forms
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

    // Custom Dropdown converter for select elements
    const nativeSelects = document.querySelectorAll('select.admin-search-input');
    
    nativeSelects.forEach(select => {
        if (select.dataset.customSelectInitialized) return;
        select.dataset.customSelectInitialized = 'true';
        
        select.style.display = 'none';
        
        const wrapper = document.createElement('div');
        wrapper.className = 'custom-select-wrapper';
        
        const trigger = document.createElement('div');
        trigger.className = 'custom-select-trigger';
        
        const selectedOption = select.options[select.selectedIndex] || select.options[0];
        trigger.textContent = selectedOption ? selectedOption.textContent : 'Select...';
        
        const optionsContainer = document.createElement('div');
        optionsContainer.className = 'custom-select-options';
        
        const updateOptions = () => {
            optionsContainer.innerHTML = '';
            Array.from(select.options).forEach((opt, idx) => {
                const optEl = document.createElement('div');
                optEl.className = 'custom-select-option';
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
                    
                    optionsContainer.querySelectorAll('.custom-select-option').forEach(el => el.classList.remove('selected'));
                    optEl.classList.add('selected');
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
                    } else {
                        el.classList.remove('selected');
                    }
                });
            }
        });
        
        trigger.addEventListener('click', (e) => {
            e.stopPropagation();
            document.querySelectorAll('.custom-select-wrapper').forEach(w => {
                if (w !== wrapper) w.classList.remove('open');
            });
            wrapper.classList.toggle('open');
        });
        
        select.parentNode.insertBefore(wrapper, select.nextSibling);
        wrapper.appendChild(trigger);
        wrapper.appendChild(optionsContainer);
    });
    
    document.addEventListener('click', () => {
        document.querySelectorAll('.custom-select-wrapper').forEach(w => w.classList.remove('open'));
    });
});

function submitCrudForm(formElement, endpoint, onSuccess) {
    const submitBtn = formElement.querySelector('button[type="submit"]');
    const alertContainer = document.getElementById('alert-container');
    
    if (alertContainer) {
        alertContainer.innerHTML = '';
    }

    const originalBtnHTML = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = `<span class="btn-loader"></span> Saving...`;

    const formData = new FormData(formElement);
    const csrfToken = formElement.querySelector('input[name="csrf_token"]')?.value;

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
            const errorMsg = (data && data.message) ? data.message : `Server returned error status ${response.status}`;
            throw new Error(errorMsg);
        }

        return data;
    })
    .then((data) => {
        if (data && data.success) {
            onSuccess(data);
        } else {
            const errorMsg = data && data.message ? data.message : 'Save operation failed.';
            showCrudAlert('error', errorMsg);
            restoreBtnState(submitBtn, originalBtnHTML);
        }
    })
    .catch((error) => {
        console.error('CRUD API Error:', error);
        showCrudAlert('error', error.message || 'A network error occurred. Please try again.');
        restoreBtnState(submitBtn, originalBtnHTML);
    });
}

function restoreBtnState(btn, originalHTML) {
    btn.disabled = false;
    btn.innerHTML = originalHTML;
}

function showCrudAlert(type, message) {
    const alertContainer = document.getElementById('alert-container');
    if (!alertContainer) return;

    const icons = {
        success: 'check_circle',
        error: 'error',
        info: 'info'
    };

    const alertEl = document.createElement('div');
    alertEl.className = `alert alert-${type}`;
    alertEl.innerHTML = `
        <span class="alert-icon">${icons[type] || 'info'}</span>
        <span>${message}</span>
    `;
    alertContainer.innerHTML = '';
    alertContainer.appendChild(alertEl);
    
    // Scroll alert into view
    alertContainer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}
