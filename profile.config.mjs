// Everything the panels say lives here. Edit, then run:  node scripts/build.mjs
export default {
  name: 'Afaq Haider',
  role: 'Senior Full-Stack Developer',
  tagline: 'TypeScript, Node.js and React. Production SaaS, built and run end to end.',

  // The two points joined by the arc on the hero globe. `pulses` is how many
  // times the link animates after the page loads (one pulse every 8 seconds);
  // use 'infinite' to keep it going forever.
  link: {
    pulses: 15,
    from: { label: 'Islamabad', note: 'where I build, UTC+5', lat: 33.6844, lon: 73.0479 },
    to: { label: 'United Kingdom', note: 'where it runs in production', lat: 53.48, lon: -2.24 },
  },

  about: {
    statement: 'I take platforms from first commit to production and keep them running: frontend, backend, infrastructure, security and logging.',
    facts: [
      ['Based in', 'Islamabad, Pakistan'],
      ['Working hours', 'UK and EU business hours'],
      ['Experience', '5+ years shipping to production'],
      ['Focus', 'Insurtech, fintech and AI tooling'],
    ],
  },

  // Newest first. `current: true` marks the role you hold now.
  experience: [
    { years: '2023 – now', role: 'Senior Full-Stack Developer', where: 'Designway, building the -Sure suite', current: true },
    { years: '2020 – 2022', role: 'Full-Stack Developer', where: 'New Work Enterprise OÜ, Estonia' },
    { years: '2020 – 2023', role: 'Freelance Full-Stack Developer', where: '50+ clients on Upwork and Fiverr' },
  ],

  // Two stack tiles. A leading * marks a core tool (drawn with a warm tick).
  stack: [
    {
      file: 'stack-product',
      title: 'Product stack',
      groups: [
        ['Interface', ['*React', 'Next.js', 'Vite', 'Electron', 'Swift']],
        ['Services', ['*TypeScript', '*Node.js', 'Express', 'OAuth 2.0', 'JWT']],
        ['Data', ['*PostgreSQL', 'Supabase', 'MySQL', 'MS SQL']],
      ],
    },
    {
      file: 'stack-platform',
      title: 'Platform and AI',
      groups: [
        ['Cloud', ['*AWS', 'Vercel', 'Heroku', 'Cloudflare']],
        ['Integrations', ['Stripe', 'Microsoft Graph', 'Amazon SES', 'Voiso']],
        ['AI', ['*Claude API', '*MCP servers', 'Claude Code', 'Whisper']],
      ],
    },
  ],

  // Four work tiles, laid out two by two. `live: true` draws the warm status dot.
  work: [
    {
      file: 'work-sure-suite',
      title: 'The -Sure suite',
      status: 'In production',
      live: true,
      body: 'Seven SaaS platforms for a UK insurance group, built and run end to end: payments, customer document portals, debt recovery automation, lead distribution and monitoring.',
      tags: ['DocuSure', 'DebtSure', 'RenSure', 'RenSure SME', 'PremSure', 'LeadSure', 'HealthSure'],
    },
    {
      file: 'work-healthsure',
      title: 'HealthSure',
      status: 'Internal platform',
      live: true,
      body: 'Central monitoring for the suite. A shared Express middleware reports every app to one dashboard with health checks, alerts and cron tracking, and an MCP server lets Claude query all of it.',
      tags: ['Express', 'npm package', 'React', 'MCP server'],
    },
    {
      file: 'work-ai-assistant',
      title: 'AI Assistant',
      status: 'Personal build',
      body: 'A macOS assistant that lives in the notch. Written in Swift with Claude Code as its engine: wake word and hotkeys, screen awareness, memory and a full action log.',
      tags: ['Swift', 'macOS', 'Claude Code'],
    },
    {
      file: 'work-jarvis',
      title: 'Jarvis',
      status: 'Personal build',
      body: 'A voice-and-vision trading copilot in Electron. A hotkey sends the chart to Claude Vision, runs a six-point checklist and speaks the verdict. Trades are journaled in Supabase with pgvector search.',
      tags: ['Claude Vision', 'Whisper', 'ElevenLabs', 'pgvector'],
    },
  ],

  closing: {
    line: 'Open to remote work and new builds.',
    note: 'I work UK and EU business hours.',
  },

  // One button image per entry. Point them at your pages in README.md.
  buttons: [
    { file: 'btn-linkedin', label: 'LinkedIn' },
    { file: 'btn-upwork', label: 'Upwork' },
    { file: 'btn-website', label: 'Website' },
    { file: 'btn-email', label: 'Email' },
  ],
};
