import { render, RenderOptions } from '@testing-library/react'
import { ReactElement } from 'react'

/**
 * Test Utilities for NNH AI Studio
 */

// Add providers wrapper for testing
export function renderWithProviders(
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>
) {
  return render(ui, { ...options })
}

// Mock user session
export const mockUserSession = {
  user: {
    id: 'test-user-uuid',
    email: 'test@nnh.ae',
    email_confirmed_at: new Date().toISOString(),
  },
  access_token: 'mock-access-token',
  expires_at: Date.now() + 3600000,
}

// Wait for async operations
export const waitForAsync = () => 
  new Promise(resolve => setTimeout(resolve, 0))

// Mock business profile data
export const mockBusinessProfile = {
  id: 'business-123',
  user_id: 'test-user-uuid',
  business_name: 'Test Restaurant',
  location: 'Dubai, UAE',
  industry: 'Restaurant',
  google_location_id: 'loc-456',
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
}

// Mock review data
export const mockReview = {
  id: 'review-1',
  business_id: 'business-123',
  google_review_id: 'g-review-1',
  reviewer_name: 'John Doe',
  rating: 5,
  text: 'Excellent service!',
  review_date: new Date().toISOString(),
  reply_text: null,
  created_at: new Date().toISOString(),
}

// Mock location data
export const mockLocation = {
  id: 'loc-456',
  business_id: 'business-123',
  name: 'Test Location',
  address: '123 Test St, Dubai, UAE',
  phone: '+971501234567',
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
}
