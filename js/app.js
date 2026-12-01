const ZACCARD_CART_KEY = 'zaccard_cart_count';

function getZaccardCartCount() {
    const raw = localStorage.getItem(ZACCARD_CART_KEY);
    const parsed = parseInt(raw || '0', 10);
    return Number.isNaN(parsed) || parsed < 0 ? 0 : parsed;
}

function setZaccardCartCount(newCount) {
    const safeCount = Math.max(0, newCount);
    localStorage.setItem(ZACCARD_CART_KEY, String(safeCount));
    refreshZaccardCartDisplay();
}

function refreshZaccardCartDisplay() {
    const count = getZaccardCartCount();
    const badges = document.querySelectorAll('#cartCount, .cart-count');
    badges.forEach((badge) => {
        badge.textContent = String(count);
    });
}

document.addEventListener('DOMContentLoaded', () => {
    refreshZaccardCartDisplay();
});

window.addEventListener('storage', (event) => {
    if (event.key === ZACCARD_CART_KEY) {
        refreshZaccardCartDisplay();
    }
});

const ZACCARD_CART_COUNT_KEY = 'zaccard_cart_count';
const ZACCARD_CART_ITEMS_KEY = 'zaccard_cart_items';
const ZACCARD_FAVORITES_KEY = 'zaccard_favorites';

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

function getZaccardCartItems() {
    try {
        const raw = localStorage.getItem(ZACCARD_CART_ITEMS_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function getZaccardCartCount() {
    const items = getZaccardCartItems();
    if (items.length > 0) {
        return items.reduce((sum, item) => sum + (parseInt(item.quantity, 10) || 0), 0);
    }
    const raw = localStorage.getItem(ZACCARD_CART_COUNT_KEY);
    const parsed = parseInt(raw || '0', 10);
    return Number.isNaN(parsed) || parsed < 0 ? 0 : parsed;
}

function getZaccardCartSubtotal() {
    return getZaccardCartItems().reduce((sum, item) => {
        const unit = parsePriceValue(item.unitPrice);
        const qty = parseInt(item.quantity, 10) || 0;
        return sum + unit * qty;
    }, 0);
}

function saveZaccardCartItems(items) {
    const normalized = Array.isArray(items)
        ? items.filter((item) => item && (parseInt(item.quantity, 10) || 0) > 0)
        : [];
    localStorage.setItem(ZACCARD_CART_ITEMS_KEY, JSON.stringify(normalized));
    const totalQty = normalized.reduce((sum, item) => sum + (parseInt(item.quantity, 10) || 0), 0);
    localStorage.setItem(ZACCARD_CART_COUNT_KEY, String(totalQty));
    refreshZaccardCartDisplay();
    document.dispatchEvent(new CustomEvent('zaccard:cart-updated', { detail: { items: normalized, totalQty } }));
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
        const raw = localStorage.getItem(ZACCARD_FAVORITES_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function saveZaccardFavorites(favs) {
    const list = Array.isArray(favs) ? favs : [];
    localStorage.setItem(ZACCARD_FAVORITES_KEY, JSON.stringify(list));
    document.dispatchEvent(new CustomEvent('zaccard:favorites-updated', { detail: { favorites: list } }));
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

document.addEventListener('DOMContentLoaded', () => {
    refreshZaccardCartDisplay();
});

window.addEventListener('storage', (event) => {
    if (
        event.key === ZACCARD_CART_COUNT_KEY ||
        event.key === ZACCARD_CART_ITEMS_KEY ||
        event.key === ZACCARD_FAVORITES_KEY
    ) {
        refreshZaccardCartDisplay();
        document.dispatchEvent(new CustomEvent('zaccard:cart-updated'));
        document.dispatchEvent(new CustomEvent('zaccard:favorites-updated'));
    }
});