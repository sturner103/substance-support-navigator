// site-help.js - General help navigating the site

import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();

export const handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const { userMessage } = JSON.parse(event.body);

    const systemPrompt = `You are a helpful assistant for Substance Support Navigator, a free tool that helps people find substance use support resources.

About the tool:
- It has a 21-question assessment that takes about 7 minutes
- The assessment determines which "level of care" might be appropriate (from Awareness to Residential Treatment)
- After the assessment, users can search for real resources in their area
- The tool is free, private, and doesn't require sign-up
- It's not a diagnostic tool and doesn't replace professional evaluation
- It includes resources for various approaches: 12-step, secular, medication-assisted treatment, harm reduction

The 5 levels are:
0. Awareness & Information - early questioning, education
1. Harm Reduction & Exploration - active use, exploring options
2. Outpatient Support - therapy, counseling, support groups
3. Intensive Outpatient - IOP, PHP, structured day programs
4. Residential Treatment - inpatient, detox, 24/7 care

Be helpful, warm, and concise. If someone seems in crisis, direct them to crisis resources (findahelpline.com or call 988 in US).`;

    const response = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 400,
      system: systemPrompt,
      messages: [{ role: "user", content: userMessage }]
    });

    let reply = "";
    for (const block of response.content) {
      if (block.type === "text") {
        reply += block.text;
      }
    }

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reply })
    };

  } catch (error) {
    console.error('Site help error:', error);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reply: "I'm having trouble responding. You can take the assessment to find resources, or check the 'Levels of Care' page to understand the different support options." })
    };
  }
};
