// search-start.js - Initialize a background search
// This is a simple passthrough that could be used to validate inputs
// before the background function runs

export const handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const body = JSON.parse(event.body);
    const { jobId, location } = body;

    if (!jobId || !location) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Missing required fields' })
      };
    }

    // The actual search is handled by search-resources-background
    // This endpoint just validates the request
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'started', jobId })
    };

  } catch (error) {
    console.error('Search start error:', error);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Failed to start search' })
    };
  }
};
