import { createClient } from '@/lib/supabase/server';

export default async function TestDbPage() {
  const supabase = await createClient();

  // Check authentication
  const { data: { user } } = await supabase.auth.getUser();

  // Test queries - get data from multiple tables
  const [
    { data: profiles, error: profilesError },
    { data: accounts, error: accountsError },
    { data: locations, error: locationsError },
    { data: reviews, error: reviewsError },
    { data: questions, error: questionsError },
  ] = await Promise.all([
    supabase.from('profiles').select('*').limit(5),
    supabase.from('gmb_accounts').select('*').limit(5),
    supabase.from('gmb_locations').select('*').limit(5),
    supabase.from('gmb_reviews').select('*').limit(5),
    supabase.from('gmb_questions').select('*').limit(5),
  ]);

  const hasError =
    profilesError ||
    accountsError ||
    locationsError ||
    reviewsError ||
    questionsError;

  const error = profilesError || accountsError || locationsError || reviewsError || questionsError;

  return (
    <div className="min-h-screen bg-gray-950 text-white p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">
          🔌 Database Connection Test
        </h1>

        {/* Authentication Warning */}
        {!user && (
          <div className="bg-yellow-950 border border-yellow-500 rounded-lg p-6 mb-6">
            <h2 className="text-yellow-400 text-xl font-semibold mb-2">
              ⚠️ Authentication Required
            </h2>
            <p className="text-yellow-300 mb-2">
              RLS (Row Level Security) is enabled. You need to be authenticated to see data.
            </p>
            <p className="text-yellow-200 text-sm">
              <strong>Note:</strong> Data exists in the database, but RLS policies require authentication.
              <br />
              For testing, you can temporarily disable RLS or use Service Role Key.
            </p>
          </div>
        )}

        {/* User Info */}
        {user && (
          <div className="bg-blue-950 border border-blue-500 rounded-lg p-4 mb-6">
            <p className="text-blue-300 text-sm">
              ✅ Authenticated as: <strong>{user.email}</strong> (ID: {user.id})
            </p>
          </div>
        )}

        {hasError ? (
          <div className="bg-red-950 border border-red-500 rounded-lg p-6">
            <h2 className="text-red-400 text-xl font-semibold mb-2">
              ❌ Query Error
            </h2>
            <p className="text-red-300 mb-2">
              {error?.message || 'Unknown error occurred'}
            </p>
            {error?.message?.includes('permission') || error?.message?.includes('RLS') ? (
              <div className="mt-4 p-4 bg-red-900/50 rounded">
                <p className="text-red-200 text-sm mb-2">
                  <strong>RLS Error:</strong> This is likely a Row Level Security policy blocking access.
                </p>
                <p className="text-red-200 text-sm">
                  Make sure you're authenticated and the user ID matches the profile ID in the database.
                </p>
              </div>
            ) : null}
            <details className="mt-4">
              <summary className="text-red-400 cursor-pointer mb-2">
                Full Error Details
              </summary>
              <pre className="p-4 bg-red-900/50 rounded text-sm overflow-auto">
                {JSON.stringify(error, null, 2)}
              </pre>
            </details>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Connection Status */}
            <div className="bg-green-950 border border-green-500 rounded-lg p-6">
              <h2 className="text-green-400 text-xl font-semibold mb-2">
                ✅ Connected to Supabase!
              </h2>
              <p className="text-green-300">
                Successfully connected to the database and queried all tables.
              </p>
            </div>

            {/* Profiles */}
            <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
              <h3 className="text-lg font-semibold mb-3">
                👤 Profiles ({profiles?.length || 0})
              </h3>
              {profiles && profiles.length > 0 ? (
                <pre className="p-4 bg-gray-800 rounded text-sm overflow-auto max-h-48">
                  {JSON.stringify(profiles, null, 2)}
                </pre>
              ) : (
                <p className="text-gray-400 text-sm">
                  No profiles found. Create a profile first.
                </p>
              )}
            </div>

            {/* GMB Accounts */}
            <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
              <h3 className="text-lg font-semibold mb-3">
                🏢 GMB Accounts ({accounts?.length || 0})
              </h3>
              {accounts && accounts.length > 0 ? (
                <pre className="p-4 bg-gray-800 rounded text-sm overflow-auto max-h-48">
                  {JSON.stringify(accounts, null, 2)}
                </pre>
              ) : (
                <p className="text-gray-400 text-sm">
                  No GMB accounts found. Create an account first.
                </p>
              )}
            </div>

            {/* Locations */}
            <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
              <h3 className="text-lg font-semibold mb-3">
                📍 Locations ({locations?.length || 0})
              </h3>
              {locations && locations.length > 0 ? (
                <pre className="p-4 bg-gray-800 rounded text-sm overflow-auto max-h-48">
                  {JSON.stringify(locations, null, 2)}
                </pre>
              ) : (
                <p className="text-gray-400 text-sm">
                  No locations found. Create a location first.
                </p>
              )}
            </div>

            {/* Reviews */}
            <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
              <h3 className="text-lg font-semibold mb-3">
                ⭐ Reviews ({reviews?.length || 0})
              </h3>
              {reviews && reviews.length > 0 ? (
                <pre className="p-4 bg-gray-800 rounded text-sm overflow-auto max-h-48">
                  {JSON.stringify(reviews, null, 2)}
                </pre>
              ) : (
                <p className="text-gray-400 text-sm">
                  No reviews found. Create a review first.
                </p>
              )}
            </div>

            {/* Questions */}
            <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
              <h3 className="text-lg font-semibold mb-3">
                ❓ Questions ({questions?.length || 0})
              </h3>
              {questions && questions.length > 0 ? (
                <pre className="p-4 bg-gray-800 rounded text-sm overflow-auto max-h-48">
                  {JSON.stringify(questions, null, 2)}
                </pre>
              ) : (
                <p className="text-gray-400 text-sm">
                  No questions found. Create a question first.
                </p>
              )}
            </div>
          </div>
        )}

        {/* Environment Check */}
        <div className="mt-8 p-4 bg-gray-900 rounded-lg">
          <h3 className="text-lg font-medium mb-2">📋 Environment Check:</h3>
          <ul className="space-y-2 text-sm">
            <li className="flex items-center gap-2">
              <span
                className={
                  process.env.NEXT_PUBLIC_SUPABASE_URL
                    ? 'text-green-400'
                    : 'text-red-400'
                }
              >
                {process.env.NEXT_PUBLIC_SUPABASE_URL ? '✅' : '❌'}
              </span>
              NEXT_PUBLIC_SUPABASE_URL
            </li>
            <li className="flex items-center gap-2">
              <span
                className={
                  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
                    ? 'text-green-400'
                    : 'text-red-400'
                }
              >
                {process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? '✅' : '❌'}
              </span>
              NEXT_PUBLIC_SUPABASE_ANON_KEY
            </li>
          </ul>
        </div>

        {/* Instructions */}
        <div className="mt-6 p-4 bg-blue-950 border border-blue-500 rounded-lg">
          <h3 className="text-lg font-medium mb-2">📝 Instructions:</h3>
          <ol className="list-decimal list-inside space-y-2 text-sm text-gray-300">
            <li>
              Get your user ID: Run{' '}
              <code className="bg-gray-800 px-2 py-1 rounded">
                SELECT id, email FROM auth.users;
              </code>{' '}
              in Supabase SQL Editor
            </li>
            <li>
              Open{' '}
              <code className="bg-gray-800 px-2 py-1 rounded">
                scripts/insert-test-data.sql
              </code>{' '}
              and replace YOUR_USER_ID_HERE with your actual user ID
            </li>
            <li>Run the SQL script in Supabase SQL Editor</li>
            <li>Refresh this page to see the test data</li>
          </ol>
        </div>
      </div>
    </div>
  );
}

