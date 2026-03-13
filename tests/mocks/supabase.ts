/**
 * Supabase Test Helpers & Mock Factory
 */

// =============================================================================
// Mock Data
// =============================================================================

export const mockUser = {
  id: "test-user-id",
  email: "test@nnh.ae",
  user_metadata: { full_name: "Test User" },
};

export const mockSession = {
  access_token: "mock-access-token",
  refresh_token: "mock-refresh-token",
  user: mockUser,
};

export const mockBusinessProfile = {
  id: "profile-1",
  name: "Test Business",
  user_id: "test-user-id",
  created_at: new Date().toISOString(),
};

export const mockLocation = {
  id: "loc-1",
  profile_id: "profile-1",
  name: "Test Location",
  address: "123 Test St, Dubai",
};

export const mockReview = {
  id: "review-1",
  location_id: "loc-1",
  rating: 5,
  comment: "Great service!",
  reviewer_name: "Happy Customer",
  created_at: new Date().toISOString(),
};

// =============================================================================
// Mock Factory Functions
// =============================================================================

export const createMockQueryBuilder = (mockData: unknown = null) => ({
  select: jest.fn().mockReturnThis(),
  insert: jest.fn().mockReturnThis(),
  update: jest.fn().mockReturnThis(),
  delete: jest.fn().mockReturnThis(),
  upsert: jest.fn().mockReturnThis(),
  eq: jest.fn().mockReturnThis(),
  neq: jest.fn().mockReturnThis(),
  gt: jest.fn().mockReturnThis(),
  gte: jest.fn().mockReturnThis(),
  lt: jest.fn().mockReturnThis(),
  lte: jest.fn().mockReturnThis(),
  like: jest.fn().mockReturnThis(),
  ilike: jest.fn().mockReturnThis(),
  is: jest.fn().mockReturnThis(),
  in: jest.fn().mockReturnThis(),
  contains: jest.fn().mockReturnThis(),
  order: jest.fn().mockReturnThis(),
  limit: jest.fn().mockReturnThis(),
  range: jest.fn().mockReturnThis(),
  single: jest.fn().mockResolvedValue({ data: mockData, error: null }),
  maybeSingle: jest.fn().mockResolvedValue({ data: mockData, error: null }),
  // Intentional thenable so mock can be awaited
  then: jest.fn((resolve) =>
    resolve({ data: Array.isArray(mockData) ? mockData : [], error: null }),
  ),
});

export const createMockSupabaseClient = (options?: {
  user?: typeof mockUser | null;
  session?: typeof mockSession | null;
  queryData?: unknown;
}) => {
  const {
    user = mockUser,
    session = mockSession,
    queryData = null,
  } = options || {};

  return {
    auth: {
      getUser: jest.fn().mockResolvedValue({
        data: { user },
        error: null,
      }),
      getSession: jest.fn().mockResolvedValue({
        data: { session },
        error: null,
      }),
      signInWithOAuth: jest.fn().mockResolvedValue({ data: {}, error: null }),
      signOut: jest.fn().mockResolvedValue({ error: null }),
      onAuthStateChange: jest.fn(() => ({
        data: { subscription: { unsubscribe: jest.fn() } },
      })),
    },
    from: jest.fn(() => createMockQueryBuilder(queryData)),
    rpc: jest.fn().mockResolvedValue({ data: null, error: null }),
    storage: {
      from: jest.fn(() => ({
        upload: jest.fn().mockResolvedValue({
          data: { path: "test-path" },
          error: null,
        }),
        download: jest.fn().mockResolvedValue({
          data: new Blob(),
          error: null,
        }),
        getPublicUrl: jest.fn(() => ({
          data: { publicUrl: "https://example.com/file" },
        })),
      })),
    },
  };
};

// =============================================================================
// Test Helper Functions
// =============================================================================

/**
 * Setup authenticated mock
 */
export const setupAuthenticatedMock = () => {
  return createMockSupabaseClient({ user: mockUser, session: mockSession });
};

/**
 * Setup unauthenticated mock
 */
export const setupUnauthenticatedMock = () => {
  return createMockSupabaseClient({ user: null, session: null });
};

/**
 * Setup mock with specific query data
 */
export const setupMockWithData = <T>(data: T) => {
  return createMockSupabaseClient({ queryData: data });
};
