export interface ProductCreatedEvent {
  productId: string;
  name: string;
  description?: string;
  price: number;
  vendorId: string;
  categoryId: string;
  createdAt: string;
}

export interface ProductUpdatedEvent {
  productId: string;
  name?: string;
  description?: string;
  price?: number;
  categoryId?: string;
  updatedAt: string;
}

export interface ProductDeletedEvent {
  productId: string;
  deletedAt: string;
}

export interface ProductStockUpdatedEvent {
  productId: string;
  stock: number;
}

// Shared fields for product approval workflow notifications
export interface ProductApprovalEvent {
  productId: string;
  productName: string;
  vendorId: string;
  userId: string;
  occurredAt: string;
}

export interface ProductSubmittedEvent extends ProductApprovalEvent {
  status: "PENDING";
}

export interface ProductApprovedEvent extends ProductApprovalEvent {
  status: "APPROVED";
  adminId: string;
}

export interface ProductRejectedEvent extends ProductApprovalEvent {
  status: "REJECTED";
  adminId: string;
  reason: string;
}

export interface ProductChangesRequestedEvent extends ProductApprovalEvent {
  status: "CHANGES_REQUESTED";
  adminId: string;
  reason: string;
}

export interface ProductResubmittedEvent extends ProductApprovalEvent {
  status: "PENDING";
}
