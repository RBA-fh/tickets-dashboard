import { Product, Sale, SaleItem, TicketTotals } from '../types';

const PRODUCTS_KEY  = 'inv_products_v3';
const SALES_KEY     = 'inv_sales_v3';
const AUTH_KEY      = 'inv_auth_v1';
const OTP_KEY       = 'inv_otp_v1';

/* ─── helpers ─── */
export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

export function formatNumber(n: number): string {
  return n.toLocaleString('ar-SA', { minimumFractionDigits: 3, maximumFractionDigits: 3 }) + ' ر.ع';
}

export function formatNumberRaw(n: number): string {
  return n.toFixed(3);
}

export function formatDate(date: string): string {
  return new Date(date).toLocaleDateString('ar-SA', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

/* ─── availability ─── */
export function getAvailable(p: Product): number {
  return Math.max(0, p.totalStock - p.reserved - p.sold);
}

/* ─── calculateTicketSale (uses per-item discount) ─── */
export function calculateTicketSale(items: SaleItem[]): TicketTotals {
  const totalCost        = items.reduce((s, i) => s + i.totalCost, 0);
  const totalSell        = items.reduce((s, i) => s + i.totalSell, 0);
  const totalItemDiscount = items.reduce((s, i) => s + i.discount, 0);
  const netTotal         = items.reduce((s, i) => s + i.netSell, 0);
  const netProfit        = netTotal - totalCost;
  return { totalCost, totalSell, totalItemDiscount, netTotal, netProfit, itemCount: items.length };
}

/* ─── build SaleItem helper (discountPerUnit = خصم كل وحدة/تذكرة) ─── */
export function buildSaleItem(product: Product, quantity: number, discountPerUnit = 0): SaleItem {
  const totalCost = quantity * product.costPrice;
  const totalSell = quantity * product.sellPrice;
  const discount  = discountPerUnit * quantity;          // إجمالي الخصم = خصم الوحدة × الكمية
  const netSell   = Math.max(0, totalSell - discount);
  const profit    = netSell - totalCost;
  return {
    productId:      product.id,
    productName:    product.name,
    quantity,
    costPrice:      product.costPrice,
    sellPrice:      product.sellPrice,
    discountPerUnit,
    discount,
    totalCost,
    totalSell,
    netSell,
    profit,
  };
}

/* ─── Auth ─── */
const DEFAULT_USERNAME = 'admin';
const DEFAULT_PASSWORD = 'admin123';

export function getStoredCredentials(): { username: string; password: string; email?: string } {
  const stored = localStorage.getItem(AUTH_KEY);
  if (stored) return JSON.parse(stored) as { username: string; password: string; email?: string };
  return { username: DEFAULT_USERNAME, password: DEFAULT_PASSWORD, email: '' };
}

export function getCurrentUsername(): string {
  return getStoredCredentials().username;
}

export function checkAuth(username: string, password: string): boolean {
  const creds = getStoredCredentials();
  return username === creds.username && password === creds.password;
}

export function verifyCurrentPassword(password: string): boolean {
  return password === getStoredCredentials().password;
}

export function isLoggedIn(): boolean {
  return sessionStorage.getItem('inv_logged_in') === 'true';
}

export function setLoggedIn(val: boolean) {
  if (val) sessionStorage.setItem('inv_logged_in', 'true');
  else sessionStorage.removeItem('inv_logged_in');
}

export function changePassword(newUsername: string, newPassword: string) {
  const creds = getStoredCredentials();
  localStorage.setItem(AUTH_KEY, JSON.stringify({
    username: newUsername,
    password: newPassword,
    email: creds.email || '',
  }));
}

export function getAdminEmail(): string {
  return getStoredCredentials().email || '';
}

export function saveAdminEmail(email: string) {
  const creds = getStoredCredentials();
  localStorage.setItem(AUTH_KEY, JSON.stringify({ ...creds, email }));
}

/* ─── OTP ─── */
export function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export function saveOTP(otp: string) {
  const expires = Date.now() + 10 * 60 * 1000; // 10 minutes
  localStorage.setItem(OTP_KEY, JSON.stringify({ otp, expires }));
}

export function verifyOTP(input: string): boolean {
  const raw = localStorage.getItem(OTP_KEY);
  if (!raw) return false;
  const { otp, expires } = JSON.parse(raw) as { otp: string; expires: number };
  if (Date.now() > expires) { localStorage.removeItem(OTP_KEY); return false; }
  return input.trim() === otp;
}

export function clearOTP() {
  localStorage.removeItem(OTP_KEY);
}

/* ─── persistence with migration ─── */
interface OldProduct { id: string; name: string; costPrice: number; sellPrice: number; stock?: number; totalStock?: number; reserved?: number; sold?: number; }
interface OldSaleItem { productId: string; productName: string; quantity: number; costPrice: number; sellPrice: number; discount?: number; totalCost: number; totalSell: number; netSell?: number; profit?: number; }
interface OldSale extends Omit<Sale, 'status' | 'items' | 'totalItemDiscount'> {
  status?: string;
  discount?: number;
  totalProfit?: number;
  totalItemDiscount?: number;
  items: OldSaleItem[];
}

function migrateProduct(p: OldProduct): Product {
  return {
    id: p.id,
    name: p.name,
    costPrice: p.costPrice,
    sellPrice: p.sellPrice,
    totalStock: p.totalStock ?? p.stock ?? 0,
    reserved: p.reserved ?? 0,
    sold: p.sold ?? 0,
  };
}

function migrateSaleItem(it: OldSaleItem): SaleItem {
  const discount       = it.discount ?? 0;
  const discountPerUnit = it.quantity > 0 ? discount / it.quantity : 0;
  const totalSell = it.totalSell ?? it.quantity * it.sellPrice;
  const netSell   = it.netSell ?? Math.max(0, totalSell - discount);
  const profit    = it.profit ?? (netSell - it.totalCost);
  return {
    productId:      it.productId,
    productName:    it.productName,
    quantity:       it.quantity,
    costPrice:      it.costPrice,
    sellPrice:      it.sellPrice,
    discountPerUnit,
    discount,
    totalCost:      it.totalCost,
    totalSell,
    netSell,
    profit,
  };
}

function migrateSale(s: OldSale): Sale {
  const items = (s.items || []).map(migrateSaleItem);
  const totalItemDiscount = s.totalItemDiscount ?? s.discount ?? items.reduce((a, i) => a + i.discount, 0);
  const netTotal  = s.netTotal  ?? items.reduce((a, i) => a + i.netSell, 0);
  const netProfit = s.netProfit ?? (netTotal - s.totalCost);
  return {
    id:          s.id,
    items,
    customerName: s.customerName,
    totalCost:   s.totalCost,
    totalSell:   s.totalSell,
    totalItemDiscount,
    netTotal,
    netProfit,
    date:        s.date,
    note:        s.note ?? '',
    status:      (s.status as Sale['status']) || 'completed',
  };
}

export function getProducts(): Product[] {
  const v3 = localStorage.getItem(PRODUCTS_KEY);
  if (v3) return (JSON.parse(v3) as OldProduct[]).map(migrateProduct);
  const v2 = localStorage.getItem('my_products_v2');
  if (v2) {
    const migrated = (JSON.parse(v2) as OldProduct[]).map(migrateProduct);
    saveProducts(migrated);
    return migrated;
  }
  return [];
}

export function saveProducts(products: Product[]) {
  localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
}

export function getSales(): Sale[] {
  const v3 = localStorage.getItem(SALES_KEY);
  if (v3) return (JSON.parse(v3) as OldSale[]).map(migrateSale);
  const v2 = localStorage.getItem('my_sales_v2');
  if (v2) {
    const migrated = (JSON.parse(v2) as OldSale[]).map(migrateSale);
    saveSales(migrated);
    return migrated;
  }
  return [];
}

export function saveSales(sales: Sale[]) {
  localStorage.setItem(SALES_KEY, JSON.stringify(sales));
}
