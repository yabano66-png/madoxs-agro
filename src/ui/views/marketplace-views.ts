import { renderAppShell, escapeHtml } from '../components/shell.ts';
import { renderCard } from '../components/cards.ts';
import { renderBadge } from '../components/badges.ts';
import { renderIcon } from '../icons.ts';

export function renderMarketplaceView(data: any, userContext: any): string {
  const { listings = [], cart = { items: [] }, filters = {}, commodities = [] } = data;
  const cartItems = cart?.items || [];
  const vendorBreakdown = cart?.vendorBreakdown || [];

  const commodityOptions = commodities.length > 0
    ? commodities.map((c: any) => {
        const displayName = c.commonName || c.commodityName || c.name || c.commodityCode;
        return `<option value="${c.commodityCode}" ${filters.commodityCode === c.commodityCode ? 'selected' : ''}>${escapeHtml(displayName)} (${escapeHtml(c.commodityCode)})</option>`;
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

  // Calculate active filter count
  let activeFilterCount = 0;
  if (filters.searchQuery && filters.searchQuery.trim()) activeFilterCount++;
  if (filters.commodityCode) activeFilterCount++;
  if (filters.minPrice !== undefined && filters.minPrice !== '') activeFilterCount++;
  if (filters.maxPrice !== undefined && filters.maxPrice !== '') activeFilterCount++;
  if (filters.minStock !== undefined && filters.minStock !== '') activeFilterCount++;
  if (filters.sortBy && filters.sortBy !== 'newest') activeFilterCount++;

  const content = `
    <style>
      .mp-listing-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(265px, 1fr));
        gap: 1.1rem;
      }
      .mp-listing-card {
        min-width: 0;
        border: 1px solid var(--mx-border);
        border-radius: var(--mx-radius-md);
        background: var(--mx-surface);
        overflow: hidden;
        display: flex;
        flex-direction: column;
        box-shadow: var(--mx-shadow-sm);
      }
      .mp-filter-dropdown-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
        gap: 0.75rem;
        align-items: end;
      }
      @media (max-width: 640px) {
        .mp-page-wrap {
          gap: 0.65rem !important;
        }
        .mp-page-header {
          gap: 0.5rem !important;
        }
        .mp-header-title {
          font-size: 1.2rem !important;
        }
        .mp-header-desc {
          font-size: 0.76rem !important;
          line-height: 1.25 !important;
        }
        #mp-top-toolbar {
          padding: 0.65rem 0.75rem !important;
        }
        .mp-search-wrap {
          min-width: 0 !important;
          flex: 1 1 140px !important;
        }
        #mp-search {
          min-height: 38px !important;
          height: 38px !important;
          font-size: 14px !important;
        }
        #mp-search-btn,
        #mp-filter-toggle-btn {
          min-height: 38px !important;
          height: 38px !important;
          padding: 0.35rem 0.65rem !important;
          font-size: 0.8rem !important;
        }
        .mp-filter-dropdown-grid {
          grid-template-columns: 1fr 1fr !important;
          gap: 0.5rem !important;
        }
        .mp-listing-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
          gap: 0.5rem !important;
        }
        .mp-card-media {
          height: 74px !important;
        }
        .mp-card-media-icon {
          width: 24px !important;
          height: 24px !important;
        }
        .mp-card-media-label {
          font-size: 0.62rem !important;
          margin-top: 0.15rem !important;
        }
        .mp-card-badge-wrap {
          top: 0.3rem !important;
          right: 0.3rem !important;
        }
        .mp-card-badge-wrap .mx-badge {
          font-size: 0.58rem !important;
          padding: 0.1rem 0.35rem !important;
        }
        .mp-card-body {
          padding: 0.45rem !important;
          gap: 0.2rem !important;
        }
        .mp-card-title {
          font-size: 0.82rem !important;
          line-height: 1.15 !important;
          display: -webkit-box;
          -webkit-line-clamp: 1;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .mp-card-sub {
          font-size: 0.64rem !important;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          display: block;
        }
        .mp-card-supplier {
          font-size: 0.68rem !important;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .mp-card-stats {
          padding: 0.3rem 0.4rem !important;
          gap: 0.12rem !important;
          font-size: 0.68rem !important;
          margin-top: 0.1rem !important;
        }
        .mp-card-price {
          font-size: 0.74rem !important;
        }
        .mp-card-actions {
          padding: 0.4rem !important;
          gap: 0.3rem !important;
        }
        .mp-qty-row {
          gap: 0.25rem !important;
        }
        .mp-qty-label {
          font-size: 0.66rem !important;
          white-space: nowrap;
        }
        .mp-listing-card .mp-qty-input {
          min-width: 0 !important;
          width: 40px !important;
          min-height: 28px !important;
          height: 28px !important;
          padding: 0.15rem 0.25rem !important;
          font-size: 13px !important;
        }
        .mp-listing-card .mp-details-btn {
          min-height: 28px !important;
          height: 28px !important;
          padding: 0.15rem 0.35rem !important;
          font-size: 0.66rem !important;
          gap: 0.2rem !important;
          white-space: nowrap;
        }
        .mp-buy-row {
          gap: 0.3rem !important;
        }
        .mp-listing-card .mp-action-btn {
          min-height: 30px !important;
          height: 30px !important;
          padding: 0.2rem 0.25rem !important;
          font-size: 0.66rem !important;
          gap: 0.2rem !important;
          white-space: nowrap;
          overflow: hidden;
        }
        .mp-listing-card .mp-action-btn svg,
        .mp-listing-card .mp-details-btn svg {
          width: 11px !important;
          height: 11px !important;
          flex-shrink: 0;
        }
      }
      @media (max-width: 440px) {
        .mp-listing-card .mp-action-btn svg {
          display: none !important;
        }
        .mp-listing-card .mp-action-btn {
          font-size: 0.63rem !important;
          padding: 0.2rem 0.2rem !important;
        }
      }
    </style>

    <div class="mp-page-wrap" style="display: flex; flex-direction: column; gap: 1.25rem;">
      <header class="mp-page-header" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.85rem;">
        <div>
          <h2 class="mp-header-title" style="margin: 0; font-size: 1.65rem; font-weight: 800; color: var(--mx-text-heading);">Commodity Marketplace</h2>
          <p class="mp-header-desc" style="margin: 0.2rem 0 0 0; color: var(--mx-text-muted);">
            Discover verified agricultural commodities, agro-inputs, and manage multi-vendor procurement.
          </p>
        </div>
        <div style="display: flex; gap: 0.6rem; align-items: center; flex-wrap: wrap;">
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
          <button type="button" id="btn-open-cart" class="mx-btn mx-btn-primary" onclick="openCartModal()" style="display: inline-flex; align-items: center; gap: 0.5rem; cursor: pointer; font-weight: 700;">
            ${renderIcon('shopping-cart', { size: 16 })}
            <span>Cart</span>
            <span id="cart-count-badge" style="background: rgba(255, 255, 255, 0.25); color: #ffffff; padding: 0.15rem 0.55rem; border-radius: 9999px; font-size: 0.75rem; font-weight: 700; border: 1px solid rgba(255, 255, 255, 0.35); margin-left: 0.25rem;">${cartItems.length}</span>
          </button>
        </div>
      </header>

      <div id="mp-status-banner" role="status" aria-live="polite" style="display: none; padding: 0.875rem 1rem; border-radius: var(--mx-radius-md); font-weight: 500;"></div>

      <!-- Search Bar + Dropdown Filter Toolbar (Module 4) -->
      <div id="mp-top-toolbar" style="position: relative; background: var(--mx-surface); border: 1px solid var(--mx-border); border-radius: 12px; padding: 0.9rem 1.15rem; box-shadow: var(--mx-shadow-sm);">
        <form id="marketplace-filter-form" method="GET" action="/marketplace" style="margin: 0;">
          <!-- Top Row: Search Bar + Filter Dropdown Toggle -->
          <div style="display: flex; gap: 0.5rem; align-items: center; flex-wrap: wrap;">
            <div class="mp-search-wrap" style="flex: 1; min-width: 200px; position: relative;">
              <span style="position: absolute; left: 0.75rem; top: 50%; transform: translateY(-50%); color: var(--mx-text-muted); display: inline-flex; pointer-events: none;">
                ${renderIcon('search', { size: 16 })}
              </span>
              <input id="mp-search" name="searchQuery" type="text" class="mx-input" style="width: 100%; padding-left: 2.25rem;" placeholder="Search commodity, variety, or supplier..." value="${escapeHtml(filters.searchQuery || '')}" />
            </div>
            <button id="mp-search-btn" type="submit" class="mx-btn mx-btn-primary" style="display: inline-flex; align-items: center; gap: 0.35rem; font-weight: 700; padding: 0.55rem 0.95rem;">
              ${renderIcon('search', { size: 15 })}
              <span>Search</span>
            </button>
            <button id="mp-filter-toggle-btn" type="button" class="mx-btn mx-btn-secondary" onclick="toggleMpFilters(event)" aria-expanded="false" aria-controls="mp-filter-dropdown" style="display: inline-flex; align-items: center; gap: 0.4rem; font-weight: 600; padding: 0.55rem 0.95rem; position: relative;">
              ${renderIcon('filter', { size: 15 })}
              <span>Filters${activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
              <span id="mp-filter-caret" style="font-size: 0.7rem; opacity: 0.75;">&#9662;</span>
            </button>
          </div>

          <!-- Closed-by-default Collapsible Filter Dropdown Panel -->
          <div id="mp-filter-dropdown" style="display: none; position: absolute; top: calc(100% + 0.45rem); left: 0; right: 0; width: 100%; box-sizing: border-box; z-index: 45; background: var(--mx-surface); border: 1px solid var(--mx-border); border-radius: 12px; padding: 1rem; box-shadow: 0 16px 36px rgba(15, 23, 42, 0.16);">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem; padding-bottom: 0.5rem; border-bottom: 1px solid var(--mx-border);">
              <strong style="font-size: 0.85rem; color: var(--mx-text-heading);">Filter Marketplace Listings</strong>
              <button type="button" onclick="closeMpFilters()" aria-label="Close filters" style="background: transparent; border: none; color: var(--mx-text-muted); cursor: pointer; font-size: 1.1rem; line-height: 1; padding: 0.2rem 0.4rem;">&times;</button>
            </div>
            <div class="mp-filter-dropdown-grid">
              <div>
                <label for="mp-commodity" style="display: block; font-weight: 600; font-size: 0.78rem; color: var(--mx-text-secondary); margin-bottom: 0.25rem;">Commodity Category</label>
                <select id="mp-commodity" name="commodityCode" class="mx-input" style="width: 100%;">
                  <option value="">All Commodities</option>
                  ${commodityOptions}
                </select>
              </div>

              <div>
                <label for="mp-min-price" style="display: block; font-weight: 600; font-size: 0.78rem; color: var(--mx-text-secondary); margin-bottom: 0.25rem;">Min Price (₦)</label>
                <input id="mp-min-price" name="minPrice" type="number" min="0" step="1000" class="mx-input" style="width: 100%;" placeholder="0" value="${filters.minPrice !== undefined ? filters.minPrice : ''}" />
              </div>

              <div>
                <label for="mp-max-price" style="display: block; font-weight: 600; font-size: 0.78rem; color: var(--mx-text-secondary); margin-bottom: 0.25rem;">Max Price (₦)</label>
                <input id="mp-max-price" name="maxPrice" type="number" min="0" step="1000" class="mx-input" style="width: 100%;" placeholder="e.g. 500000" value="${filters.maxPrice !== undefined ? filters.maxPrice : ''}" />
              </div>

              <div>
                <label for="mp-min-stock" style="display: block; font-weight: 600; font-size: 0.78rem; color: var(--mx-text-secondary); margin-bottom: 0.25rem;">Min Available Stock (MT)</label>
                <input id="mp-min-stock" name="minStock" type="number" min="0" step="1" class="mx-input" style="width: 100%;" placeholder="e.g. 10" value="${filters.minStock !== undefined ? filters.minStock : ''}" />
              </div>

              <div style="grid-column: 1 / -1;">
                <label for="mp-sort" style="display: block; font-weight: 600; font-size: 0.78rem; color: var(--mx-text-secondary); margin-bottom: 0.25rem;">Sort By</label>
                <select id="mp-sort" name="sortBy" class="mx-input" style="width: 100%;">
                  <option value="newest" ${(!filters.sortBy || filters.sortBy === 'newest') ? 'selected' : ''}>Newest</option>
                  <option value="oldest" ${filters.sortBy === 'oldest' ? 'selected' : ''}>Oldest</option>
                  <option value="price_asc" ${filters.sortBy === 'price_asc' ? 'selected' : ''}>Price: Low to High</option>
                  <option value="price_desc" ${filters.sortBy === 'price_desc' ? 'selected' : ''}>Price: High to Low</option>
                  <option value="name_asc" ${filters.sortBy === 'name_asc' ? 'selected' : ''}>Name: A to Z</option>
                  <option value="qty_desc" ${filters.sortBy === 'qty_desc' ? 'selected' : ''}>Available Volume: High to Low</option>
                </select>
              </div>
            </div>
            <div style="display: flex; gap: 0.6rem; justify-content: flex-end; margin-top: 0.9rem; padding-top: 0.75rem; border-top: 1px solid var(--mx-border); flex-wrap: wrap;">
              <a href="/marketplace" class="mx-btn mx-btn-secondary" style="text-decoration: none; display: inline-flex; align-items: center; gap: 0.35rem; padding: 0.5rem 0.95rem;">
                ${renderIcon('refresh', { size: 14 })}
                <span>Clear Filters</span>
              </a>
              <button type="submit" class="mx-btn mx-btn-primary" style="display: inline-flex; align-items: center; gap: 0.4rem; font-weight: 700; padding: 0.5rem 1.15rem;">
                ${renderIcon('filter', { size: 14 })}
                <span>Apply Filters</span>
              </button>
            </div>
          </div>
        </form>
      </div>

      <!-- Results Indicator & Active Filters Bar -->
      <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.75rem;">
        <div style="font-size: 0.95rem; font-weight: 700; color: var(--mx-text-heading);">
          Showing ${listings.length} product${listings.length === 1 ? '' : 's'}
        </div>
        ${activeFilterCount > 0 ? `
          <div style="display: flex; align-items: center; gap: 0.5rem; font-size: 0.82rem;">
            <span class="mx-badge mx-badge-primary">${activeFilterCount} active filter${activeFilterCount === 1 ? '' : 's'}</span>
            <a href="/marketplace" style="color: var(--mx-brand-accent); text-decoration: none; font-weight: 600;">Clear All Filters</a>
          </div>
        ` : ''}
      </div>

      <!-- Listing Grid (Module 5: Dedicated Commodity Picture) -->
      ${listings.length === 0 ? `
        <div style="text-align: center; color: var(--mx-text-muted); padding: 3.5rem 1.5rem; border: 1px dashed var(--mx-border); border-radius: var(--mx-radius-lg); background: var(--mx-surface);">
          <div style="width: 52px; height: 52px; border-radius: 12px; background: var(--mx-surface-muted); display: flex; align-items: center; justify-content: center; margin: 0 auto 1rem; color: var(--mx-text-muted);">
            ${renderIcon('search', { size: 26 })}
          </div>
          <h3 style="margin: 0 0 0.5rem 0; color: var(--mx-text-heading); font-size: 1.2rem; font-weight: 700;">No products match your search criteria.</h3>
          <p style="margin: 0 0 1.25rem 0; font-size: 0.9rem;">Try adjusting your filters or search term, or clear all filters to see all available lots.</p>
          <div style="display: inline-flex; gap: 0.75rem; flex-wrap: wrap; justify-content: center;">
            <a href="/marketplace" class="mx-btn mx-btn-secondary" style="text-decoration: none; font-weight: 600;">Clear All Filters</a>
            ${isVendorContext ? `<a href="/vendor-workspace?tab=inputs" class="mx-btn mx-btn-primary" style="text-decoration: none;">+ List Your First Input / Commodity</a>` : ''}
          </div>
        </div>
      ` : `
        <div class="mp-listing-grid">
          ${listings.map((l: any) => {
            const minQty = l.minOrderQuantityMt || 1;
            const unit = l.unit || 'MT';
            const quality = l.qualityGrade || 'GRADE_1';
            const supplierName = l.vendorName || l.sellerPartyId;
            const photoUrl = l.photoUrl || l.commodityPhotoUrl;
            return `
            <div class="mp-listing-card" data-listing-id="${l.listingId}">
              
              <!-- Dedicated Commodity Picture Upload Display (Module 5) -->
              ${photoUrl ? `
                <div class="mp-card-media" style="width: 100%; height: 145px; overflow: hidden; background: var(--mx-surface-muted); position: relative;">
                  <img src="${escapeHtml(photoUrl)}" alt="${escapeHtml(l.commodityName || l.commodityCode)}" style="width: 100%; height: 100%; object-fit: cover;" />
                  <div class="mp-card-badge-wrap" style="position: absolute; top: 0.55rem; right: 0.55rem;">
                    ${renderBadge({ label: quality, tone: 'success' })}
                  </div>
                </div>
              ` : `
                <div class="mp-card-media" style="width: 100%; height: 125px; background: var(--mx-surface-muted); display: flex; flex-direction: column; align-items: center; justify-content: center; color: var(--mx-brand-primary); position: relative; border-bottom: 1px solid var(--mx-border);">
                  <svg class="mp-card-media-icon" width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/>
                    <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>
                  </svg>
                  <span class="mp-card-media-label" style="font-size: 0.72rem; color: var(--mx-text-muted); font-weight: 600; margin-top: 0.25rem;">Verified Lot</span>
                  <div class="mp-card-badge-wrap" style="position: absolute; top: 0.55rem; right: 0.55rem;">
                    ${renderBadge({ label: quality, tone: 'success' })}
                  </div>
                </div>
              `}

              <div class="mp-card-body" style="padding: 0.9rem; flex-grow: 1; display: flex; flex-direction: column; gap: 0.35rem;">
                <div>
                  <h3 class="mp-card-title" style="margin: 0; font-size: 1.05rem; font-weight: 700; color: var(--mx-text-heading);">${escapeHtml(l.commodityName || l.commodityCode)}</h3>
                  <span class="mp-card-sub" style="font-size: 0.74rem; color: var(--mx-text-muted); font-family: var(--mx-font-mono);">${l.commodityCode} &bull; ${l.listingType || 'COMMODITY'}</span>
                </div>
                <div class="mp-card-supplier" style="color: var(--mx-text-secondary); font-size: 0.82rem;">
                  By: <strong>${escapeHtml(supplierName)}</strong>
                </div>

                <div class="mp-card-stats" style="display: flex; flex-direction: column; gap: 0.25rem; font-size: 0.82rem; background: var(--mx-surface-muted); padding: 0.55rem 0.65rem; border-radius: var(--mx-radius-sm); margin-top: 0.15rem;">
                  <div style="display: flex; justify-content: space-between; gap: 0.25rem;">
                    <span style="color: var(--mx-text-muted);">Stock:</span>
                    <span style="font-weight: 700; font-family: var(--mx-font-mono);">${l.availableQuantityMt} ${unit}</span>
                  </div>
                  <div style="display: flex; justify-content: space-between; gap: 0.25rem;">
                    <span style="color: var(--mx-text-muted);">Min:</span>
                    <span style="font-weight: 500; font-family: var(--mx-font-mono);">${minQty} ${unit}</span>
                  </div>
                  <div style="display: flex; justify-content: space-between; gap: 0.25rem; border-top: 1px solid var(--mx-border); padding-top: 0.25rem; margin-top: 0.1rem;">
                    <span style="color: var(--mx-text-muted);">Price:</span>
                    <span class="mp-card-price" style="font-weight: 800; color: var(--mx-brand-primary); font-family: var(--mx-font-mono);">${l.currency || '₦'}${Number(l.unitPrice).toLocaleString()}/${unit}</span>
                  </div>
                </div>
              </div>

              <div class="mp-card-actions" style="padding: 0.7rem; border-top: 1px solid var(--mx-border); background: var(--mx-surface-muted); display: flex; flex-direction: column; gap: 0.45rem;">
                <div class="mp-qty-row" style="display: flex; align-items: center; gap: 0.4rem;">
                  <label for="qty-${l.listingId}" class="mp-qty-label" style="font-size: 0.78rem; font-weight: 600; color: var(--mx-text-muted);">Qty:</label>
                  <input id="qty-${l.listingId}" type="number" class="mx-input mp-qty-input" min="${minQty}" max="${l.availableQuantityMt}" step="0.5" value="${Math.min(minQty, l.availableQuantityMt)}" style="flex: 1; min-width: 0; padding: 0.3rem 0.4rem;" />
                  <button type="button" class="mx-btn mx-btn-secondary mp-details-btn" style="padding: 0.3rem 0.55rem; font-size: 0.78rem; display: inline-flex; align-items: center; gap: 0.3rem;" onclick='openListingDetailsModal(${JSON.stringify({
                    listingId: l.listingId,
                    commodityCode: l.commodityCode,
                    commodityName: l.commodityName || l.commodityCode,
                    listingType: l.listingType || "COMMODITY",
                    qualityGrade: quality,
                    supplierName,
                    availableQuantityMt: l.availableQuantityMt,
                    minOrderQuantityMt: minQty,
                    unitPrice: l.unitPrice,
                    currency: l.currency || "NGN",
                    photoUrl: photoUrl || undefined,
                    lotId: l.lotId || "Direct Supply"
                  })})'>
                    ${renderIcon('eye', { size: 13 })}
                    <span>Details</span>
                  </button>
                </div>
                <div class="mp-buy-row" style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.45rem;">
                  <button type="button" class="mx-btn mx-btn-secondary mp-action-btn" onclick="handleAddToCart('${l.listingId}', ${minQty}, ${l.availableQuantityMt}, this)" style="display: inline-flex; align-items: center; justify-content: center; gap: 0.3rem; font-weight: 600;">
                    ${renderIcon('shopping-cart', { size: 14 })}
                    <span>Add to Cart</span>
                  </button>
                  <button type="button" class="mx-btn mx-btn-primary mp-action-btn" onclick="handleDirectBuy('${l.listingId}', ${minQty}, ${l.availableQuantityMt}, this)" style="display: inline-flex; align-items: center; justify-content: center; gap: 0.3rem; font-weight: 700;">
                    ${renderIcon('zap', { size: 14 })}
                    <span>Buy Now</span>
                  </button>
                </div>
              </div>
            </div>
          `;
          }).join('')}
        </div>
      `}
    </div>

    <!-- Product Detail Modal -->
    <div id="mp-detail-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 520px; width: 100%; padding: 1.5rem; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.2);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
          <h3 id="mp-detail-title" style="margin: 0; font-size: 1.25rem; font-weight: 700;">Commodity Specification</h3>
          <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="closeListingDetailsModal()" style="display: inline-flex; align-items: center; gap: 0.35rem;">
            ${renderIcon('x', { size: 14 })}
            <span>Close</span>
          </button>
        </div>
        <div id="mp-detail-body" style="display: flex; flex-direction: column; gap: 0.65rem; font-size: 0.925rem;"></div>
      </div>
    </div>

    <!-- Cart & Multi-Vendor Checkout Modal (Module 6) -->
    <div id="mp-cart-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.65); z-index: 1000; align-items: center; justify-content: center; padding: 1rem; backdrop-filter: blur(2px);">
      <div style="background: var(--mx-surface, #ffffff); border-radius: 14px; max-width: 680px; width: 100%; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); max-height: 90vh; display: flex; flex-direction: column; overflow: hidden; border: 1px solid var(--mx-border, #E2E8F0);">
        
        <!-- Header -->
        <div style="display: flex; justify-content: space-between; align-items: center; padding: 1.25rem 1.5rem; border-bottom: 1px solid var(--mx-border, #E2E8F0); background: #FAF7F2;">
          <div style="display: flex; align-items: center; gap: 0.65rem;">
            <div style="width: 34px; height: 34px; border-radius: 8px; background: rgba(4, 120, 87, 0.12); color: #047857; display: flex; align-items: center; justify-content: center;">
              ${renderIcon('shopping-cart', { size: 18 })}
            </div>
            <div>
              <h3 style="margin: 0; font-size: 1.18rem; font-weight: 800; color: #1e293b; letter-spacing: -0.01em;">Procurement Order Cart</h3>
              <div style="font-size: 0.8rem; color: #64748b;"><span id="modal-cart-count">${cartItems.length}</span> item(s) selected for commercial checkout</div>
            </div>
          </div>
          <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="closeCartModal()" title="Close cart" style="display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px; padding: 0; border-radius: 50%; font-size: 1.2rem; line-height: 1;">
            &times;
          </button>
        </div>

        <!-- Body / Items List -->
        <div id="mp-cart-items-container" style="flex: 1; overflow-y: auto; padding: 1.25rem 1.5rem; background: var(--mx-surface, #ffffff);">
          ${cartItems.length === 0 ? `
            <div id="mp-empty-cart-state" style="color: var(--mx-text-muted); text-align: center; padding: 3rem 1rem;">
              <div style="width: 56px; height: 56px; border-radius: 50%; background: #F1F5F9; color: #94A3B8; display: inline-flex; align-items: center; justify-content: center; margin-bottom: 0.85rem;">
                ${renderIcon('shopping-cart', { size: 28 })}
              </div>
              <p style="margin: 0 0 0.4rem 0; font-size: 1.05rem; font-weight: 700; color: var(--mx-text-heading);">Your procurement cart is empty</p>
              <p style="margin: 0; font-size: 0.85rem; color: var(--mx-text-muted);">Explore wholesale commodity listings in the marketplace and add items to begin procurement.</p>
            </div>
          ` : `
            <div id="mp-cart-vendor-groups" style="display: flex; flex-direction: column; gap: 1rem;">
              ${vendorBreakdown.length > 0 ? vendorBreakdown.map((vg: any) => `
                <div style="border: 1px solid var(--mx-border, #E2E8F0); border-radius: 10px; overflow: hidden; background: #ffffff; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
                  <div style="background: #F8FAFC; padding: 0.65rem 0.95rem; font-weight: 700; font-size: 0.84rem; color: #047857; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #E2E8F0;">
                    <div style="display: flex; align-items: center; gap: 0.4rem;">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="21" width="18" height="2" rx="1"/><path d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16"/><path d="M9 7h1"/><path d="M9 11h1"/><path d="M9 15h1"/><path d="M14 7h1"/><path d="M14 11h1"/><path d="M14 15h1"/></svg>
                      <span>Supplier / Vendor: <strong>${escapeHtml(vg.vendorName)}</strong></span>
                    </div>
                    <span style="font-size: 0.75rem; color: #64748b; font-weight: 600; background: #EDF2F7; padding: 2px 8px; border-radius: 9999px;">${vg.items.length} commodity item(s)</span>
                  </div>
                  <table class="mx-table" style="width: 100%; border-collapse: collapse;">
                    <thead>
                      <tr style="border-bottom: 1px solid #E2E8F0; background: #ffffff;">
                        <th style="padding: 0.6rem 0.85rem; font-size: 0.73rem; text-transform: uppercase; color: #64748b; text-align: left;">Commodity</th>
                        <th style="padding: 0.6rem 0.85rem; font-size: 0.73rem; text-transform: uppercase; color: #64748b; text-align: right;">Unit Price</th>
                        <th style="padding: 0.6rem 0.85rem; font-size: 0.73rem; text-transform: uppercase; color: #64748b; text-align: right;">Qty (MT)</th>
                        <th style="padding: 0.6rem 0.85rem; font-size: 0.73rem; text-transform: uppercase; color: #64748b; text-align: right;">Line Total</th>
                        <th style="padding: 0.6rem 0.85rem; font-size: 0.73rem; text-transform: uppercase; color: #64748b; text-align: center;">Remove</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${vg.items.map((item: any) => `
                        <tr style="border-bottom: 1px solid #F1F5F9;">
                          <td style="padding: 0.65rem 0.85rem;">
                            <div style="font-weight: 700; color: #1e293b; font-size: 0.865rem;">${escapeHtml(item.commodityName)}</div>
                            <div style="font-size: 0.73rem; color: #64748b; font-family: monospace;">${escapeHtml(item.commodityCode)}</div>
                          </td>
                          <td style="padding: 0.65rem 0.85rem; text-align: right; font-family: monospace; font-size: 0.85rem; color: #475569;">₦${Number(item.unitPrice).toLocaleString()}</td>
                          <td style="padding: 0.65rem 0.85rem; text-align: right; font-weight: 700; font-family: monospace; font-size: 0.85rem; color: #1e293b;">${item.quantityMt} MT</td>
                          <td style="padding: 0.65rem 0.85rem; text-align: right; font-weight: 700; font-family: monospace; font-size: 0.865rem; color: #047857;">₦${Number(item.lineTotal).toLocaleString()}</td>
                          <td style="padding: 0.65rem 0.85rem; text-align: center;">
                            <button type="button" class="mx-btn mx-btn-destructive mx-btn-sm" onclick="handleRemoveCartItem('${item.itemId}')" title="Remove item" style="padding: 0.2rem 0.45rem; font-size: 0.75rem; border-radius: 4px;">
                              ${renderIcon('trash', { size: 12 })}
                            </button>
                          </td>
                        </tr>
                      `).join('')}
                    </tbody>
                    <tfoot>
                      <tr style="background: #F8FAFC; border-top: 1px solid #E2E8F0;">
                        <td colspan="3" style="padding: 0.55rem 0.85rem; font-weight: 700; font-size: 0.8rem; color: #475569;">Vendor Subtotal</td>
                        <td style="padding: 0.55rem 0.85rem; text-align: right; font-weight: 800; font-family: monospace; font-size: 0.865rem; color: #1e293b;">₦${Number(vg.subtotal).toLocaleString()}</td>
                        <td></td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              `).join('') : `
                <table class="mx-table" style="width: 100%;">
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
                          <button type="button" class="mx-btn mx-btn-destructive mx-btn-sm" onclick="handleRemoveCartItem('${item.itemId}')">
                            ${renderIcon('trash', { size: 12 })}
                          </button>
                        </td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              `}
            </div>

            <!-- Authoritative Grand Total Breakdown Card -->
            <div id="mp-cart-summary-box" style="margin-top: 1.15rem; padding: 1rem 1.25rem; background: #FAF7F2; border-radius: 10px; border: 1px solid #EAE5DC; display: flex; flex-direction: column; gap: 0.45rem;">
              <div style="display: flex; justify-content: space-between; font-size: 0.85rem;">
                <span style="color: #64748b;">Items Subtotal:</span>
                <span id="mp-cart-subtotal" style="font-weight: 700; font-family: monospace; color: #1e293b;">₦${Number(cart.subtotal || 0).toLocaleString()}</span>
              </div>
              <div style="display: flex; justify-content: space-between; font-size: 0.85rem;">
                <span style="color: #64748b;">Platform &amp; Trade Processing Fee (1%):</span>
                <span id="mp-cart-fee" style="font-family: monospace; color: #475569;">₦${Number(cart.serviceFee || 0).toLocaleString()}</span>
              </div>
              <div style="display: flex; align-items: center; gap: 0.4rem; font-size: 0.78rem; color: #047857; margin-top: 0.15rem;">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                <span>Secured by Madox Escrow Protection &bull; Zero settlement risk</span>
              </div>
              <div style="border-top: 1px solid #EAE5DC; margin-top: 0.45rem; padding-top: 0.65rem; display: flex; justify-content: space-between; align-items: center;">
                <span style="font-size: 0.95rem; font-weight: 800; color: #1e293b;">Consolidated Grand Total:</span>
                <span id="mp-cart-grandtotal" style="color: #047857; font-size: 1.25rem; font-weight: 800; font-family: monospace;">₦${Number(cart.grandTotal || 0).toLocaleString()}</span>
              </div>
            </div>
          `}
        </div>

        <!-- Footer Actions (Clear Cart on Left & Pay on Right — Continue Browsing cleanly removed) -->
        <div style="display: flex; justify-content: space-between; align-items: center; padding: 1rem 1.5rem; background: #FAF7F2; border-top: 1px solid var(--mx-border, #E2E8F0); gap: 1rem;">
          <button type="button" id="btn-clear-cart" class="mx-btn mx-btn-secondary" onclick="handleClearCart(this)" style="display: inline-flex; align-items: center; gap: 0.4rem; color: #dc2626; border-color: rgba(220, 38, 38, 0.25); font-weight: 600; font-size: 0.85rem; padding: 0.55rem 0.95rem;">
            ${renderIcon('trash', { size: 14 })}
            <span>Clear Cart</span>
          </button>
          <button type="button" id="btn-pay-cart" class="mx-btn mx-btn-primary" ${cartItems.length === 0 ? 'disabled' : ''} onclick="handleCartPay(this)" style="display: inline-flex; align-items: center; gap: 0.55rem; font-weight: 700; font-size: 0.95rem; padding: 0.65rem 1.6rem; border-radius: 8px; box-shadow: 0 4px 12px rgba(4, 120, 87, 0.3);">
            ${renderIcon('credit-card', { size: 17 })}
            <span>Pay (₦${Number(cart.grandTotal || 0).toLocaleString()})</span>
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
        var imgHtml = info.photoUrl
          ? '<div style="margin-bottom:0.75rem;"><img src="' + info.photoUrl + '" alt="' + info.commodityName + '" style="width:100%;height:180px;object-fit:cover;border-radius:8px;border:1px solid var(--mx-border);" /></div>'
          : '';
        body.innerHTML =
          imgHtml +
          '<div><strong>Listing ID:</strong> <code>' + info.listingId + '</code></div>' +
          '<div><strong>Category:</strong> ' + info.listingType + '</div>' +
          '<div><strong>Quality Grade:</strong> ' + info.qualityGrade + '</div>' +
          '<div><strong>Supplier / Vendor:</strong> ' + info.supplierName + '</div>' +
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

      function getAuthHeaders(includeJson) {
        var headers = {};
        if (includeJson) headers['Content-Type'] = 'application/json';
        try {
          var token = localStorage.getItem('matip_token');
          if (token) headers['Authorization'] = 'Bearer ' + token;
        } catch (e) {}
        return headers;
      }

      async function handleClearCart(btn) {
        if (!confirm('Are you sure you want to clear your cart? All items will be removed.')) return;
        if (btn) btn.disabled = true;
        try {
          var res = await fetch('/api/v1/marketplace/cart', {
            method: 'DELETE',
            headers: getAuthHeaders(false),
            credentials: 'same-origin'
          });
          if (!res.ok) {
            var data = await res.json().catch(function() { return {}; });
            throw new Error(data.error || 'Failed to clear cart');
          }
          var badge = document.getElementById('cart-count-badge');
          if (badge) badge.textContent = '0';
          var modalCount = document.getElementById('modal-cart-count');
          if (modalCount) modalCount.textContent = '0';
          var container = document.getElementById('mp-cart-items-container');
          if (container) {
            container.innerHTML = '<div id="mp-empty-cart-state" style="color: var(--mx-text-muted); text-align: center; padding: 3rem 1rem;"><div style="width: 56px; height: 56px; border-radius: 50%; background: #F1F5F9; color: #94A3B8; display: inline-flex; align-items: center; justify-content: center; margin-bottom: 0.85rem;"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg></div><p style="margin: 0 0 0.4rem 0; font-size: 1.05rem; font-weight: 700; color: var(--mx-text-heading);">Your procurement cart is empty</p><p style="margin: 0; font-size: 0.85rem; color: var(--mx-text-muted);">Explore wholesale commodity listings in the marketplace and add items to begin procurement.</p></div>';
          }
          var payBtn = document.getElementById('btn-pay-cart');
          if (payBtn) {
            payBtn.disabled = true;
            payBtn.innerHTML = '<span>Pay (₦0)</span>';
          }
          showMpBanner('Procurement cart cleared successfully.', false);
        } catch (err) {
          showMpBanner(err.message || 'Unable to clear cart.', true);
          if (btn) btn.disabled = false;
        }
      }

      async function handleCartPay(btn) {
        if (!btn || btn.disabled) return;
        btn.disabled = true;
        var origText = btn.innerHTML;
        btn.innerHTML = '<span>Processing Order...</span>';
        try {
          var res = await fetch('/api/v1/marketplace/checkout', {
            method: 'POST',
            headers: getAuthHeaders(true),
            credentials: 'same-origin'
          });

          if (res.status === 401) {
            closeCartModal();
            showMpBanner('Authentication required. Redirecting to login...', true);
            setTimeout(function() {
              window.location.href = '/login?returnUrl=' + encodeURIComponent(window.location.pathname);
            }, 800);
            return;
          }

          var payload = await res.json().catch(function() { return {}; });
          if (!res.ok) throw new Error(payload.error || 'Cart checkout failed');
          closeCartModal();
          var firstOrder = payload.orders && payload.orders[0];
          showMpBanner('Order successfully placed under Escrow Protection! Redirecting to payment checkout...', false);
          setTimeout(function() {
            if (firstOrder && firstOrder.orderId) {
              window.location.href = '/checkout/' + firstOrder.orderId;
            } else {
              window.location.href = '/orders';
            }
          }, 600);
        } catch (err) {
          closeCartModal();
          showMpBanner(err.message || 'Payment initiation failed.', true);
          btn.disabled = false;
          btn.innerHTML = origText;
        }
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
            headers: getAuthHeaders(true),
            body: JSON.stringify({ listingId: listingId, quantityMt: qty }),
            credentials: 'same-origin'
          });

          if (res.status === 401) {
            showMpBanner('Please sign in to add items to your cart.', true);
            setTimeout(function() {
              window.location.href = '/login?returnUrl=' + encodeURIComponent(window.location.pathname);
            }, 1000);
            return;
          }

          var payload = await res.json().catch(function() { return {}; });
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
            headers: getAuthHeaders(true),
            body: JSON.stringify({ listingId: listingId, quantityMt: qty }),
            credentials: 'same-origin'
          });

          if (res.status === 401) {
            showMpBanner('Please sign in to place an order.', true);
            setTimeout(function() {
              window.location.href = '/login?returnUrl=' + encodeURIComponent(window.location.pathname);
            }, 1000);
            return;
          }

          var payload = await res.json().catch(function() { return {}; });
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
            method: 'DELETE',
            headers: getAuthHeaders(false),
            credentials: 'same-origin'
          });
          if (!res.ok) {
            var p = await res.json().catch(function() { return {}; });
            throw new Error(p.error || 'Failed to remove item');
          }
          window.location.reload();
        } catch (err) {
          showMpBanner(err.message || 'Failed to remove item from cart.', true);
        }
      }

      function toggleMpFilters(e) {
        if (e) e.stopPropagation();
        var panel = document.getElementById('mp-filter-dropdown');
        var btn = document.getElementById('mp-filter-toggle-btn');
        if (!panel) return;
        var isOpen = panel.style.display === 'block';
        panel.style.display = isOpen ? 'none' : 'block';
        if (btn) btn.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
      }

      function closeMpFilters() {
        var panel = document.getElementById('mp-filter-dropdown');
        var btn = document.getElementById('mp-filter-toggle-btn');
        if (panel) panel.style.display = 'none';
        if (btn) btn.setAttribute('aria-expanded', 'false');
      }

      document.addEventListener('click', function(e) {
        var panel = document.getElementById('mp-filter-dropdown');
        var toolbar = document.getElementById('mp-top-toolbar');
        if (panel && panel.style.display === 'block' && toolbar && !toolbar.contains(e.target)) {
          closeMpFilters();
        }
      });

      document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') closeMpFilters();
      });

      window.toggleMpFilters = toggleMpFilters;
      window.closeMpFilters = closeMpFilters;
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
