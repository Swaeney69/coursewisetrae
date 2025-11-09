import { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';

export default function AdminDebug() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [diagnostics, setDiagnostics] = useState<any>({});
  const [envVars, setEnvVars] = useState<any>({});
  const [testUser, setTestUser] = useState<any>(null);
  const [serverEnv, setServerEnv] = useState<any>(null);

  useEffect(() => {
    async function runDiagnostics() {
      try {
        setLoading(true);
        const results: any = {};
        
        // Check if Supabase URL and key are available
        const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
        const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
        
        setEnvVars({
          NEXT_PUBLIC_SUPABASE_URL: supabaseUrl ? '✓ Set' : '❌ Missing',
          NEXT_PUBLIC_SUPABASE_ANON_KEY: supabaseAnonKey ? '✓ Set' : '❌ Missing',
          SUPABASE_SERVICE_KEY: '(Cannot check from client)'
        });
        
        if (!supabaseUrl || !supabaseAnonKey) {
          throw new Error('Missing Supabase environment variables');
        }
        
        // Create Supabase client
        const supabase = createClient(supabaseUrl, supabaseAnonKey);
        results.clientCreated = '✓ Success';
        
        // Test anonymous connection
        const { data: versionData, error: versionError } = await supabase.from('_version').select('*').limit(1);
        results.connectionTest = versionError ? `❌ Failed: ${versionError.message}` : '✓ Success';
        
        // Check server env and connectivity
        try {
          const envResp = await fetch('/api/admin/env-check')
          const envData = await envResp.json()
          setServerEnv(envData)
        } catch (err: any) {
          results.serverEnv = `❌ Failed: ${err.message}`
        }

        // Check role endpoint
        try {
          const roleResponse = await fetch('/api/admin/check-role', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: 'test-user-id' })
          });
          
          const roleData = await roleResponse.json();
          results.roleEndpoint = roleResponse.ok 
            ? `✓ Endpoint working (${roleData.message || 'No message'})`
            : `❌ Error: ${roleData.error || 'Unknown error'}`;
        } catch (err: any) {
          results.roleEndpoint = `❌ Failed: ${err.message}`;
        }
        
        // Create test user
        try {
          const userResponse = await fetch('/api/admin/create-test-user', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
          });
          
          const userData = await userResponse.json();
          if (userResponse.ok) {
            setTestUser(userData);
            results.testUser = '✓ Created/Updated';
          } else {
            results.testUser = `❌ Failed: ${userData.error}`;
          }
        } catch (err: any) {
          results.testUser = `❌ Failed: ${err.message}`;
        }
        
        setDiagnostics(results);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    
    runDiagnostics();
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">Admin Login Diagnostics</h1>
        
        {loading ? (
          <div className="bg-white p-6 rounded-lg shadow mb-6">
            <p className="text-gray-600">Running diagnostics...</p>
          </div>
        ) : error ? (
          <div className="bg-red-50 p-6 rounded-lg shadow mb-6 border border-red-200">
            <h2 className="text-xl font-semibold text-red-700 mb-2">Error</h2>
            <p className="text-red-600">{error}</p>
          </div>
        ) : (
          <>
            <div className="bg-white p-6 rounded-lg shadow mb-6">
              <h2 className="text-xl font-semibold mb-4">Environment Variables</h2>
              <div className="space-y-2">
                {Object.entries(envVars).map(([key, value]) => (
                  <div key={key} className="flex justify-between border-b pb-2">
                    <span className="font-medium">{key}</span>
                    <span className={value.includes('❌') ? 'text-red-600' : 'text-green-600'}>{value}</span>
                  </div>
                ))}
              </div>
            </div>
            {serverEnv && (
              <div className="bg-white p-6 rounded-lg shadow mb-6">
                <h2 className="text-xl font-semibold mb-4">Server Environment & Connectivity</h2>
                <div className="space-y-2">
                  <div className="flex justify-between border-b pb-2">
                    <span className="font-medium">NEXT_PUBLIC_SUPABASE_URL</span>
                    <span className={serverEnv.statuses.NEXT_PUBLIC_SUPABASE_URL === 'present' ? 'text-green-600' : 'text-red-600'}>
                      {serverEnv.statuses.NEXT_PUBLIC_SUPABASE_URL}
                    </span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="font-medium">NEXT_PUBLIC_SUPABASE_ANON_KEY</span>
                    <span className={serverEnv.statuses.NEXT_PUBLIC_SUPABASE_ANON_KEY === 'present' ? 'text-green-600' : 'text-red-600'}>
                      {serverEnv.statuses.NEXT_PUBLIC_SUPABASE_ANON_KEY}
                    </span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="font-medium">SUPABASE_SERVICE_KEY</span>
                    <span className={serverEnv.statuses.SUPABASE_SERVICE_KEY === 'present' ? 'text-green-600' : 'text-red-600'}>
                      {serverEnv.statuses.SUPABASE_SERVICE_KEY}
                    </span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="font-medium">Anon Client Test</span>
                    <span className={serverEnv.results.client_anon?.includes('ok') ? 'text-green-600' : 'text-red-600'}>
                      {serverEnv.results.client_anon}
                    </span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="font-medium">Server Users Table Test</span>
                    <span className={serverEnv.results.server_table_users?.includes('ok') ? 'text-green-600' : 'text-red-600'}>
                      {serverEnv.results.server_table_users}
                    </span>
                  </div>
                </div>
              </div>
            )}
            
            <div className="bg-white p-6 rounded-lg shadow mb-6">
              <h2 className="text-xl font-semibold mb-4">Connection Tests</h2>
              <div className="space-y-2">
                {Object.entries(diagnostics).map(([key, value]) => (
                  <div key={key} className="flex justify-between border-b pb-2">
                    <span className="font-medium">{key}</span>
                    <span className={value.includes('❌') ? 'text-red-600' : 'text-green-600'}>{value}</span>
                  </div>
                ))}
              </div>
            </div>
            
            {testUser && (
              <div className="bg-white p-6 rounded-lg shadow mb-6">
                <h2 className="text-xl font-semibold mb-4">Test Admin User</h2>
                <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
                  <p className="text-blue-700 mb-2">{testUser.message}</p>
                  <p className="text-blue-800 font-medium">Email: {testUser.credentials?.email}</p>
                  <p className="text-blue-800 font-medium">Password: {testUser.credentials?.password}</p>
                </div>
                <div className="mt-4">
                  <a 
                    href="/admin/login" 
                    className="inline-block px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                  >
                    Go to Login Page
                  </a>
                </div>
              </div>
            )}
          </>
        )}
        
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">Troubleshooting Steps</h2>
          <ol className="list-decimal pl-5 space-y-2">
            <li>Ensure all environment variables are set in <code>.env.local</code></li>
            <li>Check that the Supabase service is running and accessible</li>
            <li>Verify that the <code>users</code> table exists with a <code>role</code> column</li>
            <li>Try using the test admin user credentials shown above</li>
            <li>Check browser console for any JavaScript errors</li>
            <li>Restart the Next.js development server</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
