import type {
  AgentOrder,
  CreateStoreInput,
  KyaAgentProfile,
  Store,
  StoreCategory,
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
      Pick<Store, "brandDna" | "accentColor" | "coverImageUrl" | "galleryImages" | "coverImageSource">
    >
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
}
