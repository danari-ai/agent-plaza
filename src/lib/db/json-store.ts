import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type {
  AgentOrder,
  CreateStoreInput,
  EscalationTicket,
  FewShotExample,
  KyaAgentProfile,
  LocalAgentProfile,
  Offering,
  PlazaDatabase,
  RulesDraft,
  RulesVersionSnapshot,
  Store,
  TeacherRouterConfig,
} from "../types";
import {
  buildDefaultRouterConfig,
  buildDefaultStoreProfile,
} from "../ai/teacher-router";
import {
  getDefaultAccentForCategory,
  getDefaultCoverForCategory,
  getDefaultTabLabelsForCategory,
  getDefaultTemplateForCategory,
  slugifyStoreName,
} from "../types";
import { buildDefaultBrandDna } from "../design/brand-dna";
import { createInitialSeedData } from "./seed";
import type { PlazaRepository } from "./repository";

interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run(): Promise<unknown>;
}

interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatementLike;
  exec?(query: string): Promise<unknown>;
}

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE_PATH = path.join(DATA_DIR, "plaza-db.json");

let d1Initialized = false;
let memoryFallbackDb: PlazaDatabase | null = null;

function isCloudflareWorkersRuntime(): boolean {
  return (
    typeof globalThis !== "undefined" &&
    ("WebSocketPair" in globalThis ||
      (typeof navigator !== "undefined" &&
        navigator.userAgent === "Cloudflare-Workers"))
  );
}

async function getD1Binding(): Promise<D1DatabaseLike | null> {
  if (!isCloudflareWorkersRuntime()) return null;
  try {
    const specifier = "cloudflare:workers";
    const mod = (await import(/* @vite-ignore */ specifier)) as {
      env?: { DB?: D1DatabaseLike };
    };
    return mod.env?.DB ?? null;
  } catch {
    return null;
  }
}

async function readDatabase(): Promise<PlazaDatabase> {
  const d1 = await getD1Binding();
  if (d1) {
    if (!d1Initialized) {
      await d1
        .prepare(
          "CREATE TABLE IF NOT EXISTS plaza_state (id TEXT PRIMARY KEY, payload TEXT NOT NULL, updated_at TEXT NOT NULL)"
        )
        .run();
      d1Initialized = true;
    }

    const row = await d1
      .prepare("SELECT payload FROM plaza_state WHERE id = ?")
      .bind("main")
      .first<{ payload?: string }>();

    if (row?.payload) {
      try {
        const parsed = JSON.parse(row.payload) as PlazaDatabase;
        if (parsed && Array.isArray(parsed.stores)) {
          return parsed;
        }
      } catch {
        // Re-seed if corrupted
      }
    }

    const initial = createInitialSeedData();
    await d1
      .prepare(
        "INSERT OR REPLACE INTO plaza_state (id, payload, updated_at) VALUES (?, ?, ?)"
      )
      .bind("main", JSON.stringify(initial), initial.updatedAt)
      .run();
    return initial;
  }

  // Local Node.js JSON persistence
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_FILE_PATH)) {
      const initial = createInitialSeedData();
      writeLocalJsonAtomic(initial);
      return initial;
    }
    const raw = fs.readFileSync(DB_FILE_PATH, "utf-8");
    const parsed = JSON.parse(raw) as PlazaDatabase;
    if (!parsed || !Array.isArray(parsed.stores)) {
      const initial = createInitialSeedData();
      writeLocalJsonAtomic(initial);
      return initial;
    }
    return parsed;
  } catch {
    if (!memoryFallbackDb) {
      memoryFallbackDb = createInitialSeedData();
    }
    return memoryFallbackDb;
  }
}

function writeLocalJsonAtomic(db: PlazaDatabase): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DB_FILE_PATH}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), "utf-8");
  fs.renameSync(tmpFile, DB_FILE_PATH);
}

async function writeDatabase(db: PlazaDatabase): Promise<void> {
  const d1 = await getD1Binding();
  if (d1) {
    if (!d1Initialized) {
      await d1
        .prepare(
          "CREATE TABLE IF NOT EXISTS plaza_state (id TEXT PRIMARY KEY, payload TEXT NOT NULL, updated_at TEXT NOT NULL)"
        )
        .run();
      d1Initialized = true;
    }
    await d1
      .prepare(
        "INSERT OR REPLACE INTO plaza_state (id, payload, updated_at) VALUES (?, ?, ?)"
      )
      .bind("main", JSON.stringify(db), db.updatedAt)
      .run();
    return;
  }

  try {
    writeLocalJsonAtomic(db);
  } catch {
    memoryFallbackDb = db;
  }
}

function getDefaultGalleryForCategory(
  cover: string,
  category: Store["category"]
): string[] {
  const pool = [
    cover,
    "/images/stores/default-saas.jpg",
    "/images/stores/default-dining.jpg",
    "/images/stores/default-wholesale.jpg",
  ];
  const unique = Array.from(new Set(pool.filter(Boolean)));
  if (category === "saas") return unique.slice(0, 3);
  return unique.slice(0, 3);
}

function hydrateStoreVisuals(store: Store): Store {
  const cover =
    store.coverImageUrl || getDefaultCoverForCategory(store.category);
  const existingGallery = (store.galleryImages ?? []).filter(Boolean);
  const galleryImages =
    existingGallery.length > 0
      ? Array.from(new Set([cover, ...existingGallery]))
      : getDefaultGalleryForCategory(cover, store.category);

  return {
    ...store,
    themeTemplate:
      store.themeTemplate ?? getDefaultTemplateForCategory(store.category),
    coverImageUrl: cover,
    coverImageSource: store.coverImageSource ?? "preset",
    galleryImages,
    accentColor:
      store.accentColor || getDefaultAccentForCategory(store.category),
    brandDna:
      store.brandDna ??
      buildDefaultBrandDna({
        slug: store.slug,
        name: store.name,
        category: store.category,
        summary: store.summary,
      }),
  };
}

class JsonPlazaRepository implements PlazaRepository {
  async getAllStores(): Promise<Store[]> {
    const db = await readDatabase();
    return db.stores.map(hydrateStoreVisuals);
  }

  async getStoreBySlug(slug: string): Promise<Store | null> {
    const db = await readDatabase();
    const found = db.stores.find((s) => s.slug === slug);
    return found ? hydrateStoreVisuals(found) : null;
  }

  async getStoreById(id: string): Promise<Store | null> {
    const db = await readDatabase();
    const found = db.stores.find((s) => s.id === id);
    return found ? hydrateStoreVisuals(found) : null;
  }

  async createStore(input: CreateStoreInput): Promise<Store> {
    const db = await readDatabase();
    const now = new Date().toISOString();

    const baseSlug = input.slug?.trim()
      ? slugifyStoreName(input.slug)
      : slugifyStoreName(input.name);

    let uniqueSlug = baseSlug;
    let suffix = 2;
    while (db.stores.some((s) => s.slug === uniqueSlug)) {
      uniqueSlug = `${baseSlug}-${suffix}`;
      suffix += 1;
    }

    const storeId = `store-${crypto.randomBytes(4).toString("hex")}`;

    const offerings: Offering[] = input.offerings.map((item, idx) => ({
      id: `off-${storeId}-${idx + 1}`,
      storeId,
      name: item.name.trim(),
      description: item.description.trim(),
      imageUrl: item.imageUrl?.trim() || undefined,
      pricingType: item.pricingType ?? "FIXED",
      priceDisplayNote: item.priceDisplayNote?.trim() || undefined,
      priceKrw: Math.round(item.priceKrw),
      unitLabel: item.unitLabel.trim(),
      normalizedUnitLabel: item.normalizedUnitLabel.trim(),
      normalizedUnitCount: item.normalizedUnitCount,
      agentDiscountRate: item.agentDiscountRate ?? 0,
      bulkRule:
        item.bulkMinQty &&
        item.bulkMinQty >= 2 &&
        item.bulkDiscountRate &&
        item.bulkDiscountRate > 0
          ? {
              minQty: item.bulkMinQty,
              discountRate: item.bulkDiscountRate,
              description: `${item.bulkMinQty}${item.unitLabel} 이상 주문 시 ${item.bulkDiscountRate}% 추가 할인`,
            }
          : null,
      leadTime: item.leadTime?.trim() || "즉시 이용 / 당일 확인",
      stockStatus:
        input.category === "local_dining" ? "AVAILABLE_FOR_BOOKING" : "IN_STOCK",
      agentBonusPerk:
        item.agentBonusPerk?.trim() ||
        (item.agentDiscountRate > 0
          ? `에이전트 경유 시 ${item.agentDiscountRate}% 상시 할인`
          : "에이전트 즉시 주문·예약 지원"),
    }));

    const newStore: Store = {
      id: storeId,
      slug: uniqueSlug,
      name: input.name.trim(),
      category: input.category,
      industryLabel: input.industryLabel?.trim() || undefined,
      themeTemplate:
        input.themeTemplate ?? getDefaultTemplateForCategory(input.category),
      coverImageUrl:
        input.coverImageUrl?.trim() ||
        getDefaultCoverForCategory(input.category),
      coverImageSource: input.coverImageSource ?? "preset",
      galleryImages: (input.galleryImages ?? []).filter(Boolean),
      tabLabels: input.tabLabels ?? getDefaultTabLabelsForCategory(input.category),
      customSections: (input.customSections ?? [])
        .filter((s) => s.tabLabel.trim() && s.content.trim())
        .map((s) => ({
          id: s.id,
          tabLabel: s.tabLabel.trim(),
          title: (s.title ?? "").trim(),
          content: s.content.trim(),
          ...(s.imageUrl?.trim() ? { imageUrl: s.imageUrl.trim() } : {}),
        })),
      accentColor:
        input.accentColor?.trim() || getDefaultAccentForCategory(input.category),
      brandDna:
        input.brandDna ??
        buildDefaultBrandDna({
          slug: uniqueSlug,
          name: input.name.trim(),
          category: input.category,
          summary: input.summary.trim(),
        }),
      regionOrDelivery: input.regionOrDelivery.trim(),
      summary: input.summary.trim(),
      contactPhone: input.contactPhone.trim(),
      contactEmail: input.contactEmail?.trim() || "",
      businessLicenseNo: input.businessLicenseNo?.trim() || undefined,
      legalDisclosure: input.legalDisclosure?.trim() || undefined,
      specialPerks: (input.specialPerks ?? []).filter((p) => p.trim().length > 0),
      trustScore: 95,
      createdAt: now,
      updatedAt: now,
      offerings,
    };

    db.stores.unshift(newStore);
    db.updatedAt = now;
    await writeDatabase(db);
    return hydrateStoreVisuals(newStore);
  }

  async updateStoreDesign(
    slug: string,
    patch: Partial<
      Pick<
        Store,
        | "brandDna"
        | "accentColor"
        | "coverImageUrl"
        | "galleryImages"
        | "coverImageSource"
        | "tabLabels"
        | "customSections"
        | "industryLabel"
        | "businessLicenseNo"
        | "legalDisclosure"
      >
    > & {
      offeringImages?: Record<string, string>;
    }
  ): Promise<Store | null> {
    const db = await readDatabase();
    const index = db.stores.findIndex((s) => s.slug === slug);
    if (index === -1) return null;

    const now = new Date().toISOString();
    const current = db.stores[index];
    const nextOfferings = patch.offeringImages
      ? current.offerings.map((o) =>
          Object.prototype.hasOwnProperty.call(patch.offeringImages, o.id)
            ? {
                ...o,
                imageUrl: patch.offeringImages?.[o.id]?.trim() || undefined,
              }
            : o
        )
      : current.offerings;

    const updated: Store = {
      ...current,
      ...(patch.brandDna ? { brandDna: patch.brandDna } : {}),
      ...(patch.accentColor ? { accentColor: patch.accentColor } : {}),
      ...(patch.coverImageUrl ? { coverImageUrl: patch.coverImageUrl } : {}),
      ...(patch.galleryImages ? { galleryImages: patch.galleryImages } : {}),
      ...(patch.coverImageSource ? { coverImageSource: patch.coverImageSource } : {}),
      ...(patch.tabLabels ? { tabLabels: patch.tabLabels } : {}),
      ...(patch.industryLabel !== undefined
        ? { industryLabel: patch.industryLabel.trim() || undefined }
        : {}),
      ...(patch.businessLicenseNo !== undefined
        ? { businessLicenseNo: patch.businessLicenseNo.trim() || undefined }
        : {}),
      ...(patch.legalDisclosure !== undefined
        ? { legalDisclosure: patch.legalDisclosure.trim() || undefined }
        : {}),
      ...(patch.customSections !== undefined
        ? {
            customSections: patch.customSections
              .filter((s) => s.tabLabel.trim() && s.content.trim())
              .map((s) => ({
                id: s.id,
                tabLabel: s.tabLabel.trim(),
                title: (s.title ?? "").trim(),
                content: s.content.trim(),
                ...(s.imageUrl?.trim() ? { imageUrl: s.imageUrl.trim() } : {}),
              })),
          }
        : {}),
      offerings: nextOfferings,
      updatedAt: now,
    };
    db.stores[index] = updated;
    db.updatedAt = now;
    await writeDatabase(db);
    return hydrateStoreVisuals(updated);
  }

  async getAllOrders(storeId?: string): Promise<AgentOrder[]> {
    const db = await readDatabase();
    if (storeId) {
      return db.orders.filter((o) => o.storeId === storeId);
    }
    return db.orders;
  }

  async getOrderById(id: string): Promise<AgentOrder | null> {
    const db = await readDatabase();
    return db.orders.find((o) => o.id === id) ?? null;
  }

  async createOrder(order: AgentOrder): Promise<AgentOrder> {
    const db = await readDatabase();
    db.orders.unshift(order);
    db.updatedAt = new Date().toISOString();
    await writeDatabase(db);
    return order;
  }

  async updateOrder(
    id: string,
    updater: (order: AgentOrder) => AgentOrder
  ): Promise<AgentOrder | null> {
    const db = await readDatabase();
    const index = db.orders.findIndex((o) => o.id === id);
    if (index === -1) return null;

    const updated = updater(db.orders[index]);
    db.orders[index] = updated;
    db.updatedAt = new Date().toISOString();
    await writeDatabase(db);
    return updated;
  }

  async getKyaAgentByToken(token: string): Promise<KyaAgentProfile | null> {
    const db = await readDatabase();
    return db.kyaAgents.find((a) => a.token === token) ?? null;
  }

  async recordKyaSpend(token: string, amountKrw: number): Promise<void> {
    const db = await readDatabase();
    const agent = db.kyaAgents.find((a) => a.token === token);
    if (!agent) return;
    agent.usedTodayKrw += amountKrw;
    db.updatedAt = new Date().toISOString();
    await writeDatabase(db);
  }

  async getDatabaseUpdatedAt(): Promise<string> {
    const db = await readDatabase();
    return db.updatedAt;
  }

  async getRouterConfig(): Promise<TeacherRouterConfig> {
    const db = await readDatabase();
    if (!db.routerConfig) {
      db.routerConfig = buildDefaultRouterConfig();
      await writeDatabase(db);
    } else if (!db.routerConfig.routerMode) {
      db.routerConfig = {
        ...db.routerConfig,
        routerMode: "inbound-mcp",
      };
    }
    return db.routerConfig;
  }

  async updateRouterConfig(
    patch: Partial<
      Pick<TeacherRouterConfig, "routerMode" | "confidenceThreshold" | "routes">
    >
  ): Promise<TeacherRouterConfig> {
    const db = await readDatabase();
    const current = db.routerConfig ?? buildDefaultRouterConfig();
    const now = new Date().toISOString();
    const updated: TeacherRouterConfig = {
      routerMode: patch.routerMode ?? current.routerMode ?? "inbound-mcp",
      confidenceThreshold:
        patch.confidenceThreshold ?? current.confidenceThreshold,
      routes: {
        rule_generation:
          patch.routes?.rule_generation ?? current.routes.rule_generation,
        log_audit: patch.routes?.log_audit ?? current.routes.log_audit,
        complex_escalation:
          patch.routes?.complex_escalation ?? current.routes.complex_escalation,
      },
      updatedAt: now,
    };
    db.routerConfig = updated;
    db.updatedAt = now;
    await writeDatabase(db);
    return updated;
  }

  async getLocalAgentProfiles(): Promise<LocalAgentProfile[]> {
    const db = await readDatabase();
    const existing = db.localAgentProfiles ?? [];
    const bySlug = new Map(existing.map((p) => [p.storeSlug, p]));
    let changed = false;

    for (const store of db.stores) {
      if (!bySlug.has(store.slug)) {
        bySlug.set(store.slug, buildDefaultStoreProfile(store, "gemini"));
        changed = true;
      }
    }

    const profiles = Array.from(bySlug.values());
    if (changed) {
      db.localAgentProfiles = profiles;
      await writeDatabase(db);
    }
    return profiles;
  }

  async upsertLocalAgentProfile(
    profile: LocalAgentProfile
  ): Promise<LocalAgentProfile> {
    const db = await readDatabase();
    const existing = db.localAgentProfiles ?? [];
    const idx = existing.findIndex((p) => p.storeSlug === profile.storeSlug);
    const now = new Date().toISOString();
    let saved: LocalAgentProfile;
    if (idx === -1) {
      saved = profile;
      existing.unshift(saved);
    } else {
      const prev = existing[idx];
      let previousVersions = prev.previousVersions ?? [];
      if (prev.rulesMarkdown !== profile.rulesMarkdown) {
        const snapshot: RulesVersionSnapshot = {
          versionId: `v-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          rulesMarkdown: prev.rulesMarkdown,
          generatedByProvider: prev.generatedByProvider,
          archivedAt: now,
        };
        previousVersions = [snapshot, ...previousVersions].slice(0, 5);
      }
      saved = {
        ...profile,
        previousVersions: profile.previousVersions ?? previousVersions,
        pendingDraft:
          profile.pendingDraft !== undefined
            ? profile.pendingDraft
            : prev.pendingDraft ?? null,
      };
      existing[idx] = saved;
    }
    db.localAgentProfiles = existing;
    db.updatedAt = now;
    await writeDatabase(db);
    return saved;
  }

  async saveStoreRulesDraft(
    storeSlug: string,
    draft: RulesDraft
  ): Promise<LocalAgentProfile | null> {
    const db = await readDatabase();
    const store = db.stores.find((s) => s.slug === storeSlug);
    if (!store) return null;

    const existing = db.localAgentProfiles ?? [];
    let idx = existing.findIndex((p) => p.storeSlug === storeSlug);
    if (idx === -1) {
      existing.unshift(buildDefaultStoreProfile(store, "gemini"));
      idx = 0;
    }

    const updated: LocalAgentProfile = {
      ...existing[idx],
      pendingDraft: draft,
    };
    existing[idx] = updated;
    db.localAgentProfiles = existing;
    db.updatedAt = new Date().toISOString();
    await writeDatabase(db);
    return updated;
  }

  async approveStoreRulesDraft(
    storeSlug: string
  ): Promise<LocalAgentProfile | null> {
    const db = await readDatabase();
    const existing = db.localAgentProfiles ?? [];
    const idx = existing.findIndex((p) => p.storeSlug === storeSlug);
    if (idx === -1) return null;

    const profile = existing[idx];
    if (!profile.pendingDraft) return null;

    const now = new Date().toISOString();
    const snapshot: RulesVersionSnapshot = {
      versionId: `v-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      rulesMarkdown: profile.rulesMarkdown,
      generatedByProvider: profile.generatedByProvider,
      archivedAt: now,
    };
    const previousVersions = [snapshot, ...(profile.previousVersions ?? [])].slice(
      0,
      5
    );

    const updated: LocalAgentProfile = {
      ...profile,
      rulesMarkdown: profile.pendingDraft.rulesMarkdown,
      generatedByProvider: profile.pendingDraft.submittedByProvider,
      pendingDraft: null,
      previousVersions,
      updatedAt: now,
    };
    existing[idx] = updated;
    db.localAgentProfiles = existing;
    db.updatedAt = now;
    await writeDatabase(db);
    return updated;
  }

  async rejectStoreRulesDraft(
    storeSlug: string
  ): Promise<LocalAgentProfile | null> {
    const db = await readDatabase();
    const existing = db.localAgentProfiles ?? [];
    const idx = existing.findIndex((p) => p.storeSlug === storeSlug);
    if (idx === -1) return null;

    const now = new Date().toISOString();
    const updated: LocalAgentProfile = {
      ...existing[idx],
      pendingDraft: null,
      updatedAt: now,
    };
    existing[idx] = updated;
    db.localAgentProfiles = existing;
    db.updatedAt = now;
    await writeDatabase(db);
    return updated;
  }

  async rollbackStoreRules(
    storeSlug: string,
    versionId?: string
  ): Promise<LocalAgentProfile | null> {
    const db = await readDatabase();
    const existing = db.localAgentProfiles ?? [];
    const idx = existing.findIndex((p) => p.storeSlug === storeSlug);
    if (idx === -1) return null;

    const profile = existing[idx];
    const versions = profile.previousVersions ?? [];
    const target = versionId
      ? versions.find((v) => v.versionId === versionId)
      : versions[0];
    if (!target) return null;

    const now = new Date().toISOString();
    const currentSnapshot: RulesVersionSnapshot = {
      versionId: `v-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      rulesMarkdown: profile.rulesMarkdown,
      generatedByProvider: profile.generatedByProvider,
      archivedAt: now,
    };
    const nextVersions = [
      currentSnapshot,
      ...versions.filter((v) => v.versionId !== target.versionId),
    ].slice(0, 5);

    const updated: LocalAgentProfile = {
      ...profile,
      rulesMarkdown: target.rulesMarkdown,
      generatedByProvider: target.generatedByProvider,
      previousVersions: nextVersions,
      updatedAt: now,
    };
    existing[idx] = updated;
    db.localAgentProfiles = existing;
    db.updatedAt = now;
    await writeDatabase(db);
    return updated;
  }

  async getFewShotExamples(storeSlug?: string): Promise<FewShotExample[]> {
    const db = await readDatabase();
    const list = db.fewShotExamples ?? [];
    if (storeSlug) {
      return list.filter((ex) => ex.storeSlug === storeSlug);
    }
    return list;
  }

  async addFewShotExample(example: FewShotExample): Promise<FewShotExample> {
    const db = await readDatabase();
    const list = db.fewShotExamples ?? [];
    list.unshift(example);
    // Keep most recent 50 examples to stay compact on D1
    db.fewShotExamples = list.slice(0, 50);
    db.updatedAt = new Date().toISOString();
    await writeDatabase(db);
    return example;
  }

  async getEscalationTickets(
    status?: "PENDING_INBOUND_TEACHER" | "RESOLVED"
  ): Promise<EscalationTicket[]> {
    const db = await readDatabase();
    const list = db.escalationTickets ?? [];
    if (status) {
      return list.filter((t) => t.status === status);
    }
    return list;
  }

  async createEscalationTicket(
    ticket: EscalationTicket
  ): Promise<EscalationTicket> {
    const db = await readDatabase();
    const list = db.escalationTickets ?? [];
    list.unshift(ticket);
    db.escalationTickets = list.slice(0, 50);
    db.updatedAt = new Date().toISOString();
    await writeDatabase(db);
    return ticket;
  }

  async resolveEscalationTicket(
    id: string,
    params: { resolvedAnswer: string; resolvedByTeacher: string }
  ): Promise<EscalationTicket | null> {
    const db = await readDatabase();
    const list = db.escalationTickets ?? [];
    const idx = list.findIndex((t) => t.id === id);
    if (idx === -1) return null;

    const now = new Date().toISOString();
    const updated: EscalationTicket = {
      ...list[idx],
      status: "RESOLVED",
      resolvedAnswer: params.resolvedAnswer,
      resolvedByTeacher: params.resolvedByTeacher,
      resolvedAt: now,
    };
    list[idx] = updated;
    db.escalationTickets = list;
    db.updatedAt = now;
    await writeDatabase(db);
    return updated;
  }
}

export const plazaRepo: PlazaRepository = new JsonPlazaRepository();
