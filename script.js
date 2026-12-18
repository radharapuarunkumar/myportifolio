(function () {
    'use strict';

    var root = document.documentElement;
    var header = document.getElementById('site-header');
    var themeToggle = document.getElementById('theme-toggle');
    var menuToggle = document.getElementById('menu-toggle');
    var mainNav = document.getElementById('main-nav');
    var progressBar = document.getElementById('scroll-progress-bar');
    var themeColor = document.querySelector('meta[name="theme-color"]');
    var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    /* Theme ---------------------------------------------------------------- */
    function updateThemeControl() {
        if (!themeToggle) return;

        var isLight = root.dataset.theme === 'light';
        themeToggle.setAttribute('aria-label', isLight ? 'Switch to dark theme' : 'Switch to light theme');
        themeToggle.setAttribute('aria-pressed', String(isLight));

        if (themeColor) {
            themeColor.setAttribute('content', isLight ? '#f4f7fb' : '#070b16');
        }
    }

    updateThemeControl();

    if (themeToggle) {
        themeToggle.addEventListener('click', function () {
            var nextTheme = root.dataset.theme === 'light' ? 'dark' : 'light';
            root.dataset.theme = nextTheme;
            updateThemeControl();

            try {
                localStorage.setItem('arun-portfolio-theme', nextTheme);
            } catch (error) {
                /* Theme still works for this visit if storage is blocked. */
            }
        });
    }

    /* Mobile navigation ---------------------------------------------------- */
    function setMenu(open, returnFocus) {
        if (!menuToggle || !mainNav || !header) return;

        mainNav.classList.toggle('is-open', open);
        header.classList.toggle('menu-active', open);
        menuToggle.setAttribute('aria-expanded', String(open));
        menuToggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
        document.body.classList.toggle('menu-open', open && window.innerWidth <= 900);

        if (!open && returnFocus) {
            menuToggle.focus();
        }
    }

    if (menuToggle && mainNav) {
        menuToggle.addEventListener('click', function () {
            var isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
            setMenu(!isOpen, false);
        });

        mainNav.querySelectorAll('a').forEach(function (link) {
            link.addEventListener('click', function () {
                setMenu(false, false);
            });
        });

        document.addEventListener('click', function (event) {
            var isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
            if (isOpen && header && !header.contains(event.target)) {
                setMenu(false, false);
            }
        });

        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
                setMenu(false, true);
            }
        });

        window.addEventListener('resize', function () {
            if (window.innerWidth > 900) {
                setMenu(false, false);
            } else if (menuToggle.getAttribute('aria-expanded') === 'true') {
                document.body.classList.add('menu-open');
            } else {
                document.body.classList.remove('menu-open');
            }
        });
    }

    /* Scroll progress, header state, and active navigation ----------------- */
    var navLinks = Array.prototype.slice.call(document.querySelectorAll('.main-nav a[href^="#"]'));
    var trackedSections = navLinks.map(function (link) {
        var id = link.getAttribute('href').slice(1);
        return document.getElementById(id);
    }).filter(function (section, index, sections) {
        return section && sections.indexOf(section) === index;
    });

    var scrollTicking = false;

    function updateScrollState() {
        var scrollTop = window.scrollY || window.pageYOffset;
        var scrollable = document.documentElement.scrollHeight - window.innerHeight;
        var progress = scrollable > 0 ? Math.min(100, Math.max(0, (scrollTop / scrollable) * 100)) : 0;

        if (progressBar) {
            progressBar.style.width = progress + '%';
        }

        if (header) {
            header.classList.toggle('is-scrolled', scrollTop > 12);
        }

        var currentId = '';
        trackedSections.forEach(function (section) {
            if (section.getBoundingClientRect().top <= 180) {
                currentId = section.id;
            }
        });

        if (scrollable > 0 && scrollTop >= scrollable - 4) {
            currentId = 'contact';
        }

        navLinks.forEach(function (link) {
            var isActive = link.getAttribute('href') === '#' + currentId;
            link.classList.toggle('is-active', isActive);
            if (isActive) {
                link.setAttribute('aria-current', 'location');
            } else {
                link.removeAttribute('aria-current');
            }
        });

        scrollTicking = false;
    }

    function requestScrollUpdate() {
        if (!scrollTicking) {
            window.requestAnimationFrame(updateScrollState);
            scrollTicking = true;
        }
    }

    window.addEventListener('scroll', requestScrollUpdate, { passive: true });
    window.addEventListener('resize', requestScrollUpdate);
    updateScrollState();

    /* Reveal content as it enters the viewport ----------------------------- */
    var revealItems = document.querySelectorAll('[data-reveal]');

    if (reducedMotion.matches || !('IntersectionObserver' in window)) {
        revealItems.forEach(function (item) {
            item.classList.add('is-visible');
        });
    } else {
        var revealObserver = new IntersectionObserver(function (entries, observer) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    observer.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.08,
            rootMargin: '0px 0px -35px 0px'
        });

        revealItems.forEach(function (item) {
            revealObserver.observe(item);
        });
    }

    /* Copy email with a fallback for non-secure/local previews ------------- */
    var copyButton = document.getElementById('copy-email');
    var copyStatus = document.getElementById('copy-status');
    var copyResetTimer;

    function fallbackCopy(text) {
        var textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.setAttribute('readonly', '');
        textArea.style.position = 'fixed';
        textArea.style.top = '-1000px';
        textArea.style.opacity = '0';
        document.body.appendChild(textArea);
        textArea.select();
        var copied = document.execCommand('copy');
        document.body.removeChild(textArea);

        if (!copied) {
            throw new Error('Copy command was unavailable');
        }
    }

    if (copyButton) {
        copyButton.addEventListener('click', function () {
            var email = copyButton.dataset.email || '';
            var copyOperation = Promise.resolve().then(function () {
                if (navigator.clipboard && window.isSecureContext) {
                    return navigator.clipboard.writeText(email).catch(function () {
                        fallbackCopy(email);
                    });
                }
                fallbackCopy(email);
            });

            copyOperation.then(function () {
                var iconUse = copyButton.querySelector('use');
                window.clearTimeout(copyResetTimer);
                copyButton.classList.add('is-copied');
                copyButton.setAttribute('aria-label', 'Email address copied');
                if (iconUse) iconUse.setAttribute('href', '#icon-check');
                if (copyStatus) copyStatus.textContent = 'Email address copied to clipboard: ' + email;

                copyResetTimer = window.setTimeout(function () {
                    copyButton.classList.remove('is-copied');
                    copyButton.setAttribute('aria-label', 'Copy email address');
                    if (iconUse) iconUse.setAttribute('href', '#icon-copy');
                    if (copyStatus) copyStatus.textContent = '';
                }, 2200);
            }).catch(function () {
                if (copyStatus) copyStatus.textContent = 'Could not copy automatically. Email: ' + email;
                copyButton.setAttribute('aria-label', 'Copy failed. Email: ' + email);
            });
        });
    }

    /* Footer year ---------------------------------------------------------- */
    var year = document.getElementById('current-year');
    if (year) {
        year.textContent = String(new Date().getFullYear());
    }
}());
