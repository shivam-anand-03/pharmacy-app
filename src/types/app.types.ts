export type VectorDBMetadata = {
  docId: string;
  text?: string;
  page?: number;
  source?: string;
  section?: string;
  [key: string]: any;
};

export interface ExtractedCompound {
  name: string; // The name of the compound
  molecularFormula: string; // The molecular formula of the compound
  molecularWeight: number; // The molecular weight of the compound
  logP: number; // The logarithm of the partition coefficient (logP) of the compound
  tpsa: number; // The topological polar surface area (TPSA) of the compound
  hBondDonors: number; // The number of hydrogen bond donors in the compound
  hBondAcceptors: number; // The number of hydrogen bond acceptors in the compound
  rotatableBonds: number; // The number of rotatable bonds in the compound
  aromaticRings: number; // The number of aromatic rings in the compound
  ringCount: number; // The number of rings in the compound
  smiles?: string; // The SMILES (Simplified Molecular Input Line Entry System) representation of the compound
  pKa?: number; // The acid dissociation constant (pKa) of the compound
}

