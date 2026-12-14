import type {
  OrderStatus,
  PaymentMethod,
  ServiceType,
  TableStatus,
  UserRole,
} from '@/infrastructure/db/schema';
import type { Permission } from '@/domain/rbac';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  permissions: readonly Permission[];
}

export interface CategoryDto {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  displayOrder: number;
}

export interface ProductDto {
  id: number;
  categoryId: number;
  categoryName: string;
  categorySlug: string;
  sku: string;
  name: string;
  description: string;
  priceCop: number;
  imageUrl: string;
  isAvailable: boolean;
  isFeatured: boolean;
  prepTimeMin: number;
}

export interface DiningTableDto {
  id: number;
  code: string;
  name: string;
  zone: string;
  capacity: number;
  status: TableStatus;
  activeOrder: {
    id: number;
    orderNumber: string;
    status: OrderStatus;
    totalCop: number;
    customerName: string | null;
    createdAt: string;
  } | null;
}

export interface OrderItemDto {
  id: number;
  orderId: number;
  productId: number | null;
  productNameSnapshot: string;
  unitPriceCop: number;
  quantity: number;
  lineTotalCop: number;
  kitchenNotes: string | null;
}

export interface OrderDto {
  id: number;
  orderNumber: string;
  tableId: number | null;
  tableName: string | null;
  tableCode: string | null;
  createdById: number;
  createdByName: string;
  paidById: number | null;
  paidByName: string | null;
  customerName: string | null;
  serviceType: ServiceType;
  status: OrderStatus;
  subtotalCop: number;
  taxCop: number;
  tipCop: number;
  discountCop: number;
  totalCop: number;
  paymentMethod: PaymentMethod | null;
  amountPaidCop: number;
  changeCop: number;
  notes: string | null;
  paidAt: string | null;
  createdAt: string;
  items: OrderItemDto[];
}

export interface StaffUserDto {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
  createdAt: string;
}
