/**
 * Normalizes GET /v1/dashboard/connection-map JSON so the UI always gets usable nodes/edges.
 * Handles nested wrappers and occasional snake_case from proxies or older payloads.
 */
import type {
  DashboardConnectionMap,
  DashboardDetectiveEdge,
  DashboardDetectiveNode,
} from "@/types/api";

function str(v: unknown): string | undefined {
  if (typeof v === "string") return v;
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  return undefined;
}

function num(v: unknown, fallback: number): number {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string") {
    const n = Number.parseFloat(v);
    if (Number.isFinite(n)) return n;
  }
  return fallback;
}

function normalizeKind(v: unknown): DashboardDetectiveNode["kind"] | null {
  const s = str(v);
  if (s === "MEMORY" || s === "JOURNAL" || s === "CHAT") return s;
  return null;
}

/** Normalize `Memory:uuid` vs `memory:uuid` so one pin survives dedupe. */
function canonicalDetectiveKey(
  key: string,
  kind: DashboardDetectiveNode["kind"],
): string {
  const m = key.match(/^(memory|journal|chat):(.+)$/i);
  if (!m) return key;
  const prefix = m[1].toLowerCase();
  const id = m[2];
  if (
    (kind === "MEMORY" && prefix === "memory") ||
    (kind === "JOURNAL" && prefix === "journal") ||
    (kind === "CHAT" && prefix === "chat")
  ) {
    return `${prefix}:${id}`;
  }
  return key;
}

function normalizeNode(n: unknown): DashboardDetectiveNode | null {
  if (!n || typeof n !== "object") return null;
  const r = n as Record<string, unknown>;
  const kind = normalizeKind(r.kind ?? r.Kind);
  const rawKey = str(r.key ?? r.Key);
  if (!rawKey || !kind) return null;
  const key = canonicalDetectiveKey(rawKey, kind);
  const label = str(r.label ?? r.Label)?.trim() || "Pin";
  const sub =
    r.sublabel === null || r.Sublabel === null
      ? null
      : str(r.sublabel ?? r.Sublabel) ?? null;
  const at = str(r.at ?? r.At) ?? new Date(0).toISOString();
  const hrefRaw = str(r.href ?? r.Href) ?? "#";
  const href =
    hrefRaw !== "#" ? hrefRaw.split("?")[0]?.replace(/\/+$/, "") ?? hrefRaw : hrefRaw;
  const out: DashboardDetectiveNode = {
    key,
    kind,
    label,
    sublabel: sub,
    at,
    href,
    mapX: num(r.mapX ?? r.map_x, 50),
    mapY: num(r.mapY ?? r.map_y, 50),
  };
  if (r.hasMedia === true || r.has_media === true) out.hasMedia = true;
  const mt = str(r.memoryType ?? r.memory_type);
  if (mt != null) out.memoryType = mt;
  return out;
}

function normalizeEdge(e: unknown): DashboardDetectiveEdge | null {
  if (!e || typeof e !== "object") return null;
  const r = e as Record<string, unknown>;
  const fromKey = str(r.fromKey ?? r.from_key);
  const toKey = str(r.toKey ?? r.to_key);
  const thread = str(r.thread ?? r.Thread);
  if (!fromKey || !toKey) return null;
  if (thread !== "proximity" && thread !== "same_day") return null;
  return { fromKey, toKey, thread };
}

/** One pin per logical key — API or adapters may repeat the same memory/journal/chat. */
function dedupeNodesByKey(nodes: DashboardDetectiveNode[]): DashboardDetectiveNode[] {
  const seen = new Set<string>();
  const out: DashboardDetectiveNode[] = [];
  for (const n of nodes) {
    if (seen.has(n.key)) continue;
    seen.add(n.key);
    out.push(n);
  }
  return out;
}

function dedupeEdges(edges: DashboardDetectiveEdge[]): DashboardDetectiveEdge[] {
  const seen = new Set<string>();
  const out: DashboardDetectiveEdge[] = [];
  for (const e of edges) {
    const sig = `${e.fromKey}|${e.toKey}|${e.thread}`;
    if (seen.has(sig)) continue;
    seen.add(sig);
    out.push(e);
  }
  return out;
}

/**
 * One pin per `/memories/id`, `/journal/id`, `/chat/id` when the payload carried multiple keys
 * for the same entity (common with proxies or legacy shapes).
 */
function dedupeNodesByEntityHref(nodes: DashboardDetectiveNode[]): {
  nodes: DashboardDetectiveNode[];
  keyRemap: Map<string, string>;
} {
  const normalizeEntityHref = (h: string): string | null => {
    if (!h || h === "#") return null;
    const t = h.split("?")[0]?.replace(/\/+$/, "") ?? "";
    if (!/^\/(memories|journal|chat)\/[^/]+$/.test(t)) return null;
    return t;
  };

  const winnerByHref = new Map<string, DashboardDetectiveNode>();
  for (const n of nodes) {
    const nh = normalizeEntityHref(n.href);
    if (!nh) continue;
    const prev = winnerByHref.get(nh);
    const tNew = Date.parse(n.at);
    const tPrev = prev ? Date.parse(prev.at) : Number.NEGATIVE_INFINITY;
    const scoreNew = Number.isFinite(tNew) ? tNew : 0;
    const scorePrev = Number.isFinite(tPrev) ? tPrev : 0;
    if (!prev || scoreNew >= scorePrev) {
      winnerByHref.set(nh, n);
    }
  }

  const keyRemap = new Map<string, string>();
  for (const n of nodes) {
    const nh = normalizeEntityHref(n.href);
    if (!nh) continue;
    const win = winnerByHref.get(nh);
    if (win && win.key !== n.key) {
      keyRemap.set(n.key, win.key);
    }
  }

  const keptKeys = new Set<string>();
  const out: DashboardDetectiveNode[] = [];
  for (const n of nodes) {
    const nh = normalizeEntityHref(n.href);
    if (!nh) {
      if (!keptKeys.has(n.key)) {
        keptKeys.add(n.key);
        out.push(n);
      }
      continue;
    }
    const win = winnerByHref.get(nh);
    if (!win || n.key !== win.key) continue;
    if (!keptKeys.has(n.key)) {
      keptKeys.add(n.key);
      out.push(n);
    }
  }
  return { nodes: out, keyRemap };
}

function remapEdges(
  edges: DashboardDetectiveEdge[],
  keyRemap: Map<string, string>,
): DashboardDetectiveEdge[] {
  const r = (k: string) => keyRemap.get(k) ?? k;
  const seen = new Set<string>();
  const out: DashboardDetectiveEdge[] = [];
  for (const e of edges) {
    const fromKey = r(e.fromKey);
    const toKey = r(e.toKey);
    if (fromKey === toKey) continue;
    const sig = `${fromKey}|${toKey}|${e.thread}`;
    if (seen.has(sig)) continue;
    seen.add(sig);
    out.push({ fromKey, toKey, thread: e.thread });
  }
  return out;
}

/**
 * Alternate API contract: `{ tags: [...], memories: [...] }` with `linkedTagIds` on memories.
 * Maps into detective nodes + same_day edges between each memory and its tags.
 */
function fromTagMemoryGraphPayload(o: Record<string, unknown>): DashboardConnectionMap | null {
  const memoriesRaw = o.memories ?? o.Memories;
  if (!Array.isArray(memoriesRaw) || memoriesRaw.length === 0) return null;

  type Mem = { id: string; title?: string; linkedTagIds: string[] };
  const memoryById = new Map<string, Mem>();
  for (const item of memoriesRaw) {
    if (!item || typeof item !== "object") continue;
    const r = item as Record<string, unknown>;
    const id = str(r.id ?? r.Id);
    if (!id) continue;
    const linkedRaw = r.linkedTagIds ?? r.linked_tag_ids ?? r.LinkedTagIds;
    const linkedTagIds = Array.isArray(linkedRaw)
      ? linkedRaw.map((x) => str(x)).filter((x): x is string => !!x)
      : [];
    const title = str(r.title ?? r.Title) ?? undefined;
    const prev = memoryById.get(id);
    if (!prev) {
      memoryById.set(id, { id, title, linkedTagIds });
    } else {
      const mergedTags = new Set([...prev.linkedTagIds, ...linkedTagIds]);
      memoryById.set(id, {
        id,
        title: title ?? prev.title,
        linkedTagIds: [...mergedTags],
      });
    }
  }
  const memories = [...memoryById.values()];
  if (memories.length === 0) return null;

  type Tag = { id: string; label: string; count?: number };
  const tagById = new Map<string, Tag>();
  const tagsRaw = o.tags ?? o.Tags;
  if (Array.isArray(tagsRaw)) {
    for (const item of tagsRaw) {
      if (!item || typeof item !== "object") continue;
      const r = item as Record<string, unknown>;
      const id = str(r.id ?? r.Id);
      const label = str(r.label ?? r.Label);
      if (!id || !label) continue;
      let count: number | undefined;
      if (typeof r.count === "number") count = r.count;
      else if (typeof r.Count === "number") count = r.Count;
      tagById.set(id, { id, label, count });
    }
  }

  const nodes: DashboardDetectiveNode[] = [];
  const edges: DashboardDetectiveEdge[] = [];
  const edgeSeen = new Set<string>();
  const pushE = (fromKey: string, toKey: string, thread: DashboardDetectiveEdge["thread"]) => {
    if (fromKey === toKey) return;
    const sig = `${fromKey}|${toKey}|${thread}`;
    if (edgeSeen.has(sig)) return;
    edgeSeen.add(sig);
    edges.push({ fromKey, toKey, thread });
  };

  /** Deterministic pseudo-times so pins lay out (board has no real dates in this payload). */
  const slot = (i: number, total: number): string => {
    const base = Date.UTC(2024, 5, 1, 12, 0, 0, 0);
    const step = 45 * 60 * 1000;
    return new Date(base + Math.min(total - 1, Math.max(0, i)) * step).toISOString();
  };

  let i = 0;
  const nSlots = memories.length + tagById.size;
  for (const tg of tagById.values()) {
    const key = `conn-tag:${tg.id}`;
    nodes.push({
      key,
      kind: "MEMORY",
      label: `#${tg.label}`.slice(0, 80),
      sublabel: tg.count != null ? `Tag · ×${tg.count}` : "Tag",
      at: slot(i, nSlots),
      href: "/memories",
      mapX: 50,
      mapY: 50,
    });
    i += 1;
  }

  for (const m of memories) {
    const key = `memory:${m.id}`;
    const title = (m.title?.trim() || "Memory").slice(0, 80);
    nodes.push({
      key,
      kind: "MEMORY",
      label: title,
      sublabel: m.linkedTagIds.length ? `${m.linkedTagIds.length} tag link(s)` : null,
      at: slot(i, nSlots),
      href: `/memories/${m.id}`,
      mapX: 50,
      mapY: 50,
    });
    i += 1;
    for (const tid of m.linkedTagIds) {
      if (!tagById.has(tid)) continue;
      pushE(key, `conn-tag:${tid}`, "same_day");
    }
  }

  return { nodes, edges };
}

export function normalizeDashboardConnectionMap(raw: unknown): DashboardConnectionMap {
  if (raw == null || typeof raw !== "object") {
    return { nodes: [], edges: [] };
  }
  const o = raw as Record<string, unknown>;
  let nodesRaw: unknown = o.nodes;
  let edgesRaw: unknown = o.edges;

  if (
    (!Array.isArray(nodesRaw) || !Array.isArray(edgesRaw)) &&
    o.data != null &&
    typeof o.data === "object"
  ) {
    const d = o.data as Record<string, unknown>;
    if (Array.isArray(d.nodes)) nodesRaw = d.nodes;
    if (Array.isArray(d.edges)) edgesRaw = d.edges;
  }

  let nodes = Array.isArray(nodesRaw)
    ? nodesRaw.map(normalizeNode).filter((x): x is DashboardDetectiveNode => x != null)
    : [];
  let edges = Array.isArray(edgesRaw)
    ? edgesRaw.map(normalizeEdge).filter((x): x is DashboardDetectiveEdge => x != null)
    : [];

  if (nodes.length === 0) {
    const legacy = fromTagMemoryGraphPayload(o);
    if (legacy && legacy.nodes.length > 0) {
      nodes = legacy.nodes;
      edges = legacy.edges;
    }
  }

  nodes = dedupeNodesByKey(nodes);
  edges = dedupeEdges(edges);

  const { nodes: nodesHref, keyRemap } = dedupeNodesByEntityHref(nodes);
  nodes = nodesHref;
  edges = dedupeEdges(remapEdges(edges, keyRemap));

  return { nodes, edges };
}
