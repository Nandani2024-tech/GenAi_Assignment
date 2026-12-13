import { tool } from "langchain";
import { z } from "zod";

export function buildCatalogTools(catalog) {
  const searchProductTool = tool(
    async ({ productName }) => {
      console.log(`[NandaniStoreTool] search_product args=${JSON.stringify({ productName })}`);
      return JSON.stringify(catalog.searchProduct(productName));
    },
    {
      name: "search_product",
      description: "Look up an internal store product by name to get its price in INR, category, RAM, and stock.",
      schema: z.object({
        productName: z.string().trim().min(1).describe("Product name to search."),
      }),
    }
  );

  const filterProductsTool = tool(
    async ({ category, maxPrice, minRamGB }) => {
      console.log(
        `[NandaniStoreTool] filter_products args=${JSON.stringify({ category, maxPrice, minRamGB })}`
      );
      return JSON.stringify(catalog.filterProducts({ category, maxPrice, minRamGB }));
    },
    {
      name: "filter_products",
      description:
        "Filter store inventory by category (laptop or accessories), optional inclusive maxPrice in INR, and optional minRamGB.",
      schema: z.object({
        category: z.string().trim().min(1).describe("Product category such as laptop or accessories."),
        maxPrice: z.number().nonnegative().finite().optional().describe("Optional inclusive budget cap in INR."),
        minRamGB: z.number().positive().finite().optional().describe("Optional minimum RAM in GB."),
      }),
    }
  );

  const checkStockTool = tool(
    async ({ productName }) => {
      console.log(`[NandaniStoreTool] check_stock args=${JSON.stringify({ productName })}`);
      return JSON.stringify(catalog.checkStock(productName));
    },
    {
      name: "check_stock",
      description: "Check whether a store product is in stock and its available quantity.",
      schema: z.object({
        productName: z.string().trim().min(1).describe("Product name to check availability."),
      }),
    }
  );

  const calculateBundleTool = tool(
    async ({ selections, budgetLimit }) => {
      console.log(
        `[NandaniStoreTool] calculate_bundle_cost args=${JSON.stringify({ selections, budgetLimit })}`
      );
      return JSON.stringify(catalog.calculateBundle({ selections, budgetLimit }));
    },
    {
      name: "calculate_bundle_cost",
      description:
        "Bonus tool: computes the combined INR cost of multiple selected products, checks stock, and evaluates an optional budgetLimit.",
      schema: z.object({
        selections: z
          .array(
            z.object({
              productName: z.string().trim().min(1).describe("Store product name."),
              quantity: z.number().int().positive().describe("Positive integer quantity."),
            })
          )
          .min(1),
        budgetLimit: z.number().nonnegative().finite().optional().describe("Optional budget limit in INR."),
      }),
    }
  );

  return [
    searchProductTool,
    filterProductsTool,
    checkStockTool,
    calculateBundleTool,
  ];
}
