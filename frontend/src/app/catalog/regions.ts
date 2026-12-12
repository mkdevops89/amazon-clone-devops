export const regionNames = {
  NA: "North America",
  EU: "Europe",
  APAC: "Asia-Pacific",
} as const;

export type Region = keyof typeof regionNames;
export const regions: Region[] = ["NA", "EU", "APAC"];
