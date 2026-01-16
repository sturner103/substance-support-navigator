// search-resources-background.js
// Background function - can run up to 15 minutes
// The "-background" suffix tells Netlify this is a background function

import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();

const UPSTASH_URL = process.env.UPSTASH_REDIS_REST_URL;
const UPSTASH_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;

async function redisSet(key, value, exSeconds = 600) {
  const response = await fetch(`${UPSTASH_URL}/set/${key}?EX=${exSeconds}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${UPSTASH_TOKEN}` },
    body: JSON.stringify(value)
  });
  return response.json();
}

export const handler = async (event, context) => {
  console.log('Background function triggered');
  
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  const { jobId, stage, stageName, stageHelps, location, preference, seekingFor, substance, approach } = JSON.parse(event.body);
  console.log('Job ID:', jobId, 'Location:', location);

  try {
    // Update status to "searching" immediately
    console.log('Writing pending status to Redis...');
    await redisSet(jobId, {
      status: 'searching',
      createdAt: Date.now()
    });
    console.log('Redis write complete, starting search...');

    // Build preference text
    let preferenceText = "";
    if (preference === "local") {
      preferenceText = "Focus on IN-PERSON services only - treatment centers, therapists with physical offices, local support groups that meet face-to-face.";
    } else if (preference === "remote") {
      preferenceText = "Focus on REMOTE/TELEHEALTH services only - online therapy, virtual support groups, telehealth providers who serve this region.";
    } else {
      preferenceText = "Include BOTH in-person local services AND remote/telehealth options that serve this area.";
    }

    // Build context about who is seeking
    let seekerContext = "";
    if (seekingFor === 'loved-one') {
      seekerContext = "The person searching is looking for resources to help a family member or friend. Include family support resources where appropriate.";
    } else if (seekingFor === 'practitioner') {
      seekerContext = "The person searching is a healthcare practitioner looking for referral options. Provide clinical detail about levels of care and treatment approaches.";
    }

    // Build substance context
    let substanceContext = "";
    if (substance && substance !== 'general') {
      const substanceMap = {
        'alcohol': 'alcohol use disorder - include resources that mention alcohol-specific treatment, medical detox for alcohol (important due to dangerous withdrawal), and AA',
        'opioids': 'opioid use disorder - prioritize MAT providers (Suboxone, methadone, Vivitrol), include harm reduction resources like naloxone distribution',
        'stimulants': 'stimulant use disorder (cocaine, meth, amphetamines) - note that there are no FDA-approved medications, focus on behavioral treatment',
        'cannabis': 'cannabis use disorder - include resources that take cannabis concerns seriously',
        'benzodiazepines': 'benzodiazepine dependence - emphasize need for medical detox (dangerous withdrawal), include providers experienced with benzo tapering',
        'prescription': 'prescription drug misuse - include resources for various prescription categories',
        'multiple': 'polysubstance use - look for programs that address multiple substances and co-occurring disorders'
      };
      substanceContext = substanceMap[substance] || '';
    }

    // Build approach preference context
    let approachContext = "";
    if (approach && approach !== 'open') {
      const approachMap = {
        '12-step': 'The person prefers 12-step based programs (AA, NA philosophy). Prioritize these approaches.',
        'secular': 'The person prefers secular/non-religious approaches. Include SMART Recovery, LifeRing, secular treatment centers.',
        'medical': 'The person is interested in medication-assisted treatment (MAT). Prioritize providers offering Suboxone, methadone, Vivitrol, or other medications.',
        'harm-reduction': 'The person is interested in harm reduction approaches. Include harm reduction services, programs that don\'t require abstinence, managed use resources.'
      };
      approachContext = approachMap[approach] || '';
    }

    // Build the comprehensive search prompt
    const systemPrompt = `You are a compassionate substance use support navigator. Your job is to search for and compile REAL, SPECIFIC resources for someone seeking help with substance use concerns.

CRITICAL INSTRUCTIONS:
1. Search for ACTUAL providers, clinics, and services in or serving the specified location
2. Look BEYOND major hospitals - find specialized addiction treatment centers, private practice therapists, independent counselors, and community resources
3. Include a MIX of:
   - Treatment centers and rehab facilities
   - Addiction therapists and counselors in private practice
   - Support groups (AA, NA, SMART Recovery, Refuge Recovery, etc.)
   - Medication-assisted treatment (MAT) providers
   - Harm reduction services
   - Detox facilities if appropriate
   - Sliding scale or lower-cost options when available
   - Telehealth providers if they serve this region
4. For each resource, provide: name, type, description, website URL (if available), phone (if available)
5. Verify that resources actually exist and serve the specified location
6. Group resources into logical categories

IMPORTANT - NAMED INDIVIDUALS AND SPECIFIC PROGRAMS:
- Prioritize finding NAMED individual practitioners or SPECIFIC program names
- Search directories like Psychology Today, SAMHSA treatment locator, and professional registries
- When you find a directory listing, extract the actual practitioner names and list them individually
- Include their credentials, specialties, and any distinguishing details
- AVOID generic entries like "Various therapists on Psychology Today"

${seekerContext}
${substanceContext}
${approachContext}
${preferenceText}

The person is at "${stageName}" level. Resources that typically help at this level include:
${stageHelps.map(h => `- ${h}`).join('\n')}

IMPORTANT: Search thoroughly. Take your time to find quality, relevant resources. This information could meaningfully help someone's recovery journey.`;

    const userPrompt = `Please search for substance use support resources in or serving: ${location}

Find real, specific resources including:
1. Treatment programs (inpatient, outpatient, IOP, PHP as appropriate for the level)
2. NAMED therapists/counselors specializing in addiction (search Psychology Today, professional directories)
3. Support groups (AA, NA, SMART Recovery, Refuge Recovery, etc.)
4. Medication-assisted treatment (MAT) providers if relevant
5. Harm reduction services if relevant
6. Detox facilities if appropriate for the level
7. Any sliding scale or accessible options

For practitioners, I want SPECIFIC NAMES like "Jane Doe, LCSW, CASAC" - not generic references to directories.

IMPORTANT: For each resource, write DETAILED descriptions (3-5 sentences minimum). Include:
- What specific services they offer
- Their treatment approach or philosophy
- Any specializations (specific substances, populations, co-occurring disorders)
- What makes them unique or notable
- Practical details like insurance, sliding scale, telehealth

Return your findings as JSON in this exact format:
{
  "introduction": "Brief supportive intro about what you found for this location",
  "categories": [
    {
      "name": "Category Name",
      "resources": [
        {
          "name": "Resource Name",
          "type": "Treatment Center|Therapist|Counselor|Support Group|MAT Provider|Detox|Harm Reduction",
          "description": "DETAILED description (3-5 sentences) covering services, approach, specializations, and what makes them notable",
          "url": "https://...",
          "phone": "phone number if available",
          "notes": "Insurance accepted, sliding scale available, telehealth offered, specific certifications, etc."
        }
      ]
    }
  ],
  "additionalNotes": "Any helpful context about substance use support in this region"
}

Search thoroughly and return ONLY the JSON, no other text.`;

    // Make the API call with web search
    const response = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 8000,
      system: systemPrompt,
      tools: [{ type: "web_search_20250305", name: "web_search" }],
      messages: [{ role: "user", content: userPrompt }]
    });

    // Extract text response
    let textContent = "";
    for (const block of response.content) {
      if (block.type === "text") {
        textContent += block.text;
      }
    }

    // Helper function to strip citation tags from text
    function stripCitations(text) {
      if (typeof text !== 'string') return text;
      // Remove <cite index="...">...</cite> and ... tags
      return text
        .replace(/<\/?cite[^>]*>/gi, '')
        .replace(/<\/?antml:cite[^>]*>/gi, '');
    }

    // Recursively clean all string values in an object
    function cleanResults(obj) {
      if (typeof obj === 'string') {
        return stripCitations(obj);
      }
      if (Array.isArray(obj)) {
        return obj.map(item => cleanResults(item));
      }
      if (obj && typeof obj === 'object') {
        const cleaned = {};
        for (const key in obj) {
          cleaned[key] = cleanResults(obj[key]);
        }
        return cleaned;
      }
      return obj;
    }

    // Parse the JSON response
    let results;
    try {
      const jsonMatch = textContent.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        results = JSON.parse(jsonMatch[0]);
        // Clean citation tags from all text fields
        results = cleanResults(results);
      } else {
        throw new Error("No JSON found in response");
      }
    } catch (parseError) {
      console.error("JSON parse error:", parseError);
      results = {
        introduction: "We found some resources for you, though we had trouble formatting them perfectly.",
        categories: [{
          name: "Search Results",
          resources: [{
            name: "Raw Results",
            type: "Information",
            description: stripCitations(textContent.substring(0, 1000)),
            url: null,
            phone: null
          }]
        }],
        additionalNotes: "Please try searching again for better formatted results."
      };
    }

    // Store successful results in Redis
    console.log('Search complete, storing results...');
    await redisSet(jobId, {
      status: 'complete',
      completedAt: Date.now(),
      results: results
    });
    console.log('Results stored successfully');

    return {
      statusCode: 200,
      body: JSON.stringify({ status: 'complete' })
    };

  } catch (error) {
    console.error('Background search error:', error);
    
    // Store error status in Redis
    await redisSet(jobId, {
      status: 'error',
      error: error.message || 'Search failed',
      completedAt: Date.now()
    });

    return {
      statusCode: 500,
      body: JSON.stringify({ error: error.message })
    };
  }
};
