# Substance Support Navigator

A free, private tool to help people find substance use support resources—treatment programs, therapists, support groups, and harm reduction services—anywhere in the world.

## Features

- **21-question assessment** covering substance type, patterns, impact, readiness, and safety
- **5 levels of care**: From Awareness to Residential Treatment
- **AI-powered search** finds real resources in any location
- **Multiple approaches**: 12-step, secular, MAT, harm reduction
- **Safety gates**: Medical warning for alcohol/benzo withdrawal, crisis support integration
- **PDF export** of personalized reports
- **"More Detail" modals** with AI-enhanced information
- **Question helper** for assessment clarification
- **Global support**: Works for any location worldwide

## Levels of Care

0. **Awareness & Information** - Early questioning, education, self-assessment
1. **Harm Reduction & Exploration** - Active use, exploring options, not necessarily seeking abstinence  
2. **Outpatient Support** - Therapy, counseling, support groups while maintaining daily life
3. **Intensive Outpatient** - IOP, PHP, structured day programs
4. **Residential Treatment** - Inpatient rehab, medical detox, 24/7 care

## Tech Stack

- React + Vite
- Netlify (hosting + serverless functions)
- Anthropic Claude API (with web search)
- Upstash Redis (background job queue)

## Environment Variables

Set these in Netlify:

```
ANTHROPIC_API_KEY=your-api-key
UPSTASH_REDIS_REST_URL=your-upstash-url
UPSTASH_REDIS_REST_TOKEN=your-upstash-token
```

## Local Development

```bash
npm install
npm run dev
```

Note: Search functionality requires the Netlify functions, so full testing requires deploying to Netlify or using `netlify dev`.

## Deployment

1. Push to GitHub
2. Connect repo to Netlify
3. Set environment variables
4. Deploy

## Safety Considerations

- **Medical withdrawal warning**: Alcohol and benzodiazepine withdrawal can be medically dangerous. The assessment flags regular use and warns users not to stop suddenly.
- **Crisis integration**: Links to findahelpline.com for international crisis support
- **Privacy**: No data is stored; all processing happens in real-time

## Color Scheme

Deep teal palette:
- Primary: #2a7a7a
- Primary Light: #3d9494
- Primary Lighter: #b8e0e0
- Primary Dark: #1e5f5f

## License

Built for helping people find support. Use responsibly.
