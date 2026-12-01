(function () {
    const STORAGE_USER_KEY = 'zaccard_member_account_v1';
    const STORAGE_SESSION_KEY = 'zaccard_member_logged_in_v1';

    const triggerBtn = document.getElementById('accountTriggerBtn');
    const backdrop = document.getElementById('accountBackdrop');
    const drawer = document.getElementById('accountDrawer');
    const closeBtn = document.getElementById('accountCloseBtn');

    const tabs = document.querySelectorAll('[data-account-tab]');
    const loginForm = document.getElementById('accountLoginForm');
    const registerForm = document.getElementById('accountRegisterForm');
    const loginMessage = document.getElementById('accountLoginMessage');
    const registerMessage = document.getElementById('accountRegisterMessage');

    const regPasswordInput = document.getElementById('regPassword');
    const strengthBar = document.getElementById('passwordStrengthBar');
    const strengthText = document.getElementById('passwordStrengthText');

    const guestView = document.getElementById('accountGuestView');
    const memberView = document.getElementById('accountMemberView');
    const greetingEl = document.getElementById('accountGreeting');
    const summaryEl = document.getElementById('accountSummary');
    const openCartFromAccountBtn = document.getElementById('openCartFromAccountBtn');
    const logoutBtn = document.getElementById('accountLogoutBtn');

    if (!drawer || !backdrop) return;

    function evaluatePassword(pwd) {
        const hasMinLength = pwd.length >= 8;
        const hasUpper = /[A-Z]/.test(pwd);
        const hasLower = /[a-z]/.test(pwd);
        const hasDigit = /\d/.test(pwd);

        const isValid = hasMinLength && hasUpper && hasLower && hasDigit;

        if (!pwd) {
            return {
                level: 'empty',
                isValid: false,
                label: '8 caractères minimum, 1 majuscule et 1 chiffre'
            };
        }

        if (isValid) {
            return {
                level: 'strong',
                isValid: true,
                label: 'Mot de passe robuste — prêt pour la création du compte'
            };
        }

        if (hasMinLength && (hasUpper || hasDigit)) {
            const missing = [];
            if (!hasUpper) missing.push('1 majuscule');
            if (!hasLower) missing.push('1 minuscule');
            if (!hasDigit) missing.push('1 chiffre');
            return {
                level: 'medium',
                isValid: false,
                label: `Mot de passe moyen — ajoutez ${missing.join(' et ')}`
            };
        }

        return {
            level: 'weak',
            isValid: false,
            label: 'Mot de passe trop faible — 8 caractères min., 1 majuscule et 1 chiffre'
        };
    }

    function updatePasswordUI(pwd) {
        if (!strengthBar || !strengthText) return;
        const status = evaluatePassword(pwd);

        strengthBar.classList.remove('is-weak', 'is-medium', 'is-strong');
        strengthText.classList.remove('is-weak', 'is-medium', 'is-strong');

        if (status.level !== 'empty') {
            strengthBar.classList.add(`is-${status.level}`);
            strengthText.classList.add(`is-${status.level}`);
        }

        strengthText.textContent = status.label;
    }

    if (regPasswordInput) {
        regPasswordInput.addEventListener('input', () => {
            updatePasswordUI(regPasswordInput.value);
        });
    }

    function getSavedAccount() {
        try {
            const raw = localStorage.getItem(STORAGE_USER_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch (err) {
            return null;
        }
    }

    function isLoggedIn() {
        return localStorage.getItem(STORAGE_SESSION_KEY) === 'true';
    }

    function setTab(tabName) {
        tabs.forEach((btn) => {
            const active = btn.getAttribute('data-account-tab') === tabName;
            btn.classList.toggle('is-active', active);
            btn.setAttribute('aria-selected', String(active));
        });

        if (loginForm) loginForm.hidden = tabName !== 'login';
        if (registerForm) registerForm.hidden = tabName !== 'register';
        if (loginMessage) loginMessage.textContent = '';
        if (registerMessage) registerMessage.textContent = '';
    }

    function renderAccountState() {
        const account = getSavedAccount();
        const loggedIn = Boolean(account && isLoggedIn());

        if (triggerBtn) {
            triggerBtn.classList.toggle('is-connected', loggedIn);
            triggerBtn.setAttribute(
                'aria-label',
                loggedIn ? `Compte de ${account.prenom} ${account.nom}` : 'Mon compte'
            );
        }

        if (loggedIn && account) {
            if (guestView) guestView.hidden = true;
            if (memberView) memberView.hidden = false;

            if (greetingEl) {
                greetingEl.textContent = `Bonjour, ${account.prenom} ${account.nom}`;
            }

            if (summaryEl) {
                const phoneText = account.telephone && account.telephone.trim()
                    ? account.telephone.trim()
                    : 'Non renseigné';

                summaryEl.innerHTML = `
                    <div class="account-summary-row">
                        <span class="account-summary-key">Nom complet</span>
                        <span class="account-summary-val">${escapeHtml(account.prenom)} ${escapeHtml(account.nom)}</span>
                    </div>
                    <div class="account-summary-row">
                        <span class="account-summary-key">E-mail</span>
                        <span class="account-summary-val">${escapeHtml(account.email)}</span>
                    </div>
                    <div class="account-summary-row">
                        <span class="account-summary-key">Sexe</span>
                        <span class="account-summary-val">${escapeHtml(account.sexe)}</span>
                    </div>
                    <div class="account-summary-row">
                        <span class="account-summary-key">Ville / Pays</span>
                        <span class="account-summary-val">${escapeHtml(account.lieu)}</span>
                    </div>
                    <div class="account-summary-row">
                        <span class="account-summary-key">Téléphone</span>
                        <span class="account-summary-val">${escapeHtml(phoneText)}</span>
                    </div>
                `;
            }
        } else {
            if (guestView) guestView.hidden = false;
            if (memberView) memberView.hidden = true;
        }
    }

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function openDrawer() {
        renderAccountState();
        drawer.classList.add('is-open');
        backdrop.classList.add('is-open');
        document.body.classList.add('account-drawer-open');
        drawer.setAttribute('aria-hidden', 'false');
    }

    function closeDrawer() {
        drawer.classList.remove('is-open');
        backdrop.classList.remove('is-open');
        document.body.classList.remove('account-drawer-open');
        drawer.setAttribute('aria-hidden', 'true');
    }

    if (triggerBtn) {
        triggerBtn.addEventListener('click', (e) => {
            e.preventDefault();
            openDrawer();
        });
    }

    if (closeBtn) closeBtn.addEventListener('click', closeDrawer);
    backdrop.addEventListener('click', closeDrawer);

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && drawer.classList.contains('is-open')) {
            closeDrawer();
        }
    });

    tabs.forEach((btn) => {
        btn.addEventListener('click', () => {
            setTab(btn.getAttribute('data-account-tab'));
        });
    });

    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            if (loginMessage) loginMessage.textContent = '';

            const email = document.getElementById('loginEmail').value.trim().toLowerCase();
            const password = document.getElementById('loginPassword').value;
            const saved = getSavedAccount();

            if (!email || !password) {
                if (loginMessage) loginMessage.textContent = 'Veuillez renseigner votre e-mail et votre mot de passe.';
                return;
            }

            if (!saved || saved.email.toLowerCase() !== email || saved.password !== password) {
                if (loginMessage) {
                    loginMessage.textContent = 'Identifiants introuvables. Vérifiez votre saisie ou créez un compte.';
                }
                return;
            }

            localStorage.setItem(STORAGE_SESSION_KEY, 'true');
            loginForm.reset();
            renderAccountState();
        });
    }

    if (registerForm) {
        registerForm.addEventListener('submit', (e) => {
            e.preventDefault();
            if (registerMessage) registerMessage.textContent = '';

            const nom = document.getElementById('regNom').value.trim();
            const prenom = document.getElementById('regPrenom').value.trim();
            const genderInput = registerForm.querySelector('input[name="regSexe"]:checked');
            const sexe = genderInput ? genderInput.value : '';
            const email = document.getElementById('regEmail').value.trim();
            const password = regPasswordInput ? regPasswordInput.value : '';
            const telephone = document.getElementById('regTelephone').value.trim();
            const lieu = document.getElementById('regLieu').value.trim();
            const captchaChecked = document.getElementById('regCaptcha').checked;

            if (!nom || !prenom) {
                registerMessage.textContent = 'Veuillez indiquer votre nom et votre prénom.';
                return;
            }

            if (!sexe) {
                registerMessage.textContent = 'Veuillez sélectionner Homme ou Femme.';
                return;
            }

            if (!email) {
                registerMessage.textContent = 'Veuillez renseigner votre adresse e-mail.';
                return;
            }

            const pwdCheck = evaluatePassword(password);
            if (!pwdCheck.isValid) {
                registerMessage.textContent = 'Mot de passe insuffisant : 8 caractères minimum avec au moins 1 majuscule, 1 minuscule et 1 chiffre.';
                updatePasswordUI(password);
                return;
            }

            if (!lieu) {
                registerMessage.textContent = 'Veuillez indiquer votre ville ou pays.';
                return;
            }

            if (!captchaChecked) {
                registerMessage.textContent = 'Veuillez cocher la vérification « Je ne suis pas un robot ».';
                return;
            }

            const newAccount = {
                nom,
                prenom,
                sexe,
                email,
                password,
                telephone,
                lieu
            };

            localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(newAccount));
            localStorage.setItem(STORAGE_SESSION_KEY, 'true');
            registerForm.reset();
            updatePasswordUI('');
            renderAccountState();
        });
    }

    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            localStorage.setItem(STORAGE_SESSION_KEY, 'false');
            setTab('login');
            renderAccountState();
        });
    }

    if (openCartFromAccountBtn) {
        openCartFromAccountBtn.addEventListener('click', () => {
            closeDrawer();
            const cartTrigger = document.querySelector('[data-open-cart]');
            if (cartTrigger) {
                setTimeout(() => cartTrigger.click(), 180);
            }
        });
    }

    renderAccountState();
})();