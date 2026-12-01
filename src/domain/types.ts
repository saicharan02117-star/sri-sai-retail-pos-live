/** Shapes of the data saved by the billing screens. All bill amounts are in paise. */
export interface BillLine { name: string; paise: number; qty: number; note?: string; code?: string }
export type PayMode = 'upi' | 'cash' | 'udhaar';
export interface Bill {
  id: string; no: string; time: number; lines: BillLine[];
  sub: number; disc: number; gstRate: number; gst: number; total: number;
  mode: PayMode; customer: string; phone: string; cancelled?: boolean;
}
export interface CreditPayment { key: string; amount: number; mode: 'cash' | 'upi'; time: number }
export interface Settings { name: string; phone: string; addr: string; gstin: string; upi: string; gst: number }
export interface ShopData {
  settings: Settings; bills: Bill[]; payments: CreditPayment[];
  productCount: number; lastBackup: number | null; dark: boolean;
}
