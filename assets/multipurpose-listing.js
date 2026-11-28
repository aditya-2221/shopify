
(() => {
    const SELECTOR = '[data-mpl-section]';

    function initListing(section) {
        if (section.dataset.mplInitialized === 'true') return;

        const track = section.querySelector('[data-mpl-track]');
        const previous = section.querySelector('[data-mpl-prev]');
        const next = section.querySelector('[data-mpl-next]');
        const progress = section.querySelector('[data-mpl-progress]');
        const counter = section.querySelector('[data-mpl-count]');

        if (!track) return;

        section.dataset.mplInitialized = 'true';

        const cards = Array.from(
            track.querySelectorAll('[data-mpl-card]')
        );

        if (!cards.length) {
            if (previous) previous.disabled = true;
            if (next) next.disabled = true;
            if (progress) progress.style.width = '100%';
            if (counter) counter.textContent = '00 / 00';
            return;
        }

        const isSlider = !track.hasAttribute('data-no-slider');

        function getGap() {
            return parseFloat(
                window.getComputedStyle(track).columnGap
            ) || 0;
        }

        function getCardStep() {
            const card = cards[0];

            return card.getBoundingClientRect().width + getGap();
        }

        function getMaxScroll() {
            return Math.max(
                0,
                track.scrollWidth - track.clientWidth
            );
        }

        function getCurrentIndex() {
            if (!isSlider) return 0;

            const trackLeft = track.getBoundingClientRect().left;

            let closestIndex = 0;
            let closestDistance = Infinity;

            cards.forEach((card, index) => {
                const distance = Math.abs(
                    card.getBoundingClientRect().left - trackLeft
                );

                if (distance < closestDistance) {
                    closestDistance = distance;
                    closestIndex = index;
                }
            });

            return closestIndex;
        }

        function updateSlider() {
            const maxScroll = getMaxScroll();
            const currentScroll = track.scrollLeft;
            const currentIndex = getCurrentIndex();

            const atStart = currentScroll <= 2;
            const atEnd = currentScroll >= maxScroll - 2;

            if (previous) {
                previous.disabled = atStart || !isSlider;
            }

            if (next) {
                next.disabled = atEnd || !isSlider;
            }

            if (progress) {
                const percentage = maxScroll > 0
                    ? Math.min(100, (currentScroll / maxScroll) * 100)
                    : 100;

                progress.style.width = `${percentage}%`;
            }

            if (counter) {
                counter.textContent =
                    `${String(currentIndex + 1).padStart(2, '0')} / ` +
                    `${String(cards.length).padStart(2, '0')}`;
            }
        }

        function scroll(direction) {
            if (!isSlider) return;

            track.scrollBy({
                left: getCardStep() * direction,
                behavior: 'smooth'
            });
        }

        previous?.addEventListener('click', () => {
            scroll(-1);
        });

        next?.addEventListener('click', () => {
            scroll(1);
        });

        track.addEventListener('scroll', updateSlider, {
            passive: true
        });

        if ('ResizeObserver' in window) {
            const resizeObserver = new ResizeObserver(updateSlider);
            resizeObserver.observe(track);
            section.mplResizeObserver = resizeObserver;
        } else {
            window.addEventListener('resize', updateSlider);
        }

        updateSlider();
    }

    function initAll(root = document) {
        if (root.matches?.(SELECTOR)) {
            initListing(root);
        }

        root.querySelectorAll?.(SELECTOR).forEach(initListing);
    }

    function destroyListing(section) {
        section.mplResizeObserver?.disconnect();
        delete section.mplResizeObserver;
        delete section.dataset.mplInitialized;
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            initAll();
        }, { once: true });
    } else {
        initAll();
    }

    document.addEventListener('shopify:section:load', (event) => {
        initAll(event.target);
    });

    document.addEventListener('shopify:section:unload', (event) => {
        const section = event.target.querySelector?.(SELECTOR);

        if (section) {
            destroyListing(section);
        }
    });
})();
