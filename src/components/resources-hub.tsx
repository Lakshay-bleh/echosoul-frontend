/**
 * Resources hub — India-focused mental health & wellbeing resources.
 *
 * Tabs: Helplines · Books · Articles · Apps · Organizations · Videos.
 * All links open in a new tab; nothing here is a substitute for professional care.
 * Uses the unified design tokens defined in `globals.css`.
 */
"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useRef, useState } from "react";

type TabKey =
  | "helplines"
  | "books"
  | "articles"
  | "apps"
  | "orgs"
  | "videos"
  | "tools";

const TAB_LIST: { key: TabKey; label: string }[] = [
  { key: "helplines", label: "Helplines" },
  { key: "books", label: "Books" },
  { key: "articles", label: "Articles" },
  { key: "apps", label: "Apps" },
  { key: "orgs", label: "Organizations" },
  { key: "videos", label: "Videos & Talks" },
  { key: "tools", label: "Self-care Tools" },
];

// ---------- HELPLINES (India) ----------
type Helpline = {
  name: string;
  phone?: string;
  href?: string;
  hours: string;
  languages: string;
  blurb: string;
  tag?: "free" | "24x7" | "govt";
};
const HELPLINES: Helpline[] = [
  {
    name: "Tele-MANAS (Govt. of India)",
    phone: "14416",
    href: "https://telemanas.mohfw.gov.in/",
    hours: "24×7",
    languages: "20+ Indian languages",
    blurb:
      "National tele-mental-health programme by MoHFW. Toll-free, anonymous, links to in-person care. Also reachable at 1-800-891-4416.",
    tag: "govt",
  },
  {
    name: "iCall — TISS",
    phone: "9152987821",
    href: "https://icallhelpline.org/",
    hours: "Mon–Sat, 8am–10pm",
    languages: "English, Hindi + 8 regional",
    blurb:
      "Tata Institute of Social Sciences psycho-social support — counselling by qualified mental-health professionals. Email & chat options too.",
    tag: "free",
  },
  {
    name: "Vandrevala Foundation",
    phone: "1860-2662-345",
    href: "https://www.vandrevalafoundation.com/",
    hours: "24×7",
    languages: "English, Hindi",
    blurb: "Free counselling and crisis support. WhatsApp: +91 9999 666 555.",
    tag: "24x7",
  },
  {
    name: "AASRA",
    phone: "9820466726",
    href: "http://www.aasra.info/",
    hours: "24×7",
    languages: "English, Hindi",
    blurb: "Confidential, non-judgemental suicide-prevention helpline (Mumbai-based, nationwide).",
    tag: "24x7",
  },
  {
    name: "Sneha India Foundation",
    phone: "044-24640050",
    href: "https://snehaindia.org/",
    hours: "8am–10pm",
    languages: "English, Tamil, Telugu, Malayalam, Hindi",
    blurb: "Chennai-based; one of the oldest suicide-prevention lines in India.",
  },
  {
    name: "NIMHANS Helpline",
    phone: "080-46110007",
    href: "https://nimhans.ac.in/",
    hours: "24×7",
    languages: "English, Hindi, Kannada",
    blurb:
      "National Institute of Mental Health and Neuro-Sciences, Bengaluru — psychosocial support during COVID and beyond.",
    tag: "govt",
  },
  {
    name: "Fortis Stress Helpline",
    phone: "+91-8376804102",
    href: "https://www.fortishealthcare.com/india/specialities-mental-health-and-behavioural-sciences",
    hours: "24×7",
    languages: "12+ languages",
    blurb: "Free emotional support by licensed mental-health professionals.",
    tag: "24x7",
  },
  {
    name: "iCare (Roshni Trust)",
    phone: "040-66202000",
    href: "https://roshnihelp.org/",
    hours: "11am–9pm",
    languages: "English, Hindi, Telugu",
    blurb: "Hyderabad-based suicide-prevention & emotional support.",
  },
  {
    name: "Cooj (Goa)",
    phone: "0832-2252525",
    hours: "Mon–Fri, 1pm–7pm",
    languages: "English, Konkani, Marathi, Hindi",
    blurb: "Goa-based emotional support and suicide-prevention.",
  },
  {
    name: "Childline India",
    phone: "1098",
    href: "https://www.childlineindia.org/",
    hours: "24×7",
    languages: "Multilingual",
    blurb: "Free emergency phone service for children in distress (under 18).",
    tag: "govt",
  },
  {
    name: "OneLife Foundation",
    phone: "+91-78930-78930",
    href: "https://onelifefoundation.in/",
    hours: "24×7",
    languages: "English, Hindi, Telugu",
    blurb: "Hyderabad-based suicide-prevention helpline.",
    tag: "24x7",
  },
  {
    name: "Police / Ambulance / Women Helpline",
    phone: "112",
    hours: "24×7",
    languages: "All",
    blurb:
      "Universal national emergency number. Women’s helpline 1091 · Senior citizens 14567 · Disaster 108.",
    tag: "govt",
  },
];

// ---------- BOOKS ----------
type Book = {
  title: string;
  author: string;
  topic: string;
  blurb: string;
  link?: string;
  amazonIn?: string;
};
const BOOKS: Book[] = [
  {
    title: "Em and the Big Hoom",
    author: "Jerry Pinto",
    topic: "Family · Bipolar disorder",
    blurb:
      "A Mumbai family lives with a mother who has bipolar disorder. Tender, funny, devastating; widely read and translated.",
    link: "https://www.penguin.co.in/book/em-and-the-big-hoom/",
    amazonIn: "https://www.amazon.in/Em-Big-Hoom-Jerry-Pinto/dp/0141392460",
  },
  {
    title: "I Have a Dream",
    author: "Rashmi Bansal",
    topic: "Purpose · Burnout",
    blurb:
      "Twenty Indian social entrepreneurs and what kept them going. A useful read on values when you feel stuck.",
    amazonIn: "https://www.amazon.in/Have-Dream-Rashmi-Bansal/dp/8190453823",
  },
  {
    title: "The Liar’s Truth",
    author: "Reshma Valliappan",
    topic: "Schizophrenia · Recovery",
    blurb:
      "Indian artist-activist living with schizophrenia documents recovery beyond medication.",
    amazonIn: "https://www.amazon.in/Liars-Truth-Reshma-Valliappan/dp/8195476201",
  },
  {
    title: "Chup: Breaking the Silence About India’s Women",
    author: "Deepa Narayan",
    topic: "Gender · Conditioning",
    blurb:
      "Why 600 urban Indian women policed themselves into invisibility, and what it takes to come back.",
    amazonIn: "https://www.amazon.in/Chup-Breaking-Silence-About-Indias/dp/1509894179",
  },
  {
    title: "On the Edge: Mental Health in India",
    author: "Various (Penguin Random House India)",
    topic: "Survey · Stigma",
    blurb:
      "Plain-language collection on the Indian mental-health landscape, schemes, and gaps.",
    amazonIn: "https://www.amazon.in/s?k=on+the+edge+mental+health+india+penguin",
  },
  {
    title: "The Mind Workout",
    author: "Mark Freeman",
    topic: "OCD & anxiety habits",
    blurb:
      "Practical workbook frequently recommended by Indian therapists for anxiety and OCD.",
    amazonIn: "https://www.amazon.in/Mind-Workout-Mark-Freeman/dp/0349415161",
  },
  {
    title: "Atomic Habits",
    author: "James Clear",
    topic: "Habits · Self-regulation",
    blurb:
      "Tiny systems beat motivation. The most-recommended habit book in Indian college reading lists.",
    link: "https://www.amazon.in/Atomic-Habits-James-Clear/dp/1847941834",
    amazonIn: "https://www.amazon.in/Atomic-Habits-James-Clear/dp/1847941834",
  },
  {
    title: "The Body Keeps the Score",
    author: "Bessel van der Kolk",
    topic: "Trauma · Body",
    blurb:
      "How trauma reshapes body & brain — widely read in Indian therapy circles.",
    amazonIn: "https://www.amazon.in/Body-Keeps-Score-Healing-Trauma/dp/0143127748",
  },
  {
    title: "Why Has Nobody Told Me This Before?",
    author: "Dr. Julie Smith",
    topic: "Everyday tools",
    blurb:
      "Pocket-size CBT-flavoured tools for low mood, panic, comparison and burnout.",
    amazonIn: "https://www.amazon.in/Why-Has-Nobody-Told-Before/dp/0241529212",
  },
  {
    title: "Don’t Sweat the Small Stuff",
    author: "Richard Carlson",
    topic: "Stress · Perspective",
    blurb:
      "Short essays widely translated into Hindi/Marathi for stress relief.",
    amazonIn: "https://www.amazon.in/Dont-Sweat-Small-Stuff-Its/dp/0786881852",
  },
  {
    title: "The Bhagavad Gita (any modern translation)",
    author: "Eknath Easwaran / Devdutt Pattanaik",
    topic: "Equanimity",
    blurb:
      "If it speaks to you culturally — translations like Easwaran’s are gentle, secular-friendly entry points.",
    amazonIn: "https://www.amazon.in/Bhagavad-Gita-Eknath-Easwaran/dp/1586380192",
  },
  {
    title: "Feeling Good: The New Mood Therapy",
    author: "Dr. David D. Burns",
    topic: "Depression · CBT",
    blurb:
      "The most-sold CBT self-help book worldwide — covers cognitive distortions, negative thinking patterns, and practical exercises.",
    amazonIn: "https://www.amazon.in/Feeling-Good-New-Mood-Therapy/dp/0380810336",
  },
];

// ---------- ARTICLES ----------
type Article = {
  title: string;
  source: string;
  href: string;
  blurb: string;
};
const ARTICLES: Article[] = [
  {
    title: "Tele-MANAS: India’s national mental-health helpline, explained",
    source: "MoHFW (Govt. of India)",
    href: "https://telemanas.mohfw.gov.in/about/",
    blurb:
      "What 14416 covers, who staffs it, and how it links you to local care.",
  },
  {
    title: "Mental Healthcare Act, 2017 — your rights",
    source: "PRS India",
    href:
      "https://prsindia.org/billtrack/the-mental-healthcare-bill-2013",
    blurb:
      "Plain summary of the law that decriminalised suicide attempt and codified your right to community mental-health care.",
  },
  {
    title: "How to find a therapist in India",
    source: "The Better India",
    href: "https://www.thebetterindia.com/247617/how-to-find-the-right-therapist-india-mental-health-tips/",
    blurb:
      "Costs, online vs in-person, RCI registration, and red flags to avoid.",
  },
  {
    title: "‘What students don’t say’: campus mental health in India",
    source: "The Hindu",
    href: "https://www.thehindu.com/society/the-mental-health-issues-among-college-students/article65867193.ece",
    blurb:
      "Long-read on the hidden anxiety/burnout patterns in Indian colleges and what works.",
  },
  {
    title: "Stigma in Indian families — what therapists hear most often",
    source: "Mint Lounge",
    href: "https://lifestyle.livemint.com/news/talking-point/why-indian-families-find-it-hard-to-talk-about-mental-health-111657537451322.html",
    blurb:
      "Three counsellors on what families say when a loved one starts therapy, and how to bridge it.",
  },
  {
    title: "Burnout among Indian women: data + lived experience",
    source: "Indian Express",
    href: "https://indianexpress.com/article/lifestyle/health/burnout-women-india-mental-health-8456234/",
    blurb:
      "What the WHO data says, plus first-person stories — useful read if your tank is empty.",
  },
  {
    title: "How to support someone after a suicide attempt",
    source: "Live Love Laugh Foundation",
    href: "https://www.thelivelovelaughfoundation.org/find-help",
    blurb:
      "Practical, culturally-aware guidance from Deepika Padukone’s foundation.",
  },
  {
    title: "Sleep for Indian shift workers & students",
    source: "AIIMS Sleep Lab (open notes)",
    href: "https://www.aiims.edu/en.html",
    blurb:
      "Tips on chronotype, light, and meal timing tuned for Indian schedules.",
  },
  {
    title: "WHO — Doing What Matters in Times of Stress (free PDF)",
    source: "WHO",
    href:
      "https://www.who.int/publications/i/item/9789240003927",
    blurb:
      "Illustrated stress-management guide — also available in Hindi & several Indian languages.",
  },
];

// ---------- APPS ----------
type App = {
  name: string;
  href: string;
  blurb: string;
  pricing: string;
  origin: string;
};
const APPS: App[] = [
  {
    name: "Tele-MANAS app",
    href: "https://telemanas.mohfw.gov.in/",
    blurb:
      "Govt. of India app — book counselling, find nearest govt. mental-health centre, language toggle.",
    pricing: "Free",
    origin: "India · Govt.",
  },
  {
    name: "Wysa",
    href: "https://www.wysa.io/",
    blurb:
      "AI-led CBT chatbot built in Bengaluru. NHS-prescribed in the UK; widely used by Indian colleges & employers.",
    pricing: "Free tier · paid therapist",
    origin: "India",
  },
  {
    name: "YourDOST",
    href: "https://yourdost.com/",
    blurb:
      "Indian online counselling marketplace — chat / call / video with verified counsellors.",
    pricing: "₹ per session",
    origin: "India",
  },
  {
    name: "MindPeers",
    href: "https://mindpeers.co/",
    blurb:
      "Workplace-focused therapy & assessments; assessments backed by Indian clinical psychologists.",
    pricing: "₹ per plan · employer-covered",
    origin: "India",
  },
  {
    name: "InnerHour / Amaha",
    href: "https://www.amahahealth.com/",
    blurb:
      "Self-care plans for anxiety/depression/sleep + therapist + psychiatrist booking. Built in Mumbai.",
    pricing: "Free + paid",
    origin: "India",
  },
  {
    name: "Trijog",
    href: "https://trijog.com/",
    blurb:
      "Pan-India counselling network — Hindi, Marathi, Tamil, Bengali sessions available.",
    pricing: "₹ per session",
    origin: "India",
  },
  {
    name: "Calm / Headspace",
    href: "https://www.calm.com/",
    blurb:
      "Sleep stories, breath, meditation. Subscriptions priced for Indian Play Store too.",
    pricing: "Free + ₹ subscription",
    origin: "Global",
  },
  {
    name: "Insight Timer",
    href: "https://insighttimer.com/",
    blurb:
      "Largest free meditation library — many Indian teachers (Sadhguru, Gaur Gopal Das, Sister BK Shivani).",
    pricing: "Free",
    origin: "Global",
  },
];

// ---------- ORGS ----------
type Org = { name: string; href: string; what: string; where: string };
const ORGS: Org[] = [
  {
    name: "NIMHANS",
    href: "https://nimhans.ac.in/",
    what: "Govt. apex psychiatric institute — OPD, helpline, training, free schemes.",
    where: "Bengaluru",
  },
  {
    name: "The Live Love Laugh Foundation",
    href: "https://www.thelivelovelaughfoundation.org/",
    what: "Awareness, rural mental-health programs, helpline directory.",
    where: "Pan-India",
  },
  {
    name: "Sangath",
    href: "https://sangath.in/",
    what: "Research-led community mental-health programs (especially for rural & adolescent care).",
    where: "Goa, Delhi, Bhopal",
  },
  {
    name: "MINDS Foundation",
    href: "https://www.mindsfoundation.org/",
    what: "Rural Gujarat & Maharashtra community mental-health education and care.",
    where: "Gujarat, Maharashtra",
  },
  {
    name: "Manas Foundation",
    href: "https://www.manas.org.in/",
    what: "Counselling + women & adolescent programs; auto-driver gender-sensitisation.",
    where: "Delhi",
  },
  {
    name: "The Banyan",
    href: "https://thebanyan.org/",
    what: "Care for homeless persons living with mental illness; emergency outreach.",
    where: "Chennai (national)",
  },
  {
    name: "AASRA",
    href: "http://www.aasra.info/",
    what: "Volunteer-run suicide prevention 24×7 helpline.",
    where: "Mumbai (national)",
  },
  {
    name: "Mpower (Aditya Birla Education Trust)",
    href: "https://mpowerminds.com/",
    what: "Outpatient services, helpline 1800-120-820050, school programs.",
    where: "Mumbai, Bengaluru, Kolkata",
  },
  {
    name: "Sneha India",
    href: "https://snehaindia.org/",
    what: "Suicide prevention and emotional support across south India.",
    where: "Chennai",
  },
  {
    name: "iCall (TISS)",
    href: "https://icallhelpline.org/",
    what: "Free counselling by phone, email and chat.",
    where: "Mumbai (national)",
  },
];

// ---------- VIDEOS ----------
/** youtubeId: if set, an iframe embed is shown. Otherwise just a link. */
type Video = { title: string; speaker: string; href: string; blurb: string; youtubeId?: string };
const VIDEOS: Video[] = [
  {
    title: "Deepika Padukone on living with depression",
    speaker: "Deepika Padukone · NDTV",
    href: "https://www.youtube.com/watch?v=Y9KkEmQTJ-A",
    youtubeId: "Y9KkEmQTJ-A",
    blurb: "Honest first-person account that moved Indian conversation on stigma forward.",
  },
  {
    title: "How to make stress your friend",
    speaker: "Kelly McGonigal · TED",
    href: "https://www.youtube.com/watch?v=RcGyVTAoXEU",
    youtubeId: "RcGyVTAoXEU",
    blurb: "Fifteen minutes that genuinely shifts how you read your stress signals.",
  },
  {
    title: "This could be why you're depressed or anxious",
    speaker: "Johann Hari · TED",
    href: "https://www.youtube.com/watch?v=-eBUcBfkVCo",
    youtubeId: "-eBUcBfkVCo",
    blurb: "Explores the social and environmental roots of depression — widely shared in India.",
  },
  {
    title: "The power of vulnerability",
    speaker: "Brené Brown · TED",
    href: "https://www.youtube.com/watch?v=iCvmsMzlF7o",
    youtubeId: "iCvmsMzlF7o",
    blurb: "On shame, connection, and why opening up is a strength, not a weakness.",
  },
  {
    title: "Sadhguru — What is mental health really?",
    speaker: "Sadhguru · Isha Foundation",
    href: "https://www.youtube.com/watch?v=AuRDNLPZsHw",
    youtubeId: "AuRDNLPZsHw",
    blurb: "If a yogic frame helps you — accessible, culturally resonant short talk.",
  },
  {
    title: "What is Mental Health? — NIMHANS public lectures",
    speaker: "NIMHANS faculty",
    href: "https://www.youtube.com/@NIMHANSChannel",
    blurb: "Series of free talks in Hindi, English and Kannada. No embed — visit channel.",
  },
  {
    title: "The Seen & The Unseen — mental health episodes",
    speaker: "Amit Varma (podcast)",
    href: "https://seenunseen.in/",
    blurb: "Long-form conversations with Indian psychiatrists, sociologists, writers.",
  },
];

// ---------- helpers ----------
function tagPill(tag?: string) {
  if (!tag) return null;
  const map: Record<string, string> = {
    free: "Free",
    "24x7": "24×7",
    govt: "Govt.",
  };
  return (
    <span className="ml-2 rounded-full border border-[var(--es-border)] bg-white/5 px-2 py-0.5 text-[10px] uppercase tracking-wider text-[var(--es-text-muted)]">
      {map[tag] ?? tag}
    </span>
  );
}

function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-rose-300 hover:underline"
    >
      {children} ↗
    </a>
  );
}

// ---------- panels ----------
function HelplinesPanel({ q }: { q: string }) {
  const filtered = useMemo(() => {
    const n = q.trim().toLowerCase();
    if (!n) return HELPLINES;
    return HELPLINES.filter((h) =>
      [h.name, h.languages, h.blurb, h.phone].some((x) => (x ?? "").toLowerCase().includes(n)),
    );
  }, [q]);
  return (
    <div className="space-y-4">
      <div className="es-card-strong rounded-2xl p-4 text-sm text-amber-100">
        <p className="font-semibold">If you or someone is in immediate danger</p>
        <p className="mt-1 text-amber-100/85">
          Dial <strong className="text-white">112</strong> (universal emergency) or go to the nearest
          emergency room. EchoSoul is not a crisis service.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {filtered.map((h) => (
          <article key={h.name} className="es-card rounded-2xl p-4">
            <div className="flex flex-wrap items-baseline">
              <h3 className="text-sm font-semibold text-[var(--es-text)]">{h.name}</h3>
              {tagPill(h.tag)}
            </div>
            {h.phone ? (
              <a
                href={`tel:${h.phone.replace(/[^+\d]/g, "")}`}
                className="mt-1 block text-lg font-semibold tracking-wide es-text-gradient"
              >
                {h.phone}
              </a>
            ) : null}
            <p className="mt-2 text-xs text-[var(--es-text-muted)]">
              <span className="font-medium text-[var(--es-text-soft)]">{h.hours}</span> · {h.languages}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[var(--es-text-soft)]">{h.blurb}</p>
            {h.href ? (
              <p className="mt-2 text-xs">
                <ExternalLink href={h.href}>Website</ExternalLink>
              </p>
            ) : null}
          </article>
        ))}
      </div>
      <p className="text-[11px] text-[var(--es-text-faint)]">
        Numbers can change. If a line doesn’t pick up, try 14416 (Tele-MANAS) or 112.
      </p>
    </div>
  );
}

function BooksPanel({ q }: { q: string }) {
  const filtered = useMemo(() => {
    const n = q.trim().toLowerCase();
    if (!n) return BOOKS;
    return BOOKS.filter((b) =>
      [b.title, b.author, b.topic, b.blurb].some((x) => (x ?? "").toLowerCase().includes(n)),
    );
  }, [q]);
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {filtered.map((b) => (
        <article key={b.title} className="es-card rounded-2xl p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--es-text-muted)]">
            {b.topic}
          </p>
          <h3 className="mt-1 text-base font-semibold text-[var(--es-text)]">{b.title}</h3>
          <p className="mt-0.5 text-xs text-[var(--es-text-soft)]">{b.author}</p>
          <p className="mt-2 text-sm leading-relaxed text-[var(--es-text-soft)]">{b.blurb}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {b.amazonIn ? (
              <a
                href={b.amazonIn}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-amber-500/25 bg-amber-500/10 px-3 py-1 text-[11px] font-medium text-amber-300 hover:bg-amber-500/20"
              >
                Buy on Amazon.in ↗
              </a>
            ) : null}
            {b.link && b.link !== b.amazonIn ? (
              <a
                href={b.link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-[var(--es-border)] bg-white/5 px-3 py-1 text-[11px] text-[var(--es-text-muted)] hover:text-[var(--es-text)]"
              >
                Publisher ↗
              </a>
            ) : null}
          </div>
        </article>
      ))}
    </div>
  );
}

function ArticlesPanel({ q }: { q: string }) {
  const filtered = useMemo(() => {
    const n = q.trim().toLowerCase();
    if (!n) return ARTICLES;
    return ARTICLES.filter((a) =>
      [a.title, a.source, a.blurb].some((x) => x.toLowerCase().includes(n)),
    );
  }, [q]);
  return (
    <ul className="space-y-3">
      {filtered.map((a) => (
        <li key={a.href} className="es-card rounded-2xl p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--es-text-muted)]">
            {a.source}
          </p>
          <h3 className="mt-1 text-sm font-semibold text-[var(--es-text)]">
            <ExternalLink href={a.href}>{a.title}</ExternalLink>
          </h3>
          <p className="mt-1 text-sm text-[var(--es-text-soft)]">{a.blurb}</p>
        </li>
      ))}
    </ul>
  );
}

function AppsPanel({ q }: { q: string }) {
  const filtered = useMemo(() => {
    const n = q.trim().toLowerCase();
    if (!n) return APPS;
    return APPS.filter((a) =>
      [a.name, a.blurb, a.origin, a.pricing].some((x) => x.toLowerCase().includes(n)),
    );
  }, [q]);
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {filtered.map((a) => (
        <article key={a.name} className="es-card rounded-2xl p-4">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-sm font-semibold text-[var(--es-text)]">{a.name}</h3>
            <span className="rounded-full border border-[var(--es-border)] bg-white/5 px-2 py-0.5 text-[10px] uppercase tracking-wider text-[var(--es-text-muted)]">
              {a.origin}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-[var(--es-text-muted)]">{a.pricing}</p>
          <p className="mt-2 text-sm text-[var(--es-text-soft)]">{a.blurb}</p>
          <p className="mt-2 text-xs">
            <ExternalLink href={a.href}>Open</ExternalLink>
          </p>
        </article>
      ))}
    </div>
  );
}

function OrgsPanel({ q }: { q: string }) {
  const filtered = useMemo(() => {
    const n = q.trim().toLowerCase();
    if (!n) return ORGS;
    return ORGS.filter((o) =>
      [o.name, o.what, o.where].some((x) => x.toLowerCase().includes(n)),
    );
  }, [q]);
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {filtered.map((o) => (
        <article key={o.name} className="es-card rounded-2xl p-4">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-sm font-semibold text-[var(--es-text)]">{o.name}</h3>
            <span className="rounded-full border border-[var(--es-border)] bg-white/5 px-2 py-0.5 text-[10px] uppercase tracking-wider text-[var(--es-text-muted)]">
              {o.where}
            </span>
          </div>
          <p className="mt-2 text-sm text-[var(--es-text-soft)]">{o.what}</p>
          <p className="mt-2 text-xs">
            <ExternalLink href={o.href}>Website</ExternalLink>
          </p>
        </article>
      ))}
    </div>
  );
}

function VideosPanel({ q }: { q: string }) {
  const filtered = useMemo(() => {
    const n = q.trim().toLowerCase();
    if (!n) return VIDEOS;
    return VIDEOS.filter((v) =>
      [v.title, v.speaker, v.blurb].some((x) => x.toLowerCase().includes(n)),
    );
  }, [q]);
  return (
    <div className="space-y-6">
      {filtered.map((v) => (
        <article key={v.href} className="es-card overflow-hidden rounded-2xl">
          {v.youtubeId ? (
            <div className="relative w-full" style={{ paddingBottom: "56.25%" }}>
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${v.youtubeId}?rel=0&modestbranding=1`}
                title={v.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                loading="lazy"
                className="absolute inset-0 h-full w-full"
              />
            </div>
          ) : null}
          <div className="p-4">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--es-text-muted)]">
              {v.speaker}
            </p>
            <h3 className="mt-1 text-sm font-semibold text-[var(--es-text)]">
              {v.youtubeId ? (
                <ExternalLink href={v.href}>{v.title} ↗</ExternalLink>
              ) : (
                <ExternalLink href={v.href}>{v.title}</ExternalLink>
              )}
            </h3>
            <p className="mt-1 text-sm text-[var(--es-text-soft)]">{v.blurb}</p>
          </div>
        </article>
      ))}
    </div>
  );
}

// ---------- Self-care Tools ----------
type BreathPhase = "inhale" | "hold-in" | "exhale" | "hold-out" | "idle";
const BREATH_LABEL: Record<BreathPhase, string> = {
  inhale: "Breathe in…",
  "hold-in": "Hold…",
  exhale: "Breathe out…",
  "hold-out": "Hold…",
  idle: "Press Start",
};

function ToolsPanel() {
  const [breathPhase, setBreathPhase] = useState<BreathPhase>("idle");
  const [breathCount, setBreathCount] = useState(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [groundStep, setGroundStep] = useState(0);
  const GROUND_STEPS = [
    { n: 5, sense: "things you can SEE", icon: "👁️" },
    { n: 4, sense: "things you can TOUCH", icon: "🤚" },
    { n: 3, sense: "things you can HEAR", icon: "👂" },
    { n: 2, sense: "things you can SMELL", icon: "👃" },
    { n: 1, sense: "thing you can TASTE", icon: "👅" },
  ];

  function startBreath() {
    if (breathPhase !== "idle") {
      if (timerRef.current) clearTimeout(timerRef.current);
      setBreathPhase("idle");
      setBreathCount(0);
      return;
    }
    let count = 0;
    function cycle(phase: BreathPhase, dur: number, next: () => void) {
      setBreathPhase(phase);
      timerRef.current = setTimeout(next, dur * 1000);
    }
    function run() {
      cycle("inhale", 4, () =>
        cycle("hold-in", 7, () =>
          cycle("exhale", 8, () => {
            count += 1;
            setBreathCount(count);
            if (count < 4) run();
            else setBreathPhase("idle");
          }),
        ),
      );
    }
    run();
  }

  const phaseProgress: Record<BreathPhase, number> = {
    idle: 0, inhale: 100, "hold-in": 100, exhale: 0, "hold-out": 0,
  };
  const phaseDur: Record<BreathPhase, number> = {
    idle: 0, inhale: 4, "hold-in": 7, exhale: 8, "hold-out": 4,
  };

  return (
    <div className="space-y-6">
      {/* 4-7-8 Breathing */}
      <section className="es-card rounded-2xl p-5">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--es-text-muted)]">Breathing · 4-7-8 Technique</p>
        <h3 className="mt-1 text-base font-semibold text-[var(--es-text)]">Calm your nervous system in 4 cycles</h3>
        <p className="mt-1 text-sm text-[var(--es-text-soft)]">
          Inhale 4 s → hold 7 s → exhale 8 s. Activates the parasympathetic system (rest-and-digest).
          Recommended by AIIMS for pre-exam anxiety.
        </p>
        <div className="mt-5 flex flex-col items-center gap-4">
          <div className="relative flex h-36 w-36 items-center justify-center">
            <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full -rotate-90">
              <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="8" />
              <circle
                cx="60" cy="60" r="52" fill="none"
                stroke="url(#breathGrad)" strokeWidth="8" strokeLinecap="round"
                strokeDasharray={`${2 * Math.PI * 52}`}
                strokeDashoffset={`${2 * Math.PI * 52 * (1 - phaseProgress[breathPhase] / 100)}`}
                style={{ transition: breathPhase !== "idle" ? `stroke-dashoffset ${phaseDur[breathPhase]}s linear` : "none" }}
              />
              <defs>
                <linearGradient id="breathGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#f43f5e" />
                  <stop offset="100%" stopColor="#8b5cf6" />
                </linearGradient>
              </defs>
            </svg>
            <div className="text-center">
              <p className="text-sm font-semibold text-[var(--es-text)]">{BREATH_LABEL[breathPhase]}</p>
              {breathCount > 0 && <p className="text-xs text-[var(--es-text-muted)]">{breathCount}/4</p>}
            </div>
          </div>
          <button
            type="button"
            onClick={startBreath}
            className={`rounded-full px-6 py-2.5 text-sm font-semibold transition ${breathPhase === "idle" ? "bg-gradient-to-r from-rose-500 to-violet-600 text-white shadow-lg hover:opacity-90" : "border border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"}`}
          >
            {breathPhase === "idle" ? (breathCount >= 4 ? "Restart" : "Start breathing") : "Stop"}
          </button>
        </div>
      </section>

      {/* 5-4-3-2-1 Grounding */}
      <section className="es-card rounded-2xl p-5">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--es-text-muted)]">Grounding · 5-4-3-2-1 Technique</p>
        <h3 className="mt-1 text-base font-semibold text-[var(--es-text)]">Anchor yourself in the present moment</h3>
        <p className="mt-1 text-sm text-[var(--es-text-soft)]">
          Interrupts anxiety spirals by engaging all five senses. Tap through each step.
        </p>
        <div className="mt-4 space-y-2">
          {GROUND_STEPS.map((s, i) => (
            <button
              key={s.sense}
              type="button"
              onClick={() => setGroundStep(i === groundStep ? -1 : i)}
              className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition ${
                groundStep === i
                  ? "border-violet-500/40 bg-violet-500/10 text-[var(--es-text)]"
                  : "border-[var(--es-border)] bg-white/[0.03] text-[var(--es-text-soft)] hover:bg-white/5"
              }`}
            >
              <span className="text-xl">{s.icon}</span>
              <span>
                <span className="font-semibold text-[var(--es-text)]">{s.n} </span>
                {s.sense}
              </span>
            </button>
          ))}
        </div>
        {groundStep >= 0 && (
          <div className="mt-3 rounded-xl border border-violet-500/25 bg-violet-500/10 px-4 py-3 text-sm text-violet-200">
            Look around and name <strong>{GROUND_STEPS[groundStep].n}</strong> {GROUND_STEPS[groundStep].sense.toLowerCase()}.
            Take your time — there is no rush.
          </div>
        )}
      </section>

      {/* Progressive Muscle Relaxation */}
      <section className="es-card rounded-2xl p-5">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--es-text-muted)]">Body scan · Quick PMR</p>
        <h3 className="mt-1 text-base font-semibold text-[var(--es-text)]">Progressive Muscle Relaxation — 5 minutes</h3>
        <p className="mt-1 text-sm text-[var(--es-text-soft)]">
          Tense each muscle group for 5 seconds, then release for 30 seconds. Start from feet, work upward.
          Proven to reduce cortisol and improve sleep quality.
        </p>
        <ul className="mt-4 space-y-2 text-sm text-[var(--es-text-soft)]">
          {["Feet & toes", "Calves & shins", "Thighs", "Stomach & lower back", "Hands & forearms", "Shoulders (shrug up to ears)", "Face (scrunch then release)"].map((m) => (
            <li key={m} className="flex items-center gap-2">
              <span className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--es-accent)]" />
              {m}
            </li>
          ))}
        </ul>
      </section>

      {/* Thought record */}
      <section className="es-card rounded-2xl p-5">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--es-text-muted)]">CBT · Thought record</p>
        <h3 className="mt-1 text-base font-semibold text-[var(--es-text)]">Challenge negative thoughts in writing</h3>
        <p className="mt-2 text-sm text-[var(--es-text-soft)]">
          When a difficult thought appears, write it down and ask yourself:
        </p>
        <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-[var(--es-text-soft)]">
          <li>What is the thought? (Write it exactly)</li>
          <li>What emotion does it trigger, and how strong (0–10)?</li>
          <li>What evidence supports this thought?</li>
          <li>What evidence goes <em>against</em> it?</li>
          <li>What would you tell a friend who had this thought?</li>
          <li>Write a more balanced thought. Re-rate the emotion.</li>
        </ol>
        <p className="mt-3 text-xs text-[var(--es-text-muted)]">
          Tip: use the Journal tab in EchoSoul to record thoughts and moods over time.
        </p>
      </section>
    </div>
  );
}

// ---------- shell ----------
function ResourcesHubInner() {
  const searchParams = useSearchParams();
  const initial = (searchParams.get("tab") as TabKey) || "helplines";
  const [tab, setTab] = useState<TabKey>(
    TAB_LIST.some((t) => t.key === initial) ? initial : "helplines",
  );
  const [q, setQ] = useState("");

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-12">
      <header>
        <Link href="/dashboard" className="text-xs text-[var(--es-text-muted)] hover:text-[var(--es-accent)]">
          ← Home
        </Link>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.25em] text-[var(--es-text-muted)]">
              RESOURCES · INDIA
            </p>
            <h1 className="es-text-gradient mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
              Help that travels with you
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--es-text-soft)]">
              Curated helplines, books, articles, apps, organisations and talks — focused on
              India. Educational only; nothing here is medical advice or therapy.
            </p>
          </div>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search…"
            className="w-44 rounded-full border border-[var(--es-border)] bg-[var(--es-bg-2)] px-4 py-2 text-sm text-[var(--es-text)] outline-none focus:border-[var(--es-border-accent)] sm:w-56"
          />
        </div>
      </header>

      <nav className="flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {TAB_LIST.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition ${
              tab === t.key
                ? "es-btn-brand text-white"
                : "border border-[var(--es-border)] bg-white/5 text-[var(--es-text-soft)] hover:border-[var(--es-border-accent)]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <div className="es-fade-up">
        {tab === "helplines" ? <HelplinesPanel q={q} /> : null}
        {tab === "books" ? <BooksPanel q={q} /> : null}
        {tab === "articles" ? <ArticlesPanel q={q} /> : null}
        {tab === "apps" ? <AppsPanel q={q} /> : null}
        {tab === "orgs" ? <OrgsPanel q={q} /> : null}
        {tab === "videos" ? <VideosPanel q={q} /> : null}
        {tab === "tools" ? <ToolsPanel /> : null}
      </div>

      <p className="text-center text-[11px] text-[var(--es-text-faint)]">
        Spot a missing or out-of-date resource? Tap the feedback control in the corner of the app.
      </p>
    </div>
  );
}

export function ResourcesHub() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl space-y-4 py-8">
          <div className="h-8 w-48 animate-pulse rounded-lg bg-white/10" />
          <div className="h-40 animate-pulse rounded-2xl bg-white/5" />
        </div>
      }
    >
      <ResourcesHubInner />
    </Suspense>
  );
}
