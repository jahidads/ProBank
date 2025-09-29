// Accessible sidebar toggle behavior
(function(){
    const hamburger = document.getElementById('hamburgerBtn');
    const sidebar = document.getElementById('appSidebar');
    const overlay = document.getElementById('sidebarOverlay');
    const closeBtn = document.getElementById('closeSidebar');
    const sbSend = document.getElementById('sbSendMoney');
    const sbAdd = document.getElementById('sbAddMoney');

    if (!hamburger || !sidebar || !overlay) return;

    const focusableSelector = 'a, button, input, [tabindex]:not([tabindex="-1"])';

    function openSidebar() {
        sidebar.classList.add('open');
        overlay.classList.add('active');
        sidebar.setAttribute('aria-hidden', 'false');
        hamburger.setAttribute('aria-expanded', 'true');
        overlay.addEventListener('click', closeSidebar);
        document.addEventListener('keydown', handleKeydown);
        // Move focus to first focusable element inside
        const first = sidebar.querySelector(focusableSelector);
        if (first) first.focus();
    }

    function closeSidebar() {
        sidebar.classList.remove('open');
        overlay.classList.remove('active');
        sidebar.setAttribute('aria-hidden', 'true');
        hamburger.setAttribute('aria-expanded', 'false');
        overlay.removeEventListener('click', closeSidebar);
        document.removeEventListener('keydown', handleKeydown);
        hamburger.focus();
    }

    function handleKeydown(e) {
        if (e.key === 'Escape') {
            closeSidebar();
            return;
        }

        // Basic focus trap: keep focus inside sidebar when open
        if (e.key === 'Tab' && sidebar.classList.contains('open')) {
            const focusables = Array.from(sidebar.querySelectorAll(focusableSelector)).filter(el => !el.hasAttribute('disabled'));
            if (focusables.length === 0) return;
            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        }
    }

    hamburger.addEventListener('click', function(){
        if (sidebar.classList.contains('open')) {
            closeSidebar();
        } else {
            openSidebar();
        }
    });

    if (closeBtn) closeBtn.addEventListener('click', closeSidebar);

    // wire quick actions to existing modals if available
    if (sbSend) sbSend.addEventListener('click', () => {
        try { document.getElementById('sendMoneyModal').classList.add('active'); } catch(e){}
        closeSidebar();
        setTimeout(()=>{ const el = document.getElementById('sendAmount'); if (el) el.focus(); }, 150);
    });

    if (sbAdd) sbAdd.addEventListener('click', () => {
        try { document.getElementById('addMoneyModal').classList.add('active'); } catch(e){}
        closeSidebar();
        setTimeout(()=>{ const el = document.getElementById('addAmount'); if (el) el.focus(); }, 150);
    });

    // Close sidebar when navigation links are clicked (single page behavior)
    const navLinks = sidebar.querySelectorAll('a[data-section]');
    navLinks.forEach(a => a.addEventListener('click', (e) => {
        // let existing SPA code handle navigation
        closeSidebar();
    }));
})();
