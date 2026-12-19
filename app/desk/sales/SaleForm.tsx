"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import LineEditor, { type SaleLine } from "./LineEditor";
import PaymentPanel, {
  type BillDiscount,
  type PaymentRow,
  billDiscountRupees,
  effectivePayments,
  newPaymentRow,
  paymentsPayload,
} from "./PaymentPanel";

export type { SaleLine };

type BuyerKind = "walkin" | "school" | "vendor";
type Account = { id: string; name: string; code: string | null; active: boolean; creditLimit: number; balance: number };

const BUYER_LABEL: Record<BuyerKind, string> = { walkin: "Walk-in customer", school: "School", vendor: "Vendor" };

const inputCls = "h-9 px-2 text-sm bg-surface-dark-elevated border border-white/10 rounded-md text-on-dark focus:outline-none focus:border-primary";

export default function SaleForm({
  mode,
  orderId,
  initialLines = [],
  initialPayments,
  initialDiscount = 0,
  initialCustomerName = "",
  initialCustomerPhone = "",
  initialNote = "",
}: {
  mode: "new" | "edit";
  orderId?: string;
  initialLines?: SaleLine[];
  initialPayments?: PaymentRow[];
  initialDiscount?: number; // rupees
  initialCustomerName?: string;
  initialCustomerPhone?: string;
  initialNote?: string;
}) {
  const router = useRouter();

  const [lines, setLines] = useState<SaleLine[]>(initialLines);
  const [discount, setDiscount] = useState<BillDiscount>({ kind: "flat", value: initialDiscount ? String(initialDiscount) : "" });
  const [payments, setPayments] = useState<PaymentRow[]>(() =>
    initialPayments?.length ? (initialPayments.length === 1 ? [{ ...initialPayments[0], amount: "" }] : initialPayments) : [newPaymentRow("cash")],
  );
  const [customerName, setCustomerName] = useState(initialCustomerName);
  const [customerPhone, setCustomerPhone] = useState(initialCustomerPhone);
  const [knownCustomer, setKnownCustomer] = useState<string | null>(null);
  const [note, setNote] = useState(initialNote);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Buyer: a walk-in, or a school / vendor picked from the desk's own lists (new sales only).
  const [buyerKind, setBuyerKind] = useState<BuyerKind>("walkin");
  const [accountId, setAccountId] = useState("");
  const [accounts, setAccounts] = useState<Record<"school" | "vendor", Account[] | null>>({ school: null, vendor: null });
  const onCredit = buyerKind !== "walkin";

  useEffect(() => {
    if (buyerKind === "walkin" || accounts[buyerKind]) return;
    const kind = buyerKind;
    let live = true;
    fetch(`/api/desk/${kind}s`)
      .then((r) => r.json())
      .then((d) => { if (live) setAccounts((a) => ({ ...a, [kind]: (d[`${kind}s`] ?? []) as Account[] })); })
      .catch(() => { if (live) setAccounts((a) => ({ ...a, [kind]: [] })); });
    return () => { live = false; };
  }, [buyerKind, accounts]);

  function chooseBuyer(kind: BuyerKind) {
    setBuyerKind(kind);
    setAccountId("");
    setError(null);
    // Walk-ins pay the whole bill at the counter; school/vendor sales may sit on credit.
    setPayments(kind === "walkin" ? [newPaymentRow("cash")] : []);
  }

  const list = onCredit ? (accounts[buyerKind as "school" | "vendor"] ?? []).filter((a) => a.active) : [];
  const listLoading = onCredit && accounts[buyerKind as "school" | "vendor"] === null;
  const account = list.find((a) => a.id === accountId) ?? null;

  const subtotal = useMemo(() => lines.reduce((s, l) => s + l.unitPrice * l.qty, 0), [lines]);
  const total = subtotal - billDiscountRupees(subtotal, discount);

  async function lookupCustomer() {
    setKnownCustomer(null);
    if (customerPhone.replace(/\D/g, "").length < 6) return;
    const d = await fetch(`/api/desk/customers?phone=${encodeURIComponent(customerPhone)}`).then((r) => r.json()).catch(() => null);
    const c = d?.customer;
    if (!c) return;
    setKnownCustomer(`Returning customer · ${c._count.orders} previous ${c._count.orders === 1 ? "bill" : "bills"}`);
    if (!customerName.trim() && c.name) setCustomerName(c.name);
  }

  async function submit(override = false) {
    setError(null);
    if (lines.length === 0) { setError("Add at least one item."); return; }
    if (onCredit && !accountId) { setError(`Choose a ${buyerKind} first.`); return; }
    setSaving(true);

    const common = {
      lines: lines.map((l) => ({ productId: l.productId, variantId: l.variantId, qty: l.qty, unitPrice: l.unitPrice })),
      billDiscount: billDiscountRupees(subtotal, discount),
    };
    const url = onCredit
      ? `/api/desk/${buyerKind}s/${accountId}/issues` // school/vendor issue: credit-limit checks live in that route
      : mode === "new" ? "/api/desk/sales" : `/api/desk/sales/${orderId}`;
    const body = onCredit
      ? { ...common, payments: paymentsPayload(payments), note, override }
      : { ...common, payments: paymentsPayload(effectivePayments(payments, "full", total)), customerName, customerPhone, note };

    const res = await fetch(url, {
      method: mode === "new" ? "POST" : "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setSaving(false);
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      if (d.code === "CREDIT_LIMIT" && d.canOverride && !override) {
        const after = (d.balance + d.credit) / 100;
        if (confirm(`This takes the balance to ₹${after.toFixed(0)}, over the ₹${(d.creditLimit / 100).toFixed(0)} credit limit. Approve as admin?`)) {
          void submit(true);
          return;
        }
        setError("Sale not recorded — credit limit would be exceeded.");
        return;
      }
      setError(d.error ?? "Could not save the sale.");
      return;
    }
    // School/vendor sales land on that account's ledger; walk-ins on the sales list.
    router.push(onCredit ? `/desk/${buyerKind}s/${accountId}` : "/desk/sales");
    router.refresh();
  }

  return (
    <div className="max-w-3xl">
      {mode === "new" && (
        <div className="bg-surface-dark-elevated rounded-xl border border-white/8 p-4 mb-5" data-testid="buyer-panel">
          <p className="text-xs text-on-dark-soft mb-2">Buyer</p>
          <div className="flex flex-wrap items-start gap-3">
            <div className="flex items-center gap-1 bg-surface-dark border border-white/8 rounded-md p-0.5">
              {(Object.keys(BUYER_LABEL) as BuyerKind[]).map((k) => (
                <button
                  key={k} type="button" onClick={() => chooseBuyer(k)}
                  className={`px-3 h-8 text-xs font-medium rounded transition-colors ${buyerKind === k ? "bg-primary text-on-primary" : "text-on-dark-soft hover:text-on-dark"}`}
                >
                  {BUYER_LABEL[k]}
                </button>
              ))}
            </div>
            {onCredit && (
              <select
                value={accountId} onChange={(e) => setAccountId(e.target.value)} aria-label={`Select ${buyerKind}`}
                className={`${inputCls} min-w-[16rem] max-w-full`}
              >
                <option value="">{listLoading ? "Loading…" : `Select ${buyerKind}…`}</option>
                {list.map((a) => <option key={a.id} value={a.id}>{a.name}{a.code ? ` (${a.code})` : ""}</option>)}
              </select>
            )}
          </div>
          {onCredit && !listLoading && list.length === 0 && (
            <p className="text-[11px] text-on-dark-soft mt-2">No active {buyerKind}s yet — add one under {buyerKind === "school" ? "Schools" : "Vendors"} first.</p>
          )}
          {account && (
            <p className="text-[11px] text-on-dark-soft mt-2">
              {account.balance < 0 ? "Advance credit" : "Outstanding"} ₹{(Math.abs(account.balance) / 100).toFixed(0)}
              {account.creditLimit > 0 ? ` · credit limit ₹${(account.creditLimit / 100).toFixed(0)}` : " · no credit limit"}
            </p>
          )}
        </div>
      )}

      <LineEditor lines={lines} onChange={setLines} />

      <PaymentPanel
        mode={onCredit ? "credit" : "full"}
        subtotal={subtotal}
        discount={discount}
        onDiscountChange={setDiscount}
        payments={payments}
        onPaymentsChange={setPayments}
      />

      <div className="grid sm:grid-cols-2 gap-4 mb-5">
        {!onCredit && <>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs text-on-dark-soft">Customer phone (optional)</span>
          <input
            value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} onBlur={lookupCustomer}
            className={inputCls}
          />
          {knownCustomer && <span className="text-[11px] text-success" data-testid="known-customer">{knownCustomer}</span>}
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs text-on-dark-soft">Customer name (optional)</span>
          <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} className={inputCls} />
        </label>
        </>}
        <label className="flex flex-col gap-1.5 sm:col-span-2">
          <span className="text-xs text-on-dark-soft">Note (optional)</span>
          <input value={note} onChange={(e) => setNote(e.target.value)} className={inputCls} />
        </label>
      </div>

      {error && <p className="text-sm text-error mb-3">{error}</p>}

      <div className="flex items-center justify-end gap-2 border-t border-white/8 pt-4">
        <button
          onClick={() => router.push("/desk/sales")}
          className="h-9 px-4 text-sm font-medium rounded-md text-on-dark-soft hover:text-on-dark hover:bg-white/5 transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={() => submit()} disabled={saving || lines.length === 0 || (onCredit && !accountId)}
          className="h-9 px-5 bg-primary text-on-primary text-sm font-medium rounded-md hover:bg-primary-active transition-colors disabled:opacity-50"
        >
          {saving ? "Saving…" : mode === "edit" ? "Save changes" : onCredit ? `Record ${buyerKind} issue` : "Record sale"}
        </button>
      </div>
    </div>
  );
}
