import { useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Trash2, Calculator } from 'lucide-react';
import { Button } from './Button';
import { Input, Select, Textarea } from './Form';
import { Card, CardContent, CardHeader, CardTitle } from './Card';
import { CreateScenarioRequest, FundingRound } from '@/types';
import toast from 'react-hot-toast';

// Zod schemas for form validation
const FounderSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  role: z.enum(['CEO', 'CTO', 'Co-Founder', 'Other']).optional(),
  initialEquity: z.number().min(0.01, 'Must be at least 0.01%').max(100, 'Cannot exceed 100%'),
});

const ESOPSchema = z.object({
  poolSize: z.number()
    .min(0, 'Pool size cannot be negative')
    .max(50, 'Pool size cannot exceed 50%')
    .refine((val) => val <= 30 || val === 0, {
      message: 'ESOP pools above 30% are uncommon and may concern investors'
    }),
  isPreMoney: z.boolean(),
});

const ScenarioFormSchema = z.object({
  name: z.string().min(1, 'Scenario name is required'),
  description: z.string().optional(),
  founders: z.array(FounderSchema).min(1, 'At least one founder is required'),
  initialESOP: ESOPSchema.optional(),
}).refine(
  (data) => {
    const foundersEquity = data.founders.reduce((sum, founder) => sum + founder.initialEquity, 0);
    const esopEquity = data.initialESOP?.poolSize || 0;

    // If no ESOP is specified, allow founder equity to equal 100%
    // If ESOP is specified, total must equal 100%
    if (!data.initialESOP || !data.initialESOP.poolSize || data.initialESOP.poolSize === 0) {
      return Math.abs(foundersEquity - 100) < 0.01;
    }

    return Math.abs(foundersEquity + esopEquity - 100) < 0.01;
  },
  {
    message: 'Total equity must equal 100%. Either founder equity alone or founder equity plus ESOP must total 100%',
    path: ['founders']
  }
);

const FundingRoundSchema = z.object({
  name: z.string().min(1, 'Round name is required'),
  roundType: z.enum(['SAFE', 'PRICED']),
  capitalRaised: z.number().positive('Capital raised must be positive'),
  valuation: z.number().positive().optional(),
  isPreMoney: z.boolean(),
  safeTerms: z.object({
    valuationCap: z.number().positive().optional(),
    discount: z.number().min(0).max(100).optional(),
  }).optional(),
  esopAdjustment: z.object({
    newPoolSize: z.number().min(0).max(100),
    isPreMoney: z.boolean(),
  }).optional(),
  investorName: z.string().min(1, 'Investor name is required'),
  date: z.string(),
});

type ScenarioFormData = z.infer<typeof ScenarioFormSchema>;
type RoundFormData = z.infer<typeof FundingRoundSchema>;

interface ScenarioBuilderProps {
  onScenarioCreate: (scenario: CreateScenarioRequest) => Promise<any>;
  onCalculate: (scenarioId: string, rounds: FundingRound[]) => Promise<void>;
  initialScenario?: any;
  isLoading?: boolean;
}

export const ScenarioBuilder = ({ 
  onScenarioCreate, 
  onCalculate, 
  initialScenario,
  isLoading = false 
}: ScenarioBuilderProps) => {
  const [activeTab, setActiveTab] = useState<'setup' | 'rounds'>('setup');
  const [fundingRounds, setFundingRounds] = useState<RoundFormData[]>([]);
  const [scenarioId, setScenarioId] = useState<string | null>(initialScenario?.id || null);

  // Scenario setup form
  const {
    register: registerScenario,
    control: controlScenario,
    handleSubmit: handleSubmitScenario,
    formState: { errors: scenarioErrors },
    watch: watchScenario,
  } = useForm<ScenarioFormData>({
    resolver: zodResolver(ScenarioFormSchema),
    defaultValues: {
      name: initialScenario?.name || '',
      description: initialScenario?.description || '',
      founders: initialScenario?.founders || [{ name: '', role: 'CEO', initialEquity: 100 }],
      initialESOP: initialScenario?.initialESOP || undefined,
    },
  });

  const {
    fields: founderFields,
    append: appendFounder,
    remove: removeFounder,
  } = useFieldArray({
    control: controlScenario,
    name: 'founders',
  });

  // Funding round form
  const {
    register: registerRound,
    handleSubmit: handleSubmitRound,
    formState: { errors: roundErrors },
    reset: resetRound,
    watch: watchRound,
  } = useForm<RoundFormData>({
    resolver: zodResolver(FundingRoundSchema),
    defaultValues: {
      name: '',
      roundType: 'PRICED',
      capitalRaised: 0,
      isPreMoney: true,
      investorName: '',
      date: new Date().toISOString().split('T')[0],
    },
  });

  const watchedRoundType = watchRound('roundType');
  const watchedFounders = watchScenario('founders');
  const watchedESOP = watchScenario('initialESOP');

  // Calculate total equity for validation
  const totalEquity = (watchedFounders || []).reduce((sum, founder) => 
    sum + (founder?.initialEquity || 0), 0
  ) + (watchedESOP?.poolSize || 0);

  const onSubmitScenario = async (data: ScenarioFormData) => {
    try {
      console.log('Form data being submitted:', data);

      // Clean up the data - ensure ESOP is included only if it has a poolSize > 0
      const cleanData = {
        ...data,
        initialESOP: data.initialESOP && data.initialESOP.poolSize > 0 ? data.initialESOP : undefined
      };

      console.log('Cleaned data being sent to API:', cleanData);

      const scenario = await onScenarioCreate(cleanData);
      if (scenario && scenario.id) {
        setScenarioId(scenario.id);
      }
      setActiveTab('rounds');
      toast.success('Scenario created successfully!');
    } catch (error) {
      console.error('Error creating scenario:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to create scenario';
      toast.error(errorMessage);
    }
  };

  const onSubmitRound = (data: RoundFormData) => {
    const newRound: RoundFormData = {
      ...data,
      id: `round-${Date.now()}`,
    } as RoundFormData;

    setFundingRounds(prev => [...prev, newRound]);
    resetRound();
    toast.success('Funding round added!');
  };

  const removeRound = (index: number) => {
    setFundingRounds(prev => prev.filter((_, i) => i !== index));
    toast.success('Funding round removed');
  };

  const handleCalculate = async () => {
    if (!scenarioId) {
      toast.error('Please create a scenario first');
      return;
    }

    try {
      await onCalculate(scenarioId, fundingRounds as FundingRound[]);
      toast.success('Cap table calculated successfully!');
    } catch (error) {
      console.error('Error calculating cap table:', error);
      toast.error('Failed to calculate cap table');
    }
  };

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('setup')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'setup'
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Scenario Setup
          </button>
          <button
            onClick={() => setActiveTab('rounds')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'rounds'
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Funding Rounds ({fundingRounds.length})
          </button>
        </nav>
      </div>

      {/* Scenario Setup Tab */}
      {activeTab === 'setup' && (
        <form onSubmit={handleSubmitScenario(onSubmitScenario)} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                label="Scenario Name"
                {...registerScenario('name')}
                error={scenarioErrors.name?.message}
                placeholder="e.g., SaaS Startup Series A"
              />
              
              <Textarea
                label="Description (Optional)"
                {...registerScenario('description')}
                error={scenarioErrors.description?.message}
                placeholder="Brief description of the scenario..."
                rows={3}
              />
            </CardContent>
          </Card>

          {/* Founders Section */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Founders</CardTitle>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => appendFounder({ name: '', role: 'Co-Founder', initialEquity: 0 })}
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add Founder
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {founderFields.map((field, index) => (
                  <div key={field.id} className="grid grid-cols-12 gap-4 items-end">
                    <div className="col-span-4">
                      <Input
                        label={`Founder ${index + 1} Name`}
                        {...registerScenario(`founders.${index}.name`)}
                        error={scenarioErrors.founders?.[index]?.name?.message}
                        placeholder="Founder name"
                      />
                    </div>
                    <div className="col-span-3">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                      <select
                        {...registerScenario(`founders.${index}.role`)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                      >
                        <option value="CEO">CEO</option>
                        <option value="CTO">CTO</option>
                        <option value="Co-Founder">Co-Founder</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div className="col-span-3">
                      <Input
                        label="Equity %"
                        type="number"
                        step="0.01"
                        {...registerScenario(`founders.${index}.initialEquity`, { valueAsNumber: true })}
                        error={scenarioErrors.founders?.[index]?.initialEquity?.message}
                        placeholder="50.00"
                      />
                    </div>
                    <div className="col-span-2 flex justify-end">
                      {founderFields.length > 1 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => removeFounder(index)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* ESOP Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                Employee Stock Option Pool (ESOP)
                <div className="group relative">
                  <svg
                    className="w-4 h-4 text-gray-400 cursor-help"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                  </svg>
                  <div className="invisible group-hover:visible absolute z-10 w-64 p-2 mt-2 text-sm text-white bg-gray-800 rounded-lg shadow-lg -right-4">
                    Stock option pool reserved for employees. Pre-money pools dilute existing shareholders proportionally, while post-money pools primarily dilute new investors.
                  </div>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Input
                    label="ESOP Pool Size (%)"
                    type="number"
                    step="0.01"
                    min="0"
                    max="50"
                    {...registerScenario('initialESOP.poolSize', { valueAsNumber: true })}
                    error={scenarioErrors.initialESOP?.poolSize?.message}
                    placeholder="10.00"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Typical range: 10-20% for early stage startups
                  </p>
                </div>
                <div>
                  <Select
                    label="ESOP Timing"
                    {...registerScenario('initialESOP.isPreMoney', {
                      setValueAs: (v) => v === 'true'
                    })}
                    options={[
                      { value: 'true', label: 'Pre-money (founders dilute)' },
                      { value: 'false', label: 'Post-money (investors dilute)' },
                    ]}
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Pre-money is more founder-friendly but less common
                  </p>
                </div>
              </div>

              {/* ESOP Impact Visualization */}
              {watchedESOP?.poolSize && (
                <div className="bg-gray-50 rounded-lg p-4">
                  <h4 className="font-medium text-sm text-gray-700 mb-3">ESOP Impact Preview</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-blue-600">
                        {watchedESOP.poolSize}%
                      </div>
                      <div className="text-gray-600">Pool Size</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-green-600">
                        {watchedESOP.isPreMoney ? 'Pre' : 'Post'}-Money
                      </div>
                      <div className="text-gray-600">Timing</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-purple-600">
                        {(100 - watchedESOP.poolSize - (totalEquity - watchedESOP.poolSize)).toFixed(1)}%
                      </div>
                      <div className="text-gray-600">Available for Investment</div>
                    </div>
                  </div>

                  {watchedESOP.poolSize > 25 && (
                    <div className="mt-3 p-2 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-800">
                      ⚠️ ESOP pools above 25% are uncommon and may signal issues to investors
                    </div>
                  )}

                  {watchedESOP.poolSize < 5 && (totalEquity - watchedESOP.poolSize) < 95 && (
                    <div className="mt-3 p-2 bg-blue-50 border border-blue-200 rounded text-xs text-blue-800">
                      💡 Consider increasing ESOP pool to attract quality talent (typically 10-20%)
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Equity Summary */}
          <Card>
            <CardContent>
              <div className="mb-3">
                <h4 className="font-medium text-gray-900 mb-1">Equity Distribution</h4>
                <p className="text-sm text-gray-600">
                  Total equity must equal 100%. You can distribute 100% among founders only, or include an ESOP pool.
                </p>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-medium">Total Equity Allocated:</span>
                <span className={`font-bold ${
                  Math.abs(totalEquity - 100) < 0.01 ? 'text-green-600' : 'text-red-600'
                }`}>
                  {totalEquity.toFixed(2)}%
                </span>
              </div>
              {Math.abs(totalEquity - 100) >= 0.01 && (
                <p className="text-sm text-red-600 mt-1">
                  Total equity must equal 100%. Current: {totalEquity.toFixed(2)}%
                  {totalEquity < 100 && ` (${(100 - totalEquity).toFixed(2)}% remaining)`}
                  {totalEquity > 100 && ` (${(totalEquity - 100).toFixed(2)}% over)`}
                </p>
              )}
            </CardContent>
          </Card>

          <Button type="submit" size="lg" isLoading={isLoading}>
            Create Scenario & Continue
          </Button>
        </form>
      )}

      {/* Funding Rounds Tab */}
      {activeTab === 'rounds' && (
        <div className="space-y-6">
          {/* Add Round Form */}
          <Card>
            <CardHeader>
              <CardTitle>Add Funding Round</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmitRound(onSubmitRound)} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="Round Name"
                    {...registerRound('name')}
                    error={roundErrors.name?.message}
                    placeholder="e.g., Seed, Series A"
                  />
                  
                  <Select
                    label="Round Type"
                    {...registerRound('roundType')}
                    options={[
                      { value: 'PRICED', label: 'Priced Round' },
                      { value: 'SAFE', label: 'SAFE' },
                    ]}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="Capital Raised ($)"
                    type="number"
                    {...registerRound('capitalRaised', { valueAsNumber: true })}
                    error={roundErrors.capitalRaised?.message}
                    placeholder="1000000"
                  />
                  
                  <Input
                    label="Investor Name"
                    {...registerRound('investorName')}
                    error={roundErrors.investorName?.message}
                    placeholder="VC Fund Name"
                  />
                </div>

                {watchedRoundType === 'PRICED' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input
                      label="Valuation ($)"
                      type="number"
                      {...registerRound('valuation', { valueAsNumber: true })}
                      error={roundErrors.valuation?.message}
                      placeholder="10000000"
                    />
                    
                    <Select
                      label="Valuation Type"
                      {...registerRound('isPreMoney', { 
                        setValueAs: (v) => v === 'true' 
                      })}
                      options={[
                        { value: 'true', label: 'Pre-money' },
                        { value: 'false', label: 'Post-money' },
                      ]}
                    />
                  </div>
                )}

                {watchedRoundType === 'SAFE' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input
                      label="Valuation Cap ($)"
                      type="number"
                      {...registerRound('safeTerms.valuationCap', { valueAsNumber: true })}
                      placeholder="5000000"
                    />
                    
                    <Input
                      label="Discount (%)"
                      type="number"
                      step="0.01"
                      {...registerRound('safeTerms.discount', { valueAsNumber: true })}
                      placeholder="20"
                    />
                  </div>
                )}

                <Input
                  label="Date"
                  type="date"
                  {...registerRound('date')}
                  error={roundErrors.date?.message}
                />

                <Button type="submit" variant="outline">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Round
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Rounds List */}
          {fundingRounds.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Funding Rounds ({fundingRounds.length})</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {fundingRounds.map((round, index) => (
                    <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div>
                        <h4 className="font-medium">{round.name}</h4>
                        <p className="text-sm text-gray-600">
                          {round.roundType} • ${round.capitalRaised.toLocaleString()} • {round.investorName}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeRound(index)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Calculate Button */}
          <div className="flex justify-center">
            <Button
              onClick={handleCalculate}
              size="lg"
              isLoading={isLoading}
              disabled={fundingRounds.length === 0}
            >
              <Calculator className="h-5 w-5 mr-2" />
              Calculate Cap Table
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};