export type PersonaKind = "LOVED_ONE" | "COMPANION";

export type CompanionStyle =
  | "WARM_MOTHER"
  | "PROTECTIVE_FATHER"
  | "WISE_MENTOR"
  | "PLAYFUL_FRIEND"
  | "SOFT_PARTNER"
  | "MOTIVATIONAL_COACH";

/** One voice profile per persona — `GET|PUT|DELETE /personas/:id/voice-profile`. */
export type VoiceProfile = {
  id: string;
  userId: string;
  personaId: string;
  name: string;
  sampleUrl: string | null;
  provider: string | null;
  settings: Record<string, unknown> | null;
  createdAt: string;
};

// ── Adaptive voice profile types ──────────────────────────────────────────────

export type EmotionModulation = {
  rateMultiplier: number;
  pitchOffset: number;
  breathiness: number;
  pauseDensity: number;
  energy: number;
  warmth: number;
};

export type ProsodyProfile = {
  pauseDensity: number;
  cadenceVariability: number;
  emphasisPattern: "head" | "tail" | "distributed";
  breathRate: number;
  fillerWords: string[];
  naturalPauses: boolean;
};

export type SynthesisConfig = {
  provider: "web-speech" | "qwen-tts" | "elevenlabs" | "custom";
  streamingEnabled: boolean;
  chunkSizeMs: number;
  firstChunkTargetMs: number;
  interruptible: boolean;
  sampleRate: number;
  encoding: "pcm16" | "mp3" | "opus";
  model?: string;
};

export type ModulationSettingsPayload = {
  pitch: number;
  speed: number;
  warmth: number;
  expressiveness: number;
  breathiness: number;
  clarity: number;
  resonance: number;
  energy: number;
  pauseDensity: number;
  emotionalIntensity: number;
};

export type VoiceCharacteristics = {
  genderExpression: "masculine" | "feminine" | "androgynous";
  ageRange: "child" | "teen" | "young-adult" | "adult" | "mature" | "elderly";
  speakingRhythm: "deliberate" | "flowing" | "staccato" | "variable";
  conversationalEnergy: "calm" | "moderate" | "animated" | "intense";
  humorStyle: "dry" | "warm" | "playful" | "absent";
  accent: string;
  warmthLevel: number;
  dominance: number;
  pitchBehavior: "stable" | "expressive" | "rising" | "falling";
};

export type AdaptiveVoiceSettings = {
  emotionTuning: Record<string, EmotionModulation>;
  prosodyProfile: ProsodyProfile;
  synthesisConfig: SynthesisConfig;
  modulationSettings: ModulationSettingsPayload;
  voiceCharacteristics: VoiceCharacteristics;
  embeddingRef?: string;
  lastInferredAt?: string;
  inferenceVersion?: number;
};

/** Full adaptive voice profile returned by GET /voice/profile/:personaId */
export type AdaptiveVoiceProfile = {
  id: string;
  personaId: string;
  name: string;
  provider: string | null;
  providerVoiceId: string | null;
  sampleUrl: string | null;
  isCloned: boolean;
  consentVerified: boolean;
  watermarkEnabled: boolean;
  settings: AdaptiveVoiceSettings;
  updatedAt: string;
};

/** Voice clone job — returned by POST /voice/clone */
export type VoiceCloneJob = {
  jobId: string;
  status: "PENDING" | "PROCESSING" | "DONE" | "FAILED";
  errorMessage: string | null;
  speakerProfile: Record<string, unknown> | null;
};

export type Persona = {
  id: string;
  userId: string;
  kind: PersonaKind;
  name: string;
  description: string | null;
  promptTemplate: string;
  initialGreeting: string;
  companionStyle?: CompanionStyle | null;
  speechPatterns?: string | null;
  vocabularyCadence?: string | null;
  humorEmotionalTone?: string | null;
  topicsValues?: string | null;
  avoidBoundaries?: string | null;
  samplePhrases?: string | null;
  relationship?: string | null;
  avatarUrl?: string | null;
  voicePitch?: string | null;
  voicePace?: string | null;
  voiceAccent?: string | null;
  voiceRegion?: string | null;
  voiceLanguages?: string | null;
  voiceSampleUrl?: string | null;
  /** Slug of the template used to seed this persona (e.g. "mother", "best-friend"). */
  templateKey?: string | null;
  /** Behavior weights — 0..100 each. Drives prompt assembly + sampling. */
  traitWeights?: PersonaTraitWeights | null;
  /** Emotional profile — drives how the persona reacts to emotional cues. */
  emotionalProfile?: PersonaEmotionalProfile | null;
  /** UI grouping; matches templateKey when seeded from a template. */
  behaviorPreset?: string | null;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
};

export type PersonaTraitWeights = {
  warmth: number;
  humor: number;
  directness: number;
  depth: number;
  playfulness: number;
  formality: number;
  emotionalExpressiveness: number;
  memoryRecallIntensity: number;
};

export type PersonaEmotionalProfile = {
  baselineMood: string;
  empathyDepth: number;
  reassuranceStyle: string;
  conflictStyle: string;
  positivityBias: number;
  soothingStrength: number;
};

export type PersonaMemoryKind =
  | "LONG_TERM_FACT"
  | "SHORT_TERM_NOTE"
  | "EVENT"
  | "PREFERENCE"
  | "HABIT"
  | "RELATIONSHIP"
  | "EMOTION"
  | "GOAL"
  | "BOUNDARY";

export type PersonaMemoryEntry = {
  id: string;
  personaId: string;
  userId: string;
  kind: PersonaMemoryKind;
  subject: string | null;
  content: string;
  importance: number;
  emotionalValence: number | null;
  decayRate: number;
  tags: string[];
  isPinned: boolean;
  useCount: number;
  lastUsedAt: string | null;
  expiresAt: string | null;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
};

export type PersonaTemplate = {
  key: string;
  label: string;
  defaultName: string;
  tagline: string;
  kind: PersonaKind;
  companionStyle: CompanionStyle | null;
  relationship: string;
  category: "family" | "romantic" | "friend" | "support" | "mentor";
  avatarEmoji: string | null;
  traits: string[];
  tone: string;
  conversationStyle: string;
  emotionalBehavior: string;
  defaultGreeting: string;
  samplePhrases: string;
  description: string;
  topicsValues: string;
  avoidBoundaries: string;
  traitWeights: PersonaTraitWeights;
  emotionalProfile: PersonaEmotionalProfile;
};

export type EmotionalState = {
  id: string;
  userId: string;
  personaId: string;
  currentMood: string | null;
  moodScore: number;
  intensity: number;
  themes: string[];
  lastEventNote: string | null;
  followUpCue: string | null;
  updatedAt: string;
  createdAt: string;
};

export type PersonaPreviewResponse = {
  reply: string;
  systemPromptPreview: string;
  sampling: { temperature: number; max_tokens: number };
};

export type ConversationWithPersona = {
  id: string;
  userId: string;
  personaId: string;
  title: string | null;
  channel: string;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
  persona: { id: string; name: string };
};

export type MessageRole = "USER" | "ASSISTANT" | "SYSTEM";

export type Message = {
  id: string;
  conversationId: string;
  role: MessageRole;
  content: string;
  createdAt: string;
};

export type PaginatedMessages = {
  items: Message[];
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
};

export type ChatReply = {
  reply: string;
  messageId: string;
  conversationId: string;
  /** Backend sets true when the user message matched crisis / self-harm patterns. */
  crisisDetected?: boolean;
  memoryIds?: string[]; // memory chunk IDs used in this reply (for explainable retrieval)
};

export type UserMemoryType =
  | "TEXT"
  | "IMAGE"
  | "VIDEO"
  | "AUDIO"
  | "SCREENSHOT"
  | "NOTE"
  | "IMPORTED_CHAT";

export type ApiMediaType = "IMAGE" | "VIDEO" | "AUDIO" | "DOCUMENT";

export type MemoryMedia = {
  id: string;
  url: string;
  mimeType: string;
  mediaType: ApiMediaType;
  thumbnailUrl: string | null;
};

export type MemoryInsight = {
  id: string;
  memoryId: string;
  summary: string;
  sentiment: number | null;
  keywords: string[];
  people: string[];
  confidence: number;
  createdAt: string;
};

export type MemoryNote = {
  id: string;
  memoryId: string;
  userId: string;
  content: string;
  createdAt: string;
};

export type UserMemory = {
  id: string;
  userId: string;
  personaId: string | null;
  persona?: { id: string; name: string } | null;
  title: string | null;
  description: string | null;
  contentText: string;
  type: UserMemoryType;
  mediaId: string | null;
  media?: MemoryMedia | null;
  emotionTags: string[];
  peopleMentioned: string[];
  memoryDate: string;
  location: string | null;
  source: string | null;
  isFavorite: boolean;
  isArchived: boolean;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type UserMemoryDetail = UserMemory & {
  insights: MemoryInsight[];
  notes: MemoryNote[];
};

export type PaginatedUserMemories = {
  items: UserMemory[];
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
};

export type JournalEntry = {
  id: string;
  userId: string;
  title: string;
  content: string;
  moodScore: number | null;
  tags: string[];
  aiSummary: string | null;
  pinned: boolean;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PaginatedJournal = {
  items: JournalEntry[];
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
};

export type DashboardOverview = {
  greetingName: string | null;
  recentConversations: Array<{
    id: string;
    title: string | null;
    updatedAt: string;
    personaName: string;
  }>;
  memoryHighlight: {
    id: string;
    title: string | null;
    memoryDate: string;
    type: string;
    preview: string;
    hasMedia?: boolean;
    mediaPreviewUrl?: string | null;
    mimeType?: string | null;
  } | null;
  journalStreak: number;
  memoryStreak: number;
  moodTrend: Array<{ date: string; avgMood: number; count: number }>;
  emotionalTrendWeek: Array<{ date: string; avgSentiment: number | null }>;
  emotionalWeek: {
    toneSummary: string;
    userMessagesTotal: number;
    userMessagesScored: number;
    avgSentiment: number | null;
    positiveCount: number;
    neutralCount: number;
    negativeCount: number;
  };
  echoSoulGrowth: {
    empathyScore: number;
    styleConsistency: number;
    memoryDepth: number;
    uniqueness: number;
    responseWarmth: number;
  };
  growthScoreExplanation: string;
  topMentionedPerson: { name: string; count: number } | null;
  topRecurringTopic: { label: string; count: number } | null;
  moodSummary: string;
  breakthroughMoment: {
    kind: "journal" | "memory";
    title: string;
    detail: string;
    at: string;
  } | null;
  weeklyActivity: number[];
  stats: {
    conversationCount: number;
    memoryCount: number;
    journalCount: number;
    messageCount: number;
  };
  recentJournals: Array<{
    id: string;
    title: string;
    createdAt: string;
    moodScore: number | null;
  }>;
  communityUpdates: Array<{ id: string; title: string; body: string }>;
  lookbackMemory: {
    id: string;
    title: string | null;
    savedAt: string;
    preview: string;
  } | null;
};

export type DetectiveNodeKind = "MEMORY" | "JOURNAL" | "CHAT";

export type DashboardDetectiveNode = {
  key: string;
  kind: DetectiveNodeKind;
  label: string;
  sublabel: string | null;
  at: string;
  href: string;
  mapX: number;
  mapY: number;
  hasMedia?: boolean;
  memoryType?: string | null;
};

export type DetectiveThreadKind = "proximity" | "same_day";

export type DashboardDetectiveEdge = {
  fromKey: string;
  toKey: string;
  thread: DetectiveThreadKind;
};

export type DashboardConnectionMap = {
  nodes: DashboardDetectiveNode[];
  edges: DashboardDetectiveEdge[];
};

export type DashboardHeatmapDay = {
  date: string;
  chat: number;
  memories: number;
  journal: number;
  community: number;
};

export type CrisisResourcesResponse = {
  disclaimer: string;
  regions: Array<{
    code: string;
    label: string;
    hotlines: Array<{
      name: string;
      phone?: string;
      url?: string;
      detail?: string;
    }>;
  }>;
};

export type MoodTransitionPoint = {
  date: string;
  avgMood: number | null;
  entryCount: number;
};

export type MoodFrequencyBucket = {
  bucket: string;
  min: number;
  max: number;
  count: number;
};

export type UsageSummary = {
  isPremium: boolean;
  messagesToday: number;
  messagesLimit: number | null;
  memoriesCount: number;
  memoriesLimit: number | null;
};

/** One row in `GET /community/posts` — shared Circles feed. */
export type CommunityAuthor = {
  id: string;
  displayName: string;
  handle: string | null;
};

export type CommunityPost = {
  id: string;
  authorId: string;
  authorDisplayName: string;
  /** Structured author shape (new). Older clients can still use authorDisplayName. */
  author?: CommunityAuthor;
  title: string | null;
  body: string;
  /** Optional space tag (lounge / stories / wellbeing / support / …). */
  space?: string | null;
  /** Hashtags (lower-cased, no leading #). */
  tags?: string[];
  /** Optional public media URL. */
  mediaUrl?: string | null;
  /** Engagement counters (new fields — fall back to 0 if absent). */
  likeCount?: number;
  commentCount?: number;
  likedByMe?: boolean;
  createdAt: string;
  isMine: boolean;
};

export type PaginatedCommunityPosts = {
  items: CommunityPost[];
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
};

export type CommunityComment = {
  id: string;
  postId: string;
  body: string;
  author: CommunityAuthor;
  createdAt: string;
  isMine: boolean;
};

export type PaginatedCommunityComments = {
  items: CommunityComment[];
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
};

export type CommunityLikeResponse = {
  liked: boolean;
  likeCount: number;
};

/** `GET /integrations/spotify/status` */
export type SpotifyIntegrationStatus = {
  configured: boolean;
  connected: boolean;
  spotifyUserId: string | null;
  displayName: string | null;
  email: string | null;
  nowPlaying: { track: string; artist: string } | null;
};

export type SettingsOverview = {
  profile: {
    id: string;
    email: string | null;
    displayName: string | null;
    username: string | null;
    bio: string | null;
    photoURL?: string | null;
  };
  preferences: {
    userId: string;
    empathyLevel: number;
    toneStyle: string;
    responseWarmth: number;
    memoryRecallIntensity: number;
    allowLearnFromChats: boolean;
    emailNotif: boolean;
    reminderNotif: boolean;
    dailyCheckIn: boolean;
    retentionDays: number | null;
    wallpaperDashboardUrl?: string | null;
    wallpaperChatUrl?: string | null;
    appearanceOverlay?: number;
    appearancePattern?: string | null;
    createdAt: string;
    updatedAt: string;
  };
  billing: {
    plan: string;
    status: string;
    currentPeriodEnd: string | null;
    upgradeUrl: string;
    invoicesPlaceholder: boolean;
  };
};

// ---------- admin / feedback / behavior ----------

export type AdminStats = {
  users: { total: number; today: number; week: number; month: number; admins: number };
  personas: { total: number };
  conversations: { total: number };
  messages: { total: number };
  memories: { total: number };
  journals: { total: number };
  bugs: { open: number };
  activeUsersWeek: number;
};

export type AdminUser = {
  id: string;
  email: string | null;
  displayName: string | null;
  username: string | null;
  role: "USER" | "MODERATOR" | "ADMIN" | "SUPERADMIN";
  isEmailVerified: boolean;
  deletedAt: string | null;
  createdAt: string;
  _count: {
    personas: number;
    conversations: number;
    memories: number;
    journalEntries: number;
  };
};

export type PaginatedAdminUsers = {
  items: AdminUser[];
  page: number;
  limit: number;
  total: number;
};
export type BugReport = {
  id: string;
  userId: string | null;
  page: string | null;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  title: string | null;
  body: string;
  errorType: string;
  occurrenceCount: number;
  lastSeenAt: string;
  stackTrace: string | null;
  metadata: Record<string, unknown> | null;
  fingerprint: string | null;
  status: "OPEN" | "TRIAGED" | "IN_PROGRESS" | "FIXED" | "WONT_FIX";
  userAgent: string | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  resolvedBy: string | null;
  user?: { id: string; email: string | null; displayName: string | null; username: string | null };
};

export type PaginatedBugs = {
  items: BugReport[];
  page: number;
  limit: number;
  total: number;
};

export type AdminFeedbackRow = {
  id: string;
  userId: string;
  personaId: string | null;
  messageId: string | null;
  rating: "UP" | "DOWN" | "PERFECT" | "OFF";
  tags: string | null;
  note: string | null;
  createdAt: string;
  user?: { id: string; email: string | null; displayName: string | null };
};

export type PaginatedAdminFeedback = {
  items: AdminFeedbackRow[];
  page: number;
  limit: number;
  total: number;
};

export type BehaviorSummary = {
  windowDays: number;
  uniqueUsers: number;
  eventTypes: { eventType: string; count: number }[];
};

/** Whoami contains role + email so the admin tab can be hidden. */
export type WhoAmI = {
  id: string;
  email: string | null;
  displayName: string | null;
  username: string | null;
  bio: string | null;
  role: "USER" | "MODERATOR" | "ADMIN" | "SUPERADMIN";
  /** Subscription info (included by GET /users/me). */
  subscription: {
    plan: "FREE" | "BASIC" | "PREMIUM";
    status: "NONE" | "TRIALING" | "ACTIVE" | "PAST_DUE" | "CANCELED";
    currentPeriodEnd: string | null;
  } | null;
};

// ── Visual generation ──────────────────────────────────────────────────────

export type VisualGenerationStatus = "PENDING" | "PROCESSING" | "DONE" | "FAILED";

export type VisualReferenceInfo = {
  url: string;
  source: "persona-media" | "user-memory" | "explicit";
  description?: string;
};

export type VisualGenerationResult = {
  id: string;
  status: VisualGenerationStatus;
  resultUrl?: string;
  resultB64?: string;
  groundedPrompt: string;
  references: VisualReferenceInfo[];
  errorMessage?: string;
  /** Set when image generation specifically failed (grounded prompt still succeeded). */
  imageError?: string;
  createdAt: string;
};

export type VisualHistoryItem = {
  id: string;
  personaId: string | null;
  prompt: string;
  style: string | null;
  resultUrl: string | null;
  resultB64: string | null;
  groundedPrompt: string | null;
  referenceUrls: string[] | null;
  createdAt: string;
};

export type VisualReferencesPreview = {
  references: VisualReferenceInfo[];
  hasReferences: boolean;
};

export type TimelineBucket = {
  label: string;
  entries: Array<{
    id: string;
    kind: string;
    content: string;
    subject: string | null;
    date: string;
    importance: number;
    emotionalValence: number | null;
  }>;
};

export type MemoryTimeline = {
  buckets: TimelineBucket[];
};

export type ContradictionPair = {
  entryAId: string;
  entryAContent: string;
  entryBId: string;
  entryBContent: string;
  reason: string;
};

export type ContradictionResult = {
  personaId: string;
  contradictions: ContradictionPair[];
  count: number;
};

export type EvalMetrics = {
  personaId: string;
  windowDays: number;
  sessionCount: number;
  totalMessages: number;
  avgMessagesPerSession: number;
  avgResponseLatencyMs: number | null;
  voiceFeedbackScore: number | null;
  voiceFeedbackTotal: number;
};
