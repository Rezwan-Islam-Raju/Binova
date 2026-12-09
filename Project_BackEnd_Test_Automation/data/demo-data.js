import { timestampRunId } from "../src/dates.js";

const run = timestampRunId();

export const demo = {
  run,
  business: { name: "Rahman General Store", email: `rahman.${run}@stockbin-demo.com`, password: "Rahman@2026" },
  secondBusiness: { name: "Karim Pharmacy", email: `pharmacy.${run}@stockbin-demo.com`, password: "Pharmacy@2026" },
  manager: { name: "Karim Hossain", email: `karim.${run}@stockbin-demo.com`, password: "Karim@2026" },
  salesman: { name: "Sumon Ahmed", email: `sumon.${run}@stockbin-demo.com`, password: "Sumon@2026" },
  temporaryUser: { name: "Nadia Islam", email: `nadia.${run}@stockbin-demo.com`, password: "Nadia@2026" },
  customers: [
    { name: "Jamal Uddin", phone: "01712345678" },
    { name: "Farida Begum", phone: "01819876543" },
    { name: "Habib Traders", phone: "01911223344" },
    { name: "Test Customer", phone: "01500000000" },
  ],
  categories: ["Rice & Grains", "Cooking Oil", "Beverages", "Personal Care", "Snacks", "Seasonal Items"],
  attributes: {
    units: ["pcs", "kg", "litre", "packet"],
    colors: ["Red", "Green", "Blue", "Purple"],
    sizes: ["Small", "Medium", "Large"],
    weights: ["250g", "500g", "1kg", "5kg"],
  },
  products: [
    { name: "Miniket Rice 5kg", category: "Rice & Grains", unit: "packet", price: "450.00", layers: [[20, 400, -10], [30, 410, -3]] },
    { name: "Soybean Oil 1L", category: "Cooking Oil", unit: "litre", price: "190.00", layers: [[40, 170, -10], [20, 175, -3]] },
    { name: "Mango Juice 250ml", category: "Beverages", unit: "pcs", price: "30.00", layers: [[100, 22, -3]] },
    { name: "Beauty Soap 100g", category: "Personal Care", unit: "pcs", price: "60.00", layers: [[50, 45, -3]] },
    { name: "Potato Chips 50g", category: "Snacks", unit: "packet", price: "20.00", layers: [[8, 14, -3]] },
    { name: "Red Lentil 1kg", category: "Rice & Grains", unit: "kg", price: "140.00", layers: [[25, 120, -3]] },
    { name: "Sample Item", category: "Snacks", unit: "pcs", price: "10.00", layers: [] },
  ],
};
