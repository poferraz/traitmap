export type AssessmentMode = 'short' | 'full';

export interface NormTable {
  mean: number;
  sd: number;
  quantiles: number[]; // 101 points: p0..p100
}

export interface TgaItem {
  index: number;
  id: string;
  number: number;
  code: string;
  text: string;
  reverse: boolean;
  facetId: string;
  traitId: string;
  metaTraitId: string;
  firstLoading: number;
  isShortForm: boolean;
  popMean: number;
  popSd: number;
}

export interface TgaFacet {
  index: number;
  id: string;
  number: number;
  name: string;
  traitId: string;
  metaTraitId: string;
  secondLoading: number;
  itemIds: string[];
  shortItemIds: string[];
  shortFormR: number;
  fullNorm: NormTable;
  shortNorm: NormTable;
  plainSummary: string;
  highPole: string;
  lowPole: string;
}

export interface TgaTrait {
  index: number;
  id: string;
  number: number;
  name: string;
  metaTraitId: string;
  thirdLoading: number;
  facetIds: string[];
  shortFormR: number;
  fullNorm: NormTable;
  shortNorm: NormTable;
  plainSummary: string;
  highPole: string;
  lowPole: string;
}

export interface TgaMetaTrait {
  index: number;
  id: string;
  number: number;
  name: string;
  traitIds: string[];
  shortFormR: number;
  fullNorm: NormTable;
  shortNorm: NormTable;
  plainSummary: string;
  highPole: string;
  lowPole: string;
}

export interface TgaEdge {
  source: string;
  target: string;
  weight: number;
}

export interface TgaModel {
  meta: {
    title: string;
    authors: string;
    journal: string;
    doi: string;
    osfUrl: string;
    license: string;
    sampleSize: number;
    shortFormItems: number;
    fullFormItems: number;
    meanShortFormFacetR: number;
    minShortFormFacetR: number;
  };
  items: TgaItem[];
  facets: TgaFacet[];
  traits: TgaTrait[];
  metaTraits: TgaMetaTrait[];
  edges: {
    facets: TgaEdge[];
    traits: TgaEdge[];
    metaTraits: TgaEdge[];
    items: TgaEdge[];
  };
}

export interface ScoredNode {
  id: string;
  name: string;
  rawScore: number;
  zScore: number;
  percentile: number;
  precision: 'quick' | 'full';
  answeredCount: number;
  totalCount: number;
}

export type PatternKind = 'synergy' | 'tension';

export interface DetectedPattern {
  id: string;
  kind: PatternKind;
  tier: 'facet' | 'trait';
  sourceId: string;
  sourceName: string;
  sourcePercentile: number;
  targetId: string;
  targetName: string;
  targetPercentile: number;
  edgeWeight: number;
  strength: number;
  explanation: string;
}

export interface ProfileResult {
  mode: AssessmentMode;
  answeredCount: number;
  totalTargetCount: number;
  isComplete: boolean;
  facets: Record<string, ScoredNode>;
  traits: Record<string, ScoredNode>;
  metaTraits: Record<string, ScoredNode>;
  patterns: DetectedPattern[];
}
