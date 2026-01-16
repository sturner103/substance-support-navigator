// question-help.js - Help users understand assessment questions

import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();

export const handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const { question, questionText, userMessage } = JSON.parse(event.body);

    const systemPrompt = `You are a supportive assistant helping someone understand an assessment question about substance use. Be warm, non-judgmental, and helpful. Keep responses brief (2-3 sentences usually). Never diagnose or give medical advice. If someone seems in crisis, gently suggest crisis resources.

The assessment helps people find appropriate support resources - it's not a diagnostic tool. Help them understand what the question is asking and how to think about their answer honestly.`;

    const response = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 300,
      system: systemPrompt,
      messages: [
        { 
          role: "user", 
          content: `I'm on Question ${question}: "${questionText}"

My question: ${userMessage}` 
        }
      ]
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
    console.error('Question help error:', error);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reply: "I'm having trouble responding right now. The question is asking about your experience - just answer as honestly as feels comfortable." })
    };
  }
};
