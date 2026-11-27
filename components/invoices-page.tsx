"use client";

import { useEffect, useRef, useState } from "react";
import { Banknote, CalendarClock, CalendarDays, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, Download, ReceiptText, WalletCards } from "lucide-react";
import { toast } from "@/lib/toast";
import { useInvoices, useProfile } from "@/lib/queries";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Button, Card, EmptyState, KPIStatCard, Modal, PageHeader, SkeletonLoader, StatusBadge } from "@/components/ui";
import type { Invoice, InvoiceLineItem } from "@/lib/types";
import { AppTable } from "@/components/ui/app-table";
import { TableActionMenu } from "@/components/ui/table-action-menu";

const PAGE_SIZE = 5;
const PAYMENT_DETAILS = { bankName: "Meezan Bank · Gulberg Branch", accountName: "The Cubicle Workspace", accountNumber: "0123 45678901", iban: "PK00MEZN0000000000000000", cash: "Cash payments can be made at reception during workspace hours." };
const FIRST_MONTH = new Date(2026, 9, 1);
const LAST_MONTH = new Date(2050, 11, 1);
const MONTH_OPTIONS = Array.from({ length: (LAST_MONTH.getFullYear() - FIRST_MONTH.getFullYear()) * 12 + LAST_MONTH.getMonth() - FIRST_MONTH.getMonth() + 1 }, (_, index) => {
  const date = new Date(FIRST_MONTH.getFullYear(), FIRST_MONTH.getMonth() + index, 1);
  const value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
  return { value, year: String(date.getFullYear()), label: date.toLocaleDateString("en-US", { month: "long" }) };
});
const MONTH_CHOICES = Array.from({ length: 12 }, (_, index) => ({ value: String(index + 1).padStart(2, "0"), label: new Date(2026, index, 1).toLocaleDateString("en-US", { month: "short" }) }));
const YEAR_CHOICES = Array.from(new Set(MONTH_OPTIONS.map((option) => option.year)));

function invoiceDisplayStatus(invoice: Invoice) {
  if (invoice.member_payment_status === "paid" || invoice.status === "paid") return "paid";
  if (invoice.member_payment_status === "pending_confirmation") return "pending_confirmation";
  if (invoice.status === "overdue") return "overdue";
  return "unpaid";
}

export function InvoicesPagePro() {
  const { data = [], isLoading } = useInvoices();
  const { data: profile } = useProfile();
  const [month, setMonth] = useState("");
  const [selected, setSelected] = useState<Invoice | null>(null);
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [pickerMonth, setPickerMonth] = useState("10");
  const [pickerYear, setPickerYear] = useState("2026");
  const monthPickerRef = useRef<HTMLDivElement>(null);
  const monthOptionRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const yearOptionRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [page, setPage] = useState(1);
  const filtered = data.filter((invoice) => !month || invoice.issue_date.slice(0, 7) === month);
  const pendingInvoices = data.filter((invoice) => invoiceDisplayStatus(invoice) !== "paid");
  const outstanding = pendingInvoices.reduce((sum, invoice) => sum + invoice.amount, 0);
  const paidInvoices = data.filter((invoice) => invoiceDisplayStatus(invoice) === "paid");
  const nextDue = pendingInvoices[0];
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  useEffect(() => {
    setPage((currentPage) => Math.min(currentPage, pageCount));
  }, [pageCount]);

  useEffect(() => {
    if (!monthPickerOpen) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (monthPickerRef.current && !monthPickerRef.current.contains(event.target as Node)) setMonthPickerOpen(false);
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, [monthPickerOpen]);

  useEffect(() => {
    if (!monthPickerOpen) return;
    const frame = window.requestAnimationFrame(() => {
      monthOptionRefs.current[pickerMonth]?.scrollIntoView({ block: "center" });
      yearOptionRefs.current[pickerYear]?.scrollIntoView({ block: "center" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [monthPickerOpen, pickerMonth, pickerYear]);

  const openMonthPicker = () => {
    const [selectedYear, selectedMonth] = month ? month.split("-") : ["2026", "10"];
    setPickerYear(selectedYear);
    setPickerMonth(selectedMonth);
    setMonthPickerOpen(true);
  };

  const pickerValue = `${pickerYear}-${pickerMonth}`;
  const canApplyMonth = MONTH_OPTIONS.some((option) => option.value === pickerValue);
  const selectPickerYear = (year: string) => {
    setPickerYear(year);
    if (!MONTH_OPTIONS.some((option) => option.value === `${year}-${pickerMonth}`)) {
      const firstAvailableMonth = MONTH_CHOICES.find((option) => MONTH_OPTIONS.some((item) => item.value === `${year}-${option.value}`));
      if (firstAvailableMonth) setPickerMonth(firstAvailableMonth.value);
    }
  };

  const downloadDocument = (label: string) => {
    if (typeof window !== "undefined") window.print();
    toast.success(`${label} ready — choose Save as PDF in the print dialog.`);
  };

  return <div>
    <PageHeader title="Invoices" />

    <div className="mb-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <KPIStatCard label="Total outstanding" value={formatCurrency(outstanding)} detail={`${pendingInvoices.length} unpaid invoice${pendingInvoices.length === 1 ? "" : "s"}`} icon={WalletCards} tone="amber" />
      <KPIStatCard label="Paid invoices" value={paidInvoices.length} detail="Payment history completed" icon={CheckCircle2} tone="green" />
      <KPIStatCard label="Next due date" value={nextDue ? formatDate(nextDue.due_date) : "All clear"} detail={nextDue ? formatCurrency(nextDue.amount) : "No pending balance"} icon={CalendarClock} tone="lavender" />
    </div>

    <Card className="table-card app-table-card">
      <div className="flex justify-end">
        <div ref={monthPickerRef} className="relative shrink-0">
          <button type="button" onClick={() => monthPickerOpen ? setMonthPickerOpen(false) : openMonthPicker()} className="month-filter-trigger" aria-haspopup="listbox" aria-expanded={monthPickerOpen}>
            <CalendarDays size={14} className="text-forest" />
            <span>Month</span>
            <span className="month-filter-value">{month ? MONTH_OPTIONS.find((option) => option.value === month)?.label + " " + month.slice(0, 4) : "All months"}</span>
            <ChevronDown size={14} className={`text-forest transition-transform ${monthPickerOpen ? "rotate-180" : ""}`} />
          </button>
          {monthPickerOpen && <div className="month-filter-menu" role="dialog" aria-label="Select invoice month and year">
            <button type="button" onClick={() => { setMonth(""); setPage(1); setMonthPickerOpen(false); }} className={`month-filter-option month-filter-all ${!month ? "is-selected" : ""}`}>{!month ? "All months selected" : "Show all months"}</button>
            <div className="month-filter-wheel-labels"><span>Month</span><span>Year</span></div>
            <div className="month-filter-wheels">
              <div className="month-filter-wheel" role="listbox" aria-label="Month" onWheel={(event) => event.stopPropagation()}>
                {MONTH_CHOICES.map((option) => { const available = MONTH_OPTIONS.some((item) => item.value === `${pickerYear}-${option.value}`); return <button ref={(element) => { monthOptionRefs.current[option.value] = element; }} key={option.value} type="button" disabled={!available} onClick={() => setPickerMonth(option.value)} className={`month-filter-wheel-option ${pickerMonth === option.value ? "is-selected" : ""}`} aria-pressed={pickerMonth === option.value}>{option.label}</button>; })}
              </div>
              <div className="month-filter-wheel" role="listbox" aria-label="Year" onWheel={(event) => event.stopPropagation()}>
                {YEAR_CHOICES.map((year) => <button ref={(element) => { yearOptionRefs.current[year] = element; }} key={year} type="button" onClick={() => selectPickerYear(year)} className={`month-filter-wheel-option ${pickerYear === year ? "is-selected" : ""}`} aria-pressed={pickerYear === year}>{year}</button>)}
              </div>
            </div>
            <button type="button" disabled={!canApplyMonth} onClick={() => { setMonth(pickerValue); setPage(1); setMonthPickerOpen(false); }} className="month-filter-apply">Apply month</button>
          </div>}
        </div>
      </div>

      {isLoading ? <div className="mt-6 space-y-3"><SkeletonLoader className="h-16" /><SkeletonLoader className="h-16" /><SkeletonLoader className="h-16" /></div> : !filtered.length ? <div className="mt-6"><EmptyState title="No invoices found" body="Your admin-assigned invoices will appear here." /></div> : <><div className="portal-desktop-table"><AppTable className="mt-5 min-w-[980px]"><thead><tr><th>Invoice date</th><th>Invoice</th><th>Billing month</th><th>Amount</th><th>Status</th><th className="text-right">Actions</th></tr></thead><tbody>{pageItems.map((invoice) => <InvoiceRow key={invoice.id} invoice={invoice} onOpen={() => setSelected(invoice)} />)}</tbody></AppTable></div><div className="portal-mobile-records mt-5">{pageItems.map((invoice) => <article key={invoice.id} className="portal-mobile-record-card" role="button" tabIndex={0} onClick={() => setSelected(invoice)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") setSelected(invoice); }}><div className="portal-mobile-record-card__top"><div className="min-w-0"><p className="portal-mobile-record-card__title">{invoice.invoice_number}</p><p className="portal-mobile-record-card__muted">{invoice.description}</p></div><StatusBadge status={invoiceDisplayStatus(invoice)} solid /></div><div className="portal-mobile-record-card__meta"><span>{invoice.billing_month ?? "Monthly billing"}</span><span>·</span><span>{formatCurrency(invoice.amount)}</span></div><div className="portal-mobile-record-card__actions"><span className="text-xs text-muted">Due {formatDate(invoice.due_date)}</span><TableActionMenu ariaLabel={`Actions for ${invoice.invoice_number}`} items={[{ label: "View invoice", icon: <ReceiptText size={15} />, onSelect: () => setSelected(invoice) }]} /></div></article>)}</div><div className="mt-4 flex justify-end text-xs text-muted"><div className="flex items-center gap-2"><button type="button" onClick={() => setPage((currentPage) => Math.max(1, currentPage - 1))} disabled={page === 1} className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage-pale text-forest disabled:cursor-not-allowed disabled:opacity-40" aria-label="Previous page"><ChevronLeft size={16} /></button><span className="min-w-16 text-center font-semibold text-ink">Page {page} of {pageCount}</span><button type="button" onClick={() => setPage((currentPage) => Math.min(pageCount, currentPage + 1))} disabled={page === pageCount} className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage-pale text-forest disabled:cursor-not-allowed disabled:opacity-40" aria-label="Next page"><ChevronRight size={16} /></button></div></div></>}
    </Card>

    <Modal open={Boolean(selected)} title={selected?.invoice_number ?? "Invoice"} onClose={() => setSelected(null)} size="lg" className="invoice-modal">
      {selected && <InvoiceTemplate invoice={selected} memberName={profile?.full_name ?? "Member"} memberEmail={profile?.email ?? "—"} memberCompany={profile?.company_name ?? "—"} onInvoiceDownload={() => downloadDocument("Invoice")} onReceiptDownload={() => downloadDocument("Receipt")} />}
    </Modal>
  </div>;
}

function InvoiceRow({ invoice, onOpen }: { invoice: Invoice; onOpen: () => void }) {
  const displayStatus = invoiceDisplayStatus(invoice);
  return <tr><td><div className="leading-none"><span className="block font-semibold leading-4 text-ink">{formatDate(invoice.issue_date)}</span><span className="mt-0 block text-xs leading-4 text-ink">Due {formatDate(invoice.due_date)}</span></div></td><td><div className="min-w-0"><p className="mb-0 font-bold leading-4 text-ink">{invoice.invoice_number}</p><p className="mb-0 mt-0 max-w-[220px] truncate text-xs leading-4 text-muted">{invoice.description}</p></div></td><td>{invoice.billing_month ?? "—"}</td><td className="font-semibold text-ink">{formatCurrency(invoice.amount)}</td><td><StatusBadge status={displayStatus} solid /></td><td><div className="flex items-center justify-end"><TableActionMenu ariaLabel={`Actions for ${invoice.invoice_number}`} items={[{ label: "View invoice", icon: <ReceiptText size={15} />, onSelect: onOpen }]} /></div></td></tr>;
}

function InvoiceTemplate({ invoice, memberName, memberEmail, memberCompany, onInvoiceDownload, onReceiptDownload }: { invoice: Invoice; memberName: string; memberEmail: string; memberCompany: string; onInvoiceDownload: () => void; onReceiptDownload: () => void }) {
  const paymentStatus = invoiceDisplayStatus(invoice);
  const lineItems: InvoiceLineItem[] = invoice.line_items?.length ? invoice.line_items : [{ label: invoice.description, amount: invoice.amount }];

  return <div className="space-y-6">
    <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.14em] text-forest/70">The Cubicle</p><p className="mt-1 text-xs text-muted">Workspace membership invoice</p></div><StatusBadge status={paymentStatus} solid /></div>
    <div className="grid gap-5 rounded-2xl bg-sage-pale p-5 sm:grid-cols-2"><div><p className="text-xs font-semibold text-muted">Billed to</p><p className="mt-1 font-bold text-ink">{memberName}</p><p className="mt-0.5 text-sm text-ink">{memberCompany}</p><p className="mt-0.5 text-xs text-muted">{memberEmail}</p></div><div className="sm:text-right"><p className="text-xs font-semibold text-muted">Invoice details</p><p className="mt-1 font-bold text-ink">{invoice.invoice_number}</p><p className="mt-0.5 text-sm text-ink">Issued {formatDate(invoice.issue_date)}</p><p className="mt-0.5 text-sm text-ink">Due {formatDate(invoice.due_date)}</p></div></div>
    <section><div className="mb-3 flex items-center justify-between gap-3"><h3 className="font-bold text-ink">Invoice breakdown</h3><span className="text-xs text-muted">{invoice.billing_month ?? "Monthly billing"}</span></div><div className="rounded-2xl bg-sage-pale p-4">{lineItems.map((item) => <div key={item.label} className="flex items-center justify-between gap-4 py-2 text-sm"><span className="text-ink">{item.label}</span><span className="font-semibold text-ink">{formatCurrency(item.amount)}</span></div>)}<div className="mt-2 flex items-center justify-between gap-4 border-t border-line pt-3 font-bold text-ink"><span>Total</span><span>{formatCurrency(invoice.amount)}</span></div></div></section>
    <section><div className="mb-3 flex items-center gap-2"><Banknote size={17} className="text-forest" /><h3 className="font-bold text-ink">Payment details</h3></div><div className="grid gap-3 rounded-2xl bg-sage-pale p-4 text-sm sm:grid-cols-2"><Detail label="Bank" value={PAYMENT_DETAILS.bankName} /><Detail label="Account name" value={PAYMENT_DETAILS.accountName} /><Detail label="Account number" value={PAYMENT_DETAILS.accountNumber} /><Detail label="IBAN" value={PAYMENT_DETAILS.iban} /><p className="sm:col-span-2 text-xs leading-5 text-muted">{PAYMENT_DETAILS.cash}</p></div></section>
    <section className="rounded-2xl bg-sage-pale p-4"><div className="flex items-center gap-2 text-sm font-bold text-forest"><CheckCircle2 size={17} />Payment status</div><p className="mt-2 text-sm text-ink">{paymentStatus === "paid" ? `Paid${invoice.paid_at ? ` ${formatDate(invoice.paid_at)}` : ""}${invoice.payment_reference ? ` · Reference ${invoice.payment_reference}` : ""}` : paymentStatus === "pending_confirmation" ? "Payment proof is awaiting confirmation by the workspace billing team." : paymentStatus === "overdue" ? "This invoice is overdue. Please contact the workspace billing team." : "Payment is still outstanding."}</p>{paymentStatus === "paid" && <Button variant="secondary" className="mt-3 w-full" onClick={onReceiptDownload}><ReceiptText size={16} className="mr-2" />Download receipt</Button>}</section>
    <Button variant="secondary" className="w-full" onClick={onInvoiceDownload}><Download size={16} className="mr-2" />Download invoice as PDF</Button>
  </div>;
}

function Detail({ label, value }: { label: string; value: string }) { return <div><p className="text-[11px] font-semibold text-muted">{label}</p><p className="mt-0.5 text-sm font-semibold text-ink">{value}</p></div>; }
