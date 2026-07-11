document.addEventListener('DOMContentLoaded', () => {
    // 1. Bind Registration Form
    const registerForm = document.getElementById('register-form');
    if (registerForm) {
        registerForm.addEventListener('submit', (e) => {
            e.preventDefault();
            
            const fullname = document.getElementById('fullname').value.trim();
            const email = document.getElementById('email').value.trim();
            const password = document.getElementById('password').value;
            const confirmPassword = document.getElementById('confirm_password').value;
            
            // Client-side validations
            if (password !== confirmPassword) {
                showAlert('error', 'Passwords do not match.');
                return;
            }

            if (password.length < 8) {
                showAlert('error', 'Password must be at least 8 characters long.');
                return;
            }

            submitForm(registerForm, '../api/auth/register.php', (data) => {
                showAlert('success', data.message);
                registerForm.reset();
                // Optionally redirect to login after a brief delay
                setTimeout(() => {
                    window.location.href = 'login.php';
                }, 1800);
            });
        });
    }

    // 2. Bind Login Form
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            submitForm(loginForm, '../api/auth/login.php', (data) => {
                showAlert('success', data.message);
                if (data.redirect) {
                    setTimeout(() => {
                        window.location.href = data.redirect;
                    }, 1000);
                }
            });
        });
    }

    // 3. Bind Forgot Password Form
    const forgotPasswordForm = document.getElementById('forgot-password-form');
    if (forgotPasswordForm) {
        forgotPasswordForm.addEventListener('submit', (e) => {
            e.preventDefault();
            submitForm(forgotPasswordForm, '../api/auth/forgot-password.php', (data) => {
                showAlert('success', data.message);
                forgotPasswordForm.reset();

                // If in local/dev environment, display the simulated email reset link directly in UI for testing convenience
                if (data.debug_link) {
                    const debugContainer = document.createElement('div');
                    debugContainer.style.marginTop = '15px';
                    debugContainer.innerHTML = `
                        <div class="alert alert-info">
                            <span class="alert-icon">info</span>
                            <div>
                                <strong>Local Sandbox Mode:</strong> Click below to verify password reset:<br>
                                <a href="${data.debug_link}" style="color: #1d4ed8; text-decoration: underline; font-weight: 600;">Reset Password Now</a>
                            </div>
                        </div>
                    `;
                    document.getElementById('alert-container').appendChild(debugContainer);
                }
            });
        });
    }

    // 4. Bind Reset Password Form
    const resetPasswordForm = document.getElementById('reset-password-form');
    if (resetPasswordForm) {
        resetPasswordForm.addEventListener('submit', (e) => {
            e.preventDefault();
            
            const password = document.getElementById('password').value;
            const confirmPassword = document.getElementById('confirm_password').value;
            
            if (password !== confirmPassword) {
                showAlert('error', 'Passwords do not match.');
                return;
            }

            if (password.length < 8) {
                showAlert('error', 'Password must be at least 8 characters long.');
                return;
            }

            submitForm(resetPasswordForm, '../api/auth/reset-password.php', (data) => {
                showAlert('success', data.message);
                resetPasswordForm.reset();
                setTimeout(() => {
                    window.location.href = 'login.php';
                }, 2000);
            });
        });
    }
});

// Helper function to submit forms via Fetch AJAX
function submitForm(formElement, endpoint, onSuccess) {
    const submitBtn = formElement.querySelector('button[type="submit"]');
    const alertContainer = document.getElementById('alert-container');
    
    // Clear previous alerts
    if (alertContainer) {
        alertContainer.innerHTML = '';
    }

    // Set loading state on button
    const originalBtnHTML = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = `<span class="btn-loader"></span> Processing...`;

    const formData = new FormData(formElement);

    // Read CSRF token from form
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
            restoreButtonState(submitBtn, originalBtnHTML);
        }
    })
    .catch((error) => {
        console.error('API Error:', error);
        showAlert('error', error.message || 'An unexpected server error occurred. Please try again.');
        restoreButtonState(submitBtn, originalBtnHTML);
    });
}

// Restore Button State
function restoreButtonState(btn, originalHTML) {
    btn.disabled = false;
    btn.innerHTML = originalHTML;
}

// Display Beautiful Banner Alerts
function showAlert(type, message) {
    const alertContainer = document.getElementById('alert-container');
    if (!alertContainer) return;

    // Map alert icons
    const icons = {
        success: 'check_circle',
        error: 'error',
        info: 'info'
    };

    const icon = icons[type] || 'info';

    // Create the alert element
    const alertEl = document.createElement('div');
    alertEl.className = `alert alert-${type}`;
    alertEl.innerHTML = `
        <span class="alert-icon">${icon}</span>
        <span>${message}</span>
    `;

    // Clear previous and insert new alert
    alertContainer.innerHTML = '';
    alertContainer.appendChild(alertEl);
}
