import type {
  AgentOrder,
  CreateStoreInput,
  EscalationTicket,
  FewShotExample,
  KyaAgentProfile,
  LocalAgentProfile,
  RulesDraft,
  Store,
  StoreCategory,
  StoreTabLabels,
  TeacherRouterConfig,
} from "../types";

export interface OfferingSearchFilter {
  q?: string;
  category?: StoreCategory;
  maxBudgetKrw?: number;
  specialCondition?: string;
}

export interface PlazaRepository {
  getAllStores(): Promise<Store[]>;
  getStoreBySlug(slug: string): Promise<Store | null>;
  getStoreById(id: string): Promise<Store | null>;
  createStore(input: CreateStoreInput): Promise<Store>;
  updateStoreDesign(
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
  ): Promise<Store | null>;

  getAllOrders(storeId?: string): Promise<AgentOrder[]>;
  getOrderById(id: string): Promise<AgentOrder | null>;
  createOrder(order: AgentOrder): Promise<AgentOrder>;
  updateOrder(
    id: string,
    updater: (order: AgentOrder) => AgentOrder
  ): Promise<AgentOrder | null>;

  getKyaAgentByToken(token: string): Promise<KyaAgentProfile | null>;
  recordKyaSpend(token: string, amountKrw: number): Promise<void>;
  getDatabaseUpdatedAt(): Promise<string>;

  getRouterConfig(): Promise<TeacherRouterConfig>;
  updateRouterConfig(
    patch: Partial<
      Pick<TeacherRouterConfig, "routerMode" | "confidenceThreshold" | "routes">
    >
  ): Promise<TeacherRouterConfig>;
  getLocalAgentProfiles(): Promise<LocalAgentProfile[]>;
  upsertLocalAgentProfile(profile: LocalAgentProfile): Promise<LocalAgentProfile>;
  saveStoreRulesDraft(
    storeSlug: string,
    draft: RulesDraft
  ): Promise<LocalAgentProfile | null>;
  approveStoreRulesDraft(storeSlug: string): Promise<LocalAgentProfile | null>;
  rejectStoreRulesDraft(storeSlug: string): Promise<LocalAgentProfile | null>;
  rollbackStoreRules(
    storeSlug: string,
    versionId?: string
  ): Promise<LocalAgentProfile | null>;
  getFewShotExamples(storeSlug?: string): Promise<FewShotExample[]>;
  addFewShotExample(example: FewShotExample): Promise<FewShotExample>;
  getEscalationTickets(
    status?: "PENDING_INBOUND_TEACHER" | "RESOLVED"
  ): Promise<EscalationTicket[]>;
  createEscalationTicket(ticket: EscalationTicket): Promise<EscalationTicket>;
  resolveEscalationTicket(
    id: string,
    params: { resolvedAnswer: string; resolvedByTeacher: string }
  ): Promise<EscalationTicket | null>;
}
