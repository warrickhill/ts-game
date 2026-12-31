# Pygame features missing from ts-game

The comparison is against the pygame 2.6 module set and the public API in
[`src/index.ts`](src/index.ts). Existing basic
windowing, keyboard/mouse state, frame timing, relative mouse motion, and
Canvas 2D drawing are already present.

## High priority

- [ ] **Audio mixing and streamed music** - Add loading and playback for sound
      effects and music, with volume, looping, pause/resume, channel, and completion
      controls. This is needed because almost every nontrivial game needs independent
      effects and background audio. Pygame provides `pygame.mixer` and
      `pygame.mixer.music`.
- [ ] **Image loading, saving, and Surfaces** - Add a texture/surface abstraction
      that can load PNG/JPEG etc., draw surfaces, set transparency, copy/scale them,
      and save output. This is needed for sprites, backgrounds, UI assets, and
      off-screen rendering. Pygame provides `pygame.image`, `pygame.Surface`, and
      `pygame.display`.
- [ ] **Font loading and text rendering** - Add bitmap/vector font loading,
      text measurement, single- and multi-line rendering, and color/alignment
      options. Text is required for menus, HUDs, scores, instructions, and
      accessibility. Pygame provides `pygame.font` and `pygame.freetype`.
- [ ] **Sprite and group helpers** - Add classes or interfaces for game objects,
      sprite lifecycle, update/draw groups, layers, and common collision queries.
      They reduce repeated entity-management code and make larger games maintainable.
      Pygame provides `pygame.sprite`.
- [ ] **Expanded event handling** - Expose a queued event API for key press/release,
      text input, mouse movement/buttons/wheel, window resize/close/focus, and
      controller/device events, including polling and waiting. Held-state helpers
      alone cannot distinguish press/release boundaries or handle text reliably.
      Pygame provides `pygame.event`.
- [ ] **Collision geometry and vectors** - Add Rect/Vector types with overlap,
      containment, intersection, movement, normalization, dot/cross products, and
      point/shape helpers. They are needed for movement, physics, camera logic, and
      collision detection. Pygame provides `pygame.Rect`, `pygame.math`, and
      `pygame.Geometry`.
- [ ] **Masks and pixel-level collisions** - Add binary masks for surfaces and
      pixel-accurate collision tests plus overlap and intersection helpers. This is
      useful for non-rectangular sprites and is much more accurate than bounding-box
      collision alone. Pygame provides `pygame.mask`.

## Medium priority

- [ ] **Gamepad and joystick input** - Add controller discovery, device state,
      axes, buttons, hats, vibration, and hot-plug events. This is needed for
      console-style controls and accessible alternative input. Pygame provides
      `pygame.joystick` and `pygame._sdl2.controller`.
- [ ] **Touch and gesture input** - Add touch points, multi-touch state, pinch,
      and tap/gesture events across supported platforms. This is needed for mobile
      and hybrid devices even though ts-game is currently desktop-oriented. Pygame
      provides `pygame._sdl2.touch`.
- [ ] **Drawing helpers** - Add a complete shape API for lines, polygons, arcs,
      ellipses, circles, rectangles, anti-aliasing, and fill/border modes. The
      existing Canvas context is capable, but a reusable typed game API would be
      consistent and portable. Pygame provides `pygame.draw` and `pygame.gfxdraw`.
- [ ] **Surface transforms** - Add rotate, flip, scale, smoothscale, resize,
      subsurface, threshold, and chop operations. These are needed for animation,
      camera zoom, sprites, and display adaptation. Pygame provides
      `pygame.transform`.
- [ ] **Window and display controls** - Add fullscreen/borderless/tiled modes,
      window resizing and position changes, icon/title updates, multiple displays,
      vsync mode selection, and display metadata. These features are needed for
      settings, desktop integration, and platform support. Pygame provides
      `pygame.display`.
- [ ] **Time and scheduling utilities** - Add named timers, delayed callbacks,
      elapsed time, frame-clock helpers, pause-aware timers, and an event queue for
      periodic tasks. Pygame's frame loop already has basic FPS/dt, but scheduled
      gameplay actions and precise frame pacing need a complete clock API.
- [ ] **Pixel-array and NumPy-style buffer access** - Add typed access for reading
      and modifying surface pixels, copying pixel buffers, and integrating array
      data efficiently. This is needed for procedural textures, image effects,
      computer-vision experiments, and high-performance rendering. Pygame provides
      `pygame.PixelArray`, `pygame.pixelcopy`, `pygame.surfarray`, and
      `pygame.sndarray`.
- [ ] **Clipboard and cursor support** - Add text clipboard get/set operations,
      system and custom cursor images, hotspot control, and cursor visibility.
      Pygame provides `pygame.scrap` and `pygame.cursors`.

## Lower priority

- [ ] **Camera capture** - Add camera discovery and frame capture for live
      webcam input and augmented-reality effects. Pygame provides `pygame.camera`.
- [ ] **MIDI device input/output** - Add MIDI device discovery, input messages,
      and output playback. This is specialized but useful for music, rhythm games,
      and hardware instruments. Pygame provides `pygame.midi`.
- [ ] **Audio CD control** - Add CD device detection and playback controls.
      This is legacy, niche functionality; modern games normally bundle and stream
      their own audio. Pygame provides `pygame.cdrom`.
- [ ] **Async-safe fast event helpers** - Add an optional event path for posting
      events from worker threads or other asynchronous producers. This is needed only
      in applications that generate input/events outside the main game loop. Pygame
      provides `pygame.fastevent`.

## Reference

- [Pygame module index](https://www.pygame.org/docs/py-modindex.html)
