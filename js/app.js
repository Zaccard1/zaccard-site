const ZACCARD_CART_COUNT_KEY = 'zaccard_cart_count';
const ZACCARD_CART_ITEMS_KEY = 'zaccard_cart_items';
const ZACCARD_FAVORITES_KEY = 'zaccard_favorites';

let activeCartUser = window.zaccardCurrentUser || null;
let cartCloudSyncTimer = null;
let favoritesCloudSyncTimer = null;

function getActiveCartStorageKey() {
    if (activeCartUser && activeCartUser.id) {
        return `${ZACCARD_CART_ITEMS_KEY}_user_${activeCartUser.id}`;
    }
    return `${ZACCARD_CART_ITEMS_KEY}_guest`;
}

function getActiveFavoritesStorageKey() {
    if (activeCartUser && activeCartUser.id) {
        return `${ZACCARD_FAVORITES_KEY}_user_${activeCartUser.id}`;
    }
    return `${ZACCARD_FAVORITES_KEY}_guest`;
}

function parsePriceValue(priceInput) {
    if (typeof priceInput === 'number') {
        return Number.isFinite(priceInput) && priceInput >= 0 ? priceInput : 0;
    }
    if (typeof priceInput === 'string') {
        const cleaned = priceInput.replace(',', '.').replace(/[^0-9.]/g, '');
        const val = parseFloat(cleaned);
        return Number.isFinite(val) && val >= 0 ? val : 0;
    }
    return 0;
}

function formatEuroPrice(amount) {
    const safe = Number.isFinite(amount) ? amount : 0;
    const hasCents = Math.round(safe * 100) % 100 !== 0;
    return (
        safe.toLocaleString('fr-FR', {
            minimumFractionDigits: hasCents ? 2 : 0,
            maximumFractionDigits: 2
        }) + ' €'
    );
}

function normalizeCartItems(items) {
    return Array.isArray(items)
        ? items.filter((item) => item && (parseInt(item.quantity, 10) || 0) > 0)
        : [];
}

function normalizeFavorites(favs) {
    return Array.isArray(favs)
        ? favs.filter((fav) => fav && String(fav.id || '').trim() !== '')
        : [];
}

function getZaccardCartItems() {
    try {
        const raw = localStorage.getItem(getActiveCartStorageKey());
        const parsed = raw ? JSON.parse(raw) : [];
        return normalizeCartItems(parsed);
    } catch {
        return [];
    }
}

function getZaccardCartCount() {
    const items = getZaccardCartItems();
    return items.reduce((sum, item) => sum + (parseInt(item.quantity, 10) || 0), 0);
}

function getZaccardCartSubtotal() {
    return getZaccardCartItems().reduce((sum, item) => {
        const unit = parsePriceValue(item.unitPrice);
        const qty = parseInt(item.quantity, 10) || 0;
        return sum + unit * qty;
    }, 0);
}

async function pushUserMetadataToSupabase(patchData) {
    const client = window.zaccardSupabase;
    if (!client || !activeCartUser || !activeCartUser.id) return;

    try {
        const { data, error } = await client.auth.updateUser({
            data: patchData
        });
        if (!error && data && data.user) {
            activeCartUser = data.user;
            window.zaccardCurrentUser = data.user;
        }
    } catch (err) {
        console.warn('Synchronisation Supabase différée :', err);
    }
}

function scheduleCartCloudSync(items) {
    if (!activeCartUser || !activeCartUser.id) return;
    if (cartCloudSyncTimer) {
        clearTimeout(cartCloudSyncTimer);
    }
    cartCloudSyncTimer = setTimeout(() => {
        pushUserMetadataToSupabase({ cart: items });
    }, 250);
}

function scheduleFavoritesCloudSync(favs) {
    if (!activeCartUser || !activeCartUser.id) return;
    if (favoritesCloudSyncTimer) {
        clearTimeout(favoritesCloudSyncTimer);
    }
    favoritesCloudSyncTimer = setTimeout(() => {
        pushUserMetadataToSupabase({ favorites: favs });
    }, 250);
}

function saveZaccardCartItems(items, options = {}) {
    const normalized = normalizeCartItems(items);
    const storageKey = getActiveCartStorageKey();
    localStorage.setItem(storageKey, JSON.stringify(normalized));

    const totalQty = normalized.reduce((sum, item) => sum + (parseInt(item.quantity, 10) || 0), 0);
    localStorage.setItem(ZACCARD_CART_COUNT_KEY, String(totalQty));

    refreshZaccardCartDisplay();
    document.dispatchEvent(new CustomEvent('zaccard:cart-updated', { detail: { items: normalized, totalQty } }));

    if (options.syncCloud !== false) {
        scheduleCartCloudSync(normalized);
    }
}

function setZaccardCartCount(newCount) {
    const safeCount = Math.max(0, parseInt(newCount, 10) || 0);
    localStorage.setItem(ZACCARD_CART_COUNT_KEY, String(safeCount));
    refreshZaccardCartDisplay();
}

function addItemToZaccardCart(product) {
    const items = getZaccardCartItems();
    const id = String(product.id || '');
    const size = String(product.size || 'M');
    const qtyToAdd = Math.max(1, parseInt(product.quantity, 10) || 1);
    const unitPrice = parsePriceValue(product.unitPrice);

    const existingIndex = items.findIndex((item) => item.id === id && item.size === size);
    if (existingIndex !== -1) {
        items[existingIndex].quantity = (parseInt(items[existingIndex].quantity, 10) || 0) + qtyToAdd;
        if (unitPrice > 0) {
            items[existingIndex].unitPrice = unitPrice;
        }
    } else {
        items.push({
            id,
            name: String(product.name || 'Pièce ZACCARD'),
            size,
            quantity: qtyToAdd,
            unitPrice,
            image: String(product.image || '')
        });
    }

    saveZaccardCartItems(items);
}

function removeItemFromZaccardCart(id, size, qtyToRemove = null) {
    const items = getZaccardCartItems();
    const targetId = String(id || '');
    const targetSize = String(size || '');
    const idx = items.findIndex((item) => item.id === targetId && item.size === targetSize);
    if (idx === -1) return 0;

    const currentQty = parseInt(items[idx].quantity, 10) || 0;
    const actualRemoved = qtyToRemove === null ? currentQty : Math.min(currentQty, Math.max(1, qtyToRemove));
    const remaining = currentQty - actualRemoved;

    if (remaining <= 0) {
        items.splice(idx, 1);
    } else {
        items[idx].quantity = remaining;
    }

    saveZaccardCartItems(items);
    return actualRemoved;
}

function updateCartItemQuantity(id, size, newQty) {
    const items = getZaccardCartItems();
    const idx = items.findIndex((item) => item.id === String(id) && item.size === String(size));
    if (idx === -1) return;

    const qty = parseInt(newQty, 10) || 0;
    if (qty <= 0) {
        items.splice(idx, 1);
    } else {
        items[idx].quantity = Math.min(99, qty);
    }
    saveZaccardCartItems(items);
}

function clearZaccardCart() {
    saveZaccardCartItems([]);
}

function getZaccardFavorites() {
    try {
        const raw = localStorage.getItem(getActiveFavoritesStorageKey());
        const parsed = raw ? JSON.parse(raw) : [];
        return normalizeFavorites(parsed);
    } catch {
        return [];
    }
}

function saveZaccardFavorites(favs, options = {}) {
    const list = normalizeFavorites(favs);
    const storageKey = getActiveFavoritesStorageKey();
    localStorage.setItem(storageKey, JSON.stringify(list));
    document.dispatchEvent(new CustomEvent('zaccard:favorites-updated', { detail: { favorites: list } }));

    if (options.syncCloud !== false) {
        scheduleFavoritesCloudSync(list);
    }
}

function isZaccardFavorite(id) {
    return getZaccardFavorites().some((fav) => fav.id === String(id));
}

function toggleZaccardFavorite(product) {
    const favs = getZaccardFavorites();
    const targetId = String(product.id || '');
    const existsIndex = favs.findIndex((fav) => fav.id === targetId);

    if (existsIndex !== -1) {
        favs.splice(existsIndex, 1);
        saveZaccardFavorites(favs);
        return false;
    }

    favs.push({
        id: targetId,
        name: String(product.name || 'Pièce ZACCARD'),
        size: String(product.size || 'M'),
        unitPrice: parsePriceValue(product.unitPrice),
        image: String(product.image || '')
    });
    saveZaccardFavorites(favs);
    return true;
}

function removeZaccardFavorite(id) {
    const next = getZaccardFavorites().filter((fav) => fav.id !== String(id));
    saveZaccardFavorites(next);
}

function clearZaccardFavorites() {
    saveZaccardFavorites([]);
}

function refreshZaccardCartDisplay() {
    const count = getZaccardCartCount();
    const badges = document.querySelectorAll('#cartCount, .cart-count');
    badges.forEach((badge) => {
        badge.textContent = String(count);
    });
}

document.addEventListener('zaccard:auth-changed', (event) => {
    const user = (event.detail && event.detail.user) ? event.detail.user : null;
    activeCartUser = user;

    if (user && user.id) {
        const userCartKey = `${ZACCARD_CART_ITEMS_KEY}_user_${user.id}`;
        const cloudCart = normalizeCartItems(user.user_metadata && user.user_metadata.cart);
        let localCart = [];
        try {
            localCart = normalizeCartItems(JSON.parse(localStorage.getItem(userCartKey) || '[]'));
        } catch {
            localCart = [];
        }

        if (cloudCart.length > 0) {
            saveZaccardCartItems(cloudCart, { syncCloud: false });
        } else if (localCart.length > 0) {
            saveZaccardCartItems(localCart, { syncCloud: true });
        } else {
            saveZaccardCartItems([], { syncCloud: false });
        }

        const userFavKey = `${ZACCARD_FAVORITES_KEY}_user_${user.id}`;
        const cloudFavs = normalizeFavorites(user.user_metadata && user.user_metadata.favorites);
        let localFavs = [];
        try {
            localFavs = normalizeFavorites(JSON.parse(localStorage.getItem(userFavKey) || '[]'));
        } catch {
            localFavs = [];
        }

        if (cloudFavs.length > 0) {
            saveZaccardFavorites(cloudFavs, { syncCloud: false });
        } else if (localFavs.length > 0) {
            saveZaccardFavorites(localFavs, { syncCloud: true });
        } else {
            saveZaccardFavorites([], { syncCloud: false });
        }
    } else {
        saveZaccardCartItems(getZaccardCartItems(), { syncCloud: false });
        saveZaccardFavorites(getZaccardFavorites(), { syncCloud: false });
    }
});

document.addEventListener('DOMContentLoaded', () => {
    refreshZaccardCartDisplay();
    document.dispatchEvent(new CustomEvent('zaccard:favorites-updated', { detail: { favorites: getZaccardFavorites() } }));
});

window.addEventListener('storage', (event) => {
    if (
        event.key === ZACCARD_CART_COUNT_KEY ||
        (event.key && event.key.startsWith(ZACCARD_CART_ITEMS_KEY))
    ) {
        refreshZaccardCartDisplay();
        document.dispatchEvent(new CustomEvent('zaccard:cart-updated'));
    }

    if (event.key && event.key.startsWith(ZACCARD_FAVORITES_KEY)) {
        document.dispatchEvent(new CustomEvent('zaccard:favorites-updated'));
    }
});