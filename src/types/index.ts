// Types shared between frontend and backend
export interface Founder {
  id: string;
  name: string;
  role?: 'CEO' | 'CTO' | 'Co-Founder' | 'Other';
  initialEquity: number;
  currentShares: number;
  currentEquity: number;
}

export interface ESOP {
  poolSize: number;
  isPreMoney: boolean;
  allocatedShares: number;
  availableShares: number;
}

export interface InvestorStake {
  investorName: string;
  shares: number;
  equity: number;
  roundId: string;
}

export interface SAFETerms {
  valuationCap?: number;
  discount?: number;
  mfn?: boolean;
}

export interface FundingRound {
  id: string;
  name: string;
  roundType: 'SAFE' | 'PRICED';
  capitalRaised: number;
  valuation?: number;
  isPreMoney: boolean;
  safeTerms?: SAFETerms;
  esopAdjustment?: {
    newPoolSize: number;
    isPreMoney: boolean;
  };
  founderSecondary?: {
    founderId: string;
    sharesAmount: number;
  }[];
  date: string;
  investorName: string;
}

export interface CapTableEntry {
  stakeholder: string;
  stakeholderType: 'founder' | 'esop' | 'investor';
  shares: number;
  equity: number;
  roundId?: string;
}

export interface CapTableSnapshot {
  roundId: string;
  roundName: string;
  preMoneyValuation: number;
  postMoneyValuation: number;
  entries: CapTableEntry[];
  totalShares: number;
}

export interface ExitScenario {
  exitValuation: number;
  returns: {
    stakeholder: string;
    stakeholderType: 'founder' | 'esop' | 'investor';
    equity: number;
    cashReturn: number;
  }[];
}

export interface Scenario {
  id: string;
  name: string;
  description: string;
  founders: Founder[];
  initialESOP?: ESOP;
  fundingRounds: FundingRound[];
  capTable: CapTableSnapshot[];
  exitScenarios: ExitScenario[];
  createdAt: string;
  updatedAt: string;
}

export interface CalculationResult {
  scenario: Scenario;
  capTable: CapTableSnapshot[];
  dilutionAnalysis: {
    founderId: string;
    founderName: string;
    initialEquity: number;
    finalEquity: number;
    totalDilution: number;
    roundByRoundDilution: {
      roundId: string;
      roundName: string;
      equityBefore: number;
      equityAfter: number;
      dilution: number;
    }[];
  }[];
  validationErrors: string[];
}

// API Request/Response types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface CreateScenarioRequest {
  name: string;
  description?: string;
  founders: Omit<Founder, 'id' | 'currentShares' | 'currentEquity'>[];
  initialESOP?: Omit<ESOP, 'allocatedShares' | 'availableShares'>;
}

export interface UpdateScenarioRequest extends Partial<CreateScenarioRequest> {
  fundingRounds?: FundingRound[];
}

export interface CalculateRequest {
  scenarioId: string;
  fundingRounds: FundingRound[];
}

export interface ExitSimulationRequest {
  scenarioId: string;
  exitValuation: number;
}

export interface AuditLogEntry {
  id: string;
  scenarioId: string;
  userId: string;
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'CALCULATE' | 'EXPORT' | 'VIEW';
  entity: 'SCENARIO' | 'FOUNDER' | 'FUNDING_ROUND' | 'ESOP' | 'CAP_TABLE' | 'EXIT_ANALYSIS' | 'WHAT_IF';
  entityId?: string;
  changes?: {
    field: string;
    oldValue: any;
    newValue: any;
  }[];
  metadata?: {
    userAgent?: string;
    ipAddress?: string;
    timestamp: string;
    duration?: number;
    success: boolean;
    error?: string;
  };
  timestamp: string;
  description: string;
}

export interface CalculationLog {
  id: string;
  scenarioId: string;
  userId: string;
  calculationType: 'CAP_TABLE' | 'DILUTION' | 'EXIT_RETURNS' | 'WHAT_IF' | 'ESOP_ADJUSTMENT';
  inputs: {
    [key: string]: any;
  };
  outputs: {
    [key: string]: any;
  };
  formula?: string;
  executionTime: number; // milliseconds
  timestamp: string;
  version: string; // calculation engine version
  success: boolean;
  error?: string;
}

// UI-specific types
export interface ChartDataPoint {
  round: string;
  [key: string]: string | number;
}

export interface TooltipConfig {
  title: string;
  content: string;
  position?: 'top' | 'bottom' | 'left' | 'right';
}

export interface FormErrors {
  [key: string]: string | FormErrors;
}

// User types
export interface User {
  id: string;
  name: string;
  email: string;
  company: string;
  role: string;
}

// Store types
export interface AppState {
  // Authentication
  user: User | null;

  // Current scenario
  currentScenario: Scenario | null;
  scenarios: Scenario[];

  // Loading states
  isLoading: boolean;
  isCalculating: boolean;
  isSaving: boolean;

  // UI state
  activeTab: 'setup' | 'rounds' | 'results' | 'charts';
  showMobileMenu: boolean;

  // Error handling
  error: string | null;
  validationErrors: string[];

  // Auth Actions
  login: (user: User) => void;
  logout: () => void;

  // Actions
  setCurrentScenario: (scenario: Scenario | null) => void;
  setScenarios: (scenarios: Scenario[]) => void;
  addScenario: (scenario: Scenario) => void;
  updateScenario: (scenario: Scenario) => void;
  deleteScenario: (id: string) => void;
  setLoading: (loading: boolean) => void;
  setCalculating: (calculating: boolean) => void;
  setSaving: (saving: boolean) => void;
  setActiveTab: (tab: AppState['activeTab']) => void;
  setShowMobileMenu: (show: boolean) => void;
  setError: (error: string | null) => void;
  setValidationErrors: (errors: string[]) => void;
  clearErrors: () => void;
}