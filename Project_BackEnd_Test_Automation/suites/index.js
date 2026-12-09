import { run as system } from "./01-system.js";
import { run as auth } from "./02-auth-register.js";
import { run as settings } from "./03-business-settings.js";
import { run as users } from "./04-users.js";
import { run as menus } from "./05-menus.js";
import { run as attributes } from "./06-attributes.js";
import { run as categories } from "./07-categories.js";
import { run as products } from "./08-products.js";
import { run as stock } from "./09-stock.js";
import { run as customers } from "./10-customers-methods.js";
import { run as invoices } from "./11-invoices.js";
import { run as payments } from "./12-payments.js";
import { run as returns } from "./13-returns.js";
import { run as expenses } from "./14-expenses.js";
import { run as dashboard } from "./15-dashboard.js";
import { run as reports } from "./16-reports.js";
import { run as security } from "./17-security.js";
import { run as reset } from "./18-password-reset.js";
import { run as logout } from "./19-logout.js";

export const suites = [
  { tags: ["system"], run: system },
  { tags: ["auth"], run: auth },
  { tags: ["business-settings"], run: settings },
  { tags: ["users"], run: users },
  { tags: ["menus"], run: menus },
  { tags: ["attributes"], run: attributes },
  { tags: ["categories"], run: categories },
  { tags: ["products"], run: products },
  { tags: ["stock"], run: stock },
  { tags: ["customers", "payment-methods"], run: customers },
  { tags: ["invoices"], run: invoices },
  { tags: ["payments"], run: payments },
  { tags: ["returns"], run: returns },
  { tags: ["expenses"], run: expenses },
  { tags: ["dashboard"], run: dashboard },
  { tags: ["reports"], run: reports },
  { tags: ["security"], run: security },
  { tags: ["password-reset"], run: reset },
  { tags: ["logout"], run: logout },
];
