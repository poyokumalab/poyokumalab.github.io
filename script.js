(() => {
  "use strict";
  const toggle = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".site-nav");
  const closeMenu = () => {
    if (!toggle || !nav) return;
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "メニューを開く");
    nav.classList.remove("is-open");
  };
  toggle?.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") !== "true";
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute(
      "aria-label",
      open ? "メニューを閉じる" : "メニューを開く",
    );
    nav?.classList.toggle("is-open", open);
  });
  nav
    ?.querySelectorAll("a")
    .forEach((link) => link.addEventListener("click", closeMenu));
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".site-header")) closeMenu();
  });
  document.addEventListener("keydown", (event) => {
    if (
      event.key === "Escape" &&
      toggle?.getAttribute("aria-expanded") === "true"
    ) {
      closeMenu();
      toggle.focus();
    }
  });
  const desktopNavQuery =
    document.body.dataset.desktopNavQuery || "(min-width: 851px)";
  matchMedia(desktopNavQuery).addEventListener("change", (event) => {
    if (event.matches) closeMenu();
  });
  if (
    "IntersectionObserver" in window &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        }),
      { threshold: 0.08 },
    );
    document.querySelectorAll(".reveal").forEach((element) => {
      if (element.getBoundingClientRect().top > innerHeight)
        element.classList.add("will-reveal");
      observer.observe(element);
    });
  }
  const gallery = document.querySelector(".screen-gallery");
  document.querySelectorAll("[data-gallery-step]").forEach((button) =>
    button.addEventListener("click", () => {
      gallery?.scrollBy({
        left: Number(button.dataset.galleryStep) * gallery.clientWidth * 0.8,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
    }),
  );
  const dialog = document.querySelector("#screen-dialog");
  if (dialog && typeof dialog.showModal === "function") {
    const image = dialog.querySelector("img");
    const caption = dialog.querySelector("#screen-caption");
    document.querySelectorAll("[data-screen]").forEach((button) =>
      button.addEventListener("click", () => {
        image.src = button.dataset.screen;
        image.alt = button.dataset.caption;
        caption.textContent = button.dataset.caption;
        dialog.showModal();
        document.body.classList.add("modal-open");
      }),
    );
    dialog
      .querySelector("[data-close-dialog]")
      ?.addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener("close", () =>
      document.body.classList.remove("modal-open"),
    );
  }
  const context = document.modelContext;
  if (context?.registerTool) {
    const lifecycle = new AbortController();
    const base = new URL(
      document.body.dataset.siteRoot ||
        (document.body.dataset.page === "home" ? "./" : "../"),
      location.href,
    );
    try {
      Promise.resolve(
        context.registerTool(
          {
            name: "get_poyokumalab_service",
            title: "PoyokumaLabのサービス案内",
            description:
              "サービスの内容、詳細ページ、問い合わせ先を取得します。送信や契約は行いません。",
            inputSchema: {
              type: "object",
              properties: {
                service: {
                  type: "string",
                  enum: [
                    "website",
                    "app",
                    "game",
                    "ecommerce",
                    "system",
                    "janlab",
                  ],
                },
              },
              required: ["service"],
              additionalProperties: false,
            },
            annotations: { readOnlyHint: true, untrustedContentHint: false },
            execute(input) {
              if (
                !input ||
                ![
                  "website",
                  "app",
                  "game",
                  "ecommerce",
                  "system",
                  "janlab",
                ].includes(input.service) ||
                Object.keys(input).some((key) => key !== "service")
              )
                throw new Error("Invalid service");
              const pages = {
                website: [
                  "月額制のホームページ制作サービス「ページテーラー」",
                  "https://pagetailor.jp/",
                ],
                app: ["スマートフォンアプリの企画・設計・開発", "app/"],
                game: ["ゲーム開発 — Coming Soon（開発中）", "game/"],
                ecommerce: [
                  "ECサイト制作・商品ページ・決済連携・運用設計",
                  "#service-ecommerce",
                ],
                system: [
                  "業務システム・管理画面・データ管理・業務の自動化",
                  "#service-system",
                ],
                janlab: ["麻雀点数計算・対局管理アプリ 雀ラボ", "janlab/"],
              };
              return {
                service: pages[input.service][0],
                url: new URL(pages[input.service][1], base).href,
                email: "support@poyokumalab.com",
              };
            },
          },
          { signal: lifecycle.signal },
        ),
      ).catch(() => {});
      addEventListener("pagehide", (event) => {
        if (!event.persisted) lifecycle.abort();
      });
    } catch {
      /* Optional browser capability. */
    }
  }
})();
