// Med-Legal 2026 Master Suite - Freemium Search Meter & 3-Tier SaaS Paywall Engine (<500 Lines)
// Tiers:
//   'owner'      -> Sovereign Owner / Admin (Unlimited everything; default on local Travel Drive)
//   'free'       -> Free Preview (Max 5 Searches total; Read-Only Crosswalk; No Copy/Paste; No Trial Striker)
//   'search_999' -> $9.99/mo Case Law & LC Search Pass (Unlimited Searches & Case Law reading; Copy/Paste & Trial Assistant locked)
//   'pro_59'     -> $59/mo Pro Trial Litigator (Unlimited Searches + 1-Click Copy/Paste + Argument Builders + Trial Manual & Exhibit Striker)
//   'firm_199'   -> $199/mo Firm Multi-Seat (5 Seats + Shared Cloud Trial Notebooks + All Pro Features)

const SAAS_TIER_STORAGE_KEY = 'wcab_saas_active_tier_v1';
const FREE_SEARCH_COUNT_KEY = 'wcab_free_searches_used_v1';
const FREE_SEARCH_HISTORY_SET_KEY = 'wcab_free_unique_queries_v1';
const MAX_FREE_SEARCHES = 5;

const SAAS_PLANS = {
    owner: {
        id: 'owner',
        name: '👑 Owner / Sovereign Mode',
        price: 'Firm Internal',
        maxSearches: Infinity,
        canCopyPaste: true,
        canUseArgumentBuilders: true,
        canUseTrialAssistant: true
    },
    free: {
        id: 'free',
        name: '🔍 Free Preview (5 Searches)',
        price: '$0 / preview',
        maxSearches: MAX_FREE_SEARCHES,
        canCopyPaste: false,
        canUseArgumentBuilders: false,
        canUseTrialAssistant: false
    },
    search_999: {
        id: 'search_999',
        name: '💳 $9.99/mo Case Law & LC Search',
        price: '$9.99 / month',
        maxSearches: Infinity,
        canCopyPaste: false,
        canUseArgumentBuilders: false,
        canUseTrialAssistant: false
    },
    pro_59: {
        id: 'pro_59',
        name: '⚖️ $59/mo Pro Trial Litigator',
        price: '$59.00 / month',
        maxSearches: Infinity,
        canCopyPaste: true,
        canUseArgumentBuilders: true,
        canUseTrialAssistant: true
    },
    firm_199: {
        id: 'firm_199',
        name: '🏛️ $199/mo Firm Suite (5 Seats)',
        price: '$199.00 / month',
        maxSearches: Infinity,
        canCopyPaste: true,
        canUseArgumentBuilders: true,
        canUseTrialAssistant: true
    }
};

function getActiveSaasTier() {
    // On hosted commercial domains, default to 'free'; on local Travel Drive, default to 'owner'
    const isHostedWeb = window.location.protocol.startsWith('http') &&
                        !window.location.hostname.includes('localhost') &&
                        !window.location.hostname.includes('127.0.0.1');
    const saved = localStorage.getItem(SAAS_TIER_STORAGE_KEY);
    if (saved && SAAS_PLANS[saved]) return saved;
    return isHostedWeb ? 'free' : 'owner';
}

function setActiveSaasTier(tierId) {
    if (!SAAS_PLANS[tierId]) return;
    localStorage.setItem(SAAS_TIER_STORAGE_KEY, tierId);
    const sel = document.getElementById('saasTierSelect');
    if (sel) sel.value = tierId;
    updateSearchMeterBadge();
    applyTierUiLocks();
    showToast(`Switched Plan Mode: ${SAAS_PLANS[tierId].name}`);
}

function getFreeSearchesUsed() {
    try {
        const arr = JSON.parse(localStorage.getItem(FREE_SEARCH_HISTORY_SET_KEY) || '[]');
        if (Array.isArray(arr)) return arr.length;
    } catch (e) {}
    return parseInt(localStorage.getItem(FREE_SEARCH_COUNT_KEY) || '0', 10) || 0;
}

function recordFreeSearchQuery(query) {
    const clean = String(query || '').trim().toLowerCase();
    if (clean.length < 2) return getFreeSearchesUsed();
    let arr = [];
    try {
        arr = JSON.parse(localStorage.getItem(FREE_SEARCH_HISTORY_SET_KEY) || '[]');
        if (!Array.isArray(arr)) arr = [];
    } catch (e) {
        arr = [];
    }
    if (!arr.includes(clean)) {
        arr.push(clean);
        localStorage.setItem(FREE_SEARCH_HISTORY_SET_KEY, JSON.stringify(arr));
        localStorage.setItem(FREE_SEARCH_COUNT_KEY, String(arr.length));
    }
    updateSearchMeterBadge();
    return arr.length;
}

function resetFreeSearchMeter() {
    localStorage.removeItem(FREE_SEARCH_HISTORY_SET_KEY);
    localStorage.setItem(FREE_SEARCH_COUNT_KEY, '0');
    updateSearchMeterBadge();
    showToast('Free Preview search counter reset to 5/5.');
}

// Called by doOmnisearch() before returning results
function checkSearchQuota(query) {
    const tierId = getActiveSaasTier();
    const plan = SAAS_PLANS[tierId] || SAAS_PLANS.free;
    if (plan.maxSearches === Infinity) return true;

    const clean = String(query || '').trim().toLowerCase();
    if (clean.length < 2) return true;

    let arr = [];
    try {
        arr = JSON.parse(localStorage.getItem(FREE_SEARCH_HISTORY_SET_KEY) || '[]');
    } catch (e) {}

    // If already searched this exact term, allow viewing it
    if (arr.includes(clean)) return true;

    if (arr.length >= MAX_FREE_SEARCHES) {
        openPaywallModal('search_limit', {
            used: arr.length,
            max: MAX_FREE_SEARCHES,
            blockedQuery: query
        });
        return false;
    }
    return true;
}

// Called by Copy buttons, Argument Builders, and Trial Striker
function checkFeatureAccess(featureType, featureLabel) {
    const tierId = getActiveSaasTier();
    const plan = SAAS_PLANS[tierId] || SAAS_PLANS.free;

    if (featureType === 'copy_paste' && !plan.canCopyPaste) {
        openPaywallModal('copy_paste', { label: featureLabel || '1-Click Pleading Citation & Script Copy' });
        return false;
    }
    if (featureType === 'argument_builder' && !plan.canUseArgumentBuilders) {
        openPaywallModal('argument_builder', { label: featureLabel || 'Tactical Argument Builder & Sanctions Roadmap' });
        return false;
    }
    if (featureType === 'trial_assistant' && !plan.canUseTrialAssistant) {
        openPaywallModal('trial_assistant', { label: featureLabel || 'WCAB Trial Assistant & Live Defense Exhibit Striker' });
        return false;
    }
    return true;
}

function updateSearchMeterBadge() {
    const badge = document.getElementById('searchMeterBadge');
    if (!badge) return;
    const tierId = getActiveSaasTier();
    const plan = SAAS_PLANS[tierId];
    if (tierId === 'free') {
        const used = getFreeSearchesUsed();
        const left = Math.max(0, MAX_FREE_SEARCHES - used);
        badge.style.display = 'flex';
        badge.innerHTML = `
            <span>🔍 Free Preview: <strong>${left} of ${MAX_FREE_SEARCHES}</strong> searches remaining</span>
            <button onclick="openPaywallModal('search_limit')" style="background: var(--gold); color: #000; border: none; border-radius: 4px; padding: 0.15rem 0.45rem; font-size: 0.66rem; font-weight: 700; cursor: pointer;">Upgrade $9.99</button>
        `;
    } else if (tierId === 'search_999') {
        badge.style.display = 'flex';
        badge.innerHTML = `
            <span>💳 <strong>$9.99 Search Pass:</strong> Unlimited Search • <span style="color: var(--gold-light);">Copy & Trial Tools Locked</span></span>
            <button onclick="openPaywallModal('copy_paste')" style="background: var(--gold); color: #000; border: none; border-radius: 4px; padding: 0.15rem 0.45rem; font-size: 0.66rem; font-weight: 700; cursor: pointer;">Unlock Pro</button>
        `;
    } else {
        badge.style.display = 'none';
    }
}

function applyTierUiLocks() {
    const tierId = getActiveSaasTier();
    const plan = SAAS_PLANS[tierId];
    document.body.setAttribute('data-saas-tier', tierId);
    const copyBtns = document.querySelectorAll('.copy-btn');
    copyBtns.forEach(btn => {
        if (!plan.canCopyPaste) {
            btn.title = '🔒 Pro Litigator Feature ($59/mo) — Click to preview upgrade';
        } else {
            btn.title = 'Copy to Clipboard';
        }
    });
}

function openPaywallModal(reason, meta = {}) {
    const modal = document.getElementById('saasPaywallModal');
    if (!modal) return;
    const bannerTitle = document.getElementById('paywallReasonTitle');
    const bannerDesc = document.getElementById('paywallReasonDesc');
    const tierId = getActiveSaasTier();

    if (reason === 'search_limit') {
        if (bannerTitle) bannerTitle.innerText = `⏸️ You've Reached Your ${MAX_FREE_SEARCHES} Free Preview Searches`;
        if (bannerDesc) {
            bannerDesc.innerHTML = `Your search for <strong>"${escapeHtmlAttr(meta.blockedQuery || 'Case Law / Labor Code')}"</strong> is paused. Unlock <strong>Unlimited Case Law, Labor Code & 8 CCR Searches</strong> for just <strong>$9.99/month</strong>, or unlock the full <strong>Pro Trial Litigator Suite ($59/mo)</strong> with 1-Click Copy & Paste, Argument Builders, and the Live Defense Exhibit Striker.`;
        }
    } else if (reason === 'copy_paste') {
        if (bannerTitle) bannerTitle.innerText = `🔒 1-Click Pleading Copy & Verbatim Scripts Require Pro Litigator`;
        if (bannerDesc) {
            bannerDesc.innerHTML = tierId === 'search_999'
                ? `Your <strong>$9.99/mo Search Pass</strong> gives you unlimited lookups across all 3,982 cases and 8 CCR rules. Upgrade to <strong>Pro Trial Litigator ($59/mo)</strong> to unlock instant <strong>1-Click Copy & Paste</strong> for California 28-line pleadings, 8 CCR § 9795 Attestations, and Spoken Courtroom Objections.`
                : `Instant <strong>1-Click Copy & Paste</strong> of formatted En Banc citations, 8 CCR § 9795 Attestation Declarations, and Spoken Trial Objections is an exclusive <strong>Pro Trial Litigator ($59/mo)</strong> feature.`;
        }
    } else if (reason === 'argument_builder') {
        if (bannerTitle) bannerTitle.innerText = `🔒 Full Argument Builders & Sanctions Roadmaps Require Pro Litigator`;
        if (bannerDesc) {
            bannerDesc.innerHTML = `Full-text access to the <strong>115 Tactical Practice Chapters</strong> and <strong>12 En Banc Sanctions & Defense Traps Roadmaps</strong> is unlocked on the <strong>Pro Trial Litigator ($59/mo)</strong> plan.`;
        }
    } else {
        if (bannerTitle) bannerTitle.innerText = `⚖️ WCAB Trial Assistant & Live Defense Exhibit Striker`;
        if (bannerDesc) {
            bannerDesc.innerHTML = `The <strong>Live Defense Exhibit Striker</strong>, automated <strong>Motion in Limine Generator</strong>, <strong>Bill Reviewer Voir Dire Scripts</strong>, and <strong>Printable Trial Bench PDF Manual</strong> are exclusive to the <strong>Pro Trial Litigator ($59/mo)</strong> and <strong>Firm ($199/mo)</strong> plans.`;
        }
    }

    modal.classList.add('open');
}

function closePaywallModal() {
    const modal = document.getElementById('saasPaywallModal');
    if (modal) modal.classList.remove('open');
}

function selectPlanFromPaywall(tierId, checkoutUrlKey) {
    setActiveSaasTier(tierId);
    closePaywallModal();
    if (tierId === 'search_999') {
        showToast('Activated $9.99/mo Case Law & LC Search Pass (Unlimited Searches Unlocked!)');
    } else if (tierId === 'pro_59' || tierId === 'firm_199') {
        showToast('Activated Pro Trial Litigator Plan (Copy/Paste, Argument Builders & Trial Striker Unlocked!)');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const sel = document.getElementById('saasTierSelect');
    if (sel) sel.value = getActiveSaasTier();
    updateSearchMeterBadge();
    setTimeout(applyTierUiLocks, 200);
});

