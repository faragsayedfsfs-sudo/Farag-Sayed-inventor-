export interface InventoryItem {
  itemId: string;
  name: string;
  category: string;
  price?: number;
  stock?: number;
  status?: string;
  notes?: string;
  imageUrl?: string;
  qrCodeData: string;
  updatedAt: string;
}

export type OperationType = 'create' | 'update' | 'delete' | 'list' | 'get' | 'write';

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  }
}
