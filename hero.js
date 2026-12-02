(() => {
  "use strict";
  const scene = document.querySelector("[data-brand-scene]");
  const hero = scene?.closest(".home-hero, .web-hero");
  const connections = scene?.querySelector(".scene-connections");
  const origin = scene?.querySelector("[data-scene-origin]");
  if (!scene || !hero || !connections || !origin) return;

  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
  const lifecycle = new AbortController();
  const initialBounds = scene.getBoundingClientRect();
  let visible = initialBounds.bottom > 0 && initialBounds.top < innerHeight;
  let motionFrame = 0;
  let geometryFrame = 0;
  let pointer = null;
  const canAnimate = () => visible && !document.hidden && !reduceMotion.matches;

  // Measure the actual logo and frame ports so the line stays connected at
  // every layout size. All pieces share the same parallax layer.
  const drawConnections = () => {
    geometryFrame = 0;
    if (document.hidden || lifecycle.signal.aborted) return;
    const bounds = connections.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    connections.setAttribute("viewBox", `0 0 ${bounds.width} ${bounds.height}`);
    const point = (element) => {
      const box = element.getBoundingClientRect();
      return {
        x: box.left + box.width / 2 - bounds.left,
        y: box.top + box.height / 2 - bounds.top,
      };
    };
    const start = point(origin);
    const targets = new Map(
      [...scene.querySelectorAll("[data-scene-target]")].map((target) => [
        target.dataset.sceneTarget,
        point(target),
      ]),
    );
    scene.querySelectorAll("[data-scene-route]").forEach((route) => {
      const end = targets.get(route.dataset.sceneRoute);
      if (!end) return;
      const reach = Math.max(
        48,
        Math.min(180, Math.abs(start.x - end.x) * 0.42),
      );
      route.setAttribute(
        "d",
        `M ${start.x} ${start.y} C ${start.x - reach} ${start.y}, ${end.x} ${end.y + 48}, ${end.x} ${end.y}`,
      );
    });
  };
  const scheduleGeometry = () => {
    if (!geometryFrame && !document.hidden)
      geometryFrame = requestAnimationFrame(drawConnections);
  };
  const resetMotion = () => {
    cancelAnimationFrame(motionFrame);
    motionFrame = 0;
    pointer = null;
    scene.style.setProperty("--scene-x", "0");
    scene.style.setProperty("--scene-y", "0");
    scene.style.setProperty("--scene-scroll", "0");
  };
  const updateFrame = () => {
    motionFrame = 0;
    if (!canAnimate()) return;
    const bounds = hero.getBoundingClientRect();
    const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
    const x =
      pointer && finePointer.matches
        ? clamp(((pointer.x - bounds.left) / bounds.width) * 2 - 1, -1, 1)
        : 0;
    const y =
      pointer && finePointer.matches
        ? clamp(((pointer.y - bounds.top) / bounds.height) * 2 - 1, -1, 1)
        : 0;
    const scroll = bounds.height ? clamp(-bounds.top / bounds.height, 0, 1) : 0;
    scene.style.setProperty("--scene-x", x.toFixed(3));
    scene.style.setProperty("--scene-y", y.toFixed(3));
    scene.style.setProperty("--scene-scroll", scroll.toFixed(3));
  };
  const scheduleMotion = () => {
    if (!motionFrame && canAnimate())
      motionFrame = requestAnimationFrame(updateFrame);
  };
  const updateMotion = () => {
    scene.classList.toggle("is-paused", !canAnimate());
    scene.classList.toggle("motion-ready", !reduceMotion.matches);
    scheduleGeometry();
    if (canAnimate()) {
      scene.classList.add("is-entered");
      scheduleMotion();
    } else resetMotion();
  };

  hero.addEventListener(
    "pointermove",
    (event) => {
      if (
        !canAnimate() ||
        !finePointer.matches ||
        event.pointerType === "touch"
      )
        return;
      pointer = { x: event.clientX, y: event.clientY };
      scheduleMotion();
    },
    { passive: true, signal: lifecycle.signal },
  );
  const clearPointer = () => {
    pointer = null;
    scheduleMotion();
  };
  hero.addEventListener("pointerleave", clearPointer, {
    signal: lifecycle.signal,
  });
  hero.addEventListener("pointercancel", clearPointer, {
    signal: lifecycle.signal,
  });
  addEventListener(
    "resize",
    () => {
      scheduleGeometry();
      onViewportChange();
    },
    { passive: true, signal: lifecycle.signal },
  );
  reduceMotion.addEventListener("change", updateMotion, {
    signal: lifecycle.signal,
  });
  finePointer.addEventListener("change", updateMotion, {
    signal: lifecycle.signal,
  });
  document.addEventListener("visibilitychange", updateMotion, {
    signal: lifecycle.signal,
  });

  const observer =
    "IntersectionObserver" in window
      ? new IntersectionObserver(
          ([entry]) => {
            visible = entry.isIntersecting;
            updateMotion();
          },
          { threshold: 0 },
        )
      : null;
  const resizeObserver =
    "ResizeObserver" in window ? new ResizeObserver(scheduleGeometry) : null;
  const onViewportChange = () => {
    if (!observer) {
      const bounds = scene.getBoundingClientRect();
      const inView = bounds.bottom > 0 && bounds.top < innerHeight;
      if (visible !== inView) {
        visible = inView;
        updateMotion();
      }
    }
    scheduleMotion();
  };
  addEventListener("scroll", onViewportChange, {
    passive: true,
    signal: lifecycle.signal,
  });
  observer?.observe(scene);
  resizeObserver?.observe(scene);
  document.fonts?.ready.then(() => {
    if (!lifecycle.signal.aborted) scheduleGeometry();
  });
  updateMotion();
  addEventListener(
    "pageshow",
    () => {
      const bounds = scene.getBoundingClientRect();
      visible = bounds.bottom > 0 && bounds.top < innerHeight;
      updateMotion();
    },
    { signal: lifecycle.signal },
  );
  addEventListener(
    "pagehide",
    (event) => {
      resetMotion();
      cancelAnimationFrame(geometryFrame);
      geometryFrame = 0;
      scene.classList.add("is-paused");
      if (!event.persisted) {
        observer?.disconnect();
        resizeObserver?.disconnect();
        lifecycle.abort();
      }
    },
    { signal: lifecycle.signal },
  );
})();
