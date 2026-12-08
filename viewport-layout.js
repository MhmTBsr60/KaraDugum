/* CSS viewport units can lag the visible WebView surface when system bars
   or an on-screen keyboard change the available space. Resize only on events. */
(() => {
  'use strict';
  const root = document.documentElement;
  function measure() {
    const viewport = window.visualViewport;
    const width = Math.floor(Math.min(window.innerWidth, viewport?.width || window.innerWidth));
    const height = Math.floor(Math.min(window.innerHeight, viewport?.height || window.innerHeight));
    if (width <= 0 || height <= 0) return;
    // In the usual case CSS tracks normal resizing immediately. Only install
    // an override when the visual viewport actually differs from the layout.
    const dimensions = {
      width: width < window.innerWidth - 1 ? width : null,
      height: height < window.innerHeight - 1 ? height : null,
      top: Math.max(0, Math.floor(viewport?.offsetTop || 0)) || null,
      left: Math.max(0, Math.floor(viewport?.offsetLeft || 0)) || null
    };
    for (const [key, value] of Object.entries(dimensions)) {
      const property = '--kd-measured-' + key;
      const previous = root.style.getPropertyValue(property);
      if (value === null) {
        if (previous) root.style.removeProperty(property);
      } else if (previous !== value + 'px') {
        root.style.setProperty(property, value + 'px');
      }
    }
  }
  measure();
  window.addEventListener('resize', measure, {passive:true});
  window.visualViewport?.addEventListener('resize', measure, {passive:true});
  window.visualViewport?.addEventListener('scroll', measure, {passive:true});
})();
