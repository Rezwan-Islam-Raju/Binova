type ProxyMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

const routeRules: Array<{ method: ProxyMethod; path: RegExp }> = [
  // On-demand search & file downloads (Section 2.5)
  { method: "GET", path: /^products$/ },
  { method: "GET", path: /^customers$/ },
  { method: "GET", path: /^stock$/ },
  { method: "GET", path: /^invoices\/\d+\/pdf$/ },
  { method: "GET", path: /^reports\/(?:sales|profit-loss|due|stock|expenses)$/ },

  // Users & Menu Permissions (Sprint 4)
  { method: "PATCH", path: /^users\/me$/ },
  { method: "POST", path: /^users\/me\/change-password$/ },
  { method: "POST", path: /^users$/ },
  { method: "PATCH", path: /^users\/\d+$/ },
  { method: "DELETE", path: /^users\/\d+$/ },
  { method: "PATCH", path: /^users\/\d+\/status$/ },
  { method: "PUT", path: /^users\/\d+\/menus$/ },

  // Business Settings, Attributes & Categories (Sprint 5)
  { method: "PUT", path: /^business-settings$/ },
  { method: "POST", path: /^business-settings\/logo$/ },
  { method: "DELETE", path: /^business-settings\/logo$/ },
  { method: "POST", path: /^attributes\/(?:units|colors|sizes|weights)$/ },
  { method: "PATCH", path: /^attributes\/(?:units|colors|sizes|weights)\/\d+$/ },
  { method: "DELETE", path: /^attributes\/(?:units|colors|sizes|weights)\/\d+$/ },
  { method: "POST", path: /^categories$/ },
  { method: "PUT", path: /^categories\/reorder$/ },
  { method: "PATCH", path: /^categories\/\d+$/ },
  { method: "DELETE", path: /^categories\/\d+$/ },
  { method: "POST", path: /^categories\/\d+\/image$/ },
  { method: "DELETE", path: /^categories\/\d+\/image$/ },

  // Products (Sprint 6)
  { method: "POST", path: /^products$/ },
  { method: "PUT", path: /^products\/reorder$/ },
  { method: "PATCH", path: /^products\/\d+(?:\/status)?$/ },
  { method: "DELETE", path: /^products\/\d+$/ },
  { method: "POST", path: /^products\/\d+\/image$/ },
  { method: "DELETE", path: /^products\/\d+\/image$/ },

  // Stock FIFO (Sprint 7)
  { method: "POST", path: /^stock\/layers$/ },
  { method: "PATCH", path: /^stock\/layers\/\d+$/ },
  { method: "DELETE", path: /^stock\/layers\/\d+$/ },

  // Customers & Payment Methods (Sprint 8)
  { method: "POST", path: /^customers$/ },
  { method: "PATCH", path: /^customers\/\d+$/ },
  { method: "DELETE", path: /^customers\/\d+$/ },
  { method: "POST", path: /^payment-methods$/ },
  { method: "PATCH", path: /^payment-methods\/\d+$/ },
  { method: "DELETE", path: /^payment-methods\/\d+$/ },

  // Sales Invoices (Sprint 9)
  { method: "POST", path: /^invoices(?:\/preview|\/\d+\/complete)?$/ },
  { method: "PATCH", path: /^invoices\/\d+$/ },
  { method: "DELETE", path: /^invoices\/\d+$/ },

  // Payments (Sprint 10)
  { method: "POST", path: /^payments$/ },
  { method: "PATCH", path: /^payments\/\d+$/ },
  { method: "DELETE", path: /^payments\/\d+$/ },

  // Returns (Sprint 11)
  { method: "POST", path: /^returns(?:\/preview)?$/ },

  // Expenses (Sprint 12)
  { method: "POST", path: /^expense-categories$/ },
  { method: "PUT", path: /^expense-categories\/reorder$/ },
  { method: "PATCH", path: /^expense-categories\/\d+$/ },
  { method: "DELETE", path: /^expense-categories\/\d+$/ },
  { method: "POST", path: /^expenses$/ },
  { method: "PATCH", path: /^expenses\/\d+$/ },
  { method: "DELETE", path: /^expenses\/\d+$/ },
];

export function isAllowedProxyRequest(method: string, path: readonly string[]): boolean {
  if (path.length === 0) return false;
  if (path[0] === "v1") return false;
  const apiPath = path.join("/");
  return routeRules.some((rule) => rule.method === method && rule.path.test(apiPath));
}
