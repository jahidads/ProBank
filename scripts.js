// Global UI behaviors and modal handling (minimal, accessible)
(function(){
    // Utilities
    function qs(id){ return document.getElementById(id); }
    function on(sel, evt, cb){ const el = qs(sel); if (el) el.addEventListener(evt, cb); }

    // Upgrade modal elements
    const headerUpgradeBtn = qs('headerUpgradeBtn');
    const sidebarUpgradeBtn = qs('sidebarUpgradeBtn');
    const upgradeModal = qs('upgradePlanModal');
    const upgradeForm = qs('upgradeForm');
    const upgradeCloseBtn = qs('upgradeCloseBtn');
    const cancelUpgradeBtn = qs('cancelUpgradeBtn');
    const upgradeMessage = qs('upgradeMessage');

    const focusableSelector = 'a, button, input, select, textarea, [tabindex]:not([tabindex="-1"])';
    let lastFocused = null;
    let selectedPlan = null;

    function openModal(modal){
        if (!modal) return;
        lastFocused = document.activeElement;
        modal.classList.add('active');
        modal.setAttribute('aria-hidden','false');
        // focus first focusable element in modal
        setTimeout(()=>{
            const first = modal.querySelector(focusableSelector);
            if (first) first.focus();
        }, 120);
        document.addEventListener('keydown', handleKeydown);
    }

    function closeModal(modal){
        if (!modal) return;
        modal.classList.remove('active');
        modal.setAttribute('aria-hidden','true');
        document.removeEventListener('keydown', handleKeydown);
        if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
    }

    function handleKeydown(e){
        if (e.key === 'Escape') {
            // close any open modal
            const openModal = document.querySelector('.modal-overlay.active');
            if (openModal) closeModal(openModal);
        }

        // focus trap if upgrade modal is open
        if (upgradeModal && upgradeModal.classList.contains('active') && e.key === 'Tab'){
            const focusables = Array.from(upgradeModal.querySelectorAll(focusableSelector)).filter(el => !el.hasAttribute('disabled'));
            if (focusables.length === 0) return;
            const first = focusables[0];
            const last = focusables[focusables.length -1];
            if (e.shiftKey && document.activeElement === first){
                e.preventDefault(); last.focus();
            } else if (!e.shiftKey && document.activeElement === last){
                e.preventDefault(); first.focus();
            }
        }
    }

    // Openers
    if (headerUpgradeBtn) headerUpgradeBtn.addEventListener('click', () => openModal(upgradeModal));
    if (sidebarUpgradeBtn) sidebarUpgradeBtn.addEventListener('click', () => openModal(upgradeModal));

    // Plan card interactions
    function bindPlanCards(){
        const cards = upgradeModal ? Array.from(upgradeModal.querySelectorAll('.plan-card')) : [];
        cards.forEach(card => {
            const plan = card.getAttribute('data-plan');
            // click to select
            card.addEventListener('click', () => selectPlan(plan));
            // keyboard support
            card.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectPlan(plan); }
            });
        });
        // default selection from storage
        try { selectedPlan = localStorage.getItem('probank_plan') || 'starter'; } catch(e){ selectedPlan = 'starter'; }
        updateCardSelection();
    }

    function selectPlan(plan){
        selectedPlan = plan;
        updateCardSelection();
        // move focus to confirm button for quicker flow
        const confirm = document.getElementById('confirmUpgradeBtn');
        if (confirm) confirm.focus();
    }

    function updateCardSelection(){
        if (!upgradeModal) return;
        const cards = Array.from(upgradeModal.querySelectorAll('.plan-card'));
        cards.forEach(c => {
            if (c.getAttribute('data-plan') === selectedPlan) c.classList.add('selected'); else c.classList.remove('selected');
        });
    }

    // Closers
    if (upgradeCloseBtn) upgradeCloseBtn.addEventListener('click', () => closeModal(upgradeModal));
    if (cancelUpgradeBtn) cancelUpgradeBtn.addEventListener('click', () => closeModal(upgradeModal));

    // Click outside to close
    if (upgradeModal) upgradeModal.addEventListener('click', (e) => {
        if (e.target === upgradeModal) closeModal(upgradeModal);
    });

    // Form submit (mock)
    if (upgradeForm){
        upgradeForm.addEventListener('submit', function(e){
            e.preventDefault();
            const plan = selectedPlan || (function(){ try{ return localStorage.getItem('probank_plan') || 'starter'; }catch(e){ return 'starter'; } })();
            // show loading state on button
            const submitBtn = qs('confirmUpgradeBtn');
            const prevText = submitBtn ? submitBtn.innerHTML : null;
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.innerHTML = '<span class="spinner" style="width:16px;height:16px;border:2px solid rgba(255,255,255,0.3);border-top-color:rgba(255,255,255,0.9);border-radius:50%;display:inline-block;animation:spin .8s linear infinite;margin-right:8px;"></span>Upgrading...';
            }

            // Simulate async upgrade
            setTimeout(()=>{
                if (submitBtn){ submitBtn.disabled = false; submitBtn.innerHTML = prevText || 'Upgrade Now'; }
                upgradeMessage.style.display = 'block';
                upgradeMessage.textContent = 'Successfully upgraded to "' + plan.charAt(0).toUpperCase() + plan.slice(1) + '" plan.';
                // push a notification about the upgrade (if notifications module is present)
                try { if (window.__notifications && typeof window.__notifications.pushNotification === 'function') window.__notifications.pushNotification({ title: 'Plan upgraded', body: 'You are now on the ' + plan.charAt(0).toUpperCase() + plan.slice(1) + ' plan', type: 'success' }); } catch(e){}
                // persist selection
                try { localStorage.setItem('probank_plan', plan); updatePlanBadges(); } catch(e){}
                // Deduct plan price from balance and add transaction history
                try {
                    const priceMap = { starter: 0, pro: 9, business: 29 };
                    const price = Number(priceMap[plan] || 0);
                    const balanceEl = document.getElementById('currentBalance');
                    if (balanceEl && !isNaN(price) && price > 0) {
                        // parse existing balance (strip commas/currency)
                        const raw = balanceEl.textContent || '';
                        const current = parseFloat(raw.replace(/[^0-9.-]+/g, '')) || 0;
                        const newBal = Math.round((current - price) * 100) / 100;
                        // update DOM
                        balanceEl.textContent = newBal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                        // persist balance
                        try { localStorage.setItem('probank_balance', String(newBal)); } catch(e){}
                        // update demoData if present
                        if (window.demoData && typeof window.demoData === 'object') {
                            window.demoData.balance = newBal;
                            if (!Array.isArray(window.demoData.transactions)) window.demoData.transactions = [];
                            const tx = {
                                id: Date.now(),
                                type: 'subscription',
                                name: 'Plan Upgrade: ' + plan.charAt(0).toUpperCase() + plan.slice(1),
                                amount: -price,
                                date: new Date().toISOString(),
                                icon: 'arrow-up',
                                category: 'Subscription'
                            };
                            window.demoData.transactions.unshift(tx);
                        }

                        // insert into DOM transaction list (prepend)
                        const txList = document.getElementById('transactionList');
                        if (txList) {
                            const li = document.createElement('li');
                            li.className = 'transaction-item';
                            const when = new Date();
                            li.innerHTML = `
                                <div class="transaction-info">
                                    <div class="transaction-icon"><i class="fas fa-arrow-up"></i></div>
                                    <div class="transaction-details"><h4>Plan Upgrade: ${plan.charAt(0).toUpperCase() + plan.slice(1)}</h4><p>${when.toLocaleString()}</p></div>
                                </div>
                                <div class="transaction-amount negative">-$${price.toFixed(2)}</div>
                            `;
                            // prepend
                            if (txList.firstChild) txList.insertBefore(li, txList.firstChild); else txList.appendChild(li);
                        }
                    }
                } catch(e) { console.error('upgrade balance update failed', e); }
                // close modal after short delay
                setTimeout(()=>{
                    closeModal(upgradeModal);
                    upgradeMessage.style.display = 'none';
                }, 1400);
            }, 900);
        });
    }

    // Update plan badges UI from storage
    function updatePlanBadges(){
        const plan = (function(){ try{ return localStorage.getItem('probank_plan') || 'starter'; }catch(e){ return 'starter'; } })();
        const badge = document.getElementById('currentPlanBadge');
        if (badge) badge.textContent = plan.charAt(0).toUpperCase() + plan.slice(1);
        // also add a small indicator in sidebar footer (if desired)
        const sb = document.getElementById('sbUserName');
        if (sb) {
            const existing = document.getElementById('sbPlanBadge');
            if (!existing){
                const el = document.createElement('div');
                el.id = 'sbPlanBadge';
                el.style.fontSize = '0.85rem';
                el.style.color = 'var(--primary)';
                el.style.fontWeight = '700';
                el.style.marginTop = '2px';
                el.textContent = plan.charAt(0).toUpperCase() + plan.slice(1);
                sb.parentNode.insertBefore(el, sb.nextSibling);
            } else {
                existing.textContent = plan.charAt(0).toUpperCase() + plan.slice(1);
            }
        }
    }

    // initialize badges on load
    document.addEventListener('DOMContentLoaded', function(){ updatePlanBadges(); bindPlanCards();
        try {
            const stored = localStorage.getItem('probank_balance');
            if (stored !== null) {
                const bal = parseFloat(stored);
                const balanceEl = document.getElementById('currentBalance');
                if (balanceEl && !isNaN(bal)) balanceEl.textContent = bal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                if (window.demoData && typeof window.demoData === 'object') window.demoData.balance = bal;
            }
        } catch(e){}
    });

    // Expose minimal API (optional)
    window.__probank = window.__probank || {};
    window.__probank.openUpgrade = () => openModal(upgradeModal);
})();
