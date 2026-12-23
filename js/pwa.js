/**
 * OJ — Orb Nexus JobNst
 * PWA Registration, Install Prompt Handler, & Android Add-to-Home-Screen Guide
 */
window.OJ_PWA = {
  deferredPrompt: null,
  isInstalled: false,
  swRegistration: null,

  init() {
    this.isInstalled = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.deferredPrompt = e;
      this.updateButtons();
    });

    window.addEventListener('appinstalled', () => {
      this.isInstalled = true;
      this.deferredPrompt = null;
      this.updateButtons();
      if (window.OJ_APP) window.OJ_APP.toast('OJ App installed on your device!', 'success');
    });

    // Only register Service Worker on secure origins (HTTPS or localhost) and outside GAS sandboxed iframe
    const inGasIframe = typeof window.google !== 'undefined' && window.google.script;
    const secureOk = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if ('serviceWorker' in navigator && secureOk && !inGasIframe) {
      navigator.serviceWorker.register('./sw.js')
        .then((reg) => {
          this.swRegistration = reg;
          reg.addEventListener('updatefound', () => {
            const newWorker = reg.installing;
            if (!newWorker) return;
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                if (window.OJ_APP) {
                  window.OJ_APP.toast('A new OJ App update is available. Refresh to apply.', 'info');
                }
              }
            });
          });
        })
        .catch(() => {
          // Gracefully degrade when sw.js cannot register (e.g. file:// or restricted host)
        });
    }
  },

  updateButtons() {
    document.querySelectorAll('[data-pwa-install]').forEach((btn) => {
      const label = this.isInstalled ? 'App Installed' : 'Install App';
      const iconWrap = btn.querySelector('.ig-rail-ico');
      if (iconWrap) {
        const spans = btn.querySelectorAll(':scope > span');
        if (spans.length > 1) spans[spans.length - 1].textContent = label;
        btn.title = this.isInstalled ? 'OJ App Installed' : 'Install OJ App';
      } else {
        btn.textContent = this.isInstalled ? '✓ OJ App Installed' : 'Install OJ App';
      }
    });
  },

  async triggerInstall() {
    if (this.isInstalled) {
      window.OJ_APP.toast('OJ App is already installed on this device.', 'info');
      return;
    }

    if (this.deferredPrompt) {
      try {
        this.deferredPrompt.prompt();
        const choice = await this.deferredPrompt.userChoice;
        this.deferredPrompt = null;
        if (choice && choice.outcome === 'accepted') {
          window.OJ_APP.toast('Installing OJ App…', 'success');
        }
        return;
      } catch (e) {
        // Fall through to manual instructions
      }
    }

    const inGasIframe = typeof window.google !== 'undefined' && window.google.script;
    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const isHTTPS = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';

    let bodyHtml = '';
    if (inGasIframe) {
      bodyHtml = `
        <div class="notice notice-gold">
          <strong>Important Technical Note:</strong> This page is currently running inside the Google Apps Script Web App sandbox iframe. Chrome on Android does not trigger native PWA installation from inside a sandboxed Google Apps Script iframe.
        </div>
        <p class="text-muted">To enable one-tap Android PWA installation without Play Store or APK:</p>
        <ol style="padding-left:1.25rem;color:var(--text-secondary);font-size:0.88rem;">
          <li>Host the included <code>public/</code> folder for FREE on GitHub Pages, Cloudflare Pages, or Netlify (HTTPS automatic).</li>
          <li>Point it to this Google Apps Script Web App URL in Settings.</li>
          <li>Open that HTTPS link in Chrome on Android and tap <strong>Download OJ App</strong>.</li>
        </ol>`;
    } else if (!isHTTPS) {
      bodyHtml = `
        <div class="notice notice-rose">
          <strong>HTTPS Required:</strong> Android Chrome requires an HTTPS URL (or localhost) to install a Progressive Web App.
        </div>`;
    } else if (isIOS) {
      bodyHtml = `
        <p>Install <strong>OJ</strong> on your iPhone/iPad:</p>
        <ol style="padding-left:1.25rem;color:var(--text-secondary);font-size:0.9rem;line-height:1.8;">
          <li>Open this website in <strong>Safari</strong>.</li>
          <li>Tap the <strong>Share</strong> icon at the bottom of the screen.</li>
          <li>Scroll and select <strong>Add to Home Screen</strong>.</li>
          <li>Tap <strong>Add</strong>. The OJ icon will appear on your home screen.</li>
        </ol>`;
    } else {
      bodyHtml = `
        <p>Install <strong>OJ — Orb Nexus JobNst</strong> directly on your Android phone (no APK or Play Store required):</p>
        <ol style="padding-left:1.25rem;color:var(--text-secondary);font-size:0.9rem;line-height:1.8;">
          <li>Open this site in <strong>Google Chrome</strong> on Android.</li>
          <li>Tap the <strong>three-dot menu (⋮)</strong> in the top-right corner.</li>
          <li>Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li>
          <li>Confirm by tapping <strong>Install</strong> / <strong>Add</strong>.</li>
        </ol>
        <div class="notice notice-emerald mt-2">
          <strong>Standalone Experience:</strong> OJ launches full-screen from your home screen using the same live database, Founder Dashboard, and Staff Dashboard.
        </div>`;
    }

    window.OJ_APP.openModal('Install OJ App (Android / Mobile)', bodyHtml, [
      { label: 'Close', className: 'btn-secondary', onClick: () => window.OJ_APP.closeModal() }
    ]);
  }
};
