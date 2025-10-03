const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const LOVABLE_API_BASE = 'https://lovable-api.com';
const FIRESTORE_BASE = 'https://firestore.googleapis.com/v1';
const GCP_PROJECT = 'lovable-prod-4e48e';
const TARGET_PROJECT_ID = 'b1391ebb-f49b-4fc1-9712-1cc0097ac30f'; // Current Project ID
const FIXED_MESSAGE_ID = 'umsg_01k6ehd98he489n2v6vsvmbkjc';
const FIXED_AI_MESSAGE_ID = 'aimsg_01k6ehd99ae489n2vdw8gv4r8v';

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const requestBody = await req.json();
    console.log('Received request body:', JSON.stringify(requestBody));
    
    const { endpoint, method = 'GET', body, queryParams } = requestBody;
    const authHeader = req.headers.get('authorization');

    if (!authHeader) {
      console.error('Missing authorization header');
      throw new Error('Authorization header is required');
    }

    console.log(`Proxying request to: ${endpoint}`, { method, hasBody: !!body });

    let url = '';
    let fetchOptions: RequestInit = {
      method,
      headers: {
        'Authorization': authHeader,
        'Content-Type': 'application/json',
      },
    };

    // Build URL based on endpoint type
    if (endpoint === 'workspaces') {
      url = `${LOVABLE_API_BASE}/user/workspaces`;
    } else if (endpoint === 'workspace-projects') {
      url = `${LOVABLE_API_BASE}/workspaces/${body.workspaceId}/projects`;
    } else if (endpoint === 'remix') {
      url = `${LOVABLE_API_BASE}/projects/${body.projectId}/remix`;
      fetchOptions.method = 'POST';
      fetchOptions.body = JSON.stringify({
        workspace_id: body.workspaceId,
        include_history: body.include_history || false,
        include_custom_knowledge: body.include_custom_knowledge || false,
      });
    } else if (endpoint === 'chat') {
      const projectId = body.projectId || TARGET_PROJECT_ID;
      url = `${LOVABLE_API_BASE}/projects/${projectId}/chat`;
      fetchOptions.method = 'POST';
      fetchOptions.body = JSON.stringify({
        ...body.message,
        id: FIXED_MESSAGE_ID,
        ai_message_id: FIXED_AI_MESSAGE_ID
      });
    } else if (endpoint === 'connect-supabase') {
      const projectId = body.body?.projectId || TARGET_PROJECT_ID;
      url = `${LOVABLE_API_BASE}/projects/${projectId}/chat`;
      fetchOptions.method = 'POST';
      fetchOptions.body = JSON.stringify({
        id: FIXED_MESSAGE_ID,
        message: body.body?.message || 'Please connect my supabase project `Sproduct`',
        ai_message_id: FIXED_AI_MESSAGE_ID,
        integrate_supabase_org_id: body.body?.orgId || 'jakvqejdgoazojfvhhqx',
        integrate_supabase_project_id: body.body?.projectId || 'jevzzasfjwrcekqghnic',
        mode: 'instant',
        contains_error: false,
        client_logs: [],
        network_requests: [],
        runtime_errors: [],
        session_replay: '[]',
        view: 'cloud',
        view_description: 'The user is currently viewing the cloud view for their project.'
      });
    } else if (endpoint === 'disconnect-supabase') {
      const projectId = body.body?.projectId || TARGET_PROJECT_ID;
      url = `${LOVABLE_API_BASE}/projects/${projectId}/supabase/disconnect`;
      fetchOptions.method = 'POST';
    } else if (endpoint === 'github-transfer') {
      const projectId = body.body?.projectId || TARGET_PROJECT_ID;
      url = `${LOVABLE_API_BASE}/projects/${projectId}/github/transfer`;
      fetchOptions.method = 'POST';
      fetchOptions.body = JSON.stringify(body.transferData || {
        new_owner: {
          id: 208397858,
          name: 'sadcat21',
          type: 'User'
        }
      });
    } else if (endpoint === 'rename-project') {
      const projectId = body.body?.projectId || TARGET_PROJECT_ID;
      url = `${LOVABLE_API_BASE}/projects/${projectId}`;
      fetchOptions.method = 'PUT';
      fetchOptions.body = JSON.stringify({
        name: body.body?.newName
      });
    } else if (endpoint === 'ai-response' || endpoint === 'cost-credits') {
      // Note: Direct Firestore access requires special permissions
      // Return null to indicate data is not available
      console.log(`${endpoint} endpoint requested but not accessible - returning null`);
      return new Response(JSON.stringify(null), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      });
    } else {
      throw new Error(`Unknown endpoint: ${endpoint}`);
    }

    console.log(`Fetching: ${url}`);
    const response = await fetch(url, fetchOptions);

    console.log(`Response status: ${response.status}`);

    // Check if response has content
    const contentType = response.headers.get('content-type');
    let data;
    
    if (!response.ok) {
      // Handle error responses
      if (contentType && contentType.includes('application/json')) {
        const text = await response.text();
        const errorData = text ? JSON.parse(text) : {};
        
        console.error(`API error: ${response.status}`, errorData);
        
        // Return user-friendly error
        return new Response(JSON.stringify({ 
          error: errorData.message || `Request failed with status ${response.status}`,
          details: errorData.details || '',
          type: errorData.type || 'error',
          status: response.status
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200, // Return 200 so client can parse the error
        });
      }
      
      const errorText = await response.text();
      console.error(`API error: ${response.status} - ${errorText}`);
      
      return new Response(JSON.stringify({ 
        error: `Request failed with status ${response.status}`,
        details: errorText,
        status: response.status
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      });
    }
    
    // Handle successful responses
    if (contentType && contentType.includes('application/json')) {
      const text = await response.text();
      // Only parse if there's actual content
      data = text ? JSON.parse(text) : { success: true };
    } else {
      // Non-JSON response or empty response
      data = { success: true, status: response.status };
    }
    
    console.log('API response received successfully');

    return new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error) {
    console.error('Proxy error:', error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : 'Unknown error occurred' 
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    );
  }
});
