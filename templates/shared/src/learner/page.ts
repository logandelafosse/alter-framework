// Shared pieces of the self-contained pages ALTER renders (lessons, the learned map):
// escaping, safe JSON in a script tag, offline design tokens, and the mode toggle.

export type PageStyles = { tokens: string; components: string };

export function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// JSON inside <script type="application/json"> must not close the tag early.
export function scriptJson(x: unknown): string {
  return JSON.stringify(x).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
}

// The tokens file pulls fonts from the network. A page works offline, so that
// import is dropped and the token fallbacks (Georgia, system-ui) are used.
export function offlineTokens(tokensCss: string): string {
  return tokensCss.replace(/@import\s+url\([^)]*\)\s*;?/g, '');
}

// Applied before first paint so a light-mode reader never sees a dark flash.
export const MODE_SCRIPT = `(function(){var m=null;try{m=localStorage.getItem('alter:mode')}catch(e){}if(m!=='light'&&m!=='dark'){m=window.matchMedia&&window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'}document.documentElement.setAttribute('data-mode',m)})();`;

// The toggle button with id="mode": flips data-mode and remembers it.
export const MODE_TOGGLE_SCRIPT = `(function(){var root=document.documentElement,btn=document.getElementById('mode');if(!btn)return;function show(){btn.textContent=root.getAttribute('data-mode')==='light'?'Dark mode':'Light mode';}btn.addEventListener('click',function(){var next=root.getAttribute('data-mode')==='light'?'dark':'light';root.setAttribute('data-mode',next);try{localStorage.setItem('alter:mode',next)}catch(e){}show();});show();})();`;

// Same CSP for every page: inline styles and scripts only, nothing from the network.
export const PAGE_CSP = `default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src blob:`;
