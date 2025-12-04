// verify-system.js - Netlify Function compatible (calls /.netlify/functions/shorten)
document.addEventListener('DOMContentLoaded', () => {
    const appContainer = document.getElementById('app-container');
    if (!appContainer) return;

    appContainer.style.display = 'none';

    const urlParams = new URLSearchParams(window.location.search);
    const isVerifiedUrl = urlParams.has('veryfied') || urlParams.has('verified');

    const VERIFICATION_KEY = 'verified_until_netlify';
    const now = Date.now();
    const verifiedUntil = localStorage.getItem(VERIFICATION_KEY);

    const showContent = () => {
        appContainer.style.display = 'block';
        if (isVerifiedUrl) {
            const clean = window.location.pathname;
            window.history.replaceState({}, document.title, clean);
        }
    };

    if (verifiedUntil && now < parseInt(verifiedUntil)) {
        showContent();
        return;
    }

    if (isVerifiedUrl) {
        localStorage.setItem(VERIFICATION_KEY, now + 24 * 60 * 60 * 1000); // 24 hours
        showContent();
        return;
    }

    // Create modal
    const modal = document.createElement('div');
    modal.id = 'verifyModal';
    modal.style.cssText = "position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.75);z-index:9999";
    modal.innerHTML = `
        <div style="background:#fff;padding:18px;border-radius:12px;max-width:420px;width:90%;text-align:center;">
            <h2 style="margin:0 0 10px;font-size:20px">Verification Required</h2>
            <p style="margin:0 0 14px;color:#444">You must view a short ad to unlock content for 24 hours.</p>
            <button id="verifyButton" style="background:#06b6d4;color:white;border:none;padding:10px 14px;border-radius:8px;cursor:pointer">Verify Now</button>
            <div id="verifySpinner" style="margin-top:12px;display:none">
                <div style="width:36px;height:36px;border:4px solid #06b6d4;border-top-color:transparent;border-radius:50%;margin:0 auto;animation:spin 1s linear infinite"></div>
                <p style="margin:8px 0 0;color:#666;font-size:13px">Preparing ad...</p>
            </div>
            <p style="font-size:11px;color:#999;margin-top:10px">If popup is blocked, allow popups for this site.</p>
        </div>
        <style>@keyframes spin{to{transform:rotate(360deg)}}</style>
    `;
    document.body.appendChild(modal);

    const verifyBtn = document.getElementById('verifyButton');
    const spinner = document.getElementById('verifySpinner');

    verifyBtn.addEventListener('click', async () => {
        verifyBtn.disabled = true;
        verifyBtn.style.opacity = '0.6';
        spinner.style.display = 'block';

        try {
            // return URL ArrowLinks should redirect to after ad is shown
            const returnURL = window.location.origin + window.location.pathname + '?veryfied=true';

            // Call Netlify Function (serverless) which will call ArrowLinks server-to-server
            const resp = await fetch('/.netlify/functions/shorten?url=' + encodeURIComponent(returnURL));
            const data = await resp.json();

            // ArrowLinks might return different keys; try common ones
            const shortUrl = data.shortenedUrl || data.shortUrl || data.url || data.short || (data.raw && data.raw.match && (data.raw.match(/https?:\/\/\\S+/) || [null])[0]) || null;

            if (!shortUrl) {
                console.error('Shorten response:', data);
                alert('API Error: could not generate short link. Try again later.');
                verifyBtn.disabled = false;
                verifyBtn.style.opacity = '1';
                spinner.style.display = 'none';
                return;
            }

            // Open the ad link in a new tab/window so our site remains open
            const w = window.open(shortUrl, '_blank');
            if (!w) {
                alert('Popup blocked. Please allow popups for this site and try again.');
                verifyBtn.disabled = false;
                verifyBtn.style.opacity = '1';
                spinner.style.display = 'none';
                return;
            }

            // Poll localStorage for verification (in case user returns)
            const poll = setInterval(() => {
                if (localStorage.getItem(VERIFICATION_KEY) && Date.now() < parseInt(localStorage.getItem(VERIFICATION_KEY))) {
                    clearInterval(poll);
                    modal.remove();
                    showContent();
                }
            }, 1500);

        } catch (err) {
            console.error('Netlify function error:', err);
            alert('Backend error while contacting API. See console.');
            verifyBtn.disabled = false;
            verifyBtn.style.opacity = '1';
            spinner.style.display = 'none';
        }
    });
});
