(function () {
    const ZACCARD_CATALOG = [
        // --- COLLECTION HOMME ---
        {
            id: 'manche-coude',
            title: 'T-Shirt Manche Coude',
            category: 'Homme',
            price: '65 €',
            image: 'images/avec-manche.jpg',
            page: 'pages/homme.html',
            selector: '[data-piece-trigger="manche-coude"]'
        },
        {
            id: 'sans-manches',
            title: 'Débardeur Structuré Épaules',
            category: 'Homme',
            price: '55 €',
            image: 'images/sans-manche.jpg',
            page: 'pages/homme.html',
            selector: '[data-piece-trigger="sans-manches"]'
        },
        {
            id: 'jogging',
            title: 'Pantalon de Jogging Large',
            category: 'Homme',
            price: '110 €',
            image: 'images/training1.jpg',
            page: 'pages/homme.html',
            selector: '[data-piece-trigger="jogging"]'
        },

        // --- COLLECTION FEMME ---
        {
            id: 'femme-manche-coude',
            title: 'Top Boxy Manche Coude',
            category: 'Femme',
            price: '68 €',
            image: 'images/Top-Boxy-Manche-Coude.jpg',
            page: 'pages/femme.html',
            selector: '[data-piece-trigger="manche-coude"]'
        },
        {
            id: 'femme-debardeur-epaules',
            title: 'Débardeur Épaules Sculptées',
            category: 'Femme',
            price: '60 €',
            image: 'images/Débardeur-Épaules-Sculptées.jpg',
            page: 'pages/femme.html',
            selector: '[data-piece-trigger="sans-manches"]'
        },
        {
            id: 'femme-pantalon-studio',
            title: 'Pantalon Large Studio',
            category: 'Femme',
            price: '115 €',
            image: 'images/Pantalon-Large-Studio.jpg',
            page: 'pages/femme.html',
            selector: '[data-piece-trigger="jogging"]'
        }
    ];

    function isInPagesFolder() {
        return window.location.pathname.replace(/\\/g, '/').includes('/pages/');
    }

    function getBasePrefix() {
        return isInPagesFolder() ? '../' : '';
    }

    function resolveUrl(relPath) {
        if (!relPath) return '';
        if (/^(https?:\/\/|\/|\.\.\/)/.test(relPath)) return relPath;
        return getBasePrefix() + relPath.replace(/^\.\//, '');
    }

    function normalizeText(str) {
        return (str || '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .trim();
    }

    function injectSearchStyles() {
        if (document.getElementById('zaccardSearchStyles')) return;
        const style = document.createElement('style');
        style.id = 'zaccardSearchStyles';
        style.textContent = `
            .search-box {
                position: relative;
            }

            .zc-search-dropdown {
                position: absolute;
                top: calc(100% + 10px);
                right: 0;
                width: 340px;
                max-width: 88vw;
                max-height: 390px;
                overflow-y: auto;
                background-color: #F7F6F2;
                color: #141414;
                border: 1px solid rgba(20, 20, 20, 0.18);
                box-shadow: 0 20px 50px rgba(11, 11, 12, 0.22);
                z-index: 3000;
                display: none;
            }

            .zc-search-dropdown.is-open {
                display: block;
            }

            .zc-search-item {
                width: 100%;
                display: grid;
                grid-template-columns: 46px 1fr auto;
                gap: 12px;
                align-items: center;
                padding: 10px 14px;
                text-align: left;
                background: transparent;
                border: none;
                border-bottom: 1px solid rgba(20, 20, 20, 0.08);
                color: #141414;
                cursor: pointer;
                transition: background-color 0.18s ease;
            }

            .zc-search-item:last-child {
                border-bottom: none;
            }

            .zc-search-item:hover {
                background-color: rgba(20, 20, 20, 0.06);
            }

            .zc-search-thumb {
                width: 46px;
                height: 56px;
                object-fit: cover;
                background-color: #ECEAE4;
            }

            .zc-search-info {
                min-width: 0;
            }

            .zc-search-title {
                display: block;
                font-family: Georgia, "Times New Roman", serif;
                font-size: 14px;
                color: #141414;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }

            .zc-search-meta {
                display: block;
                margin-top: 2px;
                font-family: var(--font-sans, -apple-system, BlinkMacSystemFont, sans-serif);
                font-size: 10px;
                font-weight: 600;
                letter-spacing: 0.12em;
                text-transform: uppercase;
                color: rgba(20, 20, 20, 0.58);
            }

            .zc-search-price {
                font-family: var(--font-sans, -apple-system, BlinkMacSystemFont, sans-serif);
                font-size: 12px;
                font-weight: 600;
                color: #141414;
                white-space: nowrap;
            }

            .zc-search-empty {
                padding: 18px 14px;
                text-align: center;
                font-family: Georgia, serif;
                font-size: 13px;
                color: rgba(20, 20, 20, 0.65);
            }

            .zc-search-highlight {
                outline: 2px solid #0B0B0C;
                outline-offset: 8px;
                transition: outline-color 0.4s ease;
            }
        `;
        document.head.appendChild(style);
    }

    function getMatchingItems(query) {
        const q = normalizeText(query);
        if (!q) return [];
        const tokens = q.split(/\s+/).filter(Boolean);

        return ZACCARD_CATALOG.filter((item) => {
            const haystack = normalizeText(`${item.title} ${item.category}`);
            return tokens.every((token) => haystack.includes(token));
        });
    }

    function scrollToCatalogItem(itemId) {
        const item = ZACCARD_CATALOG.find((entry) => entry.id === itemId);
        if (!item || !item.selector) return;

        const targetEl = document.querySelector(item.selector);
        if (!targetEl) return;

        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        targetEl.classList.add('zc-search-highlight');

        setTimeout(() => {
            targetEl.classList.remove('zc-search-highlight');
        }, 1800);
    }

    function navigateToItem(item) {
        const currentPath = window.location.pathname.replace(/\\/g, '/');
        const targetPageNormalized = item.page.replace(/^\.\//, '');
        const isAlreadyOnPage =
            (isInPagesFolder() && currentPath.endsWith('/' + targetPageNormalized.replace(/^pages\//, ''))) ||
            (!isInPagesFolder() && currentPath.endsWith('/' + targetPageNormalized));

        if (isAlreadyOnPage) {
            scrollToCatalogItem(item.id);
            return;
        }

        const href = resolveUrl(item.page) + `?focus=${encodeURIComponent(item.id)}`;
        window.location.href = href;
    }

    function setupSearchBoxes() {
        const searchBoxes = document.querySelectorAll('.search-box');

        searchBoxes.forEach((box) => {
            const input = box.querySelector('.search-input');
            const icon = box.querySelector('.search-icon');
            if (!input) return;

            let dropdown = box.querySelector('.zc-search-dropdown');
            if (!dropdown) {
                dropdown = document.createElement('div');
                dropdown.className = 'zc-search-dropdown';
                dropdown.setAttribute('role', 'listbox');
                dropdown.setAttribute('aria-label', 'Suggestions de vêtements');
                box.appendChild(dropdown);
            }

            function renderDropdown() {
                const value = input.value;
                if (!value.trim()) {
                    dropdown.classList.remove('is-open');
                    dropdown.innerHTML = '';
                    return;
                }

                const matches = getMatchingItems(value);
                if (matches.length === 0) {
                    dropdown.innerHTML = `<div class="zc-search-empty">Aucune pièce trouvée pour « ${value.trim()} ».</div>`;
                    dropdown.classList.add('is-open');
                    return;
                }

                dropdown.innerHTML = matches
                    .map((item) => {
                        const imgSrc = resolveUrl(item.image);
                        return `
                            <button type="button" class="zc-search-item" data-zc-search-id="${item.id}" role="option">
                                ${imgSrc ? `<img src="${imgSrc}" alt="${item.title}" class="zc-search-thumb">` : `<div class="zc-search-thumb"></div>`}
                                <span class="zc-search-info">
                                    <span class="zc-search-title">${item.title}</span>
                                    <span class="zc-search-meta">${item.category}</span>
                                </span>
                                <span class="zc-search-price">${item.price}</span>
                            </button>
                        `;
                    })
                    .join('');

                dropdown.classList.add('is-open');
            }

            input.addEventListener('input', renderDropdown);
            input.addEventListener('focus', () => {
                if (input.value.trim()) renderDropdown();
            });

            if (icon) {
                icon.addEventListener('click', () => {
                    input.focus();
                    if (input.value.trim()) renderDropdown();
                });
            }

            dropdown.addEventListener('click', (e) => {
                const btn = e.target.closest('[data-zc-search-id]');
                if (!btn) return;
                const id = btn.getAttribute('data-zc-search-id');
                const found = ZACCARD_CATALOG.find((entry) => entry.id === id);
                dropdown.classList.remove('is-open');
                input.value = '';
                if (found) navigateToItem(found);
            });

            document.addEventListener('click', (e) => {
                if (!box.contains(e.target)) {
                    dropdown.classList.remove('is-open');
                }
            });
        });
    }

    function handleUrlFocusOnLoad() {
        const params = new URLSearchParams(window.location.search);
        const focusId = params.get('focus');
        if (!focusId) return;

        setTimeout(() => {
            scrollToCatalogItem(focusId);
        }, 160);
    }

    document.addEventListener('DOMContentLoaded', () => {
        injectSearchStyles();
        setupSearchBoxes();
        handleUrlFocusOnLoad();
    });

    window.ZACCARD_CATALOG = ZACCARD_CATALOG;
})();