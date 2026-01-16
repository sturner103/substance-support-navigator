import { useState, useEffect } from 'react';

// Helper function to strip citation tags from API responses
function stripCitations(text) {
  if (!text || typeof text !== 'string') return text;
  return text
    .replace(/<\/?cite[^>]*>/gi, '')
    .replace(/<\/?antml:cite[^>]*>/gi, '');
}

// ============================================
// DATA & CONFIGURATION
// ============================================
const searchPromptLibrary = {
  0: { 
    name: "Awareness & Information", 
    prompts: [
      '"substance use counselor" [LOCATION]',
      '"addiction education" program [LOCATION]',
      '"drug and alcohol" assessment [LOCATION]',
      '"SBIRT screening" [LOCATION]',
      '"addiction awareness" resources [LOCATION]'
    ] 
  },
  1: { 
    name: "Harm Reduction & Exploration", 
    prompts: [
      '"harm reduction" services [LOCATION]',
      '"needle exchange" program [LOCATION]',
      '"naloxone" distribution [LOCATION]',
      '"medication assisted treatment" [LOCATION]',
      '"safe use" resources [LOCATION]'
    ] 
  },
  2: { 
    name: "Outpatient Support", 
    prompts: [
      '"addiction therapist" [LOCATION]',
      '"substance abuse counselor" [LOCATION]',
      '"AA meetings" [LOCATION]',
      '"NA meetings" [LOCATION]',
      '"SMART Recovery" [LOCATION]',
      '"outpatient addiction treatment" [LOCATION]'
    ] 
  },
  3: { 
    name: "Intensive Outpatient", 
    prompts: [
      '"intensive outpatient" addiction [LOCATION]',
      '"IOP substance abuse" [LOCATION]',
      '"partial hospitalization" addiction [LOCATION]',
      '"day treatment" substance [LOCATION]',
      '"structured outpatient" recovery [LOCATION]'
    ] 
  },
  4: { 
    name: "Residential Treatment", 
    prompts: [
      '"inpatient rehab" [LOCATION]',
      '"residential treatment" addiction [LOCATION]',
      '"detox center" [LOCATION]',
      '"medical detox" [LOCATION]',
      '"30 day rehab" [LOCATION]',
      '"long term treatment" addiction [LOCATION]'
    ] 
  }
};

const seekingSupportOptions = [
  { value: 'self', label: 'Myself' },
  { value: 'loved-one', label: 'Someone I care about (family, friend, partner)' },
  { value: 'practitioner', label: 'A client or patient (I\'m a practitioner seeking referral options)' }
];

const substanceOptions = [
  { value: 'alcohol', label: 'Alcohol' },
  { value: 'opioids', label: 'Opioids (heroin, fentanyl, prescription painkillers)' },
  { value: 'stimulants', label: 'Stimulants (cocaine, meth, amphetamines)' },
  { value: 'cannabis', label: 'Cannabis/Marijuana' },
  { value: 'benzodiazepines', label: 'Benzodiazepines (Xanax, Valium, Klonopin)' },
  { value: 'prescription', label: 'Other prescription medications' },
  { value: 'multiple', label: 'Multiple substances' },
  { value: 'other', label: 'Other substances' }
];

const questions = [
  // SECTION 1: Context
  { 
    id: 1, 
    text: "Who are you exploring support for?", 
    subtext: "This helps us tailor the information and language appropriately.",
    type: 'seeking',
    section: 'Context'
  },
  { 
    id: 2, 
    text: "What substance or substances are you most concerned about?", 
    subtext: "Select the primary concern. This helps us find relevant specialized resources.",
    type: 'substance',
    section: 'Context'
  },
  { 
    id: 3, 
    text: "How long has substance use been a concern?", 
    subtext: "An estimate is fine - this helps us understand the situation.",
    type: 'duration',
    section: 'Context'
  },
  
  // SECTION 2: Patterns & Use (scale questions)
  { 
    id: 4, 
    text: "How often does substance use happen?", 
    subtext: "Think about a typical week or month.",
    section: 'Patterns'
  },
  { 
    id: 5, 
    text: "How difficult is it to control or limit use once started?",
    subtext: "This includes using more than intended or for longer than planned.",
    section: 'Patterns'
  },
  { 
    id: 6, 
    text: "How much time is spent obtaining, using, or recovering from substances?",
    subtext: "Consider the total time these activities take up.",
    section: 'Patterns'
  },
  { 
    id: 7, 
    text: "How strong are cravings or urges to use?",
    subtext: "Think about the intensity and frequency of these feelings.",
    section: 'Patterns'
  },
  { 
    id: 8, 
    text: "Has tolerance increased - needing more to get the same effect?",
    subtext: "Or using the same amount with less effect than before.",
    section: 'Patterns'
  },
  
  // SECTION 3: Impact
  { 
    id: 9, 
    text: "How much has substance use affected work, school, or daily responsibilities?",
    subtext: "Including missed obligations, reduced performance, or job/academic problems.",
    section: 'Impact'
  },
  { 
    id: 10, 
    text: "How much strain has substance use put on relationships?",
    subtext: "With family, friends, partners, or colleagues.",
    section: 'Impact'
  },
  { 
    id: 11, 
    text: "How much has substance use affected physical health?",
    subtext: "Including sleep, energy, appetite, or specific health problems.",
    section: 'Impact'
  },
  { 
    id: 12, 
    text: "How much has substance use affected mental health or emotional wellbeing?",
    subtext: "Including anxiety, depression, mood swings, or paranoia.",
    section: 'Impact'
  },
  { 
    id: 13, 
    text: "Have there been financial or legal consequences from substance use?",
    subtext: "Including debt, DUI, arrests, or other legal issues.",
    section: 'Impact'
  },
  
  // SECTION 4: Readiness & Context
  { 
    id: 14, 
    text: "Is there motivation to make a change right now?", 
    subtext: "It's okay if motivation is low or mixed - that's useful information too.",
    section: 'Readiness'
  },
  { 
    id: 15, 
    text: "Has professional help for substance use been sought before?",
    subtext: "Including therapy, rehab, support groups, or medical treatment.",
    section: 'Readiness'
  },
  { 
    id: 16, 
    text: "How much support is available from family, friends, or community?",
    subtext: "People who would be supportive of recovery efforts.",
    section: 'Readiness'
  },
  { 
    id: 17, 
    text: "Are there preferences about treatment approach?",
    subtext: "Some prefer 12-step programs, others prefer medical or secular approaches.",
    type: 'approach',
    section: 'Readiness'
  },
  
  // SECTION 5: Safety
  { 
    id: 18, 
    text: "Is there regular use of alcohol, benzodiazepines, or barbiturates?",
    subtext: "These substances can have dangerous withdrawal symptoms requiring medical supervision.",
    type: 'withdrawal-risk',
    section: 'Safety',
    medicalGate: true
  },
  { 
    id: 19, 
    text: "Have there been withdrawal symptoms when trying to stop or cut down?",
    subtext: "Such as shaking, sweating, nausea, seizures, or severe anxiety.",
    section: 'Safety'
  },
  { 
    id: 20, 
    text: "Is there current risk of overdose or dangerous use patterns?",
    subtext: "Including using alone, mixing substances, or using unknown supply.",
    section: 'Safety'
  },
  { 
    id: 21, 
    text: "Are there thoughts of self-harm or suicide?",
    subtext: "Please answer honestly—this helps us connect you with the right support.",
    safetyGate: true,
    section: 'Safety'
  },
  
  // SECTION 6: Search Setup
  { 
    id: 22, 
    text: "What type of support is preferred?",
    subtext: "We can search for in-person services, remote/telehealth options, or both.",
    type: 'search-preference',
    section: 'Search'
  },
  { 
    id: 23, 
    text: "Where should we search for resources?",
    subtext: "Enter a city, region, or country. This can be different from your current location if searching for someone else.",
    type: 'location',
    section: 'Search'
  }
];

const durationOptions = [
  { value: 0, label: 'Less than 6 months' },
  { value: 1, label: '6 months to 2 years' },
  { value: 2, label: '2 to 5 years' },
  { value: 3, label: 'More than 5 years' }
];

const approachOptions = [
  { value: 'open', label: 'Open to any approach' },
  { value: '12-step', label: 'Prefer 12-step programs (AA, NA)' },
  { value: 'secular', label: 'Prefer secular/non-religious approaches' },
  { value: 'medical', label: 'Prefer medication-assisted treatment (MAT)' },
  { value: 'harm-reduction', label: 'Interested in harm reduction approaches' }
];

const withdrawalRiskOptions = [
  { value: 0, label: 'No - different substances or minimal use' },
  { value: 1, label: 'Occasional use of these substances' },
  { value: 2, label: 'Regular use - a few times per week' },
  { value: 3, label: 'Daily or near-daily use of these substances' }
];

const searchPreferenceOptions = [
  { value: 'both', label: 'Both in-person and remote options' },
  { value: 'local', label: 'In-person services only' },
  { value: 'remote', label: 'Remote/telehealth only' }
];

const scaleOptions = [
  { value: 0, label: "Not at all" },
  { value: 1, label: "Somewhat" },
  { value: 2, label: "Significantly" },
  { value: 3, label: "Severely" }
];

const stageContent = {
  0: { 
    name: "Awareness & Information", 
    description: "Noticing patterns, seeking information, questioning use.",
    positioning: "Your responses suggest you may be in an early stage of exploring concerns about substance use. This is a valuable starting point—awareness is the foundation of positive change.", 
    helps: [
      "Educational resources about substance use and its effects", 
      "Self-assessment tools and screening", 
      "Low-pressure conversations with a counselor", 
      "Information about what treatment options exist",
      "Online resources and anonymous support"
    ], 
    monitor: [
      "Increasing frequency or quantity of use", 
      "Growing difficulty controlling use", 
      "Emerging negative consequences in life areas"
    ],
    color: "#b8e0e0"
  },
  1: { 
    name: "Harm Reduction & Exploration", 
    description: "Active use with interest in reducing risks and exploring options.",
    positioning: "Your responses suggest you may benefit from harm reduction approaches and exploring what options feel right. This path honors where you are while keeping doors open.", 
    helps: [
      "Harm reduction services and education", 
      "Naloxone (Narcan) access and training", 
      "Medication-assisted treatment options (MAT)", 
      "Non-judgmental counseling",
      "Safe use resources and support"
    ], 
    monitor: [
      "Increased risk-taking or dangerous use patterns", 
      "Worsening physical or mental health", 
      "Growing readiness for more structured support"
    ],
    color: "#3d9494"
  },
  2: { 
    name: "Outpatient Support", 
    description: "Ready for regular support while maintaining daily life.",
    positioning: "Your responses suggest outpatient support could be a good fit—regular therapy, counseling, or support groups while continuing with daily responsibilities.", 
    helps: [
      "Individual therapy with an addiction specialist", 
      "Support groups (AA, NA, SMART Recovery, Refuge Recovery)", 
      "Outpatient counseling programs", 
      "Medication management if appropriate",
      "Peer support and recovery coaching"
    ], 
    monitor: [
      "Difficulty maintaining progress with outpatient support alone", 
      "Increasing severity of use or consequences", 
      "Need for more structure or medical support"
    ],
    color: "#2a7a7a"
  },
  3: { 
    name: "Intensive Outpatient", 
    description: "Needing more structure while living at home.",
    positioning: "Your responses suggest a more intensive level of support may be helpful—programs that provide significant structure while you continue living at home.", 
    helps: [
      "Intensive Outpatient Programs (IOP) - typically 9-20 hours/week", 
      "Partial Hospitalization Programs (PHP) - structured day treatment", 
      "Medical monitoring and medication management", 
      "Group therapy and skill-building",
      "Coordinated care with multiple providers"
    ], 
    monitor: [
      "Inability to maintain safety or sobriety in outpatient setting", 
      "Medical complications requiring closer supervision", 
      "Need for 24-hour support or structured environment"
    ],
    color: "#1e5f5f"
  },
  4: { 
    name: "Residential Treatment", 
    description: "Highest level of care with 24/7 support.",
    positioning: "Your responses suggest residential or inpatient treatment may be the most appropriate level of care. This provides round-the-clock support in a structured environment.", 
    helps: [
      "Medical detoxification with supervision", 
      "Residential rehabilitation programs (30, 60, 90 days)", 
      "Inpatient treatment facilities", 
      "Long-term therapeutic communities",
      "Comprehensive medical and psychiatric care"
    ], 
    monitor: [
      "Medical emergencies require immediate attention", 
      "Thoughts of self-harm should be shared with professionals immediately"
    ],
    urgent: true,
    color: "#165050"
  }
};

function getStage(answers) {
  // Calculate score from scale questions (4-16, 19-20)
  const scaleQuestions = [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 19, 20];
  let score = 0;
  
  scaleQuestions.forEach(qId => {
    if (answers[qId] !== undefined) {
      score += answers[qId];
    }
  });
  
  // Add duration weight
  if (answers[3] !== undefined) {
    score += answers[3];
  }
  
  // Add withdrawal risk weight (this is important for level of care)
  if (answers[18] !== undefined) {
    score += answers[18] * 2; // Weight this more heavily
  }
  
  // Determine stage based on score
  // Max possible ~50+ points
  if (score <= 8) return 0;
  if (score <= 16) return 1;
  if (score <= 28) return 2;
  if (score <= 40) return 3;
  return 4;
}

// Generate unique job ID
function generateJobId() {
  return 'job_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

// Export results to PDF
async function exportToPDF(elementId, filename) {
  const element = document.getElementById(elementId);
  if (!element || !window.html2pdf) {
    console.error('PDF export failed: element or html2pdf not found');
    alert('PDF export is not available. Please try again.');
    return;
  }

  // Temporarily hide buttons for cleaner PDF
  const buttons = element.querySelectorAll('.resource-detail-button, .results-actions');
  buttons.forEach(btn => btn.style.display = 'none');

  const opt = {
    margin: [0.5, 0.5, 0.5, 0.5],
    filename: filename || 'substance-support-navigator-report.pdf',
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { 
      scale: 2, 
      useCORS: true,
      letterRendering: true,
      logging: false
    },
    jsPDF: { 
      unit: 'in', 
      format: 'letter', 
      orientation: 'portrait' 
    },
    pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
  };

  try {
    await window.html2pdf().set(opt).from(element).save();
  } catch (err) {
    console.error('PDF export error:', err);
    alert('Failed to generate PDF. Please try again.');
  } finally {
    // Restore buttons
    buttons.forEach(btn => btn.style.display = '');
  }
}

// ============================================
// TOP NAVIGATION
// ============================================
function TopNav({ currentPage, onNavigate, onStartAssessment, inAssessment }) {
  const [menuOpen, setMenuOpen] = useState(false);
  
  const navItems = [
    { id: 'home', label: 'Home' },
    { id: 'stages', label: 'Levels of Care' },
    { id: 'how-it-works', label: 'How It Works' },
    { id: 'limitations', label: 'Our Limitations', scrollTo: 'limitations' },
    { id: 'resources', label: 'Resources' },
  ];

  return (
    <nav className="top-nav">
      <div className="top-nav-container">
        <button className="nav-logo" onClick={() => onNavigate('home')}>
          <div className="nav-logo-icon">
            <svg viewBox="0 0 32 32" fill="none">
              <circle cx="16" cy="16" r="14" fill="url(#logoGradient)"/>
              <path d="M16 6 L18 14 L16 16 L14 14 Z" fill="white"/>
              <path d="M16 26 L14 18 L16 16 L18 18 Z" fill="rgba(255,255,255,0.5)"/>
              <path d="M6 16 L14 14 L16 16 L14 18 Z" fill="rgba(255,255,255,0.5)"/>
              <path d="M26 16 L18 18 L16 16 L18 14 Z" fill="white"/>
              <circle cx="16" cy="16" r="2" fill="white"/>
              <defs>
                <linearGradient id="logoGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#3d9494"/>
                  <stop offset="100%" stopColor="#1e5f5f"/>
                </linearGradient>
              </defs>
            </svg>
          </div>
          <span>Substance Support Navigator</span>
        </button>
        
        <button className="nav-menu-toggle" onClick={() => setMenuOpen(!menuOpen)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            {menuOpen ? <path d="M6 18L18 6M6 6l12 12"/> : <path d="M4 6h16M4 12h16M4 18h16"/>}
          </svg>
        </button>
        
        <div className={`top-nav-links ${menuOpen ? 'open' : ''}`}>
          {navItems.map(item => (
            <button 
              key={item.id} 
              className={`top-nav-link ${currentPage === item.id && !inAssessment ? 'active' : ''}`}
              onClick={() => { 
                if (item.scrollTo) {
                  onNavigate('how-it-works', item.scrollTo);
                } else {
                  onNavigate(item.id); 
                }
                setMenuOpen(false); 
              }}
            >
              {item.label}
            </button>
          ))}
          <button className="nav-cta" onClick={() => { onStartAssessment(); setMenuOpen(false); }}>
            {inAssessment ? 'Restart' : 'Start Assessment'}
          </button>
        </div>
      </div>
    </nav>
  );
}

// ============================================
// CONTEXT NAV
// ============================================
function ContextNav({ context, data }) {
  if (context === 'assessment') {
    const progress = ((data.currentQuestion) / data.totalQuestions) * 100;
    return (
      <div className="context-nav">
        <div className="context-nav-container">
          <div className="context-breadcrumb">
            <span className="context-label">Assessment</span>
            <span className="context-separator">→</span>
            <span className="context-current">Question {data.currentQuestion + 1} of {data.totalQuestions}</span>
          </div>
          <div className="context-progress">
            <div className="context-progress-bar">
              <div className="context-progress-fill" style={{ width: `${progress}%` }}></div>
            </div>
          </div>
          <button onClick={data.onExit} className="context-exit">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
              <path d="M6 18L18 6M6 6l12 12"/>
            </svg>
            Exit
          </button>
        </div>
      </div>
    );
  }

  if (context === 'results') {
    return (
      <div className="context-nav">
        <div className="context-nav-container">
          <div className="context-breadcrumb">
            <span className="context-label">Your Results</span>
            <span className="context-separator">→</span>
            <span className="context-current">{data.stageName}</span>
          </div>
          <div className="context-actions">
            <button 
              className={`context-tab ${data.view === 'results' ? 'active' : ''}`}
              onClick={() => data.setView('results')}
            >
              Summary
            </button>
            <button 
              className={`context-tab ${data.view === 'search' ? 'active' : ''}`}
              onClick={() => data.setView('search')}
            >
              Find Resources
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (context === 'search') {
    return (
      <div className="context-nav">
        <div className="context-nav-container">
          <div className="context-breadcrumb">
            <span className="context-label">Finding Resources</span>
            <span className="context-separator">→</span>
            <span className="context-current">{data.location || 'Searching...'}</span>
          </div>
          <button onClick={data.onExit} className="context-exit">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
              <path d="M6 18L18 6M6 6l12 12"/>
            </svg>
            Exit
          </button>
        </div>
      </div>
    );
  }

  if (context === 'page') {
    return (
      <div className="context-nav">
        <div className="context-nav-container">
          <div className="context-breadcrumb">
            <span className="context-current">{data.title}</span>
          </div>
        </div>
      </div>
    );
  }

  return null;
}

// ============================================
// SEARCH LOADING
// ============================================
function SearchLoading({ elapsedTime, status }) {
  const stages = [
    { name: "Starting search", minTime: 0 },
    { name: "Searching for treatment programs", minTime: 5 },
    { name: "Finding therapists & counselors", minTime: 15 },
    { name: "Looking for support groups", minTime: 25 },
    { name: "Searching medical resources", minTime: 35 },
    { name: "Compiling results", minTime: 45 }
  ];

  const currentStageIndex = stages.reduce((acc, stage, idx) => 
    elapsedTime >= stage.minTime ? idx : acc, 0);

  return (
    <div className="search-loading-container">
      <div className="search-loading-spinner">
        <svg viewBox="0 0 50 50">
          <circle cx="25" cy="25" r="20" fill="none" stroke="#e0f0f0" strokeWidth="4"/>
          <circle cx="25" cy="25" r="20" fill="none" stroke="#2a7a7a" strokeWidth="4" strokeLinecap="round" strokeDasharray="80" strokeDashoffset="60" className="spinner-circle"/>
        </svg>
      </div>
      <h2>Searching for Resources</h2>
      
      <div className="search-stages">
        {stages.map((stage, idx) => (
          <div key={idx} className={`search-stage ${idx < currentStageIndex ? 'complete' : ''} ${idx === currentStageIndex ? 'active' : ''}`}>
            <span className="stage-indicator">
              {idx < currentStageIndex ? '✓' : idx === currentStageIndex ? '●' : '○'}
            </span>
            <span className="stage-name">{stage.name}</span>
          </div>
        ))}
      </div>
      
      <p className="search-loading-time">{Math.floor(elapsedTime)} seconds</p>
      
      <div className="search-loading-note">
        <p>This comprehensive search can take 120+ seconds. Please be patient.</p>
        <p>We are searching for resources and building you a dynamic report.</p>
      </div>
    </div>
  );
}

// ============================================
// FLOATING HELPER
// ============================================
function FloatingHelper({ isOpen, onToggle }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;
    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsLoading(true);
    try {
      const response = await fetch('/.netlify/functions/site-help', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userMessage })
      });
      const data = await response.json();
      setMessages(prev => [...prev, { role: 'assistant', content: data.reply || "I'm here to help." }]);
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: "Sorry, I couldn't respond." }]);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) {
    return (
      <button className="floating-help-button" onClick={onToggle}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10"/>
          <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01"/>
        </svg>
        <span>Help with Site</span>
      </button>
    );
  }

  return (
    <>
      <button className="floating-help-button open" onClick={onToggle}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M6 18L18 6M6 6l12 12"/>
        </svg>
        <span>Close</span>
      </button>
      <div className="floating-help-panel">
        <div className="floating-help-header"><h3>How can I help?</h3></div>
        <div className="floating-help-content">
          {messages.length === 0 && <div className="help-welcome"><p>I can answer questions about this tool or help you navigate.</p></div>}
          {messages.map((msg, idx) => <div key={idx} className={`help-message ${msg.role}`}>{msg.content}</div>)}
          {isLoading && <div className="help-message assistant loading">Thinking...</div>}
        </div>
        <div className="floating-help-input">
          <input type="text" value={input} onChange={(e) => setInput(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && sendMessage()} placeholder="Ask anything..." disabled={isLoading}/>
          <button onClick={sendMessage} disabled={isLoading || !input.trim()}>Send</button>
        </div>
      </div>
    </>
  );
}

// ============================================
// HELP PANEL
// ============================================
function HelpPanel({ isOpen, onClose, question, questionText }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;
    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsLoading(true);
    try {
      const response = await fetch('/.netlify/functions/question-help', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, questionText, userMessage })
      });
      const data = await response.json();
      setMessages(prev => [...prev, { role: 'assistant', content: data.reply || "I'm here to help." }]);
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: "Sorry, I couldn't respond." }]);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="help-panel-side">
      <div className="help-panel-header">
        <h3>Question Helper</h3>
        <button onClick={onClose} className="help-close-button">×</button>
      </div>
      <div className="help-current-question">
        <span className="help-question-label">Question {question}:</span>
        <p>{questionText}</p>
      </div>
      <div className="help-panel-content">
        {messages.length === 0 && <div className="help-welcome"><p>I can help clarify what this question is asking.</p></div>}
        {messages.map((msg, idx) => <div key={idx} className={`help-message ${msg.role}`}>{msg.content}</div>)}
        {isLoading && <div className="help-message assistant loading">Thinking...</div>}
      </div>
      <div className="help-panel-input">
        <input type="text" value={input} onChange={(e) => setInput(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && sendMessage()} placeholder="Ask about this question..." disabled={isLoading}/>
        <button onClick={sendMessage} disabled={isLoading || !input.trim()}>Send</button>
      </div>
    </div>
  );
}

// ============================================
// LANDING PAGE
// ============================================
function LandingPage({ onStartAssessment, onNavigate }) {
  return (
    <div className="landing-page">
      <section className="hero">
        <div className="hero-content">
          <p className="hero-eyebrow">Free · Private · No sign-up required</p>
          <h1>Substance Support Navigator helps you explore support for substance use concerns</h1>
          <p className="hero-subtitle">A free tool to help you connect with resources—treatment programs, therapists, support groups, and harm reduction services—anywhere in the world.</p>
          <div className="hero-actions">
            <button className="primary-button large" onClick={onStartAssessment}>
              Take the Assessment
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
            </button>
            <button className="secondary-button" onClick={() => onNavigate('stages')}>Learn about levels of care</button>
          </div>
        </div>
      </section>

      <section className="landing-section">
        <div className="section-content">
          <h2>Is this for me?</h2>
          <div className="audience-grid">
            <div className="audience-card"><div className="audience-icon">🤔</div><h4>If you're questioning</h4><p>Noticing patterns or wondering if your substance use is becoming a problem</p></div>
            <div className="audience-card"><div className="audience-icon">💭</div><h4>If you're ready for change</h4><p>Looking to understand what treatment options exist and what might fit</p></div>
            <div className="audience-card"><div className="audience-icon">🤝</div><h4>If you're supporting someone</h4><p>Helping a family member or friend understand what resources are available</p></div>
            <div className="audience-card"><div className="audience-icon">👩‍⚕️</div><h4>If you're a practitioner</h4><p>Looking for a referral tool when substance use falls outside your scope</p></div>
          </div>
        </div>
      </section>

      <section className="landing-section alt-bg">
        <div className="section-content">
          <h2>How it works</h2>
          <div className="process-cards">
            <div className="process-card">
              <div className="process-icon">📝</div>
              <h4>Answer 23 questions</h4>
              <p>About patterns and impact. Takes about 7 minutes.</p>
            </div>
            <div className="process-card">
              <div className="process-icon">🧭</div>
              <h4>Get your level of care</h4>
              <p>Understand what intensity of support might be helpful.</p>
            </div>
            <div className="process-card">
              <div className="process-icon">🔍</div>
              <h4>Find real resources</h4>
              <p>We search for treatment programs, therapists, and support near you.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-section cta-section">
        <div className="section-content centered">
          <h2>Ready to explore?</h2>
          <p>No sign-up, no email, completely private.</p>
          <button className="primary-button large" onClick={onStartAssessment}>Begin the Assessment<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg></button>
        </div>
      </section>

      <footer className="landing-footer">
        <div className="footer-content">
          <p><strong>Substance Support Navigator</strong> — A free navigation tool for substance use support.</p>
          <p>This is not a medical service. If you're in crisis, please contact a <button onClick={() => onNavigate('resources')} className="footer-link">crisis helpline</button>.</p>
          <p><button onClick={() => onNavigate('contact')} className="footer-link">Contact</button></p>
        </div>
      </footer>
    </div>
  );
}

// ============================================
// STAGES PAGE
// ============================================
function StagesPage({ onStartAssessment, onQuickSearch, highlightStage = null }) {
  return (
    <div className="content-page">
      <div className="page-content wide">
        <section className="content-section">
          <h2 className="stages-title">Understanding the Five Levels of Care</h2>
          <div className="stages-explainer">
            <p>We're not clinicians, and these levels aren't diagnoses. So why use them?</p>
            <p>To search effectively for resources—treatment programs, therapists, support groups—our search engine needs to understand the <em>intensity</em> of support that might be helpful. Our five categories help our AI search engine return better and more personalized results in your area.</p>
          </div>
        </section>
        <div className="stages-grid-2x2">
          {[0, 1, 2, 3, 4].map(stage => (
            <div key={stage} className={`stage-card ${highlightStage === stage ? 'highlighted' : ''}`}>
              <div className="stage-card-header" style={{ borderLeftColor: stageContent[stage].color }}>
                <span className="stage-number" style={{ background: stageContent[stage].color }}>{stage}</span>
                <div><h3>{stageContent[stage].name}</h3><p className="stage-description">{stageContent[stage].description}</p></div>
                {highlightStage === stage && <span className="your-result-badge">Your result</span>}
              </div>
              <div className="stage-card-body">
                <p>{stageContent[stage].positioning}</p>
                <div className="stage-helps"><h4>What typically helps:</h4><ul>{stageContent[stage].helps.map((help, idx) => <li key={idx}>{help}</li>)}</ul></div>
              </div>
            </div>
          ))}
        </div>
        <div className="page-cta page-cta-dual">
          <button className="primary-button large" onClick={onStartAssessment}>Take the Assessment<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg></button>
          <button className="secondary-button large" onClick={onQuickSearch}>Search Now – I Know the Level</button>
        </div>
      </div>
    </div>
  );
}

// ============================================
// HOW IT WORKS PAGE (includes Limitations)
// ============================================
function HowItWorksPage({ onStartAssessment }) {
  return (
    <div className="content-page how-it-works-page">
      <div className="page-content wide">
        
        {/* Hero Section */}
        <div className="hiw-hero">
          <h1>How Substance Support Navigator Works</h1>
          <p>A simple, private and dynamic way to explore your options and find support that fits.</p>
        </div>

        {/* Process Steps - Now first */}
        <div className="hiw-process">
          <h2>The Process</h2>
          <div className="hiw-steps-simple">
            <div className="hiw-step-simple">
              <div className="hiw-step-icon">📝</div>
              <div className="hiw-step-content">
                <h4>Take the Assessment</h4>
                <p>Answer 23 questions about patterns, impact, and readiness. Takes about 7 minutes.</p>
              </div>
            </div>
            <div className="hiw-step-arrow">→</div>
            <div className="hiw-step-simple">
              <div className="hiw-step-icon">🔍</div>
              <div className="hiw-step-content">
                <h4>Find Resources</h4>
                <p>We build a personalized report of treatment programs, therapists, and support groups in your area.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Philosophy - Simplified, no cards */}
        <div className="hiw-philosophy">
          <h2>Our Approach</h2>
          <p>We believe everyone deserves access to clear information about substance use support. This tool meets you where you are—whether you're just questioning, exploring harm reduction, or ready for intensive treatment.</p>
          <p>We respect that recovery isn't one-size-fits-all. Our search includes diverse options: 12-step programs, secular alternatives, medication-assisted treatment, harm reduction services, and more.</p>
        </div>

        {/* Limitations */}
        <div id="limitations" className="hiw-limitations">
          <div className="limitations-header">
            <h2>Our Limitations</h2>
            <p>Transparency matters. Here's what we can't do:</p>
          </div>

          <div className="limitations-grid">
            <div className="limitation-item">
              <span className="limitation-icon">🚫</span>
              <ul>
                <li>Not a diagnostic or clinical tool</li>
                <li>Cannot verify provider credentials or quality</li>
                <li>Cannot provide medical advice</li>
                <li>Not a substitute for professional evaluation</li>
                <li>Built with care, but by non-clinicians</li>
              </ul>
            </div>
          </div>

          <div className="methodology-header">
            <h2>About Our Methodology</h2>
          </div>

          <div className="limitations-details">
            <div className="limitations-detail-card">
              <h3>About Our Search Results</h3>
              <p>When you search for resources, we use AI to search the web in real-time. This means:</p>
              <ul>
                <li>Results are only as good as what's publicly available online</li>
                <li>We cannot verify credentials, availability, or quality of care</li>
                <li>Some excellent providers may not appear in results</li>
                <li>Information may be outdated—always verify directly</li>
                <li>We have no financial relationship with any provider listed</li>
              </ul>
            </div>

            <div className="limitations-detail-card">
              <h3>About Our "Levels of Care"</h3>
              <p>We use five levels to help match you with appropriate resources.</p>
              <ul>
                <li>These levels are <strong>not</strong> clinical diagnoses or official categories</li>
                <li>They're a practical framework to help our search tool understand what type of support might be relevant</li>
                <li>Only a qualified healthcare professional can assess your specific situation and recommend appropriate care</li>
              </ul>
            </div>

            <div className="limitations-detail-card">
              <h3>Your Responsibility</h3>
              <p>Please use this tool as a starting point, not an ending point. We encourage you to:</p>
              <ul>
                <li>Verify any provider's credentials and current availability</li>
                <li>Consult with a healthcare professional about your specific needs</li>
                <li>Trust your instincts—if something doesn't feel right, keep looking</li>
                <li>Seek emergency care if you're in crisis</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================
// RESOURCES PAGE
// ============================================
function ResourcesPage() {
  return (
    <div className="content-page">
      <div className="page-content resources-coming-soon">
        <div className="resources-buttons">
          <a href="https://findahelpline.com/" target="_blank" rel="noopener noreferrer" className="findahelpline-button-large">
            <svg className="fah-logo-large" viewBox="0 0 32 32" width="36" height="36">
              <ellipse cx="12" cy="14" rx="10" ry="9" fill="#f28c7d"/>
              <ellipse cx="20" cy="16" rx="10" ry="9" fill="#5ba4a4"/>
            </svg>
            <div className="findahelpline-content">
              <h3>find a helpline</h3>
              <p>Free crisis support in your country</p>
            </div>
            <span className="findahelpline-arrow">→</span>
          </a>
        </div>
        
        <div className="coming-soon-section">
          <h2>Coming Soon</h2>
          <p>We're building a comprehensive resource center with curated support options by region.</p>
        </div>
      </div>
    </div>
  );
}

// ============================================
// CONTACT PAGE
// ============================================
function ContactPage() {
  const [formData, setFormData] = useState({ name: '', email: '', message: '' });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    
    try {
      const response = await fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          'form-name': 'contact',
          ...formData
        }).toString()
      });
      
      if (response.ok) {
        setSubmitted(true);
      }
    } catch (error) {
      console.error('Form submission error:', error);
    }
    setSubmitting(false);
  };

  if (submitted) {
    return (
      <div className="content-page">
        <div className="page-content">
          <div className="contact-success">
            <div className="success-icon">✓</div>
            <h1>Message Sent</h1>
            <p>Thanks for reaching out.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="content-page">
      <div className="page-content">
        <h1>Contact</h1>
        
        <form 
          className="contact-form" 
          name="contact" 
          method="POST" 
          data-netlify="true"
          data-netlify-honeypot="bot-field"
          onSubmit={handleSubmit}
        >
          <input type="hidden" name="form-name" value="contact" />
          <p hidden><label>Don't fill this out: <input name="bot-field" /></label></p>
          
          <div className="form-group">
            <label>Name (optional)</label>
            <input type="text" name="name" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} />
          </div>
          
          <div className="form-group">
            <label>Email (optional)</label>
            <input type="email" name="email" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} />
          </div>
          
          <div className="form-group">
            <label>Message *</label>
            <textarea name="message" value={formData.message} onChange={(e) => setFormData({...formData, message: e.target.value})} rows="5" required />
          </div>
          
          <button type="submit" className="primary-button" disabled={submitting}>
            {submitting ? 'Sending...' : 'Send'}
          </button>
        </form>
      </div>
    </div>
  );
}

// ============================================
// STAGE SELECTOR
// ============================================
function StageSelector({ selectedStage, assessedStage, onSelect }) {
  return (
    <div className="stage-selector">
      <label className="stage-selector-label">Search for resources matching:</label>
      <div className="stage-selector-cards">
        {[0, 1, 2, 3, 4].map(stage => (
          <button key={stage} className={`stage-selector-card ${selectedStage === stage ? 'selected' : ''}`} onClick={() => onSelect(stage)}>
            <span className="stage-selector-number" style={{ background: stageContent[stage].color }}>{stage}</span>
            <span className="stage-selector-name">{stageContent[stage].name}</span>
            {assessedStage === stage && <span className="stage-selector-badge">Your result</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

// ============================================
// QUICK SEARCH MODAL
// ============================================
function QuickSearchModal({ isOpen, onClose, onSelectStage }) {
  if (!isOpen) return null;
  
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content quick-search-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Quick Search</h2>
          <button onClick={onClose} className="modal-close">×</button>
        </div>
        <div className="modal-body">
          <p className="quick-search-intro">Select the level of care that best matches your needs:</p>
          <div className="quick-search-stages">
            {[0, 1, 2, 3, 4].map(stage => (
              <button 
                key={stage} 
                className="quick-search-stage-card"
                onClick={() => onSelectStage(stage)}
              >
                <div className="quick-stage-header">
                  <span className="quick-stage-num" style={{ background: stageContent[stage].color }}>{stage}</span>
                  <h3>{stageContent[stage].name}</h3>
                </div>
                <p>{stageContent[stage].description}</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================
// SEARCH PROMPTS MODAL
// ============================================
function SearchPromptsPanel({ stage, location, isOpen, onClose }) {
  if (!isOpen) return null;
  const prompts = searchPromptLibrary[stage];
  const loc = location || '[YOUR CITY]';
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <div className="modal-header"><h2>Search It Yourself</h2><button onClick={onClose} className="modal-close">×</button></div>
        <div className="modal-body">
          <p className="search-prompts-intro">Copy these search terms into Google to find resources:</p>
          <div className="search-prompts-list">
            {prompts.prompts.map((prompt, idx) => {
              const filled = prompt.replace('[LOCATION]', loc);
              return <div key={idx} className="search-prompt-item"><code>{filled}</code><button className="copy-button" onClick={() => navigator.clipboard.writeText(filled)}>Copy</button></div>;
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================
// RESOURCE DETAIL MODAL
// ============================================
function ResourceDetailModal({ resource, stageName, location, isOpen, onClose }) {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isOpen && resource && !summary) {
      fetchDetails();
    }
  }, [isOpen, resource]);

  // Reset state when modal closes
  useEffect(() => {
    if (!isOpen) {
      setSummary(null);
      setError(null);
    }
  }, [isOpen]);

  const fetchDetails = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/.netlify/functions/resource-detail', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: resource.url || null,
          resourceName: resource.name,
          resourceType: resource.type,
          stageName: stageName,
          location: location
        })
      });
      const data = await response.json();
      if (data.error) {
        setError(data.error);
      } else {
        setSummary(data.summary);
      }
    } catch (err) {
      setError('Could not load additional details.');
    } finally {
      setLoading(false);
    }
  };

  // Parse markdown-style formatting in summary
  const renderSummary = (text) => {
    if (!text) return null;
    const lines = text.split('\n');
    return lines.map((line, idx) => {
      const trimmed = line.trim();
      if (!trimmed) return null;
      // Handle ## **Header** format
      if (trimmed.startsWith('## **') && trimmed.endsWith('**')) {
        return <h3 key={idx}>{trimmed.replace(/^## \*\*/, '').replace(/\*\*$/, '')}</h3>;
      }
      // Handle ## Header format
      if (trimmed.startsWith('## ')) {
        return <h3 key={idx}>{trimmed.replace(/^## /, '').replace(/\*\*/g, '')}</h3>;
      }
      // Handle **Header** format (bold line)
      if (trimmed.startsWith('**') && trimmed.endsWith('**')) {
        return <h3 key={idx}>{trimmed.replace(/\*\*/g, '')}</h3>;
      }
      // Handle bullet points
      if (trimmed.startsWith('- ')) {
        return <li key={idx}>{trimmed.substring(2).replace(/\*\*/g, '')}</li>;
      }
      // Regular paragraph - strip any remaining markdown bold
      return <p key={idx}>{trimmed.replace(/\*\*/g, '')}</p>;
    });
  };

  // Check if phone is valid
  const isValidPhone = (phone) => {
    if (!phone || phone.trim() === '') return false;
    const lower = phone.toLowerCase();
    if (lower.includes('not specified') || lower.includes('n/a') || 
        lower.includes('contact') || lower.includes('website') ||
        lower.includes('see ') || lower.includes('visit') || 
        lower.includes('available')) return false;
    if (!phone.match(/\d/)) return false;
    return true;
  };

  if (!isOpen || !resource) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="resource-detail-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-area">
            <h2>{resource.name}</h2>
            {resource.type && <span className="modal-resource-type">{resource.type}</span>}
          </div>
          <button onClick={onClose} className="modal-close">×</button>
        </div>

        <div className="modal-body">
          <div className="detail-summary">
            {/* Always show what we have from the search results */}
            <div className="detail-existing">
              {resource.description && (
                <div className="detail-section">
                  <h3>Overview</h3>
                  <p>{stripCitations(resource.description)}</p>
                </div>
              )}
              {resource.notes && (
                <div className="detail-section">
                  <h3>Notes</h3>
                  <p>{stripCitations(resource.notes)}</p>
                </div>
              )}
            </div>

            {/* AI-enhanced details section */}
            <div className="detail-ai-section">
              {loading && (
                <div className="detail-loading-inline">
                  <div className="detail-spinner-small"></div>
                  <span>Getting more details...</span>
                </div>
              )}
              {error && !summary && (
                <div className="detail-error-inline">
                  <span>{error}</span>
                  <button onClick={fetchDetails} className="text-button">Try again</button>
                </div>
              )}
              {summary && (
                <div className="detail-content">
                  <div className="ai-badge">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
                      <circle cx="12" cy="12" r="10"/>
                      <path d="M12 16v-4M12 8h.01"/>
                    </svg>
                    AI-Enhanced Details
                  </div>
                  {renderSummary(summary)}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="modal-footer">
          {resource.url && (
            <a href={resource.url} target="_blank" rel="noopener noreferrer" className="primary-button">
              Visit Website
            </a>
          )}
          {isValidPhone(resource.phone) && (
            <a href={`tel:${resource.phone.replace(/\s/g, '')}`} className="secondary-button">
              {resource.phone}
            </a>
          )}
          <button onClick={onClose} className="text-button">Close</button>
        </div>
      </div>
    </div>
  );
}

// ============================================
// MAIN APP
// ============================================
function App() {
  const [currentPage, setCurrentPage] = useState('home');
  const [inAssessment, setInAssessment] = useState(false);
  const [resultsView, setResultsView] = useState('results');
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState({});
  const [showResults, setShowResults] = useState(false);
  const [showUrgentCrisis, setShowUrgentCrisis] = useState(false);
  const [showSoftCrisis, setShowSoftCrisis] = useState(false);
  const [showMedicalWarning, setShowMedicalWarning] = useState(false);
  const [location, setLocation] = useState('');
  const [searchPreference, setSearchPreference] = useState('both');
  const [searchStage, setSearchStage] = useState(null);
  
  // Background search state
  const [searchJobId, setSearchJobId] = useState(null);
  const [searchStatus, setSearchStatus] = useState(null);
  const [searchResults, setSearchResults] = useState(null);
  const [searchError, setSearchError] = useState(null);
  const [searchStartTime, setSearchStartTime] = useState(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  
  const [helpOpen, setHelpOpen] = useState(false);
  const [helpQuestionIndex, setHelpQuestionIndex] = useState(0);
  const [floatingHelpOpen, setFloatingHelpOpen] = useState(false);
  const [searchPromptsOpen, setSearchPromptsOpen] = useState(false);
  const [highlightStage, setHighlightStage] = useState(null);
  const [quickSearchOpen, setQuickSearchOpen] = useState(false);
  
  // Resource detail modal state
  const [detailResource, setDetailResource] = useState(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);

  // Poll for search results
  useEffect(() => {
    let pollInterval;
    let timeInterval;

    if (searchJobId && (searchStatus === 'pending' || searchStatus === 'searching')) {
      // Update elapsed time every second
      timeInterval = setInterval(() => {
        if (searchStartTime) {
          setElapsedTime((Date.now() - searchStartTime) / 1000);
        }
      }, 500);

      // Poll for results every 3 seconds
      pollInterval = setInterval(async () => {
        try {
          const response = await fetch(`/.netlify/functions/search-status?jobId=${searchJobId}`);
          const data = await response.json();
          
          if (data.status === 'complete') {
            setSearchStatus('complete');
            setSearchResults(data.results);
            clearInterval(pollInterval);
            clearInterval(timeInterval);
          } else if (data.status === 'error') {
            setSearchStatus('error');
            // Convert raw errors to friendly messages
            let friendlyError = data.error || 'Search failed';
            if (data.error && data.error.includes('rate_limit')) {
              friendlyError = "Our search service is busy right now. Please wait a minute and try again.";
            } else if (data.error && data.error.includes('timeout')) {
              friendlyError = "The search took too long. Please try again with a more specific location.";
            }
            setSearchError(friendlyError);
            clearInterval(pollInterval);
            clearInterval(timeInterval);
          } else {
            setSearchStatus(data.status);
          }
        } catch (err) {
          console.error('Poll error:', err);
        }
      }, 3000);
    }

    return () => {
      if (pollInterval) clearInterval(pollInterval);
      if (timeInterval) clearInterval(timeInterval);
    };
  }, [searchJobId, searchStatus, searchStartTime]);

  const navigate = (page, scrollTo = null) => { 
    setCurrentPage(page); 
    setInAssessment(false); 
    setShowResults(false); 
    setResultsView('results'); 
    if (scrollTo) {
      // Delay scroll to allow page to render, offset for sticky header
      setTimeout(() => {
        const element = document.getElementById(scrollTo);
        if (element) {
          const headerOffset = 120; // Account for sticky header + some padding
          const elementPosition = element.getBoundingClientRect().top;
          const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
          window.scrollTo({ top: offsetPosition, behavior: 'smooth' });
        }
      }, 100);
    } else {
      window.scrollTo(0, 0); 
    }
  };
  
  const startAssessment = () => {
    setShowUrgentCrisis(false); setShowSoftCrisis(false); setShowMedicalWarning(false); setShowResults(false); setSearchResults(null);
    setSearchStage(null); setSearchJobId(null); setSearchStatus(null); setCurrentQuestion(0); setAnswers({});
    setHelpOpen(false); setInAssessment(true); setResultsView('results'); window.scrollTo(0, 0);
  };

  const handleQuickSearch = (stage) => {
    setQuickSearchOpen(false);
    setSearchStage(stage);
    setShowUrgentCrisis(false); setShowSoftCrisis(false); setShowMedicalWarning(false); setShowResults(true); setSearchResults(null);
    setSearchJobId(null); setSearchStatus(null); setAnswers({});
    setInAssessment(true); setResultsView('search'); window.scrollTo(0, 0); // Go directly to search form
  };

  const exitAssessment = () => { 
    setInAssessment(false); setCurrentPage('home'); setShowUrgentCrisis(false); setShowSoftCrisis(false); 
    setShowMedicalWarning(false); setShowResults(false); setAnswers({}); setCurrentQuestion(0); 
    setHighlightStage(null); setResultsView('results'); 
  };

  // Start background search
  const performSearch = async () => {
    if (!location.trim()) return;
    const stage = searchStage !== null ? searchStage : getStage(answers);
    const stageInfo = stageContent[stage];
    const jobId = generateJobId();
    
    // Build search context from answers
    const seekingFor = answers[1] || 'self';
    const substance = answers[2] || 'general';
    const approach = answers[17] || 'open';
    
    setSearchJobId(jobId);
    setSearchStatus('pending');
    setSearchError(null);
    setSearchResults(null);
    setSearchStartTime(Date.now());
    setElapsedTime(0);

    try {
      // Call background function directly - it returns 202 immediately
      const response = await fetch('/.netlify/functions/search-resources-background', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobId,
          stage,
          stageName: stageInfo.name,
          stageHelps: stageInfo.helps,
          location: location.trim(),
          preference: searchPreference,
          seekingFor,
          substance,
          approach
        })
      });

      // Background functions return 202
      if (response.status !== 202 && !response.ok) {
        throw new Error('Failed to start search');
      }
      
      // Polling will take over from here via useEffect
    } catch (err) {
      setSearchStatus('error');
      setSearchError(err.message || 'Failed to start search');
    }
  };

  const getContext = () => {
    if (inAssessment && !showResults) return { type: 'assessment', data: { currentQuestion, totalQuestions: questions.length, onExit: exitAssessment } };
    if (showResults && resultsView === 'results') { const stage = searchStage !== null ? searchStage : getStage(answers); return { type: 'results', data: { stageName: stageContent[stage].name, view: resultsView, setView: setResultsView } }; }
    if (showResults && resultsView === 'search') return { type: 'search', data: { location, onExit: exitAssessment } };
    if (!inAssessment && currentPage !== 'home') { const titles = { 'stages': 'Levels of Care', 'how-it-works': 'How This Works', 'limitations': 'Our Limitations', 'resources': 'Other Resources', 'contact': 'Contact Us' }; return { type: 'page', data: { title: titles[currentPage] || '' } }; }
    return null;
  };
  const context = getContext();

  // Non-assessment pages
  if (!inAssessment) {
    return (
      <div className="app-wrapper">
        <TopNav currentPage={currentPage} onNavigate={navigate} onStartAssessment={startAssessment} inAssessment={inAssessment} />
        {context && <ContextNav context={context.type} data={context.data} />}
        <main className="main-content">
          {currentPage === 'home' && <LandingPage onStartAssessment={startAssessment} onNavigate={navigate} />}
          {currentPage === 'stages' && <StagesPage onStartAssessment={startAssessment} onQuickSearch={() => setQuickSearchOpen(true)} highlightStage={highlightStage} />}
          {currentPage === 'how-it-works' && <HowItWorksPage onStartAssessment={startAssessment} />}
          {currentPage === 'resources' && <ResourcesPage />}
          {currentPage === 'contact' && <ContactPage />}
        </main>
        <FloatingHelper isOpen={floatingHelpOpen} onToggle={() => setFloatingHelpOpen(!floatingHelpOpen)} />
        <QuickSearchModal 
          isOpen={quickSearchOpen} 
          onClose={() => setQuickSearchOpen(false)} 
          onSelectStage={handleQuickSearch}
        />
      </div>
    );
  }

  // Search view
  if (showResults && resultsView === 'search') {
    const assessedStage = getStage(answers);
    const selectedStage = searchStage !== null ? searchStage : assessedStage;

    // Show loading while searching
    if (searchStatus === 'pending' || searchStatus === 'searching') {
      return (
        <div className="app-wrapper">
          <TopNav currentPage={currentPage} onNavigate={navigate} onStartAssessment={startAssessment} inAssessment={inAssessment} />
          <ContextNav context="search" data={{ location, onExit: exitAssessment }} />
          <main className="main-content"><div className="search-page"><SearchLoading elapsedTime={elapsedTime} status={searchStatus} /></div></main>
        </div>
      );
    }

    // Show results
    if (searchResults) {
      return (
        <div className="app-wrapper">
          <TopNav currentPage={currentPage} onNavigate={navigate} onStartAssessment={startAssessment} inAssessment={inAssessment} />
          <ContextNav context="search" data={{ location, onExit: exitAssessment }} />
          <main className="main-content">
            {showUrgentCrisis && (
              <div className="crisis-banner" style={{maxWidth: '1200px', margin: '0 auto 1.5rem', padding: '0 1.5rem'}}>
                <p>If you are in immediate danger or thinking about harming yourself, please reach out for crisis support now.</p>
                <a href="https://findahelpline.com/" target="_blank" rel="noopener noreferrer" className="findahelpline-btn">
                  <svg className="fah-logo" viewBox="0 0 32 32" width="24" height="24">
                    <ellipse cx="12" cy="14" rx="10" ry="9" fill="#f28c7d"/>
                    <ellipse cx="20" cy="16" rx="10" ry="9" fill="#5ba4a4"/>
                  </svg>
                  <span className="fah-text">find a helpline</span>
                  <span className="fah-arrow">→</span>
                </a>
              </div>
            )}
            {showSoftCrisis && !showUrgentCrisis && (
              <div className="crisis-banner soft" style={{maxWidth: '1200px', margin: '0 auto 1.5rem', padding: '0 1.5rem'}}>
                <p>If you ever need someone to talk to, free confidential support is available.</p>
                <a href="https://findahelpline.com/" target="_blank" rel="noopener noreferrer" className="findahelpline-btn">
                  <svg className="fah-logo" viewBox="0 0 32 32" width="24" height="24">
                    <ellipse cx="12" cy="14" rx="10" ry="9" fill="#f28c7d"/>
                    <ellipse cx="20" cy="16" rx="10" ry="9" fill="#5ba4a4"/>
                  </svg>
                  <span className="fah-text">find a helpline</span>
                  <span className="fah-arrow">→</span>
                </a>
              </div>
            )}
            {showMedicalWarning && (
              <div className="crisis-banner medical" style={{maxWidth: '1200px', margin: '0 auto 1.5rem', padding: '0 1.5rem'}}>
                <p><strong>⚠️ Medical Safety:</strong> You indicated regular use of alcohol or benzodiazepines. Withdrawal from these substances can be medically dangerous. Please consult a healthcare provider before stopping—do not quit suddenly.</p>
              </div>
            )}
            <div className="resource-results-container" id="resource-results-container">
              <div className="resource-results-header">
                <div className="results-header-top">
                  <div>
                    <h1>Resources for You</h1>
                    <p className="results-context">Based on {stageContent[selectedStage].name} in {location}</p>
                  </div>
                  <button 
                    onClick={() => exportToPDF('resource-results-container', `substance-support-navigator-${location.replace(/\s+/g, '-').toLowerCase()}.pdf`)}
                    className="secondary-button pdf-button"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>
                    </svg>
                    Save as PDF
                  </button>
                </div>
              </div>
              {(searchResults.introduction || searchResults.additionalNotes) && (
                <div className="results-insights">
                  <div className="insights-header">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="24" height="24">
                      <circle cx="12" cy="12" r="10"/>
                      <path d="M12 16v-4M12 8h.01"/>
                    </svg>
                    <h2>What We Found</h2>
                  </div>
                  <div className="insights-content">
                    {searchResults.introduction && <p>{stripCitations(searchResults.introduction)}</p>}
                    {searchResults.additionalNotes && <p>{stripCitations(searchResults.additionalNotes)}</p>}
                  </div>
                </div>
              )}
              {searchResults.categories && searchResults.categories.map((cat, idx) => (
                <div key={idx} className="resource-category">
                  <h2>{stripCitations(cat.name)}</h2>
                  <div className="resource-list">
                    {cat.resources && cat.resources.map((r, rIdx) => (
                      <div key={rIdx} className="resource-card">
                        <div className="resource-card-header"><h3>{stripCitations(r.name)}</h3>{r.type && <span className="resource-type">{r.type}</span>}</div>
                        <p className="resource-description">{stripCitations(r.description)}</p>
                        {r.notes && <p className="resource-notes">{stripCitations(r.notes)}</p>}
                        <div className="resource-links">
                          <button 
                            className="resource-detail-button"
                            onClick={() => {
                              setDetailResource(r);
                              setDetailModalOpen(true);
                            }}
                          >
                            More Detail
                          </button>
                          {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="resource-link-button">Visit Website</a>}
                          {r.phone && 
                            r.phone.trim() !== '' && 
                            !r.phone.toLowerCase().includes('not specified') && 
                            !r.phone.toLowerCase().includes('n/a') && 
                            !r.phone.toLowerCase().includes('contact') && 
                            !r.phone.toLowerCase().includes('website') && 
                            !r.phone.toLowerCase().includes('see ') && 
                            !r.phone.toLowerCase().includes('visit') && 
                            !r.phone.toLowerCase().includes('available') && 
                            r.phone.match(/\d/) && (
                            <a href={`tel:${r.phone.replace(/\s/g, '')}`} className="resource-phone-link">{r.phone}</a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              
              {/* Stage info section - moved from results summary */}
              <div className="results-stage-info">
                <div className="stage-info-header">
                  <h2>About Your Results: {stageContent[selectedStage].name}</h2>
                  <p className="stage-positioning">{stageContent[selectedStage].positioning}</p>
                </div>
                <div className="stage-info-details">
                  <div className="stage-info-card">
                    <h3>What often helps at this level</h3>
                    <ul>
                      {stageContent[selectedStage].helps.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="stage-info-card">
                    <h3>What to watch for</h3>
                    <ul>
                      {stageContent[selectedStage].monitor.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>
                <p className="stage-disclaimer">This is not a diagnosis. Only a healthcare professional can assess your specific situation.</p>
              </div>
              
              <div className="diy-search-section"><h2>Want to search yourself?</h2><p>Try these search terms for more options:</p><button className="secondary-button" onClick={() => setSearchPromptsOpen(true)}>View Search Prompts</button></div>
              <div className="resource-results-footer">
                <div className="results-caveat"><p>These are options to explore, not recommendations. Please verify before contacting any provider.</p></div>
                <div className="results-actions">
                  <button 
                    onClick={() => exportToPDF('resource-results-container', `substance-support-navigator-${location.replace(/\s+/g, '-').toLowerCase()}.pdf`)}
                    className="secondary-button pdf-button"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>
                    </svg>
                    Save as PDF
                  </button>
                  <button onClick={() => { setSearchResults(null); setSearchJobId(null); setSearchStatus(null); }} className="secondary-button">Search Again</button>
                  <button onClick={exitAssessment} className="primary-button">Done</button>
                </div>
              </div>
            </div>
          </main>
          <SearchPromptsPanel stage={selectedStage} location={location} isOpen={searchPromptsOpen} onClose={() => setSearchPromptsOpen(false)} />
          <ResourceDetailModal 
            resource={detailResource}
            stageName={stageContent[selectedStage].name}
            location={location}
            isOpen={detailModalOpen}
            onClose={() => { setDetailModalOpen(false); setDetailResource(null); }}
          />
        </div>
      );
    }

    // Search form
    return (
      <div className="app-wrapper">
        <TopNav currentPage={currentPage} onNavigate={navigate} onStartAssessment={startAssessment} inAssessment={inAssessment} />
        <ContextNav context="search" data={{ location, onExit: exitAssessment }} />
        <main className="main-content">
          <div className="search-page">
            <div className="search-form-container">
              <h1>Find Resources</h1>
              <p className="search-intro">We'll search for real treatment programs, therapists, support groups, and services in your area.</p>
              <div className="search-form">
                <div className="form-group"><label>Where are you located?</label><input type="text" placeholder="City, region, or country" value={location} onChange={(e) => setLocation(e.target.value)} className="location-input"/></div>
                <StageSelector selectedStage={selectedStage} assessedStage={assessedStage} onSelect={(s) => setSearchStage(s)}/>
                <div className="form-group">
                  <label>Type of support:</label>
                  <div className="preference-options">
                    {['both', 'local', 'remote'].map(pref => <button key={pref} className={`preference-option ${searchPreference === pref ? 'selected' : ''}`} onClick={() => setSearchPreference(pref)}><span className="preference-icon">{pref === 'both' ? '🌐' : pref === 'local' ? '📍' : '💻'}</span><span>{pref === 'both' ? 'Both' : pref === 'local' ? 'In-person' : 'Remote'}</span></button>)}
                  </div>
                </div>
                {searchError && <div className="search-error"><p>{searchError}</p><button className="text-button" onClick={() => setSearchPromptsOpen(true)}>Try DIY search prompts →</button></div>}
                <button className="primary-button large full-width" onClick={performSearch} disabled={!location.trim()}>Search for Resources</button>
                <div className="search-note"><p>This comprehensive search can take 120+ seconds. Please be patient.</p></div>
              </div>
            </div>
          </div>
        </main>
        <SearchPromptsPanel stage={selectedStage} location={location} isOpen={searchPromptsOpen} onClose={() => setSearchPromptsOpen(false)} />
      </div>
    );
  }

  // Results summary
  if (showResults && resultsView === 'results') {
    const stage = getStage(answers);
    const content = stageContent[stage];
    return (
      <div className="app-wrapper">
        <TopNav currentPage={currentPage} onNavigate={navigate} onStartAssessment={startAssessment} inAssessment={inAssessment} />
        <ContextNav context="results" data={{ stageName: content.name, view: resultsView, setView: setResultsView }} />
        <main className="main-content">
          <div className="results-page">
            {showUrgentCrisis && (
              <div className="crisis-banner">
                <p>If you are in immediate danger or thinking about harming yourself, please reach out for crisis support now.</p>
                <a href="https://findahelpline.com/" target="_blank" rel="noopener noreferrer" className="findahelpline-btn">
                  <svg className="fah-logo" viewBox="0 0 32 32" width="24" height="24">
                    <ellipse cx="12" cy="14" rx="10" ry="9" fill="#f28c7d"/>
                    <ellipse cx="20" cy="16" rx="10" ry="9" fill="#5ba4a4"/>
                  </svg>
                  <span className="fah-text">find a helpline</span>
                  <span className="fah-arrow">→</span>
                </a>
              </div>
            )}
            {showSoftCrisis && !showUrgentCrisis && (
              <div className="crisis-banner soft">
                <p>If you ever need someone to talk to, free confidential support is available.</p>
                <a href="https://findahelpline.com/" target="_blank" rel="noopener noreferrer" className="findahelpline-btn">
                  <svg className="fah-logo" viewBox="0 0 32 32" width="24" height="24">
                    <ellipse cx="12" cy="14" rx="10" ry="9" fill="#f28c7d"/>
                    <ellipse cx="20" cy="16" rx="10" ry="9" fill="#5ba4a4"/>
                  </svg>
                  <span className="fah-text">find a helpline</span>
                  <span className="fah-arrow">→</span>
                </a>
              </div>
            )}
            {showMedicalWarning && (
              <div className="crisis-banner medical">
                <p><strong>⚠️ Medical Safety:</strong> You indicated regular use of alcohol or benzodiazepines. Withdrawal from these substances can be medically dangerous. Please consult a healthcare provider before stopping—do not quit suddenly.</p>
              </div>
            )}
            
            <div className="results-top">
              <div className="results-main">
                <div className="results-header"><span className="results-label">Your Results</span><h1>{content.name}</h1></div>
                <div className="results-positioning"><p>{content.positioning}</p></div>
                {content.urgent && <div className="urgent-notice"><p>We encourage you to seek professional evaluation soon.</p></div>}
              </div>
              <div className="results-cta-box">
                <button className="build-report-button" onClick={() => setResultsView('search')}>Build My Report →</button>
                <h3>Find Resources</h3>
                <p>We will build you a report with options in your area.</p>
              </div>
            </div>
            
            <div className="results-details">
              <div className="results-section"><h2>What often helps</h2><ul>{content.helps.map((item, idx) => <li key={idx}>{item}</li>)}</ul></div>
              <div className="results-section"><h2>What to watch for</h2><ul>{content.monitor.map((item, idx) => <li key={idx}>{item}</li>)}</ul></div>
            </div>
            
            <div className="results-footer"><button className="text-button" onClick={() => navigate('stages')}>View all levels of care →</button><p className="disclaimer">This is not a diagnosis. Please consult a healthcare provider for clinical assessment.</p></div>
          </div>
        </main>
      </div>
    );
  }

  // Assessment - All questions on one page
  // Count answers, but for location question check if it's a non-empty string
  const answeredCount = questions.filter(q => {
    const answer = answers[q.id];
    if (q.type === 'location') {
      return answer && answer.trim() !== '';
    }
    return answer !== undefined;
  }).length;
  const allAnswered = answeredCount === questions.length;
  
  const handleSingleAnswer = (questionId, value) => {
    const newAnswers = { ...answers, [questionId]: value };
    setAnswers(newAnswers);
    
    // Check safety gate for question 21 (self-harm)
    const q = questions.find(q => q.id === questionId);
    if (q && q.safetyGate) {
      if (value >= 2) {
        setShowUrgentCrisis(true);
        setShowSoftCrisis(false);
      } else if (value === 1) {
        setShowSoftCrisis(true);
        setShowUrgentCrisis(false);
      } else {
        setShowSoftCrisis(false);
        setShowUrgentCrisis(false);
      }
    }
    
    // Check medical gate for question 18 (alcohol/benzo use)
    if (q && q.medicalGate) {
      if (value >= 2) {
        setShowMedicalWarning(true);
      } else {
        setShowMedicalWarning(false);
      }
    }
  };
  
  const handleSubmitAssessment = async () => {
    if (!allAnswered) return;
    
    // Get stage and location from answers
    const stage = getStage(answers);
    const locationValue = answers[23]; // Question 23 is location
    const searchPref = answers[22] || 'both'; // Question 22 is search preference
    
    setSearchStage(stage);
    setHighlightStage(stage);
    setLocation(locationValue);
    setSearchPreference(searchPref);
    setShowResults(true);
    setResultsView('search'); // Skip the results summary, go straight to search
    
    // Start the search immediately
    const stageInfo = stageContent[stage];
    const jobId = generateJobId();
    
    // Build search context from answers
    const seekingFor = answers[1] || 'self';
    const substance = answers[2] || 'general';
    const approach = answers[17] || 'open';
    
    setSearchJobId(jobId);
    setSearchStatus('pending');
    setSearchError(null);
    setSearchResults(null);
    setSearchStartTime(Date.now());
    setElapsedTime(0);

    try {
      const response = await fetch('/.netlify/functions/search-resources-background', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobId,
          stage,
          stageName: stageInfo.name,
          stageHelps: stageInfo.helps,
          location: locationValue.trim(),
          preference: searchPref,
          seekingFor,
          substance,
          approach
        })
      });

      if (response.status !== 202 && !response.ok) {
        throw new Error('Failed to start search');
      }
      
      // Polling will take over from here via useEffect
    } catch (err) {
      setSearchStatus('error');
      setSearchError(err.message || 'Failed to start search');
    }
    
    window.scrollTo(0, 0);
  };

  // Get the right options for each question type
  const getOptionsForQuestion = (q) => {
    if (q.type === 'seeking') return seekingSupportOptions;
    if (q.type === 'substance') return substanceOptions;
    if (q.type === 'duration') return durationOptions;
    if (q.type === 'approach') return approachOptions;
    if (q.type === 'withdrawal-risk') return withdrawalRiskOptions;
    if (q.type === 'search-preference') return searchPreferenceOptions;
    if (q.type === 'location') return []; // handled separately as text input
    return scaleOptions;
  };

  return (
    <div className="app-wrapper">
      <TopNav currentPage={currentPage} onNavigate={navigate} onStartAssessment={startAssessment} inAssessment={inAssessment} />
      <div className="assessment-header-bar">
        <div className="assessment-header-content">
          <span className="assessment-progress-text">{answeredCount} of {questions.length} answered</span>
          <button onClick={exitAssessment} className="context-exit">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
              <path d="M6 18L18 6M6 6l12 12"/>
            </svg>
            Exit
          </button>
        </div>
      </div>
      <main className="main-content">
        <div className="assessment-single-page">
          <div className="assessment-intro">
            <h1>Assessment</h1>
            <p>Answer each question based on the current situation. There are no right or wrong answers—this helps us find the most relevant resources.</p>
          </div>
          
          <div className="questions-list">
            {questions.map((q, idx) => (
              <div key={q.id} className={`question-row ${answers[q.id] !== undefined && answers[q.id] !== '' ? 'answered' : ''}`}>
                <div className="question-number">{idx + 1}</div>
                <div className="question-content">
                  <div className="question-header">
                    <p className="question-text-inline">{q.text}</p>
                  </div>
                  {q.subtext && <p className="question-subtext-inline">{q.subtext}</p>}
                  {q.type === 'location' ? (
                    <div className="answer-location-input">
                      <input
                        type="text"
                        placeholder="e.g., San Francisco, CA or London, UK"
                        value={answers[q.id] || ''}
                        onChange={(e) => handleSingleAnswer(q.id, e.target.value)}
                        className="location-input-field"
                      />
                    </div>
                  ) : (
                    <div className="answer-options-text">
                      {getOptionsForQuestion(q).map((option) => (
                        <button 
                          key={option.value} 
                          className={`answer-option-text ${answers[q.id] === option.value ? 'selected' : ''}`}
                          onClick={() => handleSingleAnswer(q.id, option.value)}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  )}
                  <button 
                    className="question-help-icon" 
                    onClick={() => { setHelpQuestionIndex(idx); setHelpOpen(true); }}
                    title="Get help with this question"
                  >
                    <span className="help-icon-text">?</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
          
          <div className="assessment-submit">
            <button 
              className={`primary-button large ${!allAnswered ? 'disabled' : ''}`}
              onClick={handleSubmitAssessment}
              disabled={!allAnswered}
            >
              {allAnswered ? 'Find Resources →' : `Answer all questions (${answeredCount}/${questions.length})`}
            </button>
            <p className="assessment-note">Your answers are private and never stored.</p>
          </div>
        </div>
      </main>
      <HelpPanel isOpen={helpOpen} onClose={() => setHelpOpen(false)} question={helpQuestionIndex + 1} questionText={questions[helpQuestionIndex].text} />
    </div>
  );
}

export default App;
