export const TABLES: Record<string, string[]> = {
  products: ["title","category_id","summary","description","features","image","available","featured","published","sort_order"],
  packages: ["product_id","name","price","description","sort_order"],
  categories: ["name","sort_order"],
  pc_builds: ["title","description","usage","cpu","gpu","motherboard","ram","storage","psu","pc_case","cooling","price","image","available","published","sort_order"],
  services: ["title","description","pricing","turnaround","image","available","published","sort_order"],
  portfolio: ["title","service_id","image","published","sort_order"],
  settings: ["key","value"],
  submissions: [],
};
