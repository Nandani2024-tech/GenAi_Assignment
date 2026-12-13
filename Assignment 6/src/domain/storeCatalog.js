const DEFAULT_CATALOG = [
  { id: 1, name: "Lenovo IdeaPad", category: "laptop", price: 45000, stock: 8, ram: "8GB" },
  { id: 2, name: "ASUS Vivobook", category: "laptop", price: 55000, stock: 5, ram: "16GB" },
  { id: 3, name: "MacBook Air", category: "laptop", price: 90000, stock: 3, ram: "16GB" },
  { id: 4, name: "Dell Inspiron", category: "laptop", price: 60000, stock: 0, ram: "16GB" },
  { id: 5, name: "Logitech Mouse", category: "accessories", price: 1500, stock: 20 },
  { id: 6, name: "Mechanical Keyboard", category: "accessories", price: 3500, stock: 12 },
];

const CATEGORY_SYNONYMS = {
  laptops: "laptop",
  accessory: "accessories",
};

export function extractRamInGB(ramField) {
  if (typeof ramField !== "string") return null;
  const parsed = ramField.trim().match(/^(\d+(?:\.\d+)?)\s*gb$/i);
  return parsed ? Number(parsed[1]) : null;
}

/**
 * Encapsulates deterministic internal store product lookup, filtering, and stock checks.
 */
export class StoreCatalog {
  constructor(products = DEFAULT_CATALOG) {
    this.items = products.map((p) => ({ ...p }));
  }

  #resolveMatches(query) {
    if (typeof query !== "string" || !query.trim()) return [];
    const normalized = query.trim().toLowerCase();
    const exact = this.items.filter((item) => item.name.toLowerCase() === normalized);
    if (exact.length > 0) return exact;
    return this.items.filter((item) => item.name.toLowerCase().includes(normalized));
  }

  #formatItem(item) {
    return {
      ...item,
      currency: "INR",
      available: item.stock > 0,
    };
  }

  searchProduct(productName) {
    const matches = this.#resolveMatches(productName);
    if (matches.length === 0) {
      return {
        found: false,
        query: typeof productName === "string" ? productName.trim() : "",
        message: "Product not found in store inventory.",
      };
    }

    return {
      found: true,
      currency: "INR",
      product: this.#formatItem(matches[0]),
      ...(matches.length > 1 ? { otherMatches: matches.slice(1).map((m) => this.#formatItem(m)) } : {}),
    };
  }

  filterProducts({ category, maxPrice, minRamGB }) {
    if (typeof category !== "string" || !category.trim()) {
      return { count: 0, products: [], message: "Category is required." };
    }

    const rawCat = category.trim().toLowerCase();
    const targetCategory = CATEGORY_SYNONYMS[rawCat] || rawCat;

    const results = this.items.filter((item) => {
      if (item.category.toLowerCase() !== targetCategory) return false;
      if (maxPrice !== undefined && item.price > maxPrice) return false;
      if (minRamGB !== undefined) {
        const gb = extractRamInGB(item.ram);
        if (gb === null || gb < minRamGB) return false;
      }
      return true;
    });

    return {
      currency: "INR",
      filters: {
        category: targetCategory,
        ...(maxPrice !== undefined ? { maxPrice } : {}),
        ...(minRamGB !== undefined ? { minRamGB } : {}),
      },
      count: results.length,
      products: results.map((item) => this.#formatItem(item)),
    };
  }

  checkStock(productName) {
    const matches = this.#resolveMatches(productName);
    if (matches.length === 0) {
      return {
        found: false,
        query: typeof productName === "string" ? productName.trim() : "",
        message: "Product does not exist in store inventory.",
      };
    }

    const item = matches[0];
    return {
      found: true,
      name: item.name,
      price: item.price,
      currency: "INR",
      stock: item.stock,
      inStock: item.stock > 0,
      availability: item.stock > 0 ? "In stock" : "Out of stock",
    };
  }

  calculateBundle({ selections, budgetLimit }) {
    if (!Array.isArray(selections) || selections.length === 0) {
      return { valid: false, message: "At least one product selection is required." };
    }

    let combinedPrice = 0;
    const breakdown = [];
    let allAvailable = true;

    for (const sel of selections) {
      const matches = this.#resolveMatches(sel.productName);
      if (matches.length === 0) {
        return { valid: false, message: `Unknown product: ${sel.productName}` };
      }

      const product = matches[0];
      const lineTotal = product.price * sel.quantity;
      combinedPrice += lineTotal;
      const inStockForQty = product.stock >= sel.quantity;
      if (!inStockForQty) allAvailable = false;

      breakdown.push({
        productName: product.name,
        unitPrice: product.price,
        quantity: sel.quantity,
        lineTotal,
        stockAvailable: product.stock,
        inStockForQty,
      });
    }

    const summary = {
      valid: true,
      currency: "INR",
      combinedPrice,
      allAvailable,
      breakdown,
    };

    if (budgetLimit !== undefined) {
      const delta = budgetLimit - combinedPrice;
      summary.budgetLimit = budgetLimit;
      summary.withinBudget = delta >= 0;
      summary.remainingBudget = delta;
      summary.exceededBy = delta < 0 ? Math.abs(delta) : 0;
    }

    return summary;
  }
}
