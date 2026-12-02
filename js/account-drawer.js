(function () {
    const SUPABASE_URL = 'https://lkuxydsjurvxobkxbxdn.supabase.co';
    const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_9wVuwMJHP2gGn3IJA9Gpmw_6sMYF1Kb';

    const supabaseClient = (window.supabase && SUPABASE_URL.startsWith('https://'))
        ? window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY)
        : null;

    window.zaccardSupabase = supabaseClient;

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

    let currentUser = null;

    function notifyAuthChanged(user) {
        currentUser = user || null;
        window.zaccardCurrentUser = currentUser;
        renderAccountState();
        document.dispatchEvent(new CustomEvent('zaccard:auth-changed', {
            detail: { user: currentUser }
        }));
    }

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

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function renderAccountState() {
        const loggedIn = Boolean(currentUser);
        const meta = (currentUser && currentUser.user_metadata) || {};
        const prenom = meta.prenom || 'Membre';
        const nom = meta.nom || '';
        const sexe = meta.sexe || 'Non renseigné';
        const lieu = meta.lieu || 'Non renseigné';
        const phoneText = meta.telephone && String(meta.telephone).trim()
            ? String(meta.telephone).trim()
            : 'Non renseigné';

        if (triggerBtn) {
            triggerBtn.classList.toggle('is-connected', loggedIn);
            triggerBtn.setAttribute(
                'aria-label',
                loggedIn ? `Compte de ${prenom} ${nom}`.trim() : 'Mon compte'
            );
        }

        if (!drawer || !backdrop) return;

        if (loggedIn && currentUser) {
            if (guestView) guestView.hidden = true;
            if (memberView) memberView.hidden = false;

            if (greetingEl) {
                greetingEl.textContent = `Bonjour, ${prenom} ${nom}`.trim();
            }

            if (summaryEl) {
                summaryEl.innerHTML = `
                    <div class="account-summary-row">
                        <span class="account-summary-key">Nom complet</span>
                        <span class="account-summary-val">${escapeHtml(`${prenom} ${nom}`.trim())}</span>
                    </div>
                    <div class="account-summary-row">
                        <span class="account-summary-key">E-mail</span>
                        <span class="account-summary-val">${escapeHtml(currentUser.email)}</span>
                    </div>
                    <div class="account-summary-row">
                        <span class="account-summary-key">Sexe</span>
                        <span class="account-summary-val">${escapeHtml(sexe)}</span>
                    </div>
                    <div class="account-summary-row">
                        <span class="account-summary-key">Ville / Pays</span>
                        <span class="account-summary-val">${escapeHtml(lieu)}</span>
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

    async function syncSession() {
        if (!supabaseClient) {
            notifyAuthChanged(null);
            return;
        }
        const { data } = await supabaseClient.auth.getUser();
        const user = (data && data.user) ? data.user : null;
        notifyAuthChanged(user);
    }

    function openDrawer() {
        if (!drawer || !backdrop) return;
        syncSession();
        drawer.classList.add('is-open');
        backdrop.classList.add('is-open');
        document.body.classList.add('account-drawer-open');
        drawer.setAttribute('aria-hidden', 'false');
    }

    function closeDrawer() {
        if (!drawer || !backdrop) return;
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
    if (backdrop) backdrop.addEventListener('click', closeDrawer);

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && drawer && drawer.classList.contains('is-open')) {
            closeDrawer();
        }
    });

    tabs.forEach((btn) => {
        btn.addEventListener('click', () => {
            setTab(btn.getAttribute('data-account-tab'));
        });
    });

    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (loginMessage) loginMessage.textContent = '';

            if (!supabaseClient) {
                if (loginMessage) loginMessage.textContent = 'Configuration Supabase incomplète (URL manquante).';
                return;
            }

            const email = document.getElementById('loginEmail').value.trim();
            const password = document.getElementById('loginPassword').value;

            if (!email || !password) {
                if (loginMessage) loginMessage.textContent = 'Veuillez renseigner votre e-mail et votre mot de passe.';
                return;
            }

            const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
            if (error) {
                if (loginMessage) {
                    loginMessage.textContent = error.message.toLowerCase().includes('confirm')
                        ? 'Votre adresse e-mail n’a pas encore été confirmée. Vérifiez votre boîte mail.'
                        : 'E-mail ou mot de passe incorrect.';
                }
                return;
            }

            loginForm.reset();
            notifyAuthChanged(data.user);
        });
    }

    if (registerForm) {
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (registerMessage) registerMessage.textContent = '';

            if (!supabaseClient) {
                registerMessage.textContent = 'Configuration Supabase incomplète (URL manquante).';
                return;
            }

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

            const { data, error } = await supabaseClient.auth.signUp({
                email,
                password,
                options: {
                    data: { nom, prenom, sexe, telephone, lieu, cart: [] },
                    emailRedirectTo: window.location.origin + window.location.pathname
                }
            });

            if (error) {
                registerMessage.textContent = error.message;
                return;
            }

            registerForm.reset();
            updatePasswordUI('');

            if (data && data.session) {
                notifyAuthChanged(data.user);
            } else {
                setTab('login');
                if (loginMessage) {
                    loginMessage.textContent = 'Compte créé : un e-mail de confirmation vient d’être envoyé. Cliquez sur le lien reçu puis connectez-vous.';
                }
            }
        });
    }

    if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
            if (supabaseClient) {
                await supabaseClient.auth.signOut();
            }
            setTab('login');
            notifyAuthChanged(null);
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

    if (supabaseClient) {
        supabaseClient.auth.onAuthStateChange((_event, session) => {
            const user = (session && session.user) ? session.user : null;
            notifyAuthChanged(user);
        });
    }

    syncSession();
})();