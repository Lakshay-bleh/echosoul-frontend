/**
 * Resources Hub — fully redesigned.
 * Embeds: YouTube iframes · Open Library book covers · interactive self-care tools
 * India-focused mental health & wellbeing content.
 */
"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";

// ── Tab definition ────────────────────────────────────────────────────────────
type TabKey = "helplines" | "videos" | "books" | "podcasts" | "tools" | "apps" | "orgs";

const TAB_LIST: { key: TabKey; label: string; icon: string }[] = [
  { key: "helplines", label: "Crisis Help", icon: "🆘" },
  { key: "videos",    label: "Watch",       icon: "▶" },
  { key: "books",     label: "Read",        icon: "📖" },
  { key: "podcasts",  label: "Listen",      icon: "🎧" },
  { key: "tools",     label: "Practice",    icon: "🌿" },
  { key: "apps",      label: "Apps",        icon: "📱" },
  { key: "orgs",      label: "Organizations", icon: "🏥" },
];

// ── DATA ──────────────────────────────────────────────────────────────────────

// ---------- HELPLINES --------------------------------------------------------
type Helpline = {
  name: string; phone?: string; href?: string;
  hours: string; languages: string; blurb: string;
  tag?: "free" | "24x7" | "govt" | "crisis";
};
const HELPLINES: Helpline[] = [
  { name:"Tele-MANAS (Govt. of India)", phone:"14416", href:"https://telemanas.mohfw.gov.in/", hours:"24×7", languages:"20+ Indian languages", blurb:"National tele-mental-health programme by MoHFW. Toll-free, anonymous, connects to local care. Also 1-800-891-4416.", tag:"govt" },
  { name:"iCall — TISS", phone:"9152987821", href:"https://icallhelpline.org/", hours:"Mon–Sat, 8am–10pm", languages:"English, Hindi + 8 regional", blurb:"TISS psycho-social support — counselling by qualified mental-health professionals. Email & chat options available.", tag:"free" },
  { name:"Vandrevala Foundation", phone:"1860-2662-345", href:"https://www.vandrevalafoundation.com/", hours:"24×7", languages:"English, Hindi", blurb:"Free counselling and crisis support. WhatsApp: +91 9999 666 555.", tag:"24x7" },
  { name:"AASRA", phone:"9820466626", href:"http://www.aasra.info/", hours:"24×7", languages:"English, Hindi", blurb:"Confidential, non-judgemental suicide-prevention helpline, Mumbai-based but nationwide.", tag:"crisis" },
  { name:"Sneha India Foundation", phone:"044-24640050", href:"https://snehaindia.org/", hours:"8am–10pm", languages:"English, Tamil, Telugu, Malayalam, Hindi", blurb:"One of the oldest suicide-prevention lines in India, based in Chennai." },
  { name:"NIMHANS Helpline", phone:"080-46110007", href:"https://nimhans.ac.in/", hours:"24×7", languages:"English, Hindi, Kannada", blurb:"National Institute of Mental Health and Neuro-Sciences — psychosocial support, staffed by specialists.", tag:"govt" },
  { name:"Fortis Stress Helpline", phone:"+91-8376804102", href:"https://www.fortishealthcare.com/", hours:"24×7", languages:"12+ languages", blurb:"Free emotional support by licensed mental-health professionals.", tag:"24x7" },
  { name:"iCare (Roshni Trust)", phone:"040-66202000", href:"https://roshnihelp.org/", hours:"11am–9pm", languages:"English, Hindi, Telugu", blurb:"Hyderabad-based suicide-prevention & emotional support." },
  { name:"Childline India", phone:"1098", href:"https://www.childlineindia.org/", hours:"24×7", languages:"Multilingual", blurb:"Free emergency phone service for children in distress (under 18).", tag:"govt" },
  { name:"OneLife Foundation", phone:"+91-78930-78930", href:"https://onelifefoundation.in/", hours:"24×7", languages:"English, Hindi, Telugu", blurb:"Hyderabad-based suicide-prevention helpline.", tag:"24x7" },
  { name:"Mpower Minds", phone:"1800-120-820050", href:"https://mpowerminds.com/", hours:"24×7", languages:"English, Hindi + regional", blurb:"Aditya Birla Education Trust — outpatient services, school programs, free helpline.", tag:"free" },
  { name:"Emergency / Police / Ambulance", phone:"112", hours:"24×7", languages:"All", blurb:"Universal emergency number. Women's helpline 1091 · Senior citizens 14567 · Disaster 108.", tag:"crisis" },
];

// ---------- VIDEOS -----------------------------------------------------------
type Video = { title: string; speaker: string; href: string; blurb: string; youtubeId?: string; duration?: string };
const VIDEOS: Video[] = [
  { title:"Deepika Padukone on living with depression", speaker:"Deepika Padukone · NDTV", href:"https://www.youtube.com/watch?v=Y9KkEmQTJ-A", youtubeId:"Y9KkEmQTJ-A", duration:"7 min", blurb:"Honest first-person account that moved India's conversation on stigma." },
  { title:"How to make stress your friend", speaker:"Kelly McGonigal · TED", href:"https://www.youtube.com/watch?v=RcGyVTAoXEU", youtubeId:"RcGyVTAoXEU", duration:"14 min", blurb:"Fifteen minutes that genuinely shifts how you read your stress signals." },
  { title:"Why you're depressed or anxious", speaker:"Johann Hari · TED", href:"https://www.youtube.com/watch?v=-eBUcBfkVCo", youtubeId:"-eBUcBfkVCo", duration:"20 min", blurb:"Explores the social and environmental roots of depression — widely shared in India." },
  { title:"The power of vulnerability", speaker:"Brené Brown · TED", href:"https://www.youtube.com/watch?v=iCvmsMzlF7o", youtubeId:"iCvmsMzlF7o", duration:"20 min", blurb:"On shame, connection, and why opening up is a strength, not a weakness." },
  { title:"Why we need emotional first aid", speaker:"Guy Winch · TED", href:"https://www.youtube.com/watch?v=F2hc2FLOdhI", youtubeId:"F2hc2FLOdhI", duration:"17 min", blurb:"How we treat physical wounds but ignore emotional ones — and how to change that." },
  { title:"Sleep is your superpower", speaker:"Matt Walker · TED", href:"https://www.youtube.com/watch?v=5MuIMqhT8DM", youtubeId:"5MuIMqhT8DM", duration:"19 min", blurb:"The life-changing science of sleep — what poor sleep costs your mental health." },
  { title:"Sadhguru — What is mental health really?", speaker:"Sadhguru · Isha Foundation", href:"https://www.youtube.com/watch?v=AuRDNLPZsHw", youtubeId:"AuRDNLPZsHw", duration:"8 min", blurb:"Accessible, culturally resonant perspective if a yogic frame helps you." },
  { title:"NIMHANS public lectures (Hindi/English)", speaker:"NIMHANS faculty · YouTube channel", href:"https://www.youtube.com/@NIMHANSChannel", blurb:"Free academic talks on depression, anxiety, schizophrenia, addiction. No embed — visit channel." },
];

// ---------- BOOKS ------------------------------------------------------------
type Book = { title: string; author: string; topic: string; blurb: string; isbn?: string; amazonIn?: string; link?: string };
const BOOKS: Book[] = [
  { title:"Feeling Good: The New Mood Therapy", author:"Dr. David D. Burns", topic:"Depression · CBT", blurb:"Most-sold CBT self-help worldwide — covers cognitive distortions, negative thinking, and practical exercises.", isbn:"0380810336", amazonIn:"https://www.amazon.in/Feeling-Good-New-Mood-Therapy/dp/0380810336" },
  { title:"The Body Keeps the Score", author:"Bessel van der Kolk", topic:"Trauma · Body", blurb:"How trauma reshapes body and brain — widely read in Indian therapy circles.", isbn:"0143127748", amazonIn:"https://www.amazon.in/Body-Keeps-Score-Healing-Trauma/dp/0143127748" },
  { title:"Why Has Nobody Told Me This Before?", author:"Dr. Julie Smith", topic:"Everyday tools", blurb:"Pocket-size CBT-flavoured tools for low mood, panic, comparison and burnout.", isbn:"0241529212", amazonIn:"https://www.amazon.in/Why-Has-Nobody-Told-Before/dp/0241529212" },
  { title:"Atomic Habits", author:"James Clear", topic:"Habits · Self-regulation", blurb:"Tiny systems beat motivation. Most-recommended habit book in Indian college reading lists.", isbn:"1847941834", amazonIn:"https://www.amazon.in/Atomic-Habits-James-Clear/dp/1847941834" },
  { title:"Em and the Big Hoom", author:"Jerry Pinto", topic:"Family · Bipolar disorder", blurb:"A Mumbai family lives with a mother who has bipolar disorder. Tender, funny, devastating.", isbn:"0141392460", amazonIn:"https://www.amazon.in/Em-Big-Hoom-Jerry-Pinto/dp/0141392460" },
  { title:"Chup: Breaking the Silence About India's Women", author:"Deepa Narayan", topic:"Gender · Conditioning", blurb:"Why 600 urban Indian women policed themselves into invisibility, and how to come back.", isbn:"1509894179", amazonIn:"https://www.amazon.in/Chup-Breaking-Silence-About-Indias/dp/1509894179" },
  { title:"The Liar's Truth", author:"Reshma Valliappan", topic:"Schizophrenia · Recovery", blurb:"Indian artist-activist living with schizophrenia documents recovery beyond medication.", isbn:"8195476201", amazonIn:"https://www.amazon.in/Liars-Truth-Reshma-Valliappan/dp/8195476201" },
  { title:"The Mind Workout", author:"Mark Freeman", topic:"OCD & anxiety habits", blurb:"Practical workbook frequently recommended by Indian therapists for anxiety and OCD.", isbn:"0349415161", amazonIn:"https://www.amazon.in/Mind-Workout-Mark-Freeman/dp/0349415161" },
  { title:"Don't Sweat the Small Stuff", author:"Richard Carlson", topic:"Stress · Perspective", blurb:"Short essays widely translated into Hindi/Marathi — practical and quick to read.", isbn:"0786881852", amazonIn:"https://www.amazon.in/Dont-Sweat-Small-Stuff-Its/dp/0786881852" },
  { title:"The Bhagavad Gita", author:"Eknath Easwaran (trans.)", topic:"Equanimity · Philosophy", blurb:"If it speaks to you culturally — Easwaran's translation is gentle and secular-friendly.", isbn:"1586380192", amazonIn:"https://www.amazon.in/Bhagavad-Gita-Eknath-Easwaran/dp/1586380192" },
  { title:"I Have a Dream", author:"Rashmi Bansal", topic:"Purpose · Burnout", blurb:"Twenty Indian social entrepreneurs and what kept them going — a read on values when you feel stuck.", isbn:"8190453823", amazonIn:"https://www.amazon.in/Have-Dream-Rashmi-Bansal/dp/8190453823" },
  { title:"On the Edge: Mental Health in India", author:"Penguin Random House India", topic:"Survey · Stigma", blurb:"Plain-language collection on the Indian mental-health landscape, schemes, and gaps.", amazonIn:"https://www.amazon.in/s?k=on+the+edge+mental+health+india+penguin" },
];

// ---------- PODCASTS ---------------------------------------------------------
type Podcast = { title: string; host: string; blurb: string; href: string; spotifyId?: string; youtubeId?: string; lang?: string };
const PODCASTS: Podcast[] = [
  { title:"On Purpose with Jay Shetty", host:"Jay Shetty", blurb:"Former monk, Indian-origin host. Conversations on purpose, resilience, and mental well-being. One of the top wellness podcasts globally.", href:"https://open.spotify.com/show/5EmmEwZnZ4BBR5qFM1CLjr", spotifyId:"5EmmEwZnZ4BBR5qFM1CLjr" },
  { title:"The Mindset Mentor", host:"Rob Dial", blurb:"Short daily episodes on mindset shifts, habits, and emotional regulation. Widely listened to by Indian students and young professionals.", href:"https://open.spotify.com/show/2KUJT3qgOXNtJwYS4jIobn", spotifyId:"2KUJT3qgOXNtJwYS4jIobn" },
  { title:"The Seen & The Unseen", host:"Amit Varma", blurb:"Long-form conversations with Indian psychiatrists, sociologists, and writers on the unseen forces shaping our minds.", href:"https://seenunseen.in/" },
  { title:"Therapy for Black Girls", host:"Dr. Joy Harden Bradford", blurb:"Mental health conversations and demystifying therapy. Popular across South Asian diaspora for its non-judgemental approach.", href:"https://open.spotify.com/show/5eniMhXfhXkgwMEYeWEPBQ", spotifyId:"5eniMhXfhXkgwMEYeWEPBQ" },
  { title:"Mann Ki Baat (not the PM show)", host:"Vandrevala Foundation", blurb:"Hindi-language mental health conversations accessible to Tier-2 and Tier-3 India.", href:"https://www.vandrevalafoundation.com/" },
  { title:"Feel Better, Live More", host:"Dr. Rangan Chatterjee", blurb:"Science-backed conversations on sleep, stress, and mental fitness. Very practical, no jargon.", href:"https://open.spotify.com/show/6nCj8O0nfDtNKJXVBflKCZ", spotifyId:"6nCj8O0nfDtNKJXVBflKCZ" },
  { title:"Huberman Lab (mental health episodes)", host:"Dr. Andrew Huberman", blurb:"Stanford neuroscientist. Episodes on dopamine, stress, anxiety, and sleep are particularly relevant.", href:"https://open.spotify.com/show/79CkJF3UJTHFV8Dse3Oy0P", spotifyId:"79CkJF3UJTHFV8Dse3Oy0P" },
  { title:"iCall Conversations (YouTube)", host:"iCall / TISS", blurb:"Real counselling conversations and mental health talks in Hindi and English from TISS professionals.", href:"https://www.youtube.com/@icallhelpline", youtubeId:"4q1dgn_C0AU" },
];

// ---------- APPS -------------------------------------------------------------
type App = { name: string; href: string; blurb: string; pricing: string; origin: string; icon: string; tags: string[] };
const APPS: App[] = [
  { name:"Wysa", href:"https://www.wysa.io/", blurb:"AI-led CBT chatbot built in Bengaluru. NHS-prescribed in the UK; widely used by Indian colleges.", pricing:"Free + paid therapist", origin:"India", icon:"💬", tags:["CBT","AI","Therapy"] },
  { name:"Tele-MANAS app", href:"https://telemanas.mohfw.gov.in/", blurb:"Govt. of India — book counselling, find nearest govt. mental-health centre.", pricing:"Free", origin:"Govt. India", icon:"🏛️", tags:["Government","Counselling","Free"] },
  { name:"YourDOST", href:"https://yourdost.com/", blurb:"Indian counselling marketplace — chat/call/video with verified counsellors, anonymous access.", pricing:"₹ per session", origin:"India", icon:"🧑‍⚕️", tags:["Therapy","Anonymous","Online"] },
  { name:"Amaha (InnerHour)", href:"https://www.amahahealth.com/", blurb:"Self-care plans for anxiety/depression/sleep + therapist + psychiatrist booking. Mumbai-built.", pricing:"Free + paid", origin:"India", icon:"🌱", tags:["Self-care","Psychiatrist","Sleep"] },
  { name:"MindPeers", href:"https://mindpeers.co/", blurb:"Workplace-focused therapy & assessments backed by Indian clinical psychologists.", pricing:"₹ per plan", origin:"India", icon:"🏢", tags:["Workplace","Assessments"] },
  { name:"Insight Timer", href:"https://insighttimer.com/", blurb:"Largest free meditation library — many Indian teachers (Sadhguru, Sister BK Shivani, Gaur Gopal Das).", pricing:"Free", origin:"Global", icon:"🧘", tags:["Meditation","Free","Indian teachers"] },
  { name:"Headspace", href:"https://www.headspace.com/", blurb:"Guided meditation and sleep. India Play Store pricing available.", pricing:"Free + subscription", origin:"Global", icon:"🌙", tags:["Meditation","Sleep","Beginner-friendly"] },
  { name:"Trijog", href:"https://trijog.com/", blurb:"Pan-India counselling in Hindi, Marathi, Tamil, Bengali. Regional language focus.", pricing:"₹ per session", origin:"India", icon:"🗣️", tags:["Regional languages","Counselling"] },
];

// ---------- ORGS -------------------------------------------------------------
type Org = { name: string; href: string; what: string; where: string; specialty?: string };
const ORGS: Org[] = [
  { name:"NIMHANS", href:"https://nimhans.ac.in/", what:"Govt. apex psychiatric institute — OPD, helpline, training, free schemes.", where:"Bengaluru", specialty:"Research & Care" },
  { name:"The Live Love Laugh Foundation", href:"https://www.thelivelovelaughfoundation.org/", what:"Awareness, rural mental-health programs, comprehensive helpline directory.", where:"Pan-India", specialty:"Awareness" },
  { name:"Sangath", href:"https://sangath.in/", what:"Research-led community mental-health programs (rural & adolescent care).", where:"Goa · Delhi · Bhopal", specialty:"Research" },
  { name:"The Banyan", href:"https://thebanyan.org/", what:"Care for homeless persons living with mental illness; emergency outreach.", where:"Chennai (national)", specialty:"Outreach" },
  { name:"MINDS Foundation", href:"https://www.mindsfoundation.org/", what:"Rural community mental-health education and care.", where:"Gujarat, Maharashtra", specialty:"Rural" },
  { name:"Manas Foundation", href:"https://www.manas.org.in/", what:"Counselling + women & adolescent programs; auto-driver gender-sensitisation.", where:"Delhi", specialty:"Women & Youth" },
  { name:"Mpower (Aditya Birla)", href:"https://mpowerminds.com/", what:"Outpatient services, helpline 1800-120-820050, school programs.", where:"Mumbai · Bengaluru · Kolkata", specialty:"Outpatient" },
  { name:"iCall (TISS)", href:"https://icallhelpline.org/", what:"Free counselling by phone, email and chat.", where:"Mumbai (national)", specialty:"Helpline" },
  { name:"Sneha India", href:"https://snehaindia.org/", what:"Suicide prevention and emotional support across South India.", where:"Chennai", specialty:"Suicide Prevention" },
  { name:"AASRA", href:"http://www.aasra.info/", what:"Volunteer-run suicide prevention 24×7 helpline.", where:"Mumbai (national)", specialty:"Crisis" },
];

// ── Shared helpers ────────────────────────────────────────────────────────────
function ExternalLink({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className ?? "text-[var(--es-accent-hover)] hover:underline"}>
      {children}
    </a>
  );
}

const TAG_COLORS: Record<string, string> = {
  free:    "bg-emerald-500/10 text-emerald-300 border-emerald-500/20",
  "24x7":  "bg-sky-500/10 text-sky-300 border-sky-500/20",
  govt:    "bg-blue-500/10 text-blue-300 border-blue-500/20",
  crisis:  "bg-rose-500/10 text-rose-300 border-rose-500/20",
};

function TagPill({ tag, label }: { tag: string; label?: string }) {
  const cls = TAG_COLORS[tag] ?? "bg-white/5 text-[var(--es-text-muted)] border-white/10";
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${cls}`}>
      {label ?? tag}
    </span>
  );
}

// ── HELPLINES PANEL ───────────────────────────────────────────────────────────
function HelplinesPanel({ q }: { q: string }) {
  const filtered = useMemo(() => {
    const n = q.trim().toLowerCase();
    if (!n) return HELPLINES;
    return HELPLINES.filter((h) =>
      [h.name, h.languages, h.blurb, h.phone].some((x) => (x ?? "").toLowerCase().includes(n)),
    );
  }, [q]);

  return (
    <div className="space-y-5">
      {/* Emergency banner */}
      <div className="relative overflow-hidden rounded-2xl border border-rose-500/30 bg-gradient-to-r from-rose-500/10 to-orange-500/10 p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-rose-400">Immediate danger?</p>
            <p className="mt-1 text-sm text-[var(--es-text-soft)]">Dial 112 or go to the nearest emergency room.</p>
            <p className="mt-0.5 text-xs text-[var(--es-text-muted)]">EchoSoul is not a crisis service.</p>
          </div>
          <a
            href="tel:112"
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-rose-500 text-xl font-black text-white shadow-lg shadow-rose-500/30 transition hover:bg-rose-400"
          >
            112
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {filtered.map((h) => (
          <article key={h.name} className="flex flex-col rounded-2xl border border-[var(--es-border)] bg-white/[0.03] p-4 transition hover:border-[var(--es-border-accent)]">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h3 className="text-sm font-semibold text-[var(--es-text)]">{h.name}</h3>
              {h.tag && <TagPill tag={h.tag} label={h.tag === "24x7" ? "24×7" : h.tag === "govt" ? "Govt." : h.tag === "crisis" ? "Crisis" : "Free"} />}
            </div>
            {h.phone ? (
              <a
                href={`tel:${h.phone.replace(/[^+\d]/g, "")}`}
                className="mt-2 inline-flex items-center gap-2 rounded-xl border border-[var(--es-border)] bg-white/[0.04] px-3 py-2 text-xl font-bold tracking-wide text-[var(--es-text)] transition hover:border-violet-500/40 hover:bg-violet-500/10"
              >
                <svg className="h-4 w-4 text-violet-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" />
                </svg>
                {h.phone}
              </a>
            ) : null}
            <p className="mt-2 text-[11px] text-[var(--es-text-muted)]">
              <span className="font-semibold text-[var(--es-text-soft)]">{h.hours}</span> · {h.languages}
            </p>
            <p className="mt-2 flex-1 text-xs leading-relaxed text-[var(--es-text-soft)]">{h.blurb}</p>
            {h.href ? (
              <div className="mt-3">
                <ExternalLink
                  href={h.href}
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--es-border)] bg-white/[0.03] px-3 py-1 text-[11px] text-[var(--es-text-muted)] transition hover:text-[var(--es-text)]"
                >
                  Website ↗
                </ExternalLink>
              </div>
            ) : null}
          </article>
        ))}
      </div>
      <p className="text-center text-[11px] text-[var(--es-text-faint)]">
        Numbers can change. If a line doesn&apos;t pick up, try 14416 (Tele-MANAS) or 112.
      </p>
    </div>
  );
}

// ── VIDEOS PANEL ─────────────────────────────────────────────────────────────
function VideosPanel({ q }: { q: string }) {
  const [playing, setPlaying] = useState<string | null>(null);
  const filtered = useMemo(() => {
    const n = q.trim().toLowerCase();
    if (!n) return VIDEOS;
    return VIDEOS.filter((v) => [v.title, v.speaker, v.blurb].some((x) => x.toLowerCase().includes(n)));
  }, [q]);

  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
      {filtered.map((v) => (
        <article key={v.href} className="overflow-hidden rounded-2xl border border-[var(--es-border)] bg-white/[0.02]">
          {v.youtubeId ? (
            playing === v.youtubeId ? (
              <div className="relative w-full" style={{ paddingBottom: "56.25%" }}>
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${v.youtubeId}?autoplay=1&rel=0&modestbranding=1`}
                  title={v.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="absolute inset-0 h-full w-full"
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setPlaying(v.youtubeId!)}
                className="group relative w-full overflow-hidden"
                style={{ aspectRatio: "16/9" }}
              >
                {/* YouTube thumbnail */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`https://img.youtube.com/vi/${v.youtubeId}/hqdefault.jpg`}
                  alt={v.title}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  loading="lazy"
                />
                {/* Overlay */}
                <div className="absolute inset-0 bg-black/30 transition group-hover:bg-black/20" />
                {/* Play button */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white/90 shadow-xl transition group-hover:scale-110 group-hover:bg-white">
                    <svg className="h-6 w-6 translate-x-0.5 text-gray-900" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </div>
                </div>
                {v.duration && (
                  <div className="absolute bottom-2 right-2 rounded bg-black/75 px-1.5 py-0.5 text-[11px] font-medium text-white">
                    {v.duration}
                  </div>
                )}
              </button>
            )
          ) : (
            <div className="flex aspect-video items-center justify-center bg-gradient-to-br from-violet-900/20 to-rose-900/20">
              <p className="text-4xl">🎙️</p>
            </div>
          )}
          <div className="p-4">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--es-text-muted)]">{v.speaker}</p>
            <h3 className="mt-1 text-sm font-semibold leading-snug text-[var(--es-text)]">{v.title}</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--es-text-soft)]">{v.blurb}</p>
            {!v.youtubeId && (
              <ExternalLink href={v.href} className="mt-2 inline-flex items-center gap-1 rounded-full border border-[var(--es-border)] bg-white/5 px-3 py-1 text-[11px] text-[var(--es-text-muted)] transition hover:text-[var(--es-text)]">
                Visit ↗
              </ExternalLink>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}

// ── BOOKS PANEL ───────────────────────────────────────────────────────────────
function BookCover({ isbn, title }: { isbn?: string; title: string }) {
  const [err, setErr] = useState(false);
  if (!isbn || err) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-violet-900/30 to-rose-900/30 p-2 text-center">
        <p className="text-[10px] font-semibold leading-tight text-[var(--es-text-soft)]">{title}</p>
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`https://covers.openlibrary.org/b/isbn/${isbn}-M.jpg`}
      alt={title}
      className="h-full w-full object-cover"
      loading="lazy"
      onError={() => setErr(true)}
    />
  );
}

function BooksPanel({ q }: { q: string }) {
  const filtered = useMemo(() => {
    const n = q.trim().toLowerCase();
    if (!n) return BOOKS;
    return BOOKS.filter((b) => [b.title, b.author, b.topic, b.blurb].some((x) => (x ?? "").toLowerCase().includes(n)));
  }, [q]);
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {filtered.map((b) => (
        <article key={b.title} className="flex gap-3 rounded-2xl border border-[var(--es-border)] bg-white/[0.02] p-4 transition hover:border-[var(--es-border-accent)]">
          {/* Book cover */}
          <div className="h-24 w-16 shrink-0 overflow-hidden rounded-lg border border-white/10 shadow-md">
            <BookCover isbn={b.isbn} title={b.title} />
          </div>
          {/* Info */}
          <div className="flex min-w-0 flex-1 flex-col">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-violet-400">{b.topic}</p>
            <h3 className="mt-0.5 text-sm font-semibold leading-snug text-[var(--es-text)]">{b.title}</h3>
            <p className="mt-0.5 text-[11px] text-[var(--es-text-muted)]">{b.author}</p>
            <p className="mt-1.5 flex-1 text-xs leading-relaxed text-[var(--es-text-soft)]">{b.blurb}</p>
            {b.amazonIn && (
              <ExternalLink
                href={b.amazonIn}
                className="mt-2 inline-flex w-fit items-center gap-1 rounded-full border border-amber-500/25 bg-amber-500/10 px-2.5 py-1 text-[10px] font-semibold text-amber-300 hover:bg-amber-500/20"
              >
                Amazon.in ↗
              </ExternalLink>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}

// ── PODCASTS PANEL ────────────────────────────────────────────────────────────
function PodcastsPanel() {
  const [expanded, setExpanded] = useState<string | null>(null);
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-violet-500/20 bg-violet-500/[0.05] px-5 py-3 text-sm text-[var(--es-text-soft)]">
        Click any podcast to load its Spotify embed. Mental health talks with Indian & global voices.
      </div>
      <div className="space-y-3">
        {PODCASTS.map((p) => (
          <article key={p.title} className="overflow-hidden rounded-2xl border border-[var(--es-border)] bg-white/[0.02] transition hover:border-[var(--es-border-accent)]">
            <button
              type="button"
              onClick={() => setExpanded(expanded === p.title ? null : p.title)}
              className="flex w-full items-start gap-4 p-4 text-left"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/20 to-rose-500/20 text-xl">
                🎙️
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[var(--es-text)]">{p.title}</p>
                <p className="mt-0.5 text-xs text-[var(--es-text-muted)]">{p.host}</p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--es-text-soft)]">{p.blurb}</p>
              </div>
              <svg className={`mt-1 h-4 w-4 shrink-0 text-[var(--es-text-muted)] transition-transform ${expanded === p.title ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            {expanded === p.title && (
              <div className="border-t border-[var(--es-border)] p-4">
                {p.spotifyId ? (
                  <iframe
                    style={{ borderRadius: "12px" }}
                    src={`https://open.spotify.com/embed/show/${p.spotifyId}?utm_source=generator&theme=0`}
                    width="100%"
                    height="152"
                    frameBorder="0"
                    allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                    loading="lazy"
                    title={p.title}
                  />
                ) : p.youtubeId ? (
                  <div className="relative w-full" style={{ paddingBottom: "56.25%" }}>
                    <iframe
                      src={`https://www.youtube-nocookie.com/embed/${p.youtubeId}?rel=0&modestbranding=1`}
                      title={p.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      loading="lazy"
                      className="absolute inset-0 h-full w-full rounded-xl"
                    />
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <ExternalLink
                      href={p.href}
                      className="inline-flex items-center gap-2 rounded-full border border-[var(--es-border)] bg-white/5 px-4 py-2 text-sm text-[var(--es-text-soft)] transition hover:text-[var(--es-text)]"
                    >
                      Listen online ↗
                    </ExternalLink>
                  </div>
                )}
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}

// ── TOOLS PANEL ───────────────────────────────────────────────────────────────
type BreathPhase = "inhale" | "hold-in" | "exhale" | "hold-out" | "idle";
const BREATH_LABEL: Record<BreathPhase, string> = {
  inhale: "Breathe in…", "hold-in": "Hold…", exhale: "Breathe out…", "hold-out": "Hold…", idle: "Press Start",
};

function ToolsPanel() {
  // ── 4-7-8 breathing ──
  const [breathPhase, setBreathPhase] = useState<BreathPhase>("idle");
  const [breathCount, setBreathCount] = useState(0);
  const [boxPhase, setBoxPhase] = useState<"idle"|"in"|"hold1"|"out"|"hold2">("idle");
  const [boxCount, setBoxCount] = useState(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const boxTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── grounding ──
  const [groundStep, setGroundStep] = useState(-1);
  const GROUND_STEPS = [
    { n: 5, sense: "things you can SEE", color: "bg-sky-500" },
    { n: 4, sense: "things you can TOUCH", color: "bg-violet-500" },
    { n: 3, sense: "things you can HEAR", color: "bg-emerald-500" },
    { n: 2, sense: "things you can SMELL", color: "bg-amber-500" },
    { n: 1, sense: "thing you can TASTE", color: "bg-rose-500" },
  ];

  // ── mood check-in ──
  const MOODS = ["😔 Low", "😐 Meh", "🙂 Okay", "😊 Good", "🌟 Great"];
  const [mood, setMood] = useState<string | null>(null);
  const MOOD_RESPONSES: Record<string, string> = {
    "😔 Low": "It's okay to feel this way. Try the 4-7-8 breathing below, or call 14416 to talk to someone.",
    "😐 Meh": "Neutral days are completely valid. Try the grounding exercise to reconnect with the present.",
    "🙂 Okay": "Glad you're doing okay! A short breathing exercise can help maintain that balance.",
    "😊 Good": "Great to hear! Journaling a small win today can lock in that feeling.",
    "🌟 Great": "Wonderful! Consider logging this moment in your EchoSoul journal.",
  };

  // ── PMR ──
  const PMR_GROUPS = ["Feet & toes", "Calves & shins", "Thighs", "Core & lower back", "Hands & forearms", "Upper arms & shoulders", "Neck", "Face (scrunch, then release)"];
  const [pmrStep, setPmrStep] = useState(-1);
  const [pmrTensing, setPmrTensing] = useState(false);
  const pmrRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function startBreath() {
    if (breathPhase !== "idle") {
      if (timerRef.current) clearTimeout(timerRef.current);
      setBreathPhase("idle"); setBreathCount(0); return;
    }
    let count = 0;
    function cycle(phase: BreathPhase, dur: number, next: () => void) {
      setBreathPhase(phase);
      timerRef.current = setTimeout(next, dur * 1000);
    }
    function run() {
      cycle("inhale", 4, () => cycle("hold-in", 7, () => cycle("exhale", 8, () => {
        count += 1; setBreathCount(count);
        if (count < 4) run(); else setBreathPhase("idle");
      })));
    }
    run();
  }

  function startBox() {
    if (boxPhase !== "idle") {
      if (boxTimerRef.current) clearTimeout(boxTimerRef.current);
      setBoxPhase("idle"); setBoxCount(0); return;
    }
    let count = 0;
    function cycle(phase: "in"|"hold1"|"out"|"hold2", dur: number, next: () => void) {
      setBoxPhase(phase);
      boxTimerRef.current = setTimeout(next, dur * 1000);
    }
    function run() {
      cycle("in", 4, () => cycle("hold1", 4, () => cycle("out", 4, () => cycle("hold2", 4, () => {
        count += 1; setBoxCount(count);
        if (count < 4) run(); else setBoxPhase("idle");
      }))));
    }
    run();
  }

  const startPmr = useCallback((idx: number) => {
    if (pmrRef.current) clearTimeout(pmrRef.current);
    setPmrStep(idx); setPmrTensing(true);
    pmrRef.current = setTimeout(() => {
      setPmrTensing(false);
      pmrRef.current = setTimeout(() => setPmrStep(-1), 30000);
    }, 5000);
  }, []);

  const breathProg: Record<BreathPhase, number> = { idle:0, inhale:100, "hold-in":100, exhale:0, "hold-out":0 };
  const breathDur: Record<BreathPhase, number>  = { idle:0, inhale:4, "hold-in":7, exhale:8, "hold-out":4 };

  const BOX_LABEL: Record<string, string> = { idle:"Press Start", in:"Breathe in…", hold1:"Hold…", out:"Breathe out…", hold2:"Hold…" };
  const BOX_PROG: Record<string, number> = { idle:0, in:100, hold1:100, out:0, hold2:0 };
  const BOX_DUR: Record<string, number> = { idle:0, in:4, hold1:4, out:4, hold2:4 };

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (boxTimerRef.current) clearTimeout(boxTimerRef.current);
    if (pmrRef.current) clearTimeout(pmrRef.current);
  }, []);

  return (
    <div className="space-y-5">
      {/* Mood check-in */}
      <section className="rounded-2xl border border-[var(--es-border)] bg-white/[0.02] p-5">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--es-text-muted)]">Daily Check-in</p>
        <h3 className="mt-1 text-base font-semibold text-[var(--es-text)]">How are you feeling right now?</h3>
        <div className="mt-4 flex flex-wrap gap-2">
          {MOODS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMood(m === mood ? null : m)}
              className={`rounded-full border px-4 py-2 text-sm transition ${mood === m ? "border-violet-500/50 bg-violet-500/15 text-white shadow" : "border-[var(--es-border)] bg-white/[0.03] text-[var(--es-text-soft)] hover:bg-white/[0.06]"}`}
            >
              {m}
            </button>
          ))}
        </div>
        {mood && (
          <div className="mt-3 rounded-xl border border-violet-500/25 bg-violet-500/10 px-4 py-3 text-sm leading-relaxed text-violet-200">
            {MOOD_RESPONSES[mood]}
          </div>
        )}
      </section>

      {/* Breathing row */}
      <div className="grid gap-4 sm:grid-cols-2">
        {/* 4-7-8 */}
        <section className="rounded-2xl border border-[var(--es-border)] bg-white/[0.02] p-5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--es-text-muted)]">Breathing · 4-7-8</p>
          <h3 className="mt-1 text-sm font-semibold text-[var(--es-text)]">Calm your nervous system</h3>
          <p className="mt-1 text-xs text-[var(--es-text-soft)]">Inhale 4s → Hold 7s → Exhale 8s. 4 cycles.</p>
          <div className="mt-4 flex flex-col items-center gap-3">
            <div className="relative flex h-28 w-28 items-center justify-center">
              <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full -rotate-90">
                <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="8" />
                <circle cx="60" cy="60" r="52" fill="none" stroke="url(#bGrad)" strokeWidth="8" strokeLinecap="round"
                  strokeDasharray={`${2 * Math.PI * 52}`}
                  strokeDashoffset={`${2 * Math.PI * 52 * (1 - breathProg[breathPhase] / 100)}`}
                  style={{ transition: breathPhase !== "idle" ? `stroke-dashoffset ${breathDur[breathPhase]}s linear` : "none" }}
                />
                <defs>
                  <linearGradient id="bGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#f43f5e" /><stop offset="100%" stopColor="#8b5cf6" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="text-center">
                <p className="text-xs font-semibold text-[var(--es-text)]">{BREATH_LABEL[breathPhase]}</p>
                {breathCount > 0 && <p className="text-[10px] text-[var(--es-text-muted)]">{breathCount}/4</p>}
              </div>
            </div>
            <button type="button" onClick={startBreath}
              className={`rounded-full px-5 py-2 text-xs font-semibold transition ${breathPhase === "idle" ? "bg-gradient-to-r from-rose-500 to-violet-600 text-white shadow-lg hover:opacity-90" : "border border-rose-500/40 bg-rose-500/10 text-rose-300"}`}>
              {breathPhase === "idle" ? (breathCount >= 4 ? "Restart" : "Start") : "Stop"}
            </button>
          </div>
        </section>

        {/* Box breathing */}
        <section className="rounded-2xl border border-[var(--es-border)] bg-white/[0.02] p-5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--es-text-muted)]">Breathing · Box (4-4-4-4)</p>
          <h3 className="mt-1 text-sm font-semibold text-[var(--es-text)]">Navy SEAL technique</h3>
          <p className="mt-1 text-xs text-[var(--es-text-soft)]">In 4s → Hold 4s → Out 4s → Hold 4s. Used by Navy SEALs for stress.</p>
          <div className="mt-4 flex flex-col items-center gap-3">
            <div className="relative flex h-28 w-28 items-center justify-center">
              <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full -rotate-90">
                <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="8" />
                <circle cx="60" cy="60" r="52" fill="none" stroke="url(#boxGrad)" strokeWidth="8" strokeLinecap="round"
                  strokeDasharray={`${2 * Math.PI * 52}`}
                  strokeDashoffset={`${2 * Math.PI * 52 * (1 - BOX_PROG[boxPhase] / 100)}`}
                  style={{ transition: boxPhase !== "idle" ? `stroke-dashoffset ${BOX_DUR[boxPhase]}s linear` : "none" }}
                />
                <defs>
                  <linearGradient id="boxGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#06b6d4" /><stop offset="100%" stopColor="#8b5cf6" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="text-center">
                <p className="text-xs font-semibold text-[var(--es-text)]">{BOX_LABEL[boxPhase]}</p>
                {boxCount > 0 && <p className="text-[10px] text-[var(--es-text-muted)]">{boxCount}/4</p>}
              </div>
            </div>
            <button type="button" onClick={startBox}
              className={`rounded-full px-5 py-2 text-xs font-semibold transition ${boxPhase === "idle" ? "bg-gradient-to-r from-cyan-500 to-violet-600 text-white shadow-lg hover:opacity-90" : "border border-cyan-500/40 bg-cyan-500/10 text-cyan-300"}`}>
              {boxPhase === "idle" ? (boxCount >= 4 ? "Restart" : "Start") : "Stop"}
            </button>
          </div>
        </section>
      </div>

      {/* 5-4-3-2-1 Grounding */}
      <section className="rounded-2xl border border-[var(--es-border)] bg-white/[0.02] p-5">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--es-text-muted)]">Grounding · 5-4-3-2-1 Technique</p>
        <h3 className="mt-1 text-base font-semibold text-[var(--es-text)]">Anchor yourself in the present moment</h3>
        <p className="mt-1 text-sm text-[var(--es-text-soft)]">Interrupts anxiety spirals by engaging all five senses. Tap a step.</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-5">
          {GROUND_STEPS.map((s, i) => (
            <button
              key={s.sense}
              type="button"
              onClick={() => setGroundStep(i === groundStep ? -1 : i)}
              className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3 text-center transition ${groundStep === i ? "border-violet-500/40 bg-violet-500/10" : "border-[var(--es-border)] bg-white/[0.02] hover:bg-white/5"}`}
            >
              <span className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold text-white ${s.color}`}>{s.n}</span>
              <span className="text-[10px] leading-tight text-[var(--es-text-soft)]">{s.sense}</span>
            </button>
          ))}
        </div>
        {groundStep >= 0 && (
          <div className="mt-3 rounded-xl border border-violet-500/25 bg-violet-500/10 px-4 py-3 text-sm text-violet-200">
            Take a slow breath and name <strong>{GROUND_STEPS[groundStep].n}</strong> {GROUND_STEPS[groundStep].sense.toLowerCase()}. No rush.
          </div>
        )}
      </section>

      {/* PMR */}
      <section className="rounded-2xl border border-[var(--es-border)] bg-white/[0.02] p-5">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--es-text-muted)]">Body scan · Progressive Muscle Relaxation</p>
        <h3 className="mt-1 text-base font-semibold text-[var(--es-text)]">Release tension group by group</h3>
        <p className="mt-1 text-sm text-[var(--es-text-soft)]">Tap each muscle group. Tense for 5 s, then release for 30 s. Reduces cortisol and improves sleep.</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {PMR_GROUPS.map((m, i) => (
            <button
              key={m}
              type="button"
              onClick={() => startPmr(i)}
              className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left text-sm transition ${pmrStep === i ? (pmrTensing ? "border-rose-500/40 bg-rose-500/10 text-rose-200" : "border-emerald-500/40 bg-emerald-500/10 text-emerald-200") : "border-[var(--es-border)] bg-white/[0.02] text-[var(--es-text-soft)] hover:bg-white/5"}`}
            >
              <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white ${pmrStep === i ? (pmrTensing ? "bg-rose-500" : "bg-emerald-500") : "bg-white/10"}`}>{i+1}</span>
              <span className="leading-tight">{m}</span>
              {pmrStep === i && <span className="ml-auto text-[10px]">{pmrTensing ? "Tense…" : "Release…"}</span>}
            </button>
          ))}
        </div>
      </section>

      {/* Thought record */}
      <section className="rounded-2xl border border-[var(--es-border)] bg-white/[0.02] p-5">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--es-text-muted)]">CBT · Thought Record</p>
        <h3 className="mt-1 text-base font-semibold text-[var(--es-text)]">Challenge negative thoughts in 6 steps</h3>
        <ol className="mt-4 space-y-3">
          {[
            { step:"Write the thought", detail:"What exactly is running through your mind? Be specific." },
            { step:"Identify the emotion", detail:"What feeling does it trigger, and how intense is it (0–10)?" },
            { step:"Evidence FOR", detail:"What facts actually support this thought?" },
            { step:"Evidence AGAINST", detail:"What facts go against this thought? What would you say to a friend?" },
            { step:"Balanced thought", detail:"Write a more realistic version of the thought." },
            { step:"Re-rate emotion", detail:"How intense is the emotion now (0–10)? Notice the change." },
          ].map((s, i) => (
            <li key={s.step} className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-violet-500/20 text-[11px] font-bold text-violet-300">{i+1}</span>
              <div>
                <p className="text-sm font-semibold text-[var(--es-text)]">{s.step}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-[var(--es-text-soft)]">{s.detail}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-4 rounded-xl border border-violet-500/20 bg-violet-500/[0.05] px-4 py-3 text-xs text-[var(--es-text-soft)]">
          Use the <Link href="/journal" className="font-semibold text-violet-300 hover:underline">Journal tab</Link> in EchoSoul to record and track thoughts over time.
        </div>
      </section>
    </div>
  );
}

// ── APPS PANEL ────────────────────────────────────────────────────────────────
function AppsPanel({ q }: { q: string }) {
  const filtered = useMemo(() => {
    const n = q.trim().toLowerCase();
    if (!n) return APPS;
    return APPS.filter((a) => [a.name, a.blurb, a.origin, a.pricing].some((x) => x.toLowerCase().includes(n)));
  }, [q]);
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {filtered.map((a) => (
        <ExternalLink key={a.name} href={a.href} className="block">
          <article className="flex gap-3 rounded-2xl border border-[var(--es-border)] bg-white/[0.02] p-4 transition hover:border-[var(--es-border-accent)] hover:bg-white/[0.04]">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[var(--es-border)] bg-white/5 text-2xl">
              {a.icon}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-sm font-semibold text-[var(--es-text)]">{a.name}</p>
                <span className="shrink-0 rounded-full border border-[var(--es-border)] bg-white/5 px-2 py-0.5 text-[10px] text-[var(--es-text-muted)]">{a.origin}</span>
              </div>
              <p className="mt-0.5 text-[11px] text-emerald-400">{a.pricing}</p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--es-text-soft)]">{a.blurb}</p>
              <div className="mt-2 flex flex-wrap gap-1">
                {a.tags.map((t) => (
                  <span key={t} className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] text-[var(--es-text-muted)]">{t}</span>
                ))}
              </div>
            </div>
          </article>
        </ExternalLink>
      ))}
    </div>
  );
}

// ── ORGS PANEL ────────────────────────────────────────────────────────────────
function OrgsPanel({ q }: { q: string }) {
  const filtered = useMemo(() => {
    const n = q.trim().toLowerCase();
    if (!n) return ORGS;
    return ORGS.filter((o) => [o.name, o.what, o.where, o.specialty ?? ""].some((x) => x.toLowerCase().includes(n)));
  }, [q]);
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {filtered.map((o) => (
        <article key={o.name} className="rounded-2xl border border-[var(--es-border)] bg-white/[0.02] p-4 transition hover:border-[var(--es-border-accent)]">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-sm font-semibold text-[var(--es-text)]">{o.name}</h3>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <span className="rounded-full border border-[var(--es-border)] bg-white/5 px-2 py-0.5 text-[10px] text-[var(--es-text-muted)]">{o.where}</span>
              {o.specialty && <span className="rounded-full bg-violet-500/10 px-2 py-0.5 text-[10px] text-violet-400">{o.specialty}</span>}
            </div>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[var(--es-text-soft)]">{o.what}</p>
          <div className="mt-3">
            <ExternalLink href={o.href} className="inline-flex items-center gap-1 rounded-full border border-[var(--es-border)] bg-white/[0.03] px-3 py-1 text-[11px] text-[var(--es-text-muted)] transition hover:text-[var(--es-text)]">
              Website ↗
            </ExternalLink>
          </div>
        </article>
      ))}
    </div>
  );
}

// ── SHELL ─────────────────────────────────────────────────────────────────────
function ResourcesHubInner() {
  const searchParams = useSearchParams();
  const initial = (searchParams.get("tab") as TabKey) || "helplines";
  const [tab, setTab] = useState<TabKey>(TAB_LIST.some((t) => t.key === initial) ? initial : "helplines");
  const [q, setQ] = useState("");

  const counts: Record<TabKey, number> = {
    helplines: HELPLINES.length,
    videos: VIDEOS.length,
    books: BOOKS.length,
    podcasts: PODCASTS.length,
    tools: 5,
    apps: APPS.length,
    orgs: ORGS.length,
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-16">
      {/* Header */}
      <header className="space-y-4">
        <Link href="/dashboard" className="inline-flex items-center gap-1 text-xs text-[var(--es-text-muted)] hover:text-[var(--es-accent)]">
          ← Home
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold tracking-[0.25em] text-[var(--es-text-muted)] uppercase">Resources · India</p>
            <h1 className="es-text-gradient mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
              Help that travels with you
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--es-text-soft)]">
              Curated, embeddable mental health resources — India-focused. Helplines, talks, books, podcasts,
              interactive tools and apps. Educational only; nothing here is medical advice or therapy.
            </p>
          </div>
          {/* Quick-dial chip */}
          <a href="tel:14416" className="flex shrink-0 items-center gap-2 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-2.5 transition hover:bg-emerald-500/20">
            <svg className="h-4 w-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" />
            </svg>
            <div>
              <p className="text-[10px] font-semibold text-emerald-300">Tele-MANAS</p>
              <p className="text-sm font-bold text-white">14416</p>
            </div>
          </a>
        </div>

        {/* Search */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 max-w-xs">
            <svg className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--es-text-muted)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search resources…"
              className="w-full rounded-full border border-[var(--es-border)] bg-[var(--es-bg-2)] py-2 pl-9 pr-4 text-sm text-[var(--es-text)] outline-none focus:border-[var(--es-border-accent)]"
            />
          </div>
          {q && (
            <button type="button" onClick={() => setQ("")} className="rounded-full border border-[var(--es-border)] bg-white/5 px-3 py-2 text-xs text-[var(--es-text-muted)] hover:text-[var(--es-text)]">
              Clear
            </button>
          )}
        </div>
      </header>

      {/* Tabs */}
      <nav className="flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {TAB_LIST.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`group shrink-0 flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium transition ${
              tab === t.key
                ? "bg-gradient-to-r from-violet-600 to-rose-500 text-white shadow"
                : "border border-[var(--es-border)] bg-white/5 text-[var(--es-text-soft)] hover:border-[var(--es-border-accent)]"
            }`}
          >
            <span>{t.icon}</span>
            <span>{t.label}</span>
            <span className={`rounded-full px-1.5 py-0.5 text-[9px] font-semibold ${tab === t.key ? "bg-white/20 text-white" : "bg-white/5 text-[var(--es-text-faint)]"}`}>
              {counts[t.key]}
            </span>
          </button>
        ))}
      </nav>

      {/* Content */}
      <div className="es-fade-up">
        {tab === "helplines" && <HelplinesPanel q={q} />}
        {tab === "videos"    && <VideosPanel q={q} />}
        {tab === "books"     && <BooksPanel q={q} />}
        {tab === "podcasts"  && <PodcastsPanel />}
        {tab === "tools"     && <ToolsPanel />}
        {tab === "apps"      && <AppsPanel q={q} />}
        {tab === "orgs"      && <OrgsPanel q={q} />}
      </div>

      <p className="text-center text-[11px] text-[var(--es-text-faint)]">
        Spot a missing or outdated resource? Email{" "}
        <a href="mailto:hello@echosoul.app" className="hover:underline">hello@echosoul.app</a>.
      </p>
    </div>
  );
}

export function ResourcesHub() {
  return (
    <Suspense fallback={
      <div className="mx-auto max-w-5xl space-y-4 py-8">
        <div className="h-8 w-48 animate-pulse rounded-lg bg-white/10" />
        <div className="h-40 animate-pulse rounded-2xl bg-white/5" />
      </div>
    }>
      <ResourcesHubInner />
    </Suspense>
  );
}
