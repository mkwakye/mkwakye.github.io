/* CSSF, Inc. — site script
   - Mobile menu toggle
   - Header shadow once the page scrolls
   - Footer year
   - Gallery lightbox (gallery.html only)
*/
(function () {
    "use strict";

    /* Mobile menu ------------------------------------------------------ */
    var toggle = document.querySelector("[data-nav-toggle]");
    var nav = document.querySelector("[data-nav]");

    function setMenu(open) {
        if (!toggle || !nav) return;
        toggle.setAttribute("aria-expanded", String(open));
        toggle.querySelector(".sr-only").textContent = open ? "Close menu" : "Open menu";
        nav.classList.toggle("is-open", open);
    }

    if (toggle && nav) {
        toggle.addEventListener("click", function () {
            setMenu(toggle.getAttribute("aria-expanded") !== "true");
        });
        document.addEventListener("keydown", function (e) {
            if (e.key === "Escape" && nav.classList.contains("is-open")) {
                setMenu(false);
                toggle.focus();
            }
        });
        document.addEventListener("click", function (e) {
            if (nav.classList.contains("is-open") && !nav.contains(e.target) && !toggle.contains(e.target)) {
                setMenu(false);
            }
        });
        window.matchMedia("(min-width: 1040px)").addEventListener("change", function (e) {
            if (e.matches) setMenu(false);
        });
    }

    /* Header shadow on scroll ------------------------------------------ */
    var header = document.querySelector("[data-header]");
    if (header) {
        var onScroll = function () { header.classList.toggle("is-scrolled", window.scrollY > 8); };
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
    }

    /* Footer year ------------------------------------------------------ */
    document.querySelectorAll("[data-year]").forEach(function (el) {
        el.textContent = new Date().getFullYear();
    });

    /* Home carousel ---------------------------------------------------- */
    document.querySelectorAll("[data-carousel]").forEach(initCarousel);

    function initCarousel(root) {
        var AUTOPLAY_MS = 6000;
        var frame = root.querySelector(".carousel-frame");
        var track = root.querySelector("[data-carousel-track]");
        var slides = Array.prototype.slice.call(track.children);
        var n = slides.length;
        if (n < 2) return;

        // A copy of the first slide at the end lets the carousel loop forward seamlessly
        var clone = slides[0].cloneNode(true);
        clone.setAttribute("aria-hidden", "true");
        track.appendChild(clone);

        var index = 0;
        var timer = null;
        var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        // A few photos get dots; a long carousel gets a "3 / 54" counter instead
        var dotsWrap = root.querySelector("[data-carousel-dots]");
        var counter = null;
        var dots = [];
        if (n > 12) {
            dotsWrap.classList.add("is-count");
            counter = document.createElement("span");
            dotsWrap.appendChild(counter);
        } else {
            dots = slides.map(function (_, i) {
                var dot = document.createElement("button");
                dot.type = "button";
                dot.className = "carousel-dot";
                dot.setAttribute("aria-label", "Show photo " + (i + 1));
                dot.addEventListener("click", function () { go(i); restart(); });
                dotsWrap.appendChild(dot);
                return dot;
            });
        }

        // Photos after the first two load just before they are shown
        function load(i) {
            var slide = slides[(i + n) % n];
            slide.querySelectorAll("img[data-src]").forEach(function (img) {
                img.src = img.getAttribute("data-src");
                img.removeAttribute("data-src");
            });
        }

        function setPosition(i, animate) {
            track.style.transition = animate ? "" : "none";
            track.style.transform = "translateX(" + (-i * 100) + "%)";
            if (!animate) void track.offsetWidth; // apply the jump before the next animation
        }

        function update() {
            var current = index % n;
            dots.forEach(function (d, i) { d.setAttribute("aria-current", i === current ? "true" : "false"); });
            slides.forEach(function (s, i) { s.setAttribute("aria-hidden", i === current ? "false" : "true"); });
            if (counter) counter.textContent = (current + 1) + " / " + n;
            load(current + 1);
            load(current - 1);
        }

        function go(i) {
            if (index === n) { index = 0; setPosition(0, false); }  // leaving the copy
            if (i < 0) { setPosition(n, false); i = n - 1; }        // looping backwards
            load(i);
            index = Math.min(i, n);
            setPosition(index, !reduceMotion);
            if (reduceMotion && index === n) { index = 0; setPosition(0, false); }
            update();
        }

        track.addEventListener("transitionend", function (e) {
            if (e.target === track && index === n) { index = 0; setPosition(0, false); update(); }
        });

        function start() { if (!reduceMotion) { stop(); timer = setInterval(function () { go(index + 1); }, AUTOPLAY_MS); } }
        function stop() { clearInterval(timer); timer = null; }
        function restart() { stop(); if (!root.matches(":hover") && !root.contains(document.activeElement)) start(); }

        root.querySelector("[data-carousel-prev]").addEventListener("click", function () { go(index - 1); });
        root.querySelector("[data-carousel-next]").addEventListener("click", function () { go(index + 1); });

        // Pause while the visitor is looking at or using it
        root.addEventListener("mouseenter", stop);
        root.addEventListener("mouseleave", start);
        root.addEventListener("focusin", stop);
        root.addEventListener("focusout", function (e) { if (!root.contains(e.relatedTarget)) start(); });
        document.addEventListener("visibilitychange", function () { document.hidden ? stop() : start(); });

        // Drag or swipe to move between photos
        var startX = null, dx = 0;
        frame.addEventListener("pointerdown", function (e) {
            if (e.target.closest("button, a")) return;
            startX = e.clientX; dx = 0;
            if (index === n) { index = 0; setPosition(0, false); }
            frame.setPointerCapture(e.pointerId);
            track.style.transition = "none";
            stop();
        });
        frame.addEventListener("pointermove", function (e) {
            if (startX === null) return;
            dx = e.clientX - startX;
            track.style.transform = "translateX(calc(" + (-index * 100) + "% + " + dx + "px))";
        });
        function endDrag() {
            if (startX === null) return;
            startX = null;
            if (Math.abs(dx) > 50) go(dx < 0 ? index + 1 : index - 1);
            else setPosition(index, true);
            restart();
        }
        frame.addEventListener("pointerup", endDrag);
        frame.addEventListener("pointercancel", endDrag);

        update();
        start();
    }

    /* External links open in a new tab --------------------------------- */
    document.querySelectorAll('a[href^="http"]').forEach(function (a) {
        if (a.hostname === location.hostname || a.hasAttribute("data-youtube")) return;
        a.target = "_blank";
        a.rel = "noopener";
        var hint = document.createElement("span");
        hint.className = "sr-only";
        hint.textContent = " (opens in a new tab)";
        a.appendChild(hint);
    });

    /* File viewer -------------------------------------------------------
       Links to PDFs, Word/Excel/PowerPoint files, images and YouTube videos
       open in a pop-up viewer so visitors stay on the page.
       Add data-no-viewer to a link to opt out; data-title sets the heading. */
    var ICONS = {
        open: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 3h6v6M17 3l-8 8M15 12v4a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h4"/></svg>',
        download: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3v10m0 0l-4-4m4 4l4-4M4 16h12"/></svg>',
        close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'
    };
    var viewer = null;
    var coarsePointer = window.matchMedia("(pointer: coarse)").matches;
    var isOnline = /^https?:$/.test(location.protocol) && !/^(localhost|127\.|0\.0\.0\.0|\[::1\]|192\.168\.|10\.)/.test(location.hostname);

    function youtubeId(url) {
        if (/(^|\.)youtube(-nocookie)?\.com$/.test(url.hostname)) {
            if (url.pathname === "/watch") return url.searchParams.get("v");
            var m = url.pathname.match(/^\/(embed|shorts)\/([\w-]{6,})/);
            return m ? m[2] : null;
        }
        if (url.hostname === "youtu.be") return url.pathname.slice(1) || null;
        return null;
    }

    function classify(a) {
        var raw = a.getAttribute("href");
        if (!raw || raw.charAt(0) === "#" || /^(mailto|tel|javascript):/i.test(raw)) return null;
        var url;
        try { url = new URL(raw, location.href); } catch (err) { return null; }
        var id = a.getAttribute("data-youtube") || youtubeId(url);
        if (id) return { type: "video", id: id, url: url };
        var path = decodeURIComponent(url.pathname).toLowerCase();
        if (/\.pdf$/.test(path)) return { type: "pdf", url: url };
        if (/\.(docx?|xlsx?|pptx?)$/.test(path)) return { type: "office", url: url };
        if (/\.(jpe?g|png|gif|webp|avif|svg)$/.test(path)) return { type: "image", url: url };
        return null;
    }

    function fileName(url) {
        return decodeURIComponent(url.pathname.split("/").pop() || "").replace(/\s+/g, " ");
    }

    function buildViewer() {
        var d = document.createElement("dialog");
        d.className = "viewer";
        d.setAttribute("aria-labelledby", "viewer-title");
        d.innerHTML =
            '<div class="viewer-bar">' +
                '<p class="viewer-title" id="viewer-title"></p>' +
                '<div class="viewer-actions">' +
                    '<a class="viewer-action" data-viewer-open target="_blank" rel="noopener">' + ICONS.open + '<span class="viewer-action-label">Open in new tab</span></a>' +
                    '<a class="viewer-action" data-viewer-download download>' + ICONS.download + '<span class="viewer-action-label">Download</span></a>' +
                    '<button class="viewer-close" type="button" aria-label="Close viewer" data-viewer-close>' + ICONS.close + '</button>' +
                '</div>' +
            '</div>' +
            '<div class="viewer-body" data-viewer-body></div>';
        document.body.appendChild(d);
        d.querySelector("[data-viewer-close]").addEventListener("click", function () { d.close(); });
        d.addEventListener("click", function (e) { if (e.target === d) d.close(); });
        d.addEventListener("close", function () {
            // Empty the viewer so videos stop playing
            d.querySelector("[data-viewer-body]").innerHTML = "";
            var note = d.querySelector(".viewer-note");
            if (note) note.remove();
        });
        return d;
    }

    function frame(src, title) {
        var f = document.createElement("iframe");
        f.src = src;
        f.title = title;
        return f;
    }

    function message(heading, text, href, label) {
        var box = document.createElement("div");
        box.className = "viewer-message";
        box.innerHTML = "<h2></h2><p></p>";
        box.querySelector("h2").textContent = heading;
        box.querySelector("p").textContent = text;
        if (href) {
            var btn = document.createElement("a");
            btn.className = "btn btn-gold";
            btn.href = href;
            btn.setAttribute("download", "");
            btn.textContent = label;
            box.appendChild(btn);
        }
        return box;
    }

    function openViewer(info, link) {
        viewer = viewer || buildViewer();
        var body = viewer.querySelector("[data-viewer-body]");
        var openLink = viewer.querySelector("[data-viewer-open]");
        var downloadLink = viewer.querySelector("[data-viewer-download]");
        var title = link.getAttribute("data-title") || link.textContent.trim() || fileName(info.url);
        var href = info.url.href;

        viewer.querySelector(".viewer-title").textContent = title;
        viewer.classList.toggle("is-video", info.type === "video");
        body.innerHTML = "";
        downloadLink.hidden = info.type === "video";
        downloadLink.href = href;
        openLink.href = href;
        openLink.querySelector(".viewer-action-label").textContent = info.type === "video" ? "Watch on YouTube" : "Open in new tab";

        if (info.type === "video") {
            openLink.href = "https://www.youtube.com/watch?v=" + info.id;
            var player = frame("https://www.youtube.com/embed/" + info.id + "?autoplay=1&rel=0&playsinline=1", title);
            // YouTube refuses to play (Error 153) unless it is told which site the video is on
            player.referrerPolicy = "strict-origin-when-cross-origin";
            player.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen";
            player.allowFullscreen = true;
            body.appendChild(player);
            if (location.protocol === "file:") {
                var note = document.createElement("p");
                note.className = "viewer-note";
                note.textContent = "Videos can't play while this page is opened as a file on your computer. They will play once the site is on a web server.";
                viewer.appendChild(note);
            }
        } else if (info.type === "pdf") {
            body.appendChild(frame(href, title));
        } else if (info.type === "office") {
            if (isOnline) {
                body.appendChild(frame("https://view.officeapps.live.com/op/embed.aspx?src=" + encodeURIComponent(href), title));
            } else {
                body.appendChild(message("Preview available once the site is online",
                    "Word, Excel and PowerPoint files are previewed with Microsoft's free online viewer, which needs the site to be on the internet. You can download the file now.",
                    href, "Download " + fileName(info.url)));
            }
        } else if (info.type === "image") {
            var img = document.createElement("img");
            img.src = href;
            img.alt = (link.querySelector("img") && link.querySelector("img").alt) || title;
            body.appendChild(img);
        }

        viewer.showModal();
    }

    document.addEventListener("click", function (e) {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        var link = e.target.closest("a[href]");
        if (!link || link.hasAttribute("data-no-viewer") || link.closest("[data-gallery], .viewer")) return;
        var info = classify(link);
        if (!info) return;
        e.preventDefault();
        // Phone browsers can't show PDFs inside a page, so give them their own tab
        if (info.type === "pdf" && coarsePointer) { window.open(info.url.href, "_blank", "noopener"); return; }
        if (typeof HTMLDialogElement !== "function") { window.open(info.url.href, "_blank", "noopener"); return; }
        openViewer(info, link);
    });

    /* Gallery lightbox ------------------------------------------------- */
    var gallery = document.querySelector("[data-gallery]");
    var dialog = document.querySelector("[data-lightbox]");
    if (!gallery || !dialog || typeof dialog.showModal !== "function") return;

    var items = Array.prototype.slice.call(gallery.querySelectorAll("a"));
    var img = dialog.querySelector("[data-lightbox-img]");
    var caption = dialog.querySelector("[data-lightbox-caption]");
    var count = dialog.querySelector("[data-lightbox-count]");
    var stage = dialog.querySelector(".lightbox-stage");
    var index = 0;

    function wrap(i) { return (i + items.length) % items.length; }

    function show(i) {
        index = wrap(i);
        var item = items[index];
        var thumb = item.querySelector("img");
        var src = item.getAttribute("href");

        if (img.getAttribute("src") !== src) {
            img.classList.add("is-loading");
            img.src = src;
        }
        img.alt = thumb ? thumb.alt : "";
        caption.textContent = item.getAttribute("data-caption") || (thumb ? thumb.alt : "");
        count.textContent = "Photo " + (index + 1) + " of " + items.length;

        // Preload neighbours so next/previous feel instant
        [index + 1, index - 1].forEach(function (n) {
            var pre = new Image();
            pre.src = items[wrap(n)].getAttribute("href");
        });
    }

    img.addEventListener("load", function () { img.classList.remove("is-loading"); });
    img.addEventListener("error", function () { img.classList.remove("is-loading"); });

    items.forEach(function (item, i) {
        item.addEventListener("click", function (e) {
            e.preventDefault();
            show(i);
            dialog.showModal();
        });
    });

    dialog.querySelector("[data-lightbox-prev]").addEventListener("click", function () { show(index - 1); });
    dialog.querySelector("[data-lightbox-next]").addEventListener("click", function () { show(index + 1); });
    dialog.querySelector("[data-lightbox-close]").addEventListener("click", function () { dialog.close(); });

    dialog.addEventListener("click", function (e) {
        if (e.target === dialog || e.target === stage) dialog.close();
    });

    dialog.addEventListener("keydown", function (e) {
        if (e.key === "ArrowRight") { e.preventDefault(); show(index + 1); }
        if (e.key === "ArrowLeft") { e.preventDefault(); show(index - 1); }
    });

    dialog.addEventListener("close", function () { items[index].focus(); });

    // Swipe left/right on touch screens
    var startX = null;
    stage.addEventListener("pointerdown", function (e) { startX = e.clientX; });
    stage.addEventListener("pointerup", function (e) {
        if (startX === null) return;
        var dx = e.clientX - startX;
        startX = null;
        if (Math.abs(dx) > 50) show(dx < 0 ? index + 1 : index - 1);
    });
})();
