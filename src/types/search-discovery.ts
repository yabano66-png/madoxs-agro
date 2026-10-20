/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 36 — Search, Discovery & Global Navigation Types
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

export type SearchRecordCategory =
  | 'FARMERS_PARTICIPANTS'
  | 'ORGANIZATIONS_PROJECTS'
  | 'FARMS_LAND'
  | 'PRODUCTION_FIELD_OPS'
  | 'HARVESTS_COMMODITY_LOTS'
  | 'VENDORS_SUPPLIERS'
  | 'BUYERS_CUSTOMERS'
  | 'MARKETPLACE_LISTINGS'
  | 'PROCUREMENT_RECORDS'
  | 'WAREHOUSES_INVENTORY'
  | 'QUALITY_INSPECTIONS'
  | 'ORDERS_DELIVERIES'
  | 'PAYMENTS_SETTLEMENTS'
  | 'FINANCING_GRANTS'
  | 'CUSTOMER_CARE_TICKETS'
  | 'DOCUMENTS_COMPLIANCE'
  | 'APPROVAL_REQUESTS'
  | 'REPORTS_INTELLIGENCE'
  | 'NAVIGATION_DESTINATIONS';

export type SearchSortOption = 'RELEVANCE' | 'NEWEST' | 'OLDEST' | 'TITLE_ASC' | 'TITLE_DESC';

export interface GlobalSearchQuery {
  q?: string;
  category?: SearchRecordCategory | 'ALL';
  categories?: SearchRecordCategory[];
  entityType?: string;
  status?: string;
  organizationId?: string;
  projectId?: string;
  startDate?: string;
  endDate?: string;
  sortBy?: SearchSortOption;
  page?: number;
  pageSize?: number;
}

export interface SearchResultItem {
  id: string;
  recordId: string;
  entityType: string;
  category: SearchRecordCategory;
  categoryLabel: string;
  title: string;
  referenceCode: string;
  summary: string;
  status: string;
  organizationId?: string;
  organizationName?: string;
  projectId?: string;
  projectName?: string;
  location?: string;
  timestamp: string;
  destinationUrl: string;
  relevanceScore: number;
  matchedFields: string[];
  metadata?: Record<string, string | number>;
}

export interface SearchCategoryFacet {
  category: SearchRecordCategory;
  label: string;
  icon: string;
  count: number;
}

export interface SearchStatusFacet {
  status: string;
  count: number;
}

export interface GlobalSearchResponse {
  query: string;
  normalizedQuery: string;
  appliedFilters: {
    category: SearchRecordCategory | 'ALL';
    entityType?: string;
    status?: string;
    organizationId?: string;
    projectId?: string;
    startDate?: string;
    endDate?: string;
    sortBy: SearchSortOption;
  };
  results: SearchResultItem[];
  groupedResults: Record<string, SearchResultItem[]>;
  facets: {
    categories: SearchCategoryFacet[];
    statuses: SearchStatusFacet[];
    organizations: Array<{ organizationId: string; name: string; count: number }>;
    projects: Array<{ projectId: string; name: string; count: number }>;
  };
  pagination: {
    page: number;
    pageSize: number;
    totalResults: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
  executionTimeMs: number;
}

export interface SearchSuggestionItem {
  id: string;
  type: 'RECORD' | 'CATEGORY' | 'NAVIGATION' | 'RECENT_SEARCH';
  title: string;
  subtitle: string;
  category: SearchRecordCategory;
  categoryLabel: string;
  referenceCode?: string;
  status?: string;
  destinationUrl: string;
  relevanceScore: number;
}

export interface SearchSuggestionsResponse {
  query: string;
  suggestions: SearchSuggestionItem[];
  categories: SearchCategoryFacet[];
  recentSearches: RecentSearchEntry[];
  quickDestinations: NavigationDestinationItem[];
}

export interface RecentSearchEntry {
  searchId: string;
  partyId: string;
  query: string;
  category?: SearchRecordCategory | 'ALL';
  resultCount: number;
  searchedAt: string;
}

export interface RecentRecordVisit {
  visitId: string;
  partyId: string;
  recordId: string;
  entityType: string;
  category: SearchRecordCategory;
  categoryLabel: string;
  title: string;
  referenceCode: string;
  destinationUrl: string;
  visitedAt: string;
}

export interface NavigationDestinationItem {
  id: string;
  label: string;
  groupTitle: string;
  description: string;
  url: string;
  icon: string;
  keywords: string[];
  badge?: string;
}
