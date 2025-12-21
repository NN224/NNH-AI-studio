import { createClient } from '@/lib/supabase/server';

export default async function TestDbPage() {
  const supabase = await createClient();

  // Test query - try to select from profiles table
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .limit(5);

  return (
    <div className="min-h-screen bg-gray-950 text-white p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">
          🔌 Database Connection Test
        </h1>

        {error ? (
          <div className="bg-red-950 border border-red-500 rounded-lg p-6">
            <h2 className="text-red-400 text-xl font-semibold mb-2">
              ❌ Connection Error
            </h2>
            <p className="text-red-300">{error.message}</p>
            <pre className="mt-4 p-4 bg-red-900/50 rounded text-sm overflow-auto">
              {JSON.stringify(error, null, 2)}
            </pre>
          </div>
        ) : (
          <div className="bg-green-950 border border-green-500 rounded-lg p-6">
            <h2 className="text-green-400 text-xl font-semibold mb-2">
              ✅ Connected to Supabase!
            </h2>
            <p className="text-green-300 mb-4">
              Successfully connected to the database.
            </p>
            
            <div className="mt-4">
              <h3 className="text-lg font-medium mb-2">Query Result:</h3>
              <pre className="p-4 bg-gray-900 rounded text-sm overflow-auto">
                {data && data.length > 0 
                  ? JSON.stringify(data, null, 2)
                  : 'No data in profiles table yet (table is empty)'}
              </pre>
            </div>
          </div>
        )}

        <div className="mt-8 p-4 bg-gray-900 rounded-lg">
          <h3 className="text-lg font-medium mb-2">📋 Environment Check:</h3>
          <ul className="space-y-2 text-sm">
            <li className="flex items-center gap-2">
              <span className={process.env.NEXT_PUBLIC_SUPABASE_URL ? 'text-green-400' : 'text-red-400'}>
                {process.env.NEXT_PUBLIC_SUPABASE_URL ? '✅' : '❌'}
              </span>
              NEXT_PUBLIC_SUPABASE_URL
            </li>
            <li className="flex items-center gap-2">
              <span className={process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? 'text-green-400' : 'text-red-400'}>
                {process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? '✅' : '❌'}
              </span>
              NEXT_PUBLIC_SUPABASE_ANON_KEY
            </li>
          </ul>
        </div>

        <div className="mt-6 text-gray-400 text-sm">
          <p>Visit <code className="bg-gray-800 px-2 py-1 rounded">/test-db</code> to run this test.</p>
        </div>
      </div>
    </div>
  );
}

