// MAKI Clean: the room sits inside the dashboard in an iframe, so it borrows the dashboard's look. This copies the
// parent page's direction and theme (the <html> attributes), its design tokens, its fonts, and keeps them in step when
// the member switches theme. It reads the parent only; nothing here changes the dashboard or the room's logic.
(() => {
  let parentDoc;
  try { parentDoc = window.parent !== window ? window.parent.document : null; } catch { parentDoc = null; }
  if (!parentDoc) return;
  const root = document.documentElement;
  const sync = () => {
    const p = parentDoc.documentElement;
    root.className = p.className;
    const d = p.getAttribute("data-direction");
    if (d) root.setAttribute("data-direction", d);
    let tokens = document.getElementById("kc-tokens");
    const src = parentDoc.getElementById("kc-tokens");
    if (src) {
      if (!tokens) { tokens = document.createElement("style"); tokens.id = "kc-tokens"; document.head.appendChild(tokens); }
      if (tokens.textContent !== src.textContent) tokens.textContent = src.textContent;
    }
    // the dashboard's fonts: its @font-face rules, then the family it uses for text and for headings
    if (!document.getElementById("kc-fonts")) {
      let css = "";
      for (const sheet of parentDoc.styleSheets) {
        try { for (const r of sheet.cssRules) if (r.type === CSSRule.FONT_FACE_RULE) css += r.cssText + "\n"; } catch { /* a sheet from elsewhere */ }
      }
      const st = document.createElement("style"); st.id = "kc-fonts"; st.textContent = css; document.head.appendChild(st);
    }
    const body = parentDoc.body;
    if (body) {
      const text = parentDoc.defaultView.getComputedStyle(body).fontFamily;
      const h = parentDoc.querySelector("h1");
      const display = h ? parentDoc.defaultView.getComputedStyle(h).fontFamily : text;
      root.style.setProperty("--kc-room-font-text", text);
      root.style.setProperty("--kc-room-font-display", display);
    }
  };
  sync();
  new MutationObserver(sync).observe(parentDoc.documentElement, { attributes: true, attributeFilter: ["class", "data-direction"] });
  parentDoc.addEventListener("DOMContentLoaded", sync);
  window.addEventListener("load", sync);
})();
