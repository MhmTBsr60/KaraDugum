# Yakut Ateşi — playable theme preview

Base: c4791ae (ad recovery + mobile viewport fixes). The approved source artwork is
assets/seven/theme-ruby.webp (SHA-256:
beb9f76125b35f15f634d4950e4c2d048a823e24d146932d2211cea5fedadadf).
The separate rail/corner/jewel/terminal assets in assets/ruby are crops of that
image; the centre of the board frame is empty. Lava stone material uses the
existing ruby quadrant of the theme stone atlas. Engraving paths follow the
existing SVG path geometry. The 16 transparent pipe-mask WebP images are
128×128 cached renders of those same SVG metal/terminal layers, not puzzle
images. On low reported hardware, the bitmap matches the tile mask and changes
on each real rotation; the SVG geometry remains available to the connection
renderer. Explicit two-colour mechanic strokes keep the vector path.

Only ruby cosmetic rendering is modified. No changes to puzzle data, shop price,
ownership, rewards, save/cloud logic, ads or Android code. The separate owner-only
web test seeds a synthetic local player on the test origin only.

Run the regression:
  NODE_PATH=... CHROMIUM_PATH=... node tests/ruby-fire-preview-audit.cjs
Optional KD_RUBY_ROOT and KD_RUBY_PERF_ONLY=1 allow matched baseline measurement.
CPU 6× throttling and two simulated CPU cores/2 GB memory are synthetic tests;
they are not a physical phone or Android WebView performance certification.
