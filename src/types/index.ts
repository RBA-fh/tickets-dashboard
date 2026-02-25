export interface Product {
  id: string;
  name: string;
  costPrice: number;
  sellPrice: number;
  totalStock: number;
  reserved: number;
  sold: number;
  // available = totalStock - reserved - sold (computed at runtime)
}

export interface SaleItem {
  productId: string;
  productName: string;
  quantity: number;
  costPrice: number;
  sellPrice: number;
  discountPerUnit: number;  // ← خصم لكل وحدة/تذكرة واحدة (ر.ع)
  discount: number;         // ← إجمالي الخصم = discountPerUnit × quantity
  totalCost: number;        // costPrice × quantity
  totalSell: number;        // sellPrice × quantity (قبل الخصم)
  netSell: number;          // totalSell - discount (بعد الخصم)
  profit: number;           // netSell - totalCost
}

export interface TicketTotals {
  totalCost: number;
  totalSell: number;      // sum of (sellPrice*qty) before any discount
  totalItemDiscount: number; // sum of per-item discounts
  netTotal: number;       // sum of netSell
  netProfit: number;      // netTotal - totalCost
  itemCount: number;      // number of lines
}

export type SaleStatus = 'completed' | 'pending' | 'refunded';

export interface Sale {
  id: string;
  items: SaleItem[];
  customerName: string;
  totalCost: number;
  totalSell: number;
  totalItemDiscount: number;
  netTotal: number;
  netProfit: number;
  date: string;
  note: string;
  status: SaleStatus;
  // legacy compat
  discount?: number;
  totalProfit?: number;
}

export type TabType = 'calculator' | 'products' | 'history' | 'summary';
