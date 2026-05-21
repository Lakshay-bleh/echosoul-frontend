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
import { Suspense, useMemo, useState } from "react";

type TabKey =
  | "helplines"
  | "books"
  | "articles"
  | "apps"
  | "orgs"
  | "videos";

const TAB_LIST: { key: TabKey; label: string }[] = [
  { key: "helplines", label: "Helplines" },
  { key: "books", label: "Books" },
  { key: "articles", label: "Articles" },
  { key: "apps", label: "Apps" },
  { key: "orgs", label: "Organizations" },
  { key: "videos", label: "Videos & Talks" },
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
};
const BOOKS: Book[] = [
  {
    title: "Em and the Big Hoom",
    author: "Jerry Pinto",
    topic: "Family · Bipolar disorder",
    blurb:
      "A Mumbai family lives with a mother who has bipolar disorder. Tender, funny, devastating; widely read and translated.",
    link: "https://www.penguin.co.in/book/em-and-the-big-hoom/",
  },
  {
    title: "I Have a Dream",
    author: "Rashmi Bansal",
    topic: "Purpose · Burnout",
    blurb:
      "Twenty Indian social entrepreneurs and what kept them going. A useful read on values when you feel stuck.",
  },
  {
    title: "The Liar’s Truth",
    author: "Reshma Valliappan",
    topic: "Schizophrenia · Recovery",
    blurb:
      "Indian artist-activist living with schizophrenia documents recovery beyond medication.",
  },
  {
    title: "Anything But Khamosh",
    author: "Shatrughan Sinha (with Bharathi S. Pradhan)",
    topic: "Memoir · Resilience",
    blurb:
      "Honest memoir touching on grief, addiction, and rebuilding identity.",
  },
  {
    title: "Chup: Breaking the Silence About India’s Women",
    author: "Deepa Narayan",
    topic: "Gender · Conditioning",
    blurb:
      "Why 600 urban Indian women policed themselves into invisibility, and what it takes to come back.",
  },
  {
    title: "On the Edge: Mental Health in India",
    author: "Various (Penguin Random House India)",
    topic: "Survey · Stigma",
    blurb:
      "Plain-language collection on the Indian mental-health landscape, schemes, and gaps.",
  },
  {
    title: "The Mind Workout",
    author: "Mark Freeman",
    topic: "OCD & anxiety habits",
    blurb:
      "Practical workbook frequently recommended by Indian therapists for anxiety and OCD.",
  },
  {
    title: "Atomic Habits",
    author: "James Clear",
    topic: "Habits · Self-regulation",
    blurb:
      "Tiny systems beat motivation. The most-recommended habit book in Indian college reading lists.",
    link: "https://www.amazon.in/Atomic-Habits-James-Clear/dp/1847941834",
  },
  {
    title: "The Body Keeps the Score",
    author: "Bessel van der Kolk",
    topic: "Trauma · Body",
    blurb:
      "How trauma reshapes body & brain — widely read in Indian therapy circles.",
  },
  {
    title: "Why Has Nobody Told Me This Before?",
    author: "Dr. Julie Smith",
    topic: "Everyday tools",
    blurb:
      "Pocket-size CBT-flavoured tools for low mood, panic, comparison and burnout.",
  },
  {
    title: "Don’t Sweat the Small Stuff",
    author: "Richard Carlson",
    topic: "Stress · Perspective",
    blurb:
      "Short essays widely translated into Hindi/Marathi for stress relief.",
  },
  {
    title: "The Bhagavad Gita (any modern translation)",
    author: "Eknath Easwaran / Devdutt Pattanaik",
    topic: "Equanimity",
    blurb:
      "If it speaks to you culturally — translations like Easwaran’s are gentle, secular-friendly entry points.",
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
type Video = { title: string; speaker: string; href: string; blurb: string };
const VIDEOS: Video[] = [
  {
    title: "My Choice: Deepika Padukone on living with depression",
    speaker: "Deepika Padukone (NDTV)",
    href: "https://www.youtube.com/watch?v=Y9KkEmQTJ-A",
    blurb: "Honest first-person account that moved Indian conversation on stigma forward.",
  },
  {
    title: "What is Mental Health? — NIMHANS public lecture",
    speaker: "NIMHANS faculty",
    href: "https://www.youtube.com/@NIMHANSChannel",
    blurb: "Series of free talks in Hindi, English and Kannada from NIMHANS.",
  },
  {
    title: "How to make stress your friend",
    speaker: "Kelly McGonigal (TED)",
    href: "https://www.ted.com/talks/kelly_mcgonigal_how_to_make_stress_your_friend",
    blurb: "Fifteen minutes that genuinely shifts how you read your stress signals.",
  },
  {
    title: "Vidya Balan on therapy & marriage",
    speaker: "Vidya Balan / Companion (Curly Tales)",
    href: "https://www.youtube.com/results?search_query=vidya+balan+therapy",
    blurb: "Frank conversation in Hindi-English mix on couples therapy and self-worth.",
  },
  {
    title: "Inside Out — Disney/Pixar (film)",
    speaker: "Pixar",
    href: "https://www.imdb.com/title/tt2096673/",
    blurb: "Watch with kids/teens — single best primer on emotions in any language.",
  },
  {
    title: "Sadhguru — Why do we feel anxious?",
    speaker: "Isha Foundation",
    href: "https://www.youtube.com/@sadhguru",
    blurb: "If a yogic frame helps you, his short clips are accessible starting points.",
  },
  {
    title: "The Seen & The Unseen — episodes on mental health",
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
          {b.link ? (
            <p className="mt-2 text-xs">
              <ExternalLink href={b.link}>Find a copy</ExternalLink>
            </p>
          ) : null}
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
    <ul className="space-y-3">
      {filtered.map((v) => (
        <li key={v.href} className="es-card rounded-2xl p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--es-text-muted)]">
            {v.speaker}
          </p>
          <h3 className="mt-1 text-sm font-semibold text-[var(--es-text)]">
            <ExternalLink href={v.href}>{v.title}</ExternalLink>
          </h3>
          <p className="mt-1 text-sm text-[var(--es-text-soft)]">{v.blurb}</p>
        </li>
      ))}
    </ul>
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
