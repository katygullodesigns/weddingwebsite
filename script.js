/* =========================================================
   KATY & MICHAEL
   COMPLETE WEDDING WEBSITE JAVASCRIPT

   Includes:
   1. Supabase connection
   2. Mobile navigation
   3. Photo gallery lightbox
   4. RSVP submissions
   5. Cinematic scrolling photo animation
========================================================= */


/* =========================================================
   1. SUPABASE CONNECTION
========================================================= */

const SUPABASE_URL = "https://pyxfwqtulqrpikkkubyx.supabase.co";

const SUPABASE_ANON_KEY = "sb_publishable_JaQdUZhFBgOSvWiOE2ANzA_aLzNy4vT";

let supabaseClient = null;

if (window.supabase && typeof window.supabase.createClient === "function") {
    supabaseClient = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_ANON_KEY
    );
} else {
    console.error(
        "Supabase failed to load. Check that the Supabase CDN script loads before script.js."
    );
}


/* =========================================================
   2. START WEBSITE FEATURES
========================================================= */

function initializeWebsite() {
    initializeNavigation();
    initializeGallery();
    initializeRSVP();
    initializeWeddingHero();
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeWebsite, { once: true });
} else {
    initializeWebsite();
}


/* =========================================================
   3. MOBILE NAVIGATION
========================================================= */

function initializeNavigation() {
    const menuToggle = document.querySelector(".menu-toggle");
    const nav = document.querySelector(".nav");

    if (!menuToggle || !nav) return;

    function closeMenu() {
        nav.classList.remove("open");
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.textContent = "☰";
    }

    menuToggle.addEventListener("click", (event) => {
        event.stopPropagation();

        const isOpen = menuToggle.getAttribute("aria-expanded") === "true";

        nav.classList.toggle("open", !isOpen);
        menuToggle.setAttribute("aria-expanded", String(!isOpen));
        menuToggle.textContent = isOpen ? "☰" : "×";
    });

    nav.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", closeMenu);
    });

    document.addEventListener("click", (event) => {
        if (!nav.contains(event.target) && !menuToggle.contains(event.target)) {
            closeMenu();
        }
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") closeMenu();
    });
}


/* =========================================================
   4. PHOTO GALLERY LIGHTBOX
========================================================= */

function initializeGallery() {
    const lightbox = document.querySelector(".lightbox");
    if (!lightbox) return;

    const largeImage = lightbox.querySelector("img");
    const closeButton = lightbox.querySelector(".lightbox-close");

    if (!largeImage) return;

    function closeLightbox() {
        lightbox.classList.remove("open");
        lightbox.setAttribute("aria-hidden", "true");
        largeImage.removeAttribute("src");
        document.body.style.overflow = "";
    }

    document.querySelectorAll(".photo-tile").forEach((tile) => {
        tile.addEventListener("click", () => {
            const thumbnail = tile.querySelector("img");
            if (!thumbnail) return;

            const fullImage = tile.dataset.full || thumbnail.currentSrc || thumbnail.src;
            if (!fullImage) return;

            largeImage.src = fullImage;
            largeImage.alt = thumbnail.alt || "Wedding photo";

            lightbox.classList.add("open");
            lightbox.setAttribute("aria-hidden", "false");
            document.body.style.overflow = "hidden";
        });
    });

    if (closeButton) {
        closeButton.addEventListener("click", closeLightbox);
    }

    lightbox.addEventListener("click", (event) => {
        if (event.target === lightbox) closeLightbox();
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && lightbox.classList.contains("open")) {
            closeLightbox();
        }
    });
}


/* =========================================================
   5. RSVP FORM SUBMISSION
========================================================= */

function initializeRSVP() {
    const rsvpForm = document.getElementById("rsvp-form");
    const formMessage = document.getElementById("form-message");

    if (!rsvpForm || !formMessage) return;

    const saveButton = rsvpForm.querySelector('[type="submit"]');

    rsvpForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        if (!rsvpForm.reportValidity()) return;

        if (!supabaseClient) {
            formMessage.textContent =
                "The RSVP service is temporarily unavailable. Please try again later.";
            return;
        }

        const formData = new FormData(rsvpForm);
        const agreementCheckbox = rsvpForm.querySelector('[name="agreement"]');

        // Keep these column names aligned with the existing Supabase "rsvps" table.
        const rsvp = {
            name: String(formData.get("name") || "").trim(),
            guest_name: String(formData.get("guestName") || "").trim(),
            phone: String(formData.get("phone") || "").trim(),
            email: String(formData.get("email") || "").trim(),
            attending: formData.get("attending"),
            agreement: Boolean(agreementCheckbox && agreementCheckbox.checked)
        };

        if (!rsvp.agreement) {
            formMessage.textContent =
                "Please accept the Rule Agreement before submitting.";
            return;
        }

        if (!["yes", "no"].includes(rsvp.attending)) {
            formMessage.textContent =
                "Please select whether you will be attending.";
            return;
        }

        if (saveButton) {
            saveButton.disabled = true;
            saveButton.textContent = "SAVING...";
        }

        formMessage.textContent = "Submitting your RSVP...";

        try {
            const { error } = await supabaseClient
                .from("rsvps")
                .insert([rsvp]);

            if (error) throw error;

            formMessage.textContent =
                "Thank you! Your RSVP has been received.";

            rsvpForm.reset();

            console.log("RSVP successfully submitted.");
        } catch (error) {
            console.error("RSVP submission failed:", error);

            formMessage.textContent =
                "We couldn't save your RSVP. Please try again. If the problem continues, contact the couple.";
        } finally {
            if (saveButton) {
                saveButton.disabled = false;
                saveButton.textContent = "SAVE RSVP";
            }
        }
    });
}


/* =========================================================
   6. CINEMATIC WEDDING HERO SCROLL ANIMATION
========================================================= */

function initializeWeddingHero() {
    const stage = document.getElementById("hero-stage");
    const sticky = document.querySelector(".wedding-hero-sticky");
    const frame = document.getElementById("wedding-hero-frame");
    const topHeading = document.getElementById("hero-heading-top");
    const bottomHeading = document.getElementById("hero-heading-bottom");
    const hint = document.getElementById("scroll-hint");

    // The animation is only initialized on pages containing the complete hero.
    if (!stage || !sticky || !frame || !topHeading || !hint) {
        console.info("Wedding hero animation skipped: required hero elements were not found.");
        return;
    }

    const photo = frame.querySelector(".hero-photo");
    const wash = frame.querySelector(".hero-wash");

    const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    let animationPending = false;

    function clamp(value, min, max) {
        return Math.min(max, Math.max(min, value));
    }

    function smoothStep(value) {
        return value * value * (3 - 2 * value);
    }

    function getStartingDimensions() {
        const width = window.innerWidth;
        const height = window.innerHeight;

        if (width <= 480) {
            return {
                width: width * 0.88,
                height: height * 0.48,
                padding: 8
            };
        }

        if (width <= 700) {
            return {
                width: width * 0.86,
                height: height * 0.52,
                padding: 8
            };
        }

        return {
            width: Math.min(width * 0.84, 940),
            height: Math.min(width * 0.47, height * 0.58),
            padding: 11
        };
    }

    function updateHero() {
        animationPending = false;

        const stageRect = stage.getBoundingClientRect();

        const travelDistance = Math.max(
            1,
            stage.offsetHeight - window.innerHeight
        );

        // Progress is 0 at the start of the hero section and 1 at its end.
        const scrollProgress = clamp(
            -stageRect.top / travelDistance,
            0,
            1
        );

        const easedProgress = smoothStep(scrollProgress);
        const start = getStartingDimensions();

        const frameWidth =
            start.width + (window.innerWidth - start.width) * easedProgress;

        const frameHeight =
            start.height + (window.innerHeight - start.height) * easedProgress;

        const framePadding = start.padding * (1 - easedProgress);

        // Expand the framed photo to fill the viewport.
        frame.style.width = `${frameWidth}px`;
        frame.style.height = `${frameHeight}px`;
        frame.style.padding = `${framePadding}px`;

        frame.style.borderColor =
            `rgba(255, 255, 255, ${0.9 - easedProgress * 0.35})`;

        if (wash) {
            wash.style.inset = `${framePadding}px`;
        }

        // Gradually brighten and restore color to the photograph.
        if (photo) {
            const brightness = 0.67 + easedProgress * 0.18;
            const grayscale = 0.72 * (1 - easedProgress);

            photo.style.filter =
                `grayscale(${grayscale}) brightness(${brightness}) sepia(0.08)`;
        }

        // Fade and move the heading as the photo expands.
        const headingOpacity = clamp(
            1 - scrollProgress / 0.38,
            0,
            1
        );

        topHeading.style.opacity = String(headingOpacity);

        topHeading.style.transform =
            `translateY(${-scrollProgress * 95}px)`;

        // Some page versions do not include a lower heading, so it is optional.
        if (bottomHeading) {
            bottomHeading.style.opacity = String(headingOpacity);

            bottomHeading.style.transform =
                `translateY(${scrollProgress * 95}px)`;
        }

        // Fade out the scroll prompt near the beginning of the transition.
        hint.style.opacity = String(
            clamp(1 - scrollProgress / 0.12, 0, 1)
        );

        hint.style.pointerEvents =
            scrollProgress > 0.1 ? "none" : "auto";
    }

    function requestHeroUpdate() {
        if (animationPending) return;

        animationPending = true;

        window.requestAnimationFrame(updateHero);
    }

    // Respect the visitor's reduced-motion accessibility preference.
    if (reduceMotion) {
        frame.style.width = "100%";
        frame.style.height = "100vh";
        frame.style.padding = "0";

        if (wash) wash.style.inset = "0";
        if (photo) photo.style.filter = "none";

        topHeading.style.opacity = "1";

        if (bottomHeading) {
            bottomHeading.style.opacity = "1";
        }

        hint.style.display = "none";
        return;
    }

    // Update animation while scrolling or resizing.
    window.addEventListener("scroll", requestHeroUpdate, {
        passive: true
    });

    window.addEventListener("resize", requestHeroUpdate);

    window.addEventListener("load", requestHeroUpdate);

    // Set the correct initial appearance before the first scroll.
    updateHero();

    console.log("Wedding hero scroll animation initialized.");
}


/* =========================================================
   END OF KATY & MICHAEL WEDDING WEBSITE JAVASCRIPT
========================================================= */
