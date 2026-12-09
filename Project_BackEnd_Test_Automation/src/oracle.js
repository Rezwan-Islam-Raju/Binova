import { addMoney, decimal, multiplyMoney } from "./money.js";

export function invoiceOracle(lines, vatRate, invoiceDiscount = 0) {
  const calculatedLines = lines.map((line) => {
    const gross = multiplyMoney(line.quantity, line.unit_price);
    const discount = decimal(line.line_discount_amount || 0);
    return {
      ...line,
      line_gross: gross,
      line_discount_amount: discount,
      line_total: decimal(gross - discount),
    };
  });
  const subTotal = addMoney(...calculatedLines.map((line) => line.line_total));
  const taxable = decimal(subTotal - invoiceDiscount);
  const vat = decimal((taxable * Number(vatRate)) / 100);
  return {
    lines: calculatedLines,
    sub_total: subTotal,
    invoice_discount_amount: decimal(invoiceDiscount),
    taxable_amount: taxable,
    vat_rate: decimal(vatRate),
    vat_amount: vat,
    grand_total: addMoney(taxable, vat),
  };
}

export function fifoOracle(layers, quantity) {
  let remaining = Number(quantity);
  let cogs = 0;
  const allocations = [];
  const orderedLayers = [...layers].sort((a, b) => a.stock_date.localeCompare(b.stock_date));
  for (const layer of orderedLayers) {
    if (remaining <= 0) break;
    const available = Number(layer.remaining_quantity ?? layer.quantity);
    const used = Math.min(available, remaining);
    if (used > 0) {
      allocations.push({ layer_id: layer.id, quantity: used, cost: multiplyMoney(used, layer.purchase_unit_cost) });
      cogs = addMoney(cogs, multiplyMoney(used, layer.purchase_unit_cost));
      remaining -= used;
    }
  }
  if (remaining > 0) throw new RangeError(`Insufficient stock: ${remaining} units unavailable`);
  return { allocations, cogs };
}

export function paymentStatus(grandTotal, returnAmount, paidAmount, refundAmount) {
  const due = decimal(grandTotal - returnAmount - (paidAmount - refundAmount));
  if (due <= 0 && returnAmount > 0) return { status: "settled", due };
  if (due <= 0) return { status: "paid", due: 0 };
  return { status: paidAmount > 0 ? "partial" : "unpaid", due };
}

export function returnValueOracle({ lineTotal, quantity, returnedQuantity, grandTotal, subTotal }) {
  if (Number(quantity) <= 0 || Number(subTotal) <= 0) return 0;
  return decimal((Number(lineTotal) / Number(quantity)) * Number(returnedQuantity) * (Number(grandTotal) / Number(subTotal)));
}

export function calculateStock(layers) {
  return decimal(layers.reduce((total, layer) => total + Number(layer.remaining_quantity), 0));
}
