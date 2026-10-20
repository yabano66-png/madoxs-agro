import { renderAppShell } from '../components/shell.ts';
import { renderCard } from '../components/cards.ts';
import { renderBadge } from '../components/badges.ts';
import { renderIcon } from '../icons.ts';

export function renderMarketplaceView(data: any, userContext: any): string {
  const { listings = [], cart = { items: [] }, filters = {}, commodities = [] } = data;
  const cartItems = cart?.items || [];

  const commodityOptions = commodities.length > 0
    ? commodities.map((c: any) => {
        const displayName = c.commonName || c.commodityName || c.name || c.commodityCode;
        return `<option value="${c.commodityCode}" ${filters.commodityCode === c.commodityCode ? 'selected' : ''}>${displayName} (${c.commodityCode})</option>`;
      }).join('')
    : `
      <option value="MZ_01" ${filters.commodityCode === 'MZ_01' ? 'selected' : ''}>Yellow Maize (MZ_01)</option>
      <option value="WH_MZ_01" ${filters.commodityCode === 'WH_MZ_01' ? 'selected' : ''}>White Maize (WH_MZ_01)</option>
      <option value="SY_01" ${filters.commodityCode === 'SY_01' ? 'selected' : ''}>Soybean (SY_01)</option>
      <option value="SB_01" ${filters.commodityCode === 'SB_01' ? 'selected' : ''}>Soybean Grade 1 (SB_01)</option>
      <option value="RC_01" ${filters.commodityCode === 'RC_01' ? 'selected' : ''}>Paddy Rice (RC_01)</option>
      <option value="NPK_15" ${filters.commodityCode === 'NPK_15' ? 'selected' : ''}>NPK 15-15-15 Fertilizer (NPK_15)</option>
    `;

  const isVendorContext = userContext?.activeRole === 'SUPPLIER' || userContext?.activeRole === 'VENDOR' || (Array.isArray(userContext?.roles) && (userContext.roles.includes('SUPPLIER') || userContext.roles.includes('VENDOR')));

  const content = `
    <div style="display: flex; flex-direction: column; gap: 1.5rem;">
      <header style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
        <div>
          <h2 style="margin: 0; font-size: 1.75rem; color: var(--mx-text-heading);">Commodity Marketplace</h2>
          <p style="margin: 0.25rem 0 0 0; color: var(--mx-text-muted);">
            Discover verified agricultural commodities, agro-inputs, and manage direct or multi-vendor procurement.
          </p>
        </div>
        <div style="display: flex; gap: 0.75rem; align-items: center; flex-wrap: wrap;">
          ${isVendorContext ? `
            <a href="/vendor-workspace?tab=inputs" class="mx-btn mx-btn-secondary" style="display: inline-flex; align-items: center; gap: 0.5rem; text-decoration: none; font-weight: 600;">
              ${renderIcon('package', { size: 16 })}
              <span>+ List Input / Commodity</span>
            </a>
          ` : ''}
          <a href="/orders" class="mx-btn mx-btn-secondary" style="display: inline-flex; align-items: center; gap: 0.5rem; text-decoration: none; font-weight: 600;">
            ${renderIcon('shopping-bag', { size: 16 })}
            <span>My Orders</span>
          </a>
          <button type="button" id="btn-open-cart" class="mx-btn mx-btn-primary" onclick="openCartModal()" style="display: inline-flex; align-items: center; gap: 0.5rem; cursor: pointer; font-weight: 600;">
            ${renderIcon('shopping-cart', { size: 16 })}
            <span>Cart</span>
            <span id="cart-count-badge" style="background: rgba(255, 255, 255, 0.25); color: #ffffff; padding: 0.15rem 0.55rem; border-radius: 9999px; font-size: 0.75rem; font-weight: 700; border: 1px solid rgba(255, 255, 255, 0.35); margin-left: 0.25rem;">${cartItems.length}</span>
          </button>
        </div>
      </header>

      <div id="mp-status-banner" role="status" aria-live="polite" style="display: none; padding: 0.875rem 1rem; border-radius: var(--mx-radius-md); font-weight: 500;"></div>

      <div style="display: grid; grid-template-columns: minmax(240px, 1fr) 3fr; gap: 1.5rem; align-items: start;">
        
        <!-- Filters Sidebar -->
        <div style="display: flex; flex-direction: column; gap: 1rem;">
          ${renderCard({
            title: 'Search & Filters',
            content: `
              <form id="marketplace-filter-form" method="GET" action="/marketplace" style="display: flex; flex-direction: column; gap: 1rem;">
                <div>
                  <label for="mp-search" style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Search Keyword</label>
                  <input id="mp-search" name="searchQuery" type="text" class="mx-input" style="width: 100%;" placeholder="Commodity, supplier, state..." value="${filters.searchQuery || ''}" />
                </div>
                <div>
                  <label for="mp-commodity" style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Commodity</label>
                  <select id="mp-commodity" name="commodityCode" class="mx-input" style="width: 100%;">
                    <option value="">All Commodities</option>
                    ${commodityOptions}
                  </select>
                </div>
                <div>
                  <label for="mp-state" style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Location / State</label>
                  <input id="mp-state" name="stateProvince" type="text" class="mx-input" style="width: 100%;" placeholder="e.g. Kaduna, Kano" value="${filters.stateProvince || ''}" />
                </div>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem;">
                  <div>
                    <label for="mp-min-price" style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.8rem;">Min Price (₦)</label>
                    <input id="mp-min-price" name="minPrice" type="number" min="0" class="mx-input" style="width: 100%;" placeholder="0" value="${filters.minPrice !== undefined ? filters.minPrice : ''}" />
                  </div>
                  <div>
                    <label for="mp-max-price" style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.8rem;">Max Price (₦)</label>
                    <input id="mp-max-price" name="maxPrice" type="number" min="0" class="mx-input" style="width: 100%;" placeholder="500000" value="${filters.maxPrice !== undefined ? filters.maxPrice : ''}" />
                  </div>
                </div>
                <div>
                  <label for="mp-sort" style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Sort By</label>
                  <select id="mp-sort" name="sortBy" class="mx-input" style="width: 100%;">
                    <option value="newest" ${(!filters.sortBy || filters.sortBy === 'newest') ? 'selected' : ''}>Newest Listings</option>
                    <option value="price_asc" ${filters.sortBy === 'price_asc' ? 'selected' : ''}>Price: Low to High</option>
                    <option value="price_desc" ${filters.sortBy === 'price_desc' ? 'selected' : ''}>Price: High to Low</option>
                    <option value="qty_desc" ${filters.sortBy === 'qty_desc' ? 'selected' : ''}>Available Volume: High to Low</option>
                  </select>
                </div>
                <div style="display: flex; gap: 0.5rem;">
                  <button type="submit" class="mx-btn mx-btn-primary" style="flex: 1; display: inline-flex; align-items: center; justify-content: center; gap: 0.4rem;">
                    ${renderIcon('filter', { size: 15 })}
                    <span>Apply Filters</span>
                  </button>
                  <a href="/marketplace" class="mx-btn mx-btn-secondary" style="text-decoration: none; text-align: center; display: inline-flex; align-items: center; justify-content: center; gap: 0.4rem;">
                    ${renderIcon('refresh', { size: 15 })}
                    <span>Reset</span>
                  </a>
                </div>
              </form>
            `
          })}
        </div>

        <!-- Listing Grid -->
        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 1rem;">
          ${listings.length === 0 ? `
            <div style="grid-column: 1 / -1; text-align: center; color: var(--mx-text-muted); padding: 3rem 1.5rem; border: 1px dashed var(--mx-border-light); border-radius: var(--mx-radius-md); background: var(--mx-surface);">
              <h3 style="margin: 0 0 0.5rem 0; color: var(--mx-text-heading);">No Active Listings Match Your Criteria</h3>
              <p style="margin: 0 0 1rem 0;">Try clearing your search filters or check back when suppliers post new verified commodity lots.</p>
              <div style="display: inline-flex; gap: 0.75rem; flex-wrap: wrap; justify-content: center;">
                <a href="/marketplace" class="mx-btn mx-btn-secondary" style="text-decoration: none;">Clear All Filters</a>
                ${isVendorContext ? `<a href="/vendor-workspace?tab=inputs" class="mx-btn mx-btn-primary" style="text-decoration: none;">+ List Your First Input / Commodity</a>` : ''}
              </div>
            </div>
          ` : ''}
          ${listings.map((l: any) => {
            const minQty = l.minOrderQuantityMt || 1;
            const unit = l.unit || 'MT';
            const quality = l.qualityGrade || 'GRADE_1';
            const supplierName = l.vendorName || l.sellerPartyId;
            return `
            <div class="mp-listing-card" data-listing-id="${l.listingId}" style="border: 1px solid var(--mx-border-light); border-radius: var(--mx-radius-md); background: var(--mx-surface); overflow: hidden; display: flex; flex-direction: column;">
              <div style="padding: 1.25rem; flex-grow: 1;">
                <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 0.5rem; gap: 0.5rem;">
                  <div>
                    <h3 style="margin: 0; font-size: 1.15rem; font-weight: 600; color: var(--mx-text-heading);">${l.commodityName || l.commodityCode}</h3>
                    <span style="font-size: 0.75rem; color: var(--mx-text-muted);">Code: ${l.commodityCode} &bull; ${l.listingType || 'COMMODITY'}</span>
                  </div>
                  ${renderBadge({ label: quality, tone: 'success' })}
                </div>
                <p style="margin: 0.25rem 0 0.75rem 0; color: var(--mx-text-muted); font-size: 0.85rem;">
                  Location: <strong>${l.stateProvince || 'Nigeria'}</strong> &bull; Supplier: <strong>${supplierName}</strong>
                </p>
                <div style="display: flex; flex-direction: column; gap: 0.4rem; font-size: 0.875rem; background: var(--mx-surface-alt); padding: 0.75rem; border-radius: var(--mx-radius-sm);">
                  <div style="display: flex; justify-content: space-between;">
                    <span style="color: var(--mx-text-muted);">Available Stock:</span>
                    <span style="font-weight: 600;">${l.availableQuantityMt} ${unit}</span>
                  </div>
                  <div style="display: flex; justify-content: space-between;">
                    <span style="color: var(--mx-text-muted);">Min. Order:</span>
                    <span style="font-weight: 500;">${minQty} ${unit}</span>
                  </div>
                  <div style="display: flex; justify-content: space-between;">
                    <span style="color: var(--mx-text-muted);">Unit Price:</span>
                    <span style="font-weight: 700; color: var(--mx-brand-primary);">${l.currency || '₦'}${Number(l.unitPrice).toLocaleString()} / ${unit}</span>
                  </div>
                </div>
              </div>
              <div style="padding: 1rem; border-top: 1px solid var(--mx-border-light); background: var(--mx-surface-alt); display: flex; flex-direction: column; gap: 0.5rem;">
                <div style="display: flex; align-items: center; gap: 0.5rem;">
                  <label for="qty-${l.listingId}" style="font-size: 0.8rem; font-weight: 600; color: var(--mx-text-muted);">Qty (${unit}):</label>
                  <input id="qty-${l.listingId}" type="number" class="mx-input" min="${minQty}" max="${l.availableQuantityMt}" step="0.5" value="${Math.min(minQty, l.availableQuantityMt)}" style="flex: 1; padding: 0.35rem 0.5rem;" />
                  <button type="button" class="mx-btn mx-btn-secondary" style="padding: 0.35rem 0.6rem; font-size: 0.8rem; display: inline-flex; align-items: center; gap: 0.35rem;" onclick='openListingDetailsModal(${JSON.stringify({
                    listingId: l.listingId,
                    commodityCode: l.commodityCode,
                    commodityName: l.commodityName || l.commodityCode,
                    listingType: l.listingType || "COMMODITY",
                    qualityGrade: quality,
                    stateProvince: l.stateProvince || "N/A",
                    supplierName,
                    availableQuantityMt: l.availableQuantityMt,
                    minOrderQuantityMt: minQty,
                    unitPrice: l.unitPrice,
                    currency: l.currency || "NGN",
                    lotId: l.lotId || "Direct Supply"
                  })})'>
                    ${renderIcon('eye', { size: 14 })}
                    <span>Details</span>
                  </button>
                </div>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem;">
                  <button type="button" class="mx-btn mx-btn-secondary" onclick="handleAddToCart('${l.listingId}', ${minQty}, ${l.availableQuantityMt}, this)" style="display: inline-flex; align-items: center; justify-content: center; gap: 0.4rem;">
                    ${renderIcon('shopping-cart', { size: 15 })}
                    <span>Add to Cart</span>
                  </button>
                  <button type="button" class="mx-btn mx-btn-primary" onclick="handleDirectBuy('${l.listingId}', ${minQty}, ${l.availableQuantityMt}, this)" style="display: inline-flex; align-items: center; justify-content: center; gap: 0.4rem;">
                    ${renderIcon('zap', { size: 15 })}
                    <span>Buy Now</span>
                  </button>
                </div>
              </div>
            </div>
          `;
          }).join('')}
        </div>
        
      </div>
    </div>

    <!-- Product Detail Modal -->
    <div id="mp-detail-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 520px; width: 100%; padding: 1.5rem; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.2);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
          <h3 id="mp-detail-title" style="margin: 0; font-size: 1.25rem;">Commodity Specification</h3>
          <button type="button" class="mx-btn mx-btn-secondary" onclick="closeListingDetailsModal()" style="display: inline-flex; align-items: center; gap: 0.35rem;">
            ${renderIcon('x', { size: 14 })}
            <span>Close</span>
          </button>
        </div>
        <div id="mp-detail-body" style="display: flex; flex-direction: column; gap: 0.6rem; font-size: 0.925rem;"></div>
      </div>
    </div>

    <!-- Cart & Multi-Vendor Checkout Modal -->
    <div id="mp-cart-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 600px; width: 100%; padding: 1.5rem; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.2);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
          <h3 style="margin: 0; font-size: 1.25rem; display: inline-flex; align-items: center; gap: 0.5rem;">
            ${renderIcon('shopping-cart', { size: 20 })}
            <span>Procurement Cart (<span id="modal-cart-count">${cartItems.length}</span> items)</span>
          </h3>
          <button type="button" class="mx-btn mx-btn-secondary" onclick="closeCartModal()" style="display: inline-flex; align-items: center; gap: 0.35rem;">
            ${renderIcon('x', { size: 14 })}
            <span>Close</span>
          </button>
        </div>
        <div id="mp-cart-items-container" style="max-height: 320px; overflow-y: auto; margin-bottom: 1rem;">
          ${cartItems.length === 0 ? '<p style="color: var(--mx-text-muted); text-align: center; padding: 1.5rem 0;">Your procurement cart is currently empty.</p>' : `
            <table class="mx-table">
              <thead>
                <tr>
                  <th>Listing ID</th>
                  <th>Quantity (MT)</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                ${cartItems.map((item: any) => `
                  <tr>
                    <td><code>${item.listingId}</code></td>
                    <td><strong>${item.quantityMt} MT</strong></td>
                    <td>
                      <button type="button" class="mx-btn mx-btn-destructive" style="padding: 0.25rem 0.5rem; font-size: 0.75rem; display: inline-flex; align-items: center; gap: 0.25rem;" onclick="handleRemoveCartItem('${item.itemId}')">
                        ${renderIcon('x', { size: 12 })}
                        <span>Remove</span>
                      </button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          `}
        </div>
        <div style="display: flex; justify-content: flex-end; gap: 0.75rem; border-top: 1px solid var(--mx-border-light); padding-top: 1rem;">
          <button type="button" class="mx-btn mx-btn-secondary" onclick="closeCartModal()">Continue Browsing</button>
          <button type="button" id="btn-checkout-cart" class="mx-btn mx-btn-primary" ${cartItems.length === 0 ? 'disabled' : ''} onclick="handleCartCheckout(this)" style="display: inline-flex; align-items: center; gap: 0.5rem;">
            ${renderIcon('check', { size: 16 })}
            <span>Checkout Cart & Generate Orders</span>
          </button>
        </div>
      </div>
    </div>

    <script>
      function showMpBanner(message, isError) {
        var el = document.getElementById('mp-status-banner');
        if (!el) return;
        el.style.display = 'block';
        el.style.background = isError ? '#fef2f2' : '#ecfdf5';
        el.style.color = isError ? '#991b1b' : '#065f46';
        el.style.border = isError ? '1px solid #f87171' : '1px solid #34d399';
        el.innerHTML = message;
      }

      function openListingDetailsModal(info) {
        var modal = document.getElementById('mp-detail-modal');
        var title = document.getElementById('mp-detail-title');
        var body = document.getElementById('mp-detail-body');
        if (!modal || !title || !body) return;
        title.textContent = info.commodityName + ' (' + info.commodityCode + ')';
        body.innerHTML =
          '<div><strong>Listing ID:</strong> <code>' + info.listingId + '</code></div>' +
          '<div><strong>Category:</strong> ' + info.listingType + '</div>' +
          '<div><strong>Quality Grade:</strong> ' + info.qualityGrade + '</div>' +
          '<div><strong>Supplier / Vendor:</strong> ' + info.supplierName + '</div>' +
          '<div><strong>Origin State:</strong> ' + info.stateProvince + '</div>' +
          '<div><strong>Traceable Lot Reference:</strong> <code>' + info.lotId + '</code></div>' +
          '<div><strong>Available Quantity:</strong> ' + info.availableQuantityMt + ' MT (Min Order: ' + info.minOrderQuantityMt + ' MT)</div>' +
          '<div><strong>Unit Price:</strong> ' + info.currency + ' ' + Number(info.unitPrice).toLocaleString() + ' / MT</div>';
        modal.style.display = 'flex';
      }

      function closeListingDetailsModal() {
        var modal = document.getElementById('mp-detail-modal');
        if (modal) modal.style.display = 'none';
      }

      function openCartModal() {
        var modal = document.getElementById('mp-cart-modal');
        if (modal) modal.style.display = 'flex';
      }

      function closeCartModal() {
        var modal = document.getElementById('mp-cart-modal');
        if (modal) modal.style.display = 'none';
      }

      async function handleAddToCart(listingId, minQty, maxQty, btn) {
        var qtyInput = document.getElementById('qty-' + listingId);
        var qty = qtyInput ? parseFloat(qtyInput.value) : minQty;
        if (!Number.isFinite(qty) || qty <= 0) {
          showMpBanner('Please enter a valid positive quantity in Metric Tons (MT).', true);
          return;
        }
        if (qty < minQty) {
          showMpBanner('Minimum order quantity for this listing is ' + minQty + ' MT.', true);
          return;
        }
        if (qty > maxQty) {
          showMpBanner('Requested quantity (' + qty + ' MT) exceeds available stock (' + maxQty + ' MT).', true);
          return;
        }
        btn.disabled = true;
        var origText = btn.textContent;
        btn.textContent = 'Adding...';
        try {
          var res = await fetch('/api/v1/marketplace/cart/items', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ listingId: listingId, quantityMt: qty })
          });
          var payload = await res.json();
          if (!res.ok) throw new Error(payload.error || 'Failed to add item to cart');
          showMpBanner('Added ' + qty + ' MT to your procurement cart. Reloading cart state...', false);
          setTimeout(function() { window.location.reload(); }, 500);
        } catch (err) {
          showMpBanner(err.message || 'Unable to add item to cart.', true);
          btn.disabled = false;
          btn.textContent = origText;
        }
      }

      async function handleDirectBuy(listingId, minQty, maxQty, btn) {
        var qtyInput = document.getElementById('qty-' + listingId);
        var qty = qtyInput ? parseFloat(qtyInput.value) : minQty;
        if (!Number.isFinite(qty) || qty <= 0) {
          showMpBanner('Please enter a valid positive quantity in Metric Tons (MT).', true);
          return;
        }
        if (qty < minQty) {
          showMpBanner('Minimum order quantity for this listing is ' + minQty + ' MT.', true);
          return;
        }
        if (qty > maxQty) {
          showMpBanner('Requested quantity (' + qty + ' MT) exceeds available stock (' + maxQty + ' MT).', true);
          return;
        }
        btn.disabled = true;
        var origText = btn.textContent;
        btn.textContent = 'Ordering...';
        try {
          var res = await fetch('/api/v1/buyer/checkout', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ listingId: listingId, quantityMt: qty })
          });
          var payload = await res.json();
          if (!res.ok) throw new Error(payload.error || 'Direct order failed');
          var orderId = payload.order && payload.order.orderId;
          showMpBanner('Order <strong>' + (payload.order ? payload.order.orderNumber : '') + '</strong> created! <a href="/checkout/' + orderId + '" style="text-decoration:underline;font-weight:700;">Proceed to Payment Checkout</a> or <a href="/orders/' + orderId + '" style="text-decoration:underline;">View Order Details</a>.', false);
          setTimeout(function() {
            if (orderId) window.location.href = '/checkout/' + orderId;
          }, 900);
        } catch (err) {
          showMpBanner(err.message || 'Unable to complete direct checkout.', true);
          btn.disabled = false;
          btn.textContent = origText;
        }
      }

      async function handleRemoveCartItem(itemId) {
        try {
          var res = await fetch('/api/v1/marketplace/cart/items/' + encodeURIComponent(itemId), {
            method: 'DELETE'
          });
          if (!res.ok) {
            var p = await res.json();
            throw new Error(p.error || 'Failed to remove item');
          }
          window.location.reload();
        } catch (err) {
          showMpBanner(err.message || 'Failed to remove item from cart.', true);
        }
      }

      async function handleCartCheckout(btn) {
        btn.disabled = true;
        var origText = btn.textContent;
        btn.textContent = 'Processing Checkout...';
        try {
          var res = await fetch('/api/v1/marketplace/checkout', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
          });
          var payload = await res.json();
          if (!res.ok) throw new Error(payload.error || 'Cart checkout failed');
          closeCartModal();
          var firstOrder = payload.orders && payload.orders[0];
          showMpBanner('Successfully created ' + (payload.orders ? payload.orders.length : 1) + ' vendor order(s)! Redirecting to order checkout...', false);
          setTimeout(function() {
            if (firstOrder && firstOrder.orderId) {
              window.location.href = '/checkout/' + firstOrder.orderId;
            } else {
              window.location.href = '/orders';
            }
          }, 800);
        } catch (err) {
          closeCartModal();
          showMpBanner(err.message || 'Checkout failed.', true);
          btn.disabled = false;
          btn.textContent = origText;
        }
      }
    </script>
  `;

  return renderAppShell({
    title: 'Marketplace',
    description: 'Commodity Marketplace',
    activeNavId: 'marketplace',
    user: userContext,
    content
  });
}

