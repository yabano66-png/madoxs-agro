/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 36 — Search, Discovery & Global Navigation Views
 *
 * Implements the Global Search & Discovery workspace (/search) and
 * the branded 404 Not Found navigation recovery page.
 *
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import { renderAppShell, escapeHtml, getIcon } from '../components/shell.ts';
import type {
  GlobalSearchResponse,
  RecentSearchEntry,
  RecentRecordVisit,
  NavigationDestinationItem,
  SearchRecordCategory
} from '../../types/search-discovery.ts';
import { SEARCH_CATEGORY_META } from '../../services/search-discovery-service.ts';

function getStatusBadgeClass(status: string): string {
  const s = (status || '').toUpperCase();
  if (
    [
      'ACTIVE',
      'VERIFIED',
      'COMPLETED',
      'DELIVERED',
      'PAID',
      'SUCCEEDED',
      'SUCCESSFUL',
      'APPROVED',
      'COMPLIANT',
      'PUBLISHED',
      'OPERATIONAL',
      'RESOLVED',
      'AVAILABLE',
      'ISSUED',
      'IN_STORAGE'
    ].includes(s)
  ) {
    return 'mx-badge-success';
  }
  if (
    [
      'PENDING',
      'UNDER_REVIEW',
      'UNDER_INITIAL_REVIEW',
      'IN_PROGRESS',
      'IN_TRANSIT',
      'IN_FULFILMENT',
      'SUBMITTED',
      'OPEN',
      'ASSIGNED',
      'DRAFT'
    ].includes(s)
  ) {
    return 'mx-badge-warning';
  }
  if (
    [
      'REJECTED',
      'FAILED',
      'EXPIRED',
      'NON_COMPLIANT',
      'ESCALATED',
      'CANCELLED',
      'QUARANTINED',
      'DISPUTED'
    ].includes(s)
  ) {
    return 'mx-badge-danger';
  }
  return 'mx-badge-neutral';
}

export interface GlobalSearchViewParams {
  user: {
    fullName: string;
    role: string;
    email?: string;
    organizationName?: string;
    unreadNotificationsCount?: number;
  };
  searchResponse: GlobalSearchResponse;
  recentSearches: RecentSearchEntry[];
  recentVisits: RecentRecordVisit[];
  quickDestinations: NavigationDestinationItem[];
}

export function renderGlobalSearchView(params: GlobalSearchViewParams): string {
  const { user, searchResponse, recentSearches, recentVisits, quickDestinations } = params;
  const { query, appliedFilters, results, facets, pagination, executionTimeMs } = searchResponse;

  const allCategoryOptions = (Object.keys(SEARCH_CATEGORY_META) as SearchRecordCategory[])
    .map(cat => {
      const meta = SEARCH_CATEGORY_META[cat];
      const selected = appliedFilters.category === cat ? 'selected' : '';
      return `<option value="${escapeHtml(cat)}" ${selected}>${escapeHtml(meta.label)}</option>`;
    })
    .join('');

  const buildFilterUrl = (overrides: Record<string, string | number | undefined>) => {
    const merged: Record<string, string | undefined> = {
      q: query || undefined,
      category: appliedFilters.category !== 'ALL' ? appliedFilters.category : undefined,
      status: appliedFilters.status || undefined,
      organizationId: appliedFilters.organizationId || undefined,
      projectId: appliedFilters.projectId || undefined,
      startDate: appliedFilters.startDate || undefined,
      endDate: appliedFilters.endDate || undefined,
      sortBy: appliedFilters.sortBy || undefined,
      page: String(pagination.page)
    };
    for (const [k, v] of Object.entries(overrides)) {
      if (v === undefined || v === '' || v === 'ALL') {
        delete merged[k];
      } else {
        merged[k] = String(v);
      }
    }
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(merged)) {
      if (v !== undefined && v !== '') qs.set(k, v);
    }
    const str = qs.toString();
    return `/search${str ? `?${str}` : ''}`;
  };

  const categoryFacetPills = `
    <div style="display:flex; flex-wrap:wrap; gap:8px; margin-bottom:20px;" role="region" aria-label="Search category filters">
      <a href="${escapeHtml(buildFilterUrl({ category: 'ALL', page: 1 }))}"
         class="mx-btn ${appliedFilters.category === 'ALL' ? 'mx-btn-primary' : 'mx-btn-ghost'}"
         style="font-size:0.8rem; padding:6px 12px; border-radius:999px;">
        All Categories
        <span class="mx-mono" style="margin-left:6px; opacity:0.85;">(${facets.categories.reduce((acc, c) => acc + c.count, 0)})</span>
      </a>
      ${facets.categories
        .map(cat => {
          const isActive = appliedFilters.category === cat.category;
          return `
            <a href="${escapeHtml(buildFilterUrl({ category: cat.category, page: 1 }))}"
               class="mx-btn ${isActive ? 'mx-btn-primary' : 'mx-btn-ghost'}"
               style="font-size:0.8rem; padding:6px 12px; border-radius:999px;">
              ${getIcon(cat.icon)}
              <span>${escapeHtml(cat.label)}</span>
              <span class="mx-mono" style="margin-left:4px; opacity:0.85;">(${cat.count})</span>
            </a>
          `;
        })
        .join('')}
    </div>
  `;

  const resultCardsHtml =
    results.length === 0
      ? `
    <div class="mx-card" style="padding:48px 24px; text-align:center;">
      <div style="width:52px; height:52px; border-radius:50%; background:var(--mx-bg-elevated); display:inline-flex; align-items:center; justify-content:center; margin-bottom:16px; color:var(--mx-gold);">
        ${getIcon('search')}
      </div>
      <h3 style="font-size:1.15rem; font-weight:600; margin:0 0 8px 0;">No Matching Authorized Records Found</h3>
      <p style="color:var(--mx-text-secondary); max-width:520px; margin:0 auto 20px auto; font-size:0.9rem;">
        ${
          query
            ? `No records matching "<strong>${escapeHtml(query)}</strong>" were found within your authorized organization, project, and role boundaries.`
            : `No records matched the selected filter combination.`
        }
      </p>
      <div style="display:flex; justify-content:center; gap:10px; flex-wrap:wrap;">
        <a href="/search" class="mx-btn mx-btn-primary">Reset All Search Filters</a>
        <a href="/dashboard" class="mx-btn mx-btn-ghost">Return to Dashboard</a>
      </div>
    </div>
  `
      : results
          .map(item => {
            const badgeClass = getStatusBadgeClass(item.status);
            const metaTags = item.metadata
              ? Object.entries(item.metadata)
                  .slice(0, 3)
                  .map(
                    ([k, v]) =>
                      `<span style="font-size:0.75rem; color:var(--mx-text-muted); background:var(--mx-bg-elevated); padding:2px 8px; border-radius:4px;">${escapeHtml(k)}: <strong>${escapeHtml(String(v))}</strong></span>`
                  )
                  .join('')
              : '';

            return `
        <article class="mx-card mx-search-result-card" style="padding:18px 20px; margin-bottom:12px; transition:border-color 0.15s ease;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px; flex-wrap:wrap; margin-bottom:8px;">
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <span class="mx-badge mx-badge-gold" style="font-size:0.7rem;">${escapeHtml(item.categoryLabel)}</span>
              <span class="mx-mono" style="font-size:0.76rem; color:var(--mx-gold); background:rgba(212,168,83,0.1); padding:2px 8px; border-radius:4px; border:1px solid rgba(212,168,83,0.25);">
                ${escapeHtml(item.referenceCode)}
              </span>
              <span style="font-size:0.74rem; color:var(--mx-text-muted); text-transform:uppercase; letter-spacing:0.04em;">
                ${escapeHtml(item.entityType.replace(/_/g, ' '))}
              </span>
            </div>
            <div style="display:flex; align-items:center; gap:8px;">
              <span class="mx-badge ${badgeClass}">${escapeHtml(item.status)}</span>
            </div>
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center; gap:16px; flex-wrap:wrap;">
            <div style="flex:1; min-width:260px;">
              <h3 style="font-size:1.02rem; font-weight:600; margin:0 0 6px 0;">
                <a href="${escapeHtml(item.destinationUrl)}"
                   onclick="window.recordSearchVisit && window.recordSearchVisit(${escapeHtml(
                     JSON.stringify({
                       recordId: item.recordId,
                       entityType: item.entityType,
                       category: item.category,
                       title: item.title,
                       referenceCode: item.referenceCode,
                       destinationUrl: item.destinationUrl
                     })
                   )})"
                   style="color:var(--mx-text-primary); text-decoration:none;">
                  ${escapeHtml(item.title)}
                </a>
              </h3>
              <p style="font-size:0.86rem; color:var(--mx-text-secondary); margin:0 0 10px 0; line-height:1.45;">
                ${escapeHtml(item.summary)}
              </p>
              <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap; font-size:0.76rem; color:var(--mx-text-muted);">
                ${item.organizationName ? `<span>Org: <strong>${escapeHtml(item.organizationName)}</strong></span>` : ''}
                ${item.projectName ? `<span>Project: <strong>${escapeHtml(item.projectName)}</strong></span>` : ''}
                ${item.location ? `<span>Location: <strong>${escapeHtml(item.location)}</strong></span>` : ''}
                <span>Updated: <span class="mx-mono">${escapeHtml(item.timestamp.slice(0, 10))}</span></span>
                ${metaTags}
              </div>
            </div>

            <div>
              <a href="${escapeHtml(item.destinationUrl)}"
                 onclick="window.recordSearchVisit && window.recordSearchVisit(${escapeHtml(
                   JSON.stringify({
                     recordId: item.recordId,
                     entityType: item.entityType,
                     category: item.category,
                     title: item.title,
                     referenceCode: item.referenceCode,
                     destinationUrl: item.destinationUrl
                   })
                 )})"
                 class="mx-btn mx-btn-ghost"
                 style="font-size:0.8rem; padding:7px 14px; white-space:nowrap;">
                Open Record &rarr;
              </a>
            </div>
          </div>
        </article>
      `;
          })
          .join('');

  const paginationHtml =
    pagination.totalPages > 1
      ? `
    <div class="mx-card" style="padding:14px 20px; display:flex; justify-content:space-between; align-items:center; margin-top:16px;">
      <div style="font-size:0.84rem; color:var(--mx-text-secondary);">
        Page <strong class="mx-mono">${pagination.page}</strong> of <strong class="mx-mono">${pagination.totalPages}</strong>
        (${pagination.totalResults} total authorized records)
      </div>
      <div style="display:flex; gap:8px;">
        ${
          pagination.hasPreviousPage
            ? `<a href="${escapeHtml(buildFilterUrl({ page: pagination.page - 1 }))}" class="mx-btn mx-btn-ghost" style="padding:6px 12px; font-size:0.8rem;">&larr; Previous</a>`
            : `<button class="mx-btn mx-btn-ghost" disabled style="padding:6px 12px; font-size:0.8rem; opacity:0.4; cursor:not-allowed;">&larr; Previous</button>`
        }
        ${
          pagination.hasNextPage
            ? `<a href="${escapeHtml(buildFilterUrl({ page: pagination.page + 1 }))}" class="mx-btn mx-btn-primary" style="padding:6px 12px; font-size:0.8rem;">Next &rarr;</a>`
            : `<button class="mx-btn mx-btn-ghost" disabled style="padding:6px 12px; font-size:0.8rem; opacity:0.4; cursor:not-allowed;">Next &rarr;</button>`
        }
      </div>
    </div>
  `
      : '';

  const contentHtml = `
    <!-- Search & Discovery Filter Form -->
    <div class="mx-card" style="padding:20px 24px; margin-bottom:20px;">
      <form action="/search" method="GET" id="mxGlobalSearchWorkspaceForm">
        <div style="display:grid; grid-template-columns: 2fr 1.2fr 1fr 1fr auto; gap:12px; align-items:end;">
          <div>
            <label class="mx-label" for="searchInputQ">Search Keyword, Reference Code, Name, or Lot ID</label>
            <input type="search" id="searchInputQ" name="q" class="mx-input"
                   value="${escapeHtml(query)}"
                   placeholder="e.g. ORD-2026-10001, Maize, Kano, Amina Bello, TIC-2026-0001..."
                   autocomplete="off">
          </div>
          <div>
            <label class="mx-label" for="searchCategorySelect">Record Category</label>
            <select id="searchCategorySelect" name="category" class="mx-select">
              <option value="ALL" ${appliedFilters.category === 'ALL' ? 'selected' : ''}>All Authorized Categories</option>
              ${allCategoryOptions}
            </select>
          </div>
          <div>
            <label class="mx-label" for="searchStatusSelect">Status Filter</label>
            <select id="searchStatusSelect" name="status" class="mx-select">
              <option value="">All Statuses</option>
              ${facets.statuses
                .map(
                  st =>
                    `<option value="${escapeHtml(st.status)}" ${appliedFilters.status === st.status ? 'selected' : ''}>${escapeHtml(st.status)} (${st.count})</option>`
                )
                .join('')}
            </select>
          </div>
          <div>
            <label class="mx-label" for="searchSortSelect">Sort Order</label>
            <select id="searchSortSelect" name="sortBy" class="mx-select">
              <option value="RELEVANCE" ${appliedFilters.sortBy === 'RELEVANCE' ? 'selected' : ''}>Relevance Score</option>
              <option value="NEWEST" ${appliedFilters.sortBy === 'NEWEST' ? 'selected' : ''}>Newest First</option>
              <option value="OLDEST" ${appliedFilters.sortBy === 'OLDEST' ? 'selected' : ''}>Oldest First</option>
              <option value="TITLE_ASC" ${appliedFilters.sortBy === 'TITLE_ASC' ? 'selected' : ''}>Title (A–Z)</option>
              <option value="TITLE_DESC" ${appliedFilters.sortBy === 'TITLE_DESC' ? 'selected' : ''}>Title (Z–A)</option>
            </select>
          </div>
          <div style="display:flex; gap:8px;">
            <button type="submit" class="mx-btn mx-btn-primary" style="height:40px; padding:0 18px;">
              ${getIcon('search')}
              <span>Search</span>
            </button>
            <a href="/search" class="mx-btn mx-btn-ghost" style="height:40px; display:inline-flex; align-items:center; padding:0 12px;">
              Reset
            </a>
          </div>
        </div>

        <!-- Secondary Filters Row: Organization, Project, Date Range -->
        <div style="display:grid; grid-template-columns: repeat(4, 1fr); gap:12px; margin-top:12px; padding-top:12px; border-top:1px solid var(--mx-border-subtle);">
          <div>
            <label class="mx-label" for="searchOrgSelect" style="font-size:0.74rem;">Organization Scope</label>
            <select id="searchOrgSelect" name="organizationId" class="mx-select" style="font-size:0.82rem; padding:6px 10px;">
              <option value="">All Authorized Organizations</option>
              ${facets.organizations
                .map(
                  o =>
                    `<option value="${escapeHtml(o.organizationId)}" ${appliedFilters.organizationId === o.organizationId ? 'selected' : ''}>${escapeHtml(o.name)} (${o.count})</option>`
                )
                .join('')}
            </select>
          </div>
          <div>
            <label class="mx-label" for="searchProjSelect" style="font-size:0.74rem;">Project Scope</label>
            <select id="searchProjSelect" name="projectId" class="mx-select" style="font-size:0.82rem; padding:6px 10px;">
              <option value="">All Authorized Projects</option>
              ${facets.projects
                .map(
                  p =>
                    `<option value="${escapeHtml(p.projectId)}" ${appliedFilters.projectId === p.projectId ? 'selected' : ''}>${escapeHtml(p.name)} (${p.count})</option>`
                )
                .join('')}
            </select>
          </div>
          <div>
            <label class="mx-label" for="searchStartDate" style="font-size:0.74rem;">From Date</label>
            <input type="date" id="searchStartDate" name="startDate" class="mx-input" style="font-size:0.82rem; padding:6px 10px;"
                   value="${escapeHtml(appliedFilters.startDate || '')}">
          </div>
          <div>
            <label class="mx-label" for="searchEndDate" style="font-size:0.74rem;">To Date</label>
            <input type="date" id="searchEndDate" name="endDate" class="mx-input" style="font-size:0.82rem; padding:6px 10px;"
                   value="${escapeHtml(appliedFilters.endDate || '')}">
          </div>
        </div>
      </form>
    </div>

    <!-- Category Facet Pills -->
    ${categoryFacetPills}

    <!-- Main Discovery Grid -->
    <div style="display:grid; grid-template-columns: 1fr 340px; gap:20px; align-items:start;">
      <!-- Left: Search Results -->
      <div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
          <div style="font-size:0.86rem; color:var(--mx-text-secondary);">
            Found <strong class="mx-mono" style="color:var(--mx-text-primary);">${pagination.totalResults}</strong> authorized record${pagination.totalResults === 1 ? '' : 's'}
            ${query ? ` matching "<strong>${escapeHtml(query)}</strong>"` : ''}
            <span class="mx-mono" style="font-size:0.75rem; color:var(--mx-text-muted); margin-left:6px;">(${executionTimeMs} ms)</span>
          </div>
          <div style="font-size:0.78rem; color:var(--mx-text-muted);">
            Showing ${results.length > 0 ? (pagination.page - 1) * pagination.pageSize + 1 : 0}–${(pagination.page - 1) * pagination.pageSize + results.length}
          </div>
        </div>

        ${resultCardsHtml}
        ${paginationHtml}
      </div>

      <!-- Right Sidebar: Recent Searches, Recently Viewed & Quick Navigation -->
      <aside style="display:flex; flex-direction:column; gap:16px;">
        <!-- Recent Searches Card -->
        <div class="mx-card" style="padding:18px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
            <h3 style="font-size:0.92rem; font-weight:600; margin:0; display:flex; align-items:center; gap:8px;">
              ${getIcon('clock')}
              <span>Recent Searches</span>
            </h3>
            ${
              recentSearches.length > 0 || recentVisits.length > 0
                ? `<button type="button" onclick="window.clearSearchHistory && window.clearSearchHistory()" class="mx-btn mx-btn-ghost" style="font-size:0.72rem; padding:3px 8px;">Clear</button>`
                : ''
            }
          </div>
          ${
            recentSearches.length === 0
              ? `<p style="font-size:0.8rem; color:var(--mx-text-muted); margin:0;">Your recent search queries will appear here for fast recall.</p>`
              : `<div style="display:flex; flex-direction:column; gap:6px;">
                  ${recentSearches
                    .slice(0, 6)
                    .map(
                      rs => `
                      <a href="/search?q=${encodeURIComponent(rs.query)}${rs.category && rs.category !== 'ALL' ? `&category=${encodeURIComponent(rs.category)}` : ''}"
                         style="display:flex; justify-content:space-between; align-items:center; padding:6px 10px; border-radius:6px; background:var(--mx-bg-elevated); text-decoration:none; color:var(--mx-text-primary); font-size:0.82rem;">
                        <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(rs.query)}</span>
                        <span class="mx-mono" style="font-size:0.72rem; color:var(--mx-text-muted);">${rs.resultCount}</span>
                      </a>
                    `
                    )
                    .join('')}
                </div>`
          }
        </div>

        <!-- Recently Viewed Records Card -->
        <div class="mx-card" style="padding:18px;">
          <h3 style="font-size:0.92rem; font-weight:600; margin:0 0 12px 0; display:flex; align-items:center; gap:8px;">
            ${getIcon('layers')}
            <span>Recently Viewed Records</span>
          </h3>
          ${
            recentVisits.length === 0
              ? `<p style="font-size:0.8rem; color:var(--mx-text-muted); margin:0;">Records you open from search will appear here for one-click access.</p>`
              : `<div style="display:flex; flex-direction:column; gap:8px;">
                  ${recentVisits
                    .slice(0, 6)
                    .map(
                      rv => `
                      <a href="${escapeHtml(rv.destinationUrl)}"
                         style="display:block; padding:8px 10px; border-radius:6px; background:var(--mx-bg-elevated); text-decoration:none; border:1px solid var(--mx-border-subtle);">
                        <div style="font-size:0.7rem; color:var(--mx-gold); font-family:var(--mx-font-mono);">${escapeHtml(rv.referenceCode)} • ${escapeHtml(rv.categoryLabel)}</div>
                        <div style="font-size:0.82rem; font-weight:500; color:var(--mx-text-primary); margin-top:2px;">${escapeHtml(rv.title)}</div>
                      </a>
                    `
                    )
                    .join('')}
                </div>`
          }
        </div>

        <!-- Quick Navigation Directory -->
        <div class="mx-card" style="padding:18px;">
          <h3 style="font-size:0.92rem; font-weight:600; margin:0 0 12px 0; display:flex; align-items:center; gap:8px;">
            ${getIcon('compass')}
            <span>Quick Workspace Access</span>
          </h3>
          <div style="display:flex; flex-direction:column; gap:6px;">
            ${quickDestinations
              .slice(0, 10)
              .map(
                dest => `
                <a href="${escapeHtml(dest.url)}"
                   style="display:flex; align-items:center; gap:10px; padding:7px 10px; border-radius:6px; text-decoration:none; color:var(--mx-text-primary); background:var(--mx-bg-elevated); font-size:0.82rem;">
                  <span style="color:var(--mx-gold); display:inline-flex;">${getIcon(dest.icon)}</span>
                  <div style="overflow:hidden;">
                    <div style="font-weight:500;">${escapeHtml(dest.label)}</div>
                    <div style="font-size:0.7rem; color:var(--mx-text-muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(dest.groupTitle)}</div>
                  </div>
                </a>
              `
              )
              .join('')}
          </div>
        </div>
      </aside>
    </div>

    <script>
      window.recordSearchVisit = function(payload) {
        try {
          fetch('/api/v1/search/recent/visit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
            keepalive: true
          }).catch(function() {});
        } catch (e) {}
      };

      window.clearSearchHistory = async function() {
        try {
          const res = await fetch('/api/v1/search/recent', { method: 'DELETE' });
          if (res.ok) {
            window.location.reload();
          }
        } catch (e) {}
      };
    </script>
  `;

  return renderAppShell({
    title: 'Global Search & Discovery',
    subtitle: 'Search across authorized farmers, commodity lots, weighbridge tickets, orders, shipments, payments, financing, documents, and analytics.',
    activeNavId: 'search',
    breadcrumbs: ['Core Workspaces', 'Global Search & Discovery'],
    user,
    contentHtml
  });
}

export function renderNotFoundPage(params: {
  requestedPath: string;
  user?: {
    fullName: string;
    role: string;
    email?: string;
    organizationName?: string;
    unreadNotificationsCount?: number;
  };
}): string {
  const { requestedPath, user } = params;

  const innerHtml = `
    <div class="mx-card" style="max-width:640px; margin:40px auto; padding:40px 32px; text-align:center;">
      <div class="mx-mono" style="font-size:0.8rem; color:var(--mx-gold); letter-spacing:0.12em; text-transform:uppercase; margin-bottom:8px;">
        HTTP 404 • Route Not Found
      </div>
      <h2 style="font-size:1.5rem; font-weight:700; margin:0 0 12px 0;">Destination Unavailable</h2>
      <p style="color:var(--mx-text-secondary); font-size:0.92rem; margin:0 0 24px 0; line-height:1.5;">
        The requested route <code class="mx-mono" style="color:var(--mx-gold); background:var(--mx-bg-elevated); padding:2px 6px; border-radius:4px;">${escapeHtml(requestedPath)}</code> does not exist or may have been moved. Use Global Search below or select an authorized workspace.
      </p>

      <form action="/search" method="GET" style="display:flex; gap:8px; max-width:480px; margin:0 auto 24px auto;">
        <input type="search" name="q" class="mx-input" placeholder="Search farmers, lots, orders, tickets..." required>
        <button type="submit" class="mx-btn mx-btn-primary">Search</button>
      </form>

      <div style="display:flex; justify-content:center; gap:10px; flex-wrap:wrap;">
        <a href="/dashboard" class="mx-btn mx-btn-primary">Return to Dashboard</a>
        <a href="/search" class="mx-btn mx-btn-ghost">Open Global Search</a>
        <a href="/orders" class="mx-btn mx-btn-ghost">Orders &amp; Marketplace</a>
        <a href="/support" class="mx-btn mx-btn-ghost">Customer Care</a>
      </div>
    </div>
  `;

  if (user) {
    return renderAppShell({
      title: 'Page Not Found (404)',
      subtitle: 'Navigation recovery and global discovery.',
      activeNavId: 'dashboard',
      breadcrumbs: ['Navigation', '404 Not Found'],
      user,
      contentHtml: innerHtml
    });
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <title>404 Not Found — Madox MAIP</title>
  <style>
    body { margin:0; font-family: system-ui, -apple-system, sans-serif; background:#07130E; color:#F3F6F4; display:flex; align-items:center; justify-content:center; min-height:100vh; }
    .card { background:#0D1F18; border:1px solid rgba(212,168,83,0.25); border-radius:12px; padding:40px 32px; max-width:520px; text-align:center; }
    .btn { display:inline-block; padding:10px 18px; border-radius:8px; background:#D4A853; color:#07130E; font-weight:600; text-decoration:none; margin:6px; }
    code { color:#D4A853; background:rgba(255,255,255,0.06); padding:2px 6px; border-radius:4px; }
  </style>
</head>
<body>
  <div class="card">
    <div style="color:#D4A853; font-size:0.8rem; letter-spacing:0.1em; text-transform:uppercase; margin-bottom:8px;">HTTP 404 • Route Not Found</div>
    <h1 style="margin:0 0 12px 0; font-size:1.5rem;">Page Not Found</h1>
    <p style="color:#A3B8B0; font-size:0.92rem; margin:0 0 24px 0;">The requested path <code>${escapeHtml(requestedPath)}</code> could not be found on the Madox Agricultural Transaction &amp; Intelligence Platform.</p>
    <a href="/login" class="btn">Sign In to MAIP</a>
    <a href="/dashboard" class="btn" style="background:transparent; color:#F3F6F4; border:1px solid rgba(255,255,255,0.2);">Dashboard</a>
  </div>
</body>
</html>`;
}
