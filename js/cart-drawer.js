(function () {
    let closeDrawerTimer = null;

    function getBasePrefix() {
        const path = window.location.pathname.replace(/\\/g, '/');
        return path.includes('/pages/') ? '../' : '';
    }

    function resolveAssetPath(relPath) {
        if (!relPath) return '';
        if (/^(https?:\/\/|\/|\.\.\/)/.test(relPath)) return relPath;
        return getBasePrefix() + relPath.replace(/^\.\//, '');
    }

    function ensureStylesheetLoaded() {
        if (document.getElementById('zaccardCartModalCss')) return;
        const link = document.createElement('link');
        link.id = 'zaccardCartModalCss';
        link.rel = 'stylesheet';
        link.href = getBasePrefix() + 'css/cart-modal.css';
        document.head.appendChild(link);
    }

    function buildDrawerMarkup() {
        if (document.getElementById('zcDrawerBackdrop')) return;

        const wrapper = document.createElement('div');
        wrapper.innerHTML = `
            <div class="zc-drawer-backdrop" id="zcDrawerBackdrop" aria-hidden="true">
                <div class="zc-drawer-panel" id="zcDrawerPanel" role="dialog" aria-modal="true" aria-label="Panier et Favoris">
                    <div class="zc-drawer-header">
                        <div class="zc-drawer-tabs" role="tablist">
                            <button type="button" class="zc-tab-btn is-active" id="zcTabCart" role="tab" aria-selected="true" data-zc-tab="cart">
                                Panier (<span id="zcTabCartCount">0</span>)
                            </button>
                            <button type="button" class="zc-tab-btn" id="zcTabFav" role="tab" aria-selected="false" data-zc-tab="favorites">
                                Favoris (<span id="zcTabFavCount">0</span>)
                            </button>
                        </div>
                        <button type="button" class="zc-drawer-close" id="zcDrawerClose" aria-label="Fermer la fenêtre">×</button>
                    </div>

                    <div class="zc-drawer-body">
                        <div id="zcViewCart" class="zc-tab-view"></div>
                        <div id="zcViewFavorites" class="zc-tab-view" hidden></div>
                    </div>

                    <div class="zc-drawer-footer" id="zcDrawerFooter">
                        <div class="zc-summary-bar" id="zcSummaryBar">
                            <span class="zc-items-count-line" id="zcTotalArticlesLabel">Total : 0 article</span>
                            <div class="zc-subtotal-group">
                                <span class="zc-subtotal-label">Sous-total</span>
                                <span class="zc-subtotal-value" id="zcSubtotalValue">0 €</span>
                            </div>
                        </div>

                        <div class="zc-footer-actions" id="zcFooterCartActions">
                            <button type="button" class="zc-btn-ghost" id="zcClearCartBtn">Vider le panier</button>
                            <button type="button" class="zc-btn-solid" id="zcCheckoutBtn">Passer commande</button>
                        </div>

                        <div class="zc-footer-actions" id="zcFooterFavActions" hidden>
                            <button type="button" class="zc-btn-ghost" id="zcClearFavBtn">Tout retirer des favoris</button>
                        </div>

                        <p class="zc-status-msg" id="zcStatusMsg" role="status" aria-live="polite"></p>
                    </div>
                </div>
            </div>
        `.trim();

        document.body.appendChild(wrapper.firstElementChild);
    }

    function switchTab(tabName) {
        const isCart = tabName !== 'favorites';
        const tabCart = document.getElementById('zcTabCart');
        const tabFav = document.getElementById('zcTabFav');
        const viewCart = document.getElementById('zcViewCart');
        const viewFav = document.getElementById('zcViewFavorites');
        const summaryBar = document.getElementById('zcSummaryBar');
        const cartActions = document.getElementById('zcFooterCartActions');
        const favActions = document.getElementById('zcFooterFavActions');
        const statusMsg = document.getElementById('zcStatusMsg');

        if (tabCart) {
            tabCart.classList.toggle('is-active', isCart);
            tabCart.setAttribute('aria-selected', String(isCart));
        }
        if (tabFav) {
            tabFav.classList.toggle('is-active', !isCart);
            tabFav.setAttribute('aria-selected', String(!isCart));
        }
        if (viewCart) viewCart.hidden = !isCart;
        if (viewFav) viewFav.hidden = isCart;
        if (summaryBar) summaryBar.hidden = !isCart;
        if (cartActions) cartActions.hidden = !isCart;
        if (favActions) favActions.hidden = isCart;
        if (statusMsg) statusMsg.textContent = '';
    }

    function renderCartView() {
        const container = document.getElementById('zcViewCart');
        const subtotalEl = document.getElementById('zcSubtotalValue');
        const totalLabelEl = document.getElementById('zcTotalArticlesLabel');
        const tabCountEl = document.getElementById('zcTabCartCount');
        const clearBtn = document.getElementById('zcClearCartBtn');
        const checkoutBtn = document.getElementById('zcCheckoutBtn');

        const items = typeof getZaccardCartItems === 'function' ? getZaccardCartItems() : [];
        const totalQty = typeof getZaccardCartCount === 'function' ? getZaccardCartCount() : 0;
        const subtotal = typeof getZaccardCartSubtotal === 'function' ? getZaccardCartSubtotal() : 0;

        if (tabCountEl) tabCountEl.textContent = String(totalQty);
        if (totalLabelEl) {
            totalLabelEl.textContent = `Total : ${totalQty} ${totalQty > 1 ? 'articles' : 'article'}`;
        }
        if (subtotalEl) {
            subtotalEl.textContent = typeof formatEuroPrice === 'function' ? formatEuroPrice(subtotal) : `${subtotal} €`;
        }
        if (clearBtn) clearBtn.disabled = items.length === 0;
        if (checkoutBtn) checkoutBtn.disabled = items.length === 0;

        if (!container) return;

        if (items.length === 0) {
            container.innerHTML = `<p class="zc-empty-state">Votre panier est vide pour le moment.</p>`;
            return;
        }

        container.innerHTML = `
            <div class="zc-item-list">
                ${items
                    .map((item) => {
                        const unitPrice = typeof parsePriceValue === 'function' ? parsePriceValue(item.unitPrice) : Number(item.unitPrice) || 0;
                        const qty = parseInt(item.quantity, 10) || 1;
                        const lineTotal = unitPrice * qty;
                        const formattedLine = typeof formatEuroPrice === 'function' ? formatEuroPrice(lineTotal) : `${lineTotal} €`;
                        const imgSrc = resolveAssetPath(item.image);

                        return `
                            <div class="zc-item-row" data-cart-id="${item.id}" data-cart-size="${item.size}">
                                ${imgSrc ? `<img src="${imgSrc}" alt="${item.name}" class="zc-item-thumb">` : `<div class="zc-item-thumb"></div>`}
                                <div>
                                    <h3 class="zc-item-title">${item.name}</h3>
                                    <p class="zc-item-meta">Taille : ${item.size}</p>
                                    <p class="zc-item-price">${formattedLine}</p>
                                </div>
                                <div class="zc-item-controls">
                                    <div class="zc-qty-box">
                                        <button type="button" class="zc-qty-btn" data-zc-qty-action="minus" aria-label="Diminuer">−</button>
                                        <span class="zc-qty-num">${qty}</span>
                                        <button type="button" class="zc-qty-btn" data-zc-qty-action="plus" aria-label="Augmenter">+</button>
                                    </div>
                                    <button type="button" class="zc-link-btn" data-zc-remove-line="true">Retirer</button>
                                </div>
                            </div>
                        `;
                    })
                    .join('')}
            </div>
        `;
    }

    function renderFavoritesView() {
        const container = document.getElementById('zcViewFavorites');
        const tabFavCountEl = document.getElementById('zcTabFavCount');
        const clearFavBtn = document.getElementById('zcClearFavBtn');

        const favs = typeof getZaccardFavorites === 'function' ? getZaccardFavorites() : [];
        if (tabFavCountEl) tabFavCountEl.textContent = String(favs.length);
        if (clearFavBtn) clearFavBtn.disabled = favs.length === 0;

        if (!container) return;

        if (favs.length === 0) {
            container.innerHTML = `<p class="zc-empty-state">Aucune pièce enregistrée dans vos favoris.</p>`;
            return;
        }

        container.innerHTML = `
            <div class="zc-item-list">
                ${favs
                    .map((fav) => {
                        const priceNum = typeof parsePriceValue === 'function' ? parsePriceValue(fav.unitPrice) : Number(fav.unitPrice) || 0;
                        const formattedPrice = typeof formatEuroPrice === 'function' ? formatEuroPrice(priceNum) : `${priceNum} €`;
                        const imgSrc = resolveAssetPath(fav.image);

                        return `
                            <div class="zc-item-row" data-fav-id="${fav.id}">
                                ${imgSrc ? `<img src="${imgSrc}" alt="${fav.name}" class="zc-item-thumb">` : `<div class="zc-item-thumb"></div>`}
                                <div>
                                    <h3 class="zc-item-title">${fav.name}</h3>
                                    <p class="zc-item-meta">Taille : ${fav.size || 'M'}</p>
                                    <p class="zc-item-price">${formattedPrice}</p>
                                </div>
                                <div class="zc-item-controls">
                                    <button type="button" class="zc-btn-solid" data-zc-fav-to-cart="${fav.id}">Ajouter au panier</button>
                                    <button type="button" class="zc-link-btn" data-zc-fav-remove="${fav.id}">Retirer</button>
                                </div>
                            </div>
                        `;
                    })
                    .join('')}
            </div>
        `;
    }

    function renderAllDrawerViews() {
        renderCartView();
        renderFavoritesView();
    }

    function openZaccardDrawer(initialTab = 'cart') {
        ensureStylesheetLoaded();
        buildDrawerMarkup();
        renderAllDrawerViews();
        switchTab(initialTab);

        const backdrop = document.getElementById('zcDrawerBackdrop');
        if (!backdrop) return;

        if (closeDrawerTimer) {
            clearTimeout(closeDrawerTimer);
            closeDrawerTimer = null;
        }

        backdrop.style.display = '';
        backdrop.classList.remove('is-open');
        backdrop.classList.add('is-visible');
        backdrop.setAttribute('aria-hidden', 'false');
        document.body.classList.add('modal-open');

        void backdrop.offsetWidth;

        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                backdrop.classList.add('is-open');
            });
        });
    }

    function closeZaccardDrawer() {
        const backdrop = document.getElementById('zcDrawerBackdrop');
        if (!backdrop) return;

        backdrop.classList.remove('is-open');
        backdrop.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('modal-open');

        if (closeDrawerTimer) {
            clearTimeout(closeDrawerTimer);
        }

        closeDrawerTimer = setTimeout(() => {
            if (!backdrop.classList.contains('is-open')) {
                backdrop.classList.remove('is-visible');
            }
            closeDrawerTimer = null;
        }, 300);
    }

    function bindDrawerEvents() {
        document.addEventListener('click', (e) => {
            const target = e.target;
            if (!(target instanceof Element)) return;

            const favTrigger = target.closest('[data-open-favorites], #favoritesLink, .favorites-link');
            if (favTrigger) {
                e.preventDefault();
                openZaccardDrawer('favorites');
                return;
            }

            const cartTrigger = target.closest('[data-open-cart], #cartLink, .cart-link, a[href*="panier"]');
            if (cartTrigger) {
                e.preventDefault();
                openZaccardDrawer('cart');
                return;
            }

            const tabBtn = target.closest('[data-zc-tab]');
            if (tabBtn) {
                switchTab(tabBtn.getAttribute('data-zc-tab'));
                return;
            }

            if (target.id === 'zcDrawerClose' || target.id === 'zcDrawerBackdrop') {
                closeZaccardDrawer();
                return;
            }

            const qtyBtn = target.closest('[data-zc-qty-action]');
            if (qtyBtn) {
                const row = qtyBtn.closest('.zc-item-row');
                if (!row) return;
                const id = row.getAttribute('data-cart-id');
                const size = row.getAttribute('data-cart-size');
                const currentQty = parseInt(row.querySelector('.zc-qty-num')?.textContent || '1', 10);
                const action = qtyBtn.getAttribute('data-zc-qty-action');
                const nextQty = action === 'plus' ? currentQty + 1 : currentQty - 1;
                if (typeof updateCartItemQuantity === 'function') {
                    updateCartItemQuantity(id, size, nextQty);
                }
                return;
            }

            if (target.closest('[data-zc-remove-line]')) {
                const row = target.closest('.zc-item-row');
                if (!row) return;
                const id = row.getAttribute('data-cart-id');
                const size = row.getAttribute('data-cart-size');
                if (typeof removeItemFromZaccardCart === 'function') {
                    removeItemFromZaccardCart(id, size);
                }
                return;
            }

            if (target.id === 'zcClearCartBtn') {
                if (typeof clearZaccardCart === 'function') {
                    clearZaccardCart();
                }
                const msg = document.getElementById('zcStatusMsg');
                if (msg) msg.textContent = 'Le panier a été vidé.';
                return;
            }

            if (target.id === 'zcCheckoutBtn') {
                const total = typeof getZaccardCartSubtotal === 'function' ? formatEuroPrice(getZaccardCartSubtotal()) : '';
                const msg = document.getElementById('zcStatusMsg');
                if (msg) {
                    msg.textContent = `Commande préparée (${total}). Merci pour votre visite chez ZACCARD.`;
                }
                return;
            }

            const favToCartBtn = target.closest('[data-zc-fav-to-cart]');
            if (favToCartBtn) {
                const favId = favToCartBtn.getAttribute('data-zc-fav-to-cart');
                const favs = typeof getZaccardFavorites === 'function' ? getZaccardFavorites() : [];
                const found = favs.find((f) => f.id === favId);
                if (found && typeof addItemToZaccardCart === 'function') {
                    addItemToZaccardCart({
                        id: found.id,
                        name: found.name,
                        size: found.size || 'M',
                        quantity: 1,
                        unitPrice: found.unitPrice,
                        image: found.image
                    });
                    const msg = document.getElementById('zcStatusMsg');
                    if (msg) msg.textContent = `${found.name} ajouté au panier.`;
                }
                return;
            }

            const favRemoveBtn = target.closest('[data-zc-fav-remove]');
            if (favRemoveBtn) {
                const favId = favRemoveBtn.getAttribute('data-zc-fav-remove');
                if (typeof removeZaccardFavorite === 'function') {
                    removeZaccardFavorite(favId);
                }
                return;
            }

            if (target.id === 'zcClearFavBtn') {
                if (typeof clearZaccardFavorites === 'function') {
                    clearZaccardFavorites();
                }
                const msg = document.getElementById('zcStatusMsg');
                if (msg) msg.textContent = 'Tous les articles ont été retirés des favoris.';
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                const backdrop = document.getElementById('zcDrawerBackdrop');
                if (backdrop && backdrop.classList.contains('is-open')) {
                    closeZaccardDrawer();
                }
            }
        });

        document.addEventListener('zaccard:cart-updated', renderCartView);
        document.addEventListener('zaccard:favorites-updated', renderFavoritesView);
    }

    document.addEventListener('DOMContentLoaded', () => {
        ensureStylesheetLoaded();
        buildDrawerMarkup();
        renderAllDrawerViews();
        bindDrawerEvents();
    });

    window.openZaccardDrawer = openZaccardDrawer;
    window.closeZaccardDrawer = closeZaccardDrawer;
})();