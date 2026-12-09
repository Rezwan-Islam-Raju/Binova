const JSON_TYPES = {
  object: (value) => value !== null && typeof value === "object" && !Array.isArray(value),
  array: Array.isArray,
  string: (value) => typeof value === "string",
  number: (value) => typeof value === "number" && Number.isFinite(value),
  integer: Number.isInteger,
  boolean: (value) => typeof value === "boolean",
};

function resolveSchema(schema, contract, seen = new Set()) {
  if (!schema?.$ref) return schema || {};
  const ref = schema.$ref;
  if (seen.has(ref)) return {};
  seen.add(ref);
  const target = ref.split("/").slice(1).reduce((value, key) => value?.[key], contract);
  return resolveSchema(target, contract, seen);
}

function validateValue(value, schema, contract, location, errors, warnings, depth = 0) {
  if (depth > 20 || !schema) return;
  const resolved = resolveSchema(schema, contract);
  if (value === null) {
    if (resolved.nullable || resolved.anyOf?.some((part) => part.type === "null")
      || (Array.isArray(resolved.type) && resolved.type.includes("null"))) return;
    if (resolved.type) errors.push(`${location}: null is not allowed`);
    return;
  }
  if (resolved.enum && !resolved.enum.includes(value)) {
    errors.push(`${location}: value ${JSON.stringify(value)} is not in ${JSON.stringify(resolved.enum)}`);
  }
  if (resolved.oneOf || resolved.anyOf) {
    const options = resolved.oneOf || resolved.anyOf;
    const candidate = options.map((option) => {
      const optionErrors = [];
      validateValue(value, option, contract, location, optionErrors, [], depth + 1);
      return optionErrors;
    }).find((optionErrors) => optionErrors.length === 0);
    if (!candidate) errors.push(`${location}: value does not match any allowed schema`);
    return;
  }
  const validType = Array.isArray(resolved.type)
    ? resolved.type.some((type) => type !== "null" && JSON_TYPES[type]?.(value))
    : JSON_TYPES[resolved.type]?.(value);
  if (resolved.type && !validType) {
    errors.push(`${location}: expected ${resolved.type}, got ${Array.isArray(value) ? "array" : typeof value}`);
    return;
  }
  if (resolved.type === "object") {
    const required = resolved.required || [];
    for (const key of required) {
      if (!(key in value)) errors.push(`${location}.${key}: required field is missing`);
    }
    for (const [key, child] of Object.entries(resolved.properties || {})) {
      if (key in value) validateValue(value[key], child, contract, `${location}.${key}`, errors, warnings, depth + 1);
    }
    for (const key of Object.keys(value)) {
      if (!(key in (resolved.properties || {})) && resolved.additionalProperties === false) {
        warnings.push(`${location}.${key}: additional field is not in the contract`);
      }
    }
  }
  if (resolved.type === "array" && resolved.items) {
    value.forEach((item, index) => validateValue(item, resolved.items, contract, `${location}[${index}]`, errors, warnings, depth + 1));
  }
}

export function validateResponse({ contract, method, path, status, contentType, body }) {
  const normalizedPath = path.replace(/^\/api\/v1/, "");
  const operationPath = Object.keys(contract.paths || {}).find((candidate) => {
    const route = candidate.replace(/^\/api\/v1/, "");
    const routeRegex = new RegExp(`^${route.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\\\{[^}]+\\\}/g, "[^/]+")}$`);
    return routeRegex.test(normalizedPath);
  });
  if (!operationPath) return { errors: [`No OpenAPI route matches ${method} ${path}`], warnings: [] };
  const operation = contract.paths[operationPath]?.[method.toLowerCase()];
  if (!operation) return { errors: [`No OpenAPI operation matches ${method} ${operationPath}`], warnings: [] };
  const response = operation.responses?.[String(status)] || operation.responses?.[`${Math.floor(status / 100)}XX`] || operation.responses?.default;
  if (!response) return { errors: [`OpenAPI has no ${status} response for ${method} ${operationPath}`], warnings: [] };
  if (status === 204 || body === null || body === undefined) return { errors: [], warnings: [] };
  const mediaType = Object.keys(response.content || {}).find((type) => contentType?.includes(type.split(";")[0]));
  if (!mediaType) {
    return { errors: [`Content-Type ${contentType || "(missing)"} is not documented for ${status}`], warnings: [] };
  }
  const errors = [];
  const warnings = [];
  const schema = response.content[mediaType]?.schema;
  if (schema) validateValue(body, schema, contract, "$", errors, warnings);
  return { errors, warnings };
}

export function contractOperations(contract) {
  return Object.entries(contract.paths || {}).flatMap(([path, methods]) =>
    Object.keys(methods)
      .filter((method) => ["get", "post", "put", "patch", "delete"].includes(method))
      .map((method) => ({ method: method.toUpperCase(), path })),
  );
}
