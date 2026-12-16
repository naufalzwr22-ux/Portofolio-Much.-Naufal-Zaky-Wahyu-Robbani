import type { YellowCreativePortfolio } from '../types/portfolio';

export const DEFAULT_PORTFOLIO: YellowCreativePortfolio = {
  version: 2,
  personal: {
    initials: 'NZ',
    fullName: 'Much. Naufal Zaky Wahyu Robbani',
    professionalTitle: 'Graphic Designer & Video Editor',
    professionalDescription:
      'Creative Visual Designer | Video Editor | Photo Editing | Visual Content Creation',
    education: "Bachelor's Degree in English Education",
    creativeInterests: [
      'Graphic Design',
      'Video Editing',
      'Photo Editing',
      'Photography',
      'Social Media Content Creation',
      'Visual Storytelling',
      'Digital Visual Communication',
    ],
    aboutTitle: 'Behind the Creativity',
    aboutBody:
      "Hello, I'm Naufal.\n\nI'm a creative individual with an academic background in English Education and a strong interest in visual communication. My creative journey involves exploring photography, photo editing, graphic design, and digital content creation.\n\nI enjoy experimenting with visual concepts and transforming ordinary ideas into engaging creative outputs. I'm particularly interested in combining visual composition, storytelling, and thoughtful design to communicate messages effectively while continuously developing my creative skills.",
    showPhotoInAbout: false,
  },
  hero: {
    sectionLabel: 'CREATIVE PORTFOLIO 2026',
    headlineLines: ['Designing Visuals.', 'Editing Stories.', 'Creating Impact.'],
    highlightedWords: 'Visuals., Stories., Impact.',
    supportingDescription:
      "I'm Naufal, a creative visual enthusiast focused on graphic design, video editing, photo editing, and visual content creation. I love turning ideas into meaningful visual experiences.",
    exploreButtonLabel: 'Explore My Work',
    contactButtonLabel: 'Contact Me',
    layout: 'text-left',
  },
  profilePhoto: {
    mediaRef: '',
    zoom: 1,
    offsetX: 0,
    offsetY: 0,
    altText: 'Portrait photograph of Much. Naufal Zaky Wahyu Robbani',
  },
  projects: [
    {
      id: 'proj-graphic-01',
      title: 'Editorial Poster & Brand Layout Study',
      category: 'Graphic Design',
      contextLabel: 'Personal Project',
      shortDescription:
        'A Swiss-inspired typographic poster series exploring hierarchy, negative space, and yellow accent balance.',
      toolsUsed: 'Add your design tools',
      overview:
        'YOUR PROJECT HERE — Replace this placeholder with your graphic design case study, poster layout, or brand identity exploration.',
      creativeObjective:
        'Demonstrate structured grid composition, confident display typography, and high-contrast visual hierarchy.',
      role: 'Graphic Designer (Concept, Layout & Typography)',
      creativeProcess:
        'Started with thumbnail grid sketches, tested proportional type scales, and refined color contrast using yellow as a focal anchor.',
      coverMediaRef: '',
      additionalMediaRefs: [],
      videoUrl: '',
      beforeMediaRef: '',
      afterMediaRef: '',
      processNotes:
        'Document your initial rough draft, grid adjustments, and final print or digital mockup choices here.',
      typographyDetails: 'Bold display headings paired with clean geometric sans-serif body copy.',
      colorPalette: ['#FFD43B', '#202020', '#FFF9E8'],
      featured: true,
      isPlaceholder: true,
    },
    {
      id: 'proj-video-short-cinematic',
      title: 'Cinematic Reels — Visual Storytelling',
      category: 'Video Editing',
      videoFormat: 'short-vertical',
      contextLabel: 'Cinematic Video',
      shortDescription:
        'Vertical 9:16 cinematic reel focused on pacing, atmospheric color, and expressive transitions.',
      toolsUsed: 'Add your video editing software',
      overview:
        'YOUR PROJECT HERE — Upload a vertical 9:16 cinematic reel file (MP4, MOV, WebM) or paste a YouTube Shorts / Vimeo link.',
      creativeObjective:
        'Create strong visual mood and viewer retention through rhythmic cuts, framing, and cinematic grading.',
      role: 'Video Editor (Cinematic Cutting, Pacing & Color)',
      creativeProcess:
        'Selected dramatic visual sequences, synced cuts to audio peaks, and refined color contrast for vertical screens.',
      coverMediaRef: '',
      additionalMediaRefs: [],
      videoUrl: '',
      beforeMediaRef: '',
      afterMediaRef: '',
      processNotes:
        'Explain your shot selection, pacing rhythm, and cinematic color look for this vertical reel.',
      typographyDetails: 'Minimalist vertical title cards.',
      colorPalette: ['#F5C542', '#202020', '#FAFAF7'],
      featured: false,
      isPlaceholder: true,
    },
    {
      id: 'proj-video-short-doc',
      title: 'Simple Documentation — Vertical Reel',
      category: 'Video Editing',
      videoFormat: 'short-vertical',
      contextLabel: 'Simple Documentation',
      shortDescription:
        'Clean vertical 9:16 documentation edit capturing authentic moments, clear flow, and natural storytelling.',
      toolsUsed: 'Add your video editing software',
      overview:
        'YOUR PROJECT HERE — Upload a vertical simple documentation reel (MP4, MOV, WebM) or link a short clip.',
      creativeObjective:
        'Present real moments clearly and concisely in vertical format without over-complicating the edit.',
      role: 'Video Editor (Assembly Cut & Story Flow)',
      creativeProcess:
        'Organized raw clips chronologically, trimmed pauses for crisp flow, and balanced ambient audio.',
      coverMediaRef: '',
      additionalMediaRefs: [],
      videoUrl: '',
      beforeMediaRef: '',
      afterMediaRef: '',
      processNotes:
        'Share how you structured real-life footage into a clean, engaging vertical documentation piece.',
      typographyDetails: 'Clean subtitle & timestamp captions.',
      colorPalette: ['#FFD43B', '#202020', '#FFF9E8'],
      featured: false,
      isPlaceholder: true,
    },
    {
      id: 'proj-video-long-01',
      title: 'Long-Form Storytelling — Horizontal Edit',
      category: 'Video Editing',
      videoFormat: 'long-horizontal',
      contextLabel: 'Long-Form Edit',
      shortDescription:
        'Widescreen 16:9 horizontal edit built around narrative structure, B-roll layering, and audio continuity.',
      toolsUsed: 'Add your video editing software',
      overview:
        'YOUR PROJECT HERE — Upload a horizontal 16:9 long-form video edit or paste a YouTube / Vimeo link.',
      creativeObjective:
        'Sustain narrative clarity and audience engagement across an extended horizontal timeline.',
      role: 'Video Editor (Narrative Assembly, Sound & Pacing)',
      creativeProcess:
        'Built an A-roll story spine, layered contextual B-roll, and mixed dialogue, SFX, and background music.',
      coverMediaRef: '',
      additionalMediaRefs: [],
      videoUrl: '',
      beforeMediaRef: '',
      afterMediaRef: '',
      processNotes:
        'Document your timeline structure, chapter pacing, and sound design decisions for horizontal viewing.',
      typographyDetails: 'Clean widescreen lower-thirds and chapter cards.',
      colorPalette: ['#202020', '#F5C542', '#FAFAF7'],
      featured: false,
      isPlaceholder: true,
    },
    {
      id: 'proj-photo-01',
      title: 'Color Tone & Retouching Study',
      category: 'Photo Editing',
      contextLabel: 'Practice Project',
      shortDescription:
        'Before-and-after color correction, exposure recovery, and subtle skin/texture retouching.',
      toolsUsed: 'Add your photo editing software',
      overview:
        'YOUR PROJECT HERE — Upload your original "Before" photograph and final "After" edited photograph to activate the interactive comparison slider.',
      creativeObjective:
        'Enhance mood, dynamic range, and tonal consistency while keeping textures natural and authentic.',
      role: 'Photo Editor (Color Correction & Retouching)',
      creativeProcess:
        'Balanced highlights and shadows first, corrected white balance, then applied selective color grading and clean detail retouching.',
      coverMediaRef: '',
      additionalMediaRefs: [],
      videoUrl: '',
      beforeMediaRef: '',
      afterMediaRef: '',
      processNotes:
        'Upload both Before and After photos in Edit Portfolio Mode to compare the unedited frame side-by-side.',
      typographyDetails: 'Clean editorial metadata captioning.',
      colorPalette: ['#FFD43B', '#FFF2BF', '#202020'],
      featured: false,
      isPlaceholder: true,
    },
    {
      id: 'proj-photography-01',
      title: 'Urban Light & Framing Series',
      category: 'Photography',
      contextLabel: 'Personal Project',
      shortDescription:
        'Exploring natural light, architectural lines, and candid storytelling through thoughtful composition.',
      toolsUsed: 'Add your camera or lens details',
      overview:
        'YOUR PROJECT HERE — Showcase your original photography series, street frames, or portrait lighting studies.',
      creativeObjective:
        'Capture honest atmosphere and compelling geometric framing using available light.',
      role: 'Photographer & Colorist',
      creativeProcess:
        'Scouted natural light angles, composed frames with rule-of-thirds balance, and curated a cohesive visual set.',
      coverMediaRef: '',
      additionalMediaRefs: [],
      videoUrl: '',
      beforeMediaRef: '',
      afterMediaRef: '',
      processNotes:
        'Add notes about lighting conditions, camera settings, or your visual storytelling intent.',
      typographyDetails: 'Clean caption typography.',
      colorPalette: ['#202020', '#777777', '#FFD43B'],
      featured: true,
      isPlaceholder: true,
    },
    {
      id: 'proj-social-01',
      title: 'Visual Carousel & Campaign Concept',
      category: 'Social Media Content',
      contextLabel: 'Practice Project',
      shortDescription:
        'Multi-slide digital storytelling format designed for clarity, swipe engagement, and brand consistency.',
      toolsUsed: 'Add your content creation tools',
      overview:
        'YOUR PROJECT HERE — Present your Instagram carousels, short vertical video covers, or digital campaign templates.',
      creativeObjective:
        'Communicate ideas clearly in mobile-first frames with scannable typography and cohesive visual rhythm.',
      role: 'Visual Content Creator',
      creativeProcess:
        'Outlined the hook slide, structured digestible visual slides, and unified color accents across the sequence.',
      coverMediaRef: '',
      additionalMediaRefs: [],
      videoUrl: '',
      beforeMediaRef: '',
      afterMediaRef: '',
      processNotes:
        'Upload individual carousel slides under Additional Media inside Edit Portfolio Mode.',
      typographyDetails: 'High-legibility mobile display hierarchy.',
      colorPalette: ['#FFD43B', '#FFFFFF', '#202020'],
      featured: false,
      isPlaceholder: true,
    },
  ],
  skillGroups: [
    {
      id: 'sg-graphic',
      category: 'GRAPHIC DESIGN',
      items: [
        { id: 'sk-g1', name: 'Layout Design', description: 'Structured multi-element grids and visual balance.', proficiencyLabel: '' },
        { id: 'sk-g2', name: 'Visual Composition', description: 'Focal hierarchy, spacing, and focal rhythm.', proficiencyLabel: '' },
        { id: 'sk-g3', name: 'Typography', description: 'Expressive type pairing and readable hierarchy.', proficiencyLabel: '' },
        { id: 'sk-g4', name: 'Color Theory', description: 'Intentional palette contrast and mood control.', proficiencyLabel: '' },
        { id: 'sk-g5', name: 'Branding', description: 'Cohesive visual identity systems and motifs.', proficiencyLabel: '' },
        { id: 'sk-g6', name: 'Social Media Design', description: 'Scroll-stopping carousels and digital layouts.', proficiencyLabel: '' },
      ],
    },
    {
      id: 'sg-video',
      category: 'VIDEO EDITING',
      items: [
        { id: 'sk-v1', name: 'Video Cutting', description: 'Clean rhythmic cuts and narrative pacing.', proficiencyLabel: '' },
        { id: 'sk-v2', name: 'Video Transitions', description: 'Motivated movement and seamless scene flow.', proficiencyLabel: '' },
        { id: 'sk-v3', name: 'Visual Storytelling', description: 'Structuring clips into clear emotional arcs.', proficiencyLabel: '' },
        { id: 'sk-v4', name: 'Video Composition', description: 'Framing, aspect ratios, and visual continuity.', proficiencyLabel: '' },
        { id: 'sk-v5', name: 'Short-form Content Editing', description: 'Engaging vertical reels and concise edits.', proficiencyLabel: '' },
      ],
    },
    {
      id: 'sg-photo',
      category: 'PHOTO EDITING',
      items: [
        { id: 'sk-p1', name: 'Photo Retouching', description: 'Natural cleanup while preserving authentic detail.', proficiencyLabel: '' },
        { id: 'sk-p2', name: 'Color Correction', description: 'Accurate white balance, exposure, and tones.', proficiencyLabel: '' },
        { id: 'sk-p3', name: 'Image Enhancement', description: 'Clarity, sharpness, and dynamic range refinement.', proficiencyLabel: '' },
        { id: 'sk-p4', name: 'Photo Manipulation', description: 'Creative compositing and conceptual visuals.', proficiencyLabel: '' },
      ],
    },
    {
      id: 'sg-content',
      category: 'CONTENT CREATION',
      items: [
        { id: 'sk-c1', name: 'Visual Content', description: 'Unified aesthetics across still and motion formats.', proficiencyLabel: '' },
        { id: 'sk-c2', name: 'Digital Content', description: 'Audience-focused communication for web and social.', proficiencyLabel: '' },
        { id: 'sk-c3', name: 'Social Media Assets', description: 'Adaptable templates, covers, and campaign visuals.', proficiencyLabel: '' },
      ],
    },
  ],
  softwareTools: [
    {
      id: 'sw-1',
      domain: 'Graphic Design',
      name: 'Add your design software',
      note: 'Click Edit Portfolio to add tools you personally use.',
      isPlaceholder: true,
    },
    {
      id: 'sw-2',
      domain: 'Video Editing',
      name: 'Add your video editing software',
      note: 'Click Edit Portfolio to list your editing software.',
      isPlaceholder: true,
    },
    {
      id: 'sw-3',
      domain: 'Photo Editing',
      name: 'Add your photo editing software',
      note: 'Click Edit Portfolio to list your retouching & grading tools.',
      isPlaceholder: true,
    },
  ],
  processSteps: [
    {
      id: 'ps-1',
      number: '01',
      title: 'DISCOVER',
      description: 'Understanding the project brief, audience, objectives, and creative direction.',
    },
    {
      id: 'ps-2',
      number: '02',
      title: 'PLAN',
      description: 'Developing visual concepts, references, composition, and creative strategy.',
    },
    {
      id: 'ps-3',
      number: '03',
      title: 'CREATE',
      description: 'Designing, editing, refining, and producing the visual content.',
    },
    {
      id: 'ps-4',
      number: '04',
      title: 'DELIVER',
      description: 'Presenting the final creative output and reviewing its quality.',
    },
  ],
  contact: {
    headline: "Let's Create Something Great Together.",
    supportingText:
      "I'm always interested in creative opportunities, collaborations, and new challenges.",
    email: '',
    whatsapp: '',
    linkedin: '',
    instagram: '',
    behance: '',
    otherLink: '',
    ctaButtonLabel: 'Send a Message',
  },
  appearance: {
    primaryYellow: '#FFD43B',
    secondaryYellow: '#F5C542',
    backgroundColor: '#FFF9E8',
    textColor: '#202020',
    radius: 'editorial',
    typography: 'editorial-bricolage',
  },
};
