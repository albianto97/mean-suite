export interface RegaliProduct {
    _id?: string;
    name: string;
    description: string;
    stock: number;
    reserved: number;
    link?: string;
    createdAt?: string;
    quantity?: number; // valore calcolato dal backend nella list per alcuni ruoli
}

export interface RegaliProductsResponse {
    products: RegaliProduct[];
    total: number;
    totalPages: number;
    currentPage: number;
}

export interface RegaliReservationItem {
    productId: RegaliProduct;
    quantity: number;
    purchased?: boolean;
    purchasedAt?: string | null;
    purchaseAmount?: number;
    purchaseMovementId?: string | null;
}

export interface RegaliReservation {
    userId: string;
    products: RegaliReservationItem[];
}