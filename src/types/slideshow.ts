/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module: Authentication & Public Showcase Slideshow Types
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

export type SlideCategory = 'farmer' | 'farm' | 'seed' | 'fertilizer' | 'plants' | 'other';

export interface AuthSlideImage {
  id: string;
  category: SlideCategory;
  title: string;
  subtitle: string;
  imageUrl: string;
  order: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
