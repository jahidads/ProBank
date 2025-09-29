// Profile Settings logic
// This script wires the Profile Settings modal, loads/saves profile info to localStorage,
// updates header and sidebar elements, and exposes a small API used by the page.

(function(){
    const demoDefaults = {
        name: 'Jahid Hasan',
        email: 'jahid@example.com',
        avatar: 'https://img.icons8.com/fluent/48/test-account.png',
        theme: 'system'
    };

    const STORAGE_KEY = 'bankingAppProfile';

    // DOM
    const settingsBtn = document.getElementById('profileSettingsBtn');
    const modalOverlay = document.getElementById('profileSettingsModal');
    const closeBtn = document.getElementById('profileSettingsClose');
    const cancelBtn = document.getElementById('psCancelBtn');
    const form = document.getElementById('profileSettingsForm');
    const nameInput = document.getElementById('psName');
    const emailInput = document.getElementById('psEmail');
    const avatarInput = document.getElementById('psAvatar');
    const themeSelect = document.getElementById('psTheme');
    const messageEl = document.getElementById('psMessage');

    // elements to update
    const headerMenuName = document.getElementById('headerProfileMenuName');
    const headerMenuEmail = document.getElementById('headerProfileMenuEmail');
    const headerMenuAvatar = document.getElementById('headerProfileMenuAvatar');
    const sbUserName = document.getElementById('sbUserName');
    const sbUserEmail = document.getElementById('sbUserEmail');
    const headerProfileName = document.getElementById('headerProfileName');
    const headerProfileAvatar = document.getElementById('headerProfileAvatar');

    function loadProfile() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return Object.assign({}, demoDefaults);
            return Object.assign({}, demoDefaults, JSON.parse(raw));
        } catch (e) {
            console.error('Failed to load profile from storage', e);
            return Object.assign({}, demoDefaults);
        }
    }

    function saveProfile(profile) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
            return true;
        } catch (e) {
            console.error('Failed to save profile', e);
            return false;
        }
    }

    function openModal() {
        // show overlay
        if (modalOverlay) {
            modalOverlay.style.display = 'flex';
            modalOverlay.setAttribute('aria-hidden', 'false');
        }
        // populate fields
        const p = loadProfile();
        nameInput.value = p.name || '';
        emailInput.value = p.email || '';
        avatarInput.value = p.avatar || '';
        themeSelect.value = p.theme || 'system';
        messageEl.style.display = 'none';

        // focus first input
        nameInput.focus();
    }

    function closeModal() {
        if (modalOverlay) {
            modalOverlay.style.display = 'none';
            modalOverlay.setAttribute('aria-hidden', 'true');
        }
    }

    function isValidEmail(email) {
        return /\S+@\S+\.\S+/.test(email);
    }

    function updateUIWithProfile(p) {
        try {
            if (headerMenuName) headerMenuName.textContent = p.name || '';
            if (headerMenuEmail) headerMenuEmail.textContent = p.email || '';
            if (headerMenuAvatar) headerMenuAvatar.src = p.avatar || demoDefaults.avatar;
            if (sbUserName) sbUserName.textContent = p.name || '';
            if (sbUserEmail) sbUserEmail.textContent = p.email || '';
            if (headerProfileName) headerProfileName.textContent = p.name || '';
            if (headerProfileAvatar) headerProfileAvatar.src = p.avatar || demoDefaults.avatar;
        } catch (e) { /* ignore DOM update errors */ }

        // apply theme selection if available; page may have a theme toggle handler that reads body data-theme
        try {
            const theme = p.theme || 'system';
            if (theme === 'light') document.documentElement.setAttribute('data-theme', 'light');
            else if (theme === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
            else document.documentElement.removeAttribute('data-theme');
        } catch (e) {}
    }

    // event handlers
    if (settingsBtn) settingsBtn.addEventListener('click', (e) => {
        e.preventDefault();
        openModal();
    });

    if (closeBtn) closeBtn.addEventListener('click', (e) => {
        e.preventDefault(); closeModal();
    });
    if (cancelBtn) cancelBtn.addEventListener('click', (e) => { e.preventDefault(); closeModal(); });

    // click outside modal to close
    if (modalOverlay) modalOverlay.addEventListener('click', (e) => {
        if (e.target === modalOverlay) closeModal();
    });

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = nameInput.value.trim();
        const email = emailInput.value.trim();
        const avatar = avatarInput.value.trim();
        const theme = themeSelect.value;

        if (!name) {
            showMessage('Please enter your full name', true);
            nameInput.focus();
            return;
        }
        if (!isValidEmail(email)) {
            showMessage('Please enter a valid email address', true);
            emailInput.focus();
            return;
        }

        const profile = { name, email, avatar: avatar || demoDefaults.avatar, theme };
        const ok = saveProfile(profile);
        if (ok) {
            updateUIWithProfile(profile);
            // sync session-like keys used elsewhere
            try { localStorage.setItem('bankingAppUserName', name); localStorage.setItem('bankingAppUserEmail', email); } catch (e) {}

            // send a small in-app notification if notifications module exists
            try { if (window.__notifications && typeof window.__notifications.pushNotification === 'function') {
                window.__notifications.pushNotification({ title: 'Profile updated', body: `Profile saved for ${name}`, type: 'info', silent: true });
            } } catch (e) {}

            showMessage('Profile updated', false);
            setTimeout(() => { closeModal(); try { settingsBtn && settingsBtn.focus(); } catch(e){} }, 700);
        } else {
            showMessage('Failed to save profile. Please try again.', true);
        }
    });

    function showMessage(text, isError) {
        messageEl.textContent = text;
        messageEl.style.display = 'block';
        messageEl.style.color = isError ? 'var(--error)' : 'var(--primary)';
    }

    // Expose a small API used by the main inline script during init
    window.profileSettings = {
        loadProfile,
        saveProfile,
        updateUIWithProfile,
        applyStoredProfile: function(){
            const p = loadProfile();
            updateUIWithProfile(p);
        }
    };

    // On load, apply stored profile so header/sidebar reflect stored data
    try { window.addEventListener('DOMContentLoaded', () => { window.profileSettings.applyStoredProfile(); }); } catch (e) {}
})();
