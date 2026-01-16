// resource-detail.js - Get additional details about a specific resource

import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();

export const handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const { url, resourceName, resourceType, stageName, location } = JSON.parse(event.body);

    const systemPrompt = `You are a helpful assistant providing additional context about substance use treatment resources. Be concise and helpful. Focus on practical information someone would want to know before reaching out.`;

    const userPrompt = `Please provide a brief, helpful summary about this substance use support resource:

Name: ${resourceName}
Type: ${resourceType}
Location context: ${location}
Level of care: ${stageName}
${url ? `Website: ${url}` : ''}

Please provide:
1. What to expect when contacting them
2. What services they likely offer
3. Any practical tips for reaching out
4. What questions to ask

Keep it brief and actionable - about 150 words. Format with clear sections.`;

    const response = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1000,
      system: systemPrompt,
      tools: url ? [{ type: "web_search_20250305", name: "web_search" }] : undefined,
      messages: [{ role: "user", content: userPrompt }]
    });

    let textContent = "";
    for (const block of response.content) {
      if (block.type === "text") {
        textContent += block.text;
      }
    }

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ summary: textContent })
    };

  } catch (error) {
    console.error('Resource detail error:', error);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Could not fetch additional details' })
    };
  }
};
