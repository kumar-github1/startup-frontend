import React, { useState, useMemo } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/Card';
import { Button } from '@/components/Button';
import { Input } from '@/components/Form';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, LineChart, Line, Legend } from 'recharts';
import { Scenario } from '@/types';
import { TrendingUp, TrendingDown, Percent, DollarSign, Users, AlertTriangle } from 'lucide-react';

interface WhatIfAnalysisProps {
  baseScenario: Scenario;
  onScenarioChange?: (scenario: Scenario) => void;
}

interface WhatIfScenario {
  id: string;
  name: string;
  changes: {
    esopPoolSize?: number;
    founderEquityAdjustment?: number;
    newFundingAmount?: number;
    newValuation?: number;
  };
  results?: {
    founderDilution: number;
    esopImpact: number;
    totalEquityDistribution: { stakeholder: string; equity: number; type: string }[];
  };
}

export const WhatIfAnalysis: React.FC<WhatIfAnalysisProps> = ({
  baseScenario
}) => {
  const [whatIfScenarios, setWhatIfScenarios] = useState<WhatIfScenario[]>([]);
  const [newScenarioName, setNewScenarioName] = useState('');
  const [selectedChanges, setSelectedChanges] = useState({
    esopPoolSize: baseScenario.initialESOP?.poolSize || 0,
    founderEquityAdjustment: 0,
    newFundingAmount: 0,
    newValuation: 0,
  });

  const calculateWhatIfResults = (changes: WhatIfScenario['changes']): WhatIfScenario['results'] => {
    const currentFounderEquity = baseScenario.founders.reduce((sum, f) => sum + f.currentEquity, 0);
    const currentESOPSize = baseScenario.initialESOP?.poolSize || 0;

    // Calculate founder dilution impact
    let founderDilution = 0;
    if (changes.newFundingAmount && changes.newValuation) {
      const dilutionPercent = (changes.newFundingAmount / changes.newValuation) * 100;
      founderDilution = currentFounderEquity * (dilutionPercent / 100);
    }
    if (changes.founderEquityAdjustment) {
      founderDilution += changes.founderEquityAdjustment;
    }

    // Calculate ESOP impact
    const esopChange = (changes.esopPoolSize || currentESOPSize) - currentESOPSize;
    const esopImpact = esopChange;

    // Total equity distribution after changes
    const finalFounderEquity = Math.max(0, currentFounderEquity - founderDilution);
    const totalEquityDistribution = [
      {
        stakeholder: 'Founders',
        equity: finalFounderEquity,
        type: 'founder'
      },
      {
        stakeholder: 'ESOP',
        equity: changes.esopPoolSize || currentESOPSize,
        type: 'esop'
      },
      {
        stakeholder: 'Investors',
        equity: Math.max(0, 100 - finalFounderEquity - (changes.esopPoolSize || currentESOPSize)),
        type: 'investor'
      }
    ];

    return {
      founderDilution: Math.round(founderDilution * 100) / 100,
      esopImpact: Math.round(esopImpact * 100) / 100,
      totalEquityDistribution
    };
  };

  const addWhatIfScenario = () => {
    if (!newScenarioName.trim()) return;

    const results = calculateWhatIfResults(selectedChanges);
    const newScenario: WhatIfScenario = {
      id: Date.now().toString(),
      name: newScenarioName,
      changes: { ...selectedChanges },
      results
    };

    setWhatIfScenarios(prev => [...prev, newScenario]);
    setNewScenarioName('');
    setSelectedChanges({
      esopPoolSize: baseScenario.initialESOP?.poolSize || 0,
      founderEquityAdjustment: 0,
      newFundingAmount: 0,
      newValuation: 0,
    });
  };

  const removeWhatIfScenario = (id: string) => {
    setWhatIfScenarios(prev => prev.filter(s => s.id !== id));
  };

  const comparisonData = useMemo(() => {
    return [
      {
        name: 'Base Scenario',
        founderEquity: baseScenario.founders.reduce((sum, f) => sum + f.currentEquity, 0),
        esopPool: baseScenario.initialESOP?.poolSize || 0,
      },
      ...whatIfScenarios.map(scenario => ({
        name: scenario.name,
        founderEquity: scenario.results?.totalEquityDistribution.find(d => d.type === 'founder')?.equity || 0,
        esopPool: scenario.results?.totalEquityDistribution.find(d => d.type === 'esop')?.equity || 0,
      }))
    ];
  }, [baseScenario, whatIfScenarios]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-blue-600" />
            What-If Analysis
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-600 mb-6">
            Model different scenarios to understand the impact of various decisions on founder equity, ESOP pools, and exit returns.
          </p>

          {/* Create New What-If Scenario */}
          <div className="bg-gray-50 rounded-lg p-6 mb-6">
            <h3 className="text-lg font-semibold mb-4">Create New Scenario</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
              <Input
                label="Scenario Name"
                value={newScenarioName}
                onChange={(e) => setNewScenarioName(e.target.value)}
                placeholder="e.g., Series A with larger ESOP"
              />
              <Input
                label="ESOP Pool Size (%)"
                type="number"
                step="0.1"
                value={selectedChanges.esopPoolSize}
                onChange={(e) => setSelectedChanges(prev => ({
                  ...prev,
                  esopPoolSize: parseFloat(e.target.value) || 0
                }))}
              />
              <Input
                label="New Funding Amount ($)"
                type="number"
                step="100000"
                value={selectedChanges.newFundingAmount}
                onChange={(e) => setSelectedChanges(prev => ({
                  ...prev,
                  newFundingAmount: parseFloat(e.target.value) || 0
                }))}
              />
              <Input
                label="New Valuation ($)"
                type="number"
                step="1000000"
                value={selectedChanges.newValuation}
                onChange={(e) => setSelectedChanges(prev => ({
                  ...prev,
                  newValuation: parseFloat(e.target.value) || 0
                }))}
              />
              <Input
                label="Founder Equity Adjustment (%)"
                type="number"
                step="0.1"
                value={selectedChanges.founderEquityAdjustment}
                onChange={(e) => setSelectedChanges(prev => ({
                  ...prev,
                  founderEquityAdjustment: parseFloat(e.target.value) || 0
                }))}
                placeholder="+ increases, - decreases"
              />
            </div>

            <Button
              onClick={addWhatIfScenario}
              disabled={!newScenarioName.trim()}
              className="w-full md:w-auto"
            >
              Add What-If Scenario
            </Button>
          </div>

          {/* Scenario Comparison */}
          {whatIfScenarios.length > 0 && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold">Scenario Comparison</h3>

              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={comparisonData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip
                    formatter={(value, name) => [
                      `${value}%`,
                      name === 'founderEquity' ? 'Founder Equity' : 'ESOP Pool'
                    ]}
                  />
                  <Legend />
                  <Bar dataKey="founderEquity" fill="#3B82F6" name="Founder Equity %" />
                  <Bar dataKey="esopPool" fill="#10B981" name="ESOP Pool %" />
                </BarChart>
              </ResponsiveContainer>

            </div>
          )}

          {/* What-If Scenarios List */}
          {whatIfScenarios.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Created Scenarios</h3>

              {whatIfScenarios.map((scenario) => (
                <Card key={scenario.id} className="bg-white border-l-4 border-l-blue-500">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-medium text-lg">{scenario.name}</h4>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => removeWhatIfScenario(scenario.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        Remove
                      </Button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="flex items-center gap-2">
                        <TrendingDown className="h-4 w-4 text-red-500" />
                        <div>
                          <p className="text-sm text-gray-600">Founder Dilution</p>
                          <p className="font-semibold">{scenario.results?.founderDilution}%</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Percent className="h-4 w-4 text-purple-500" />
                        <div>
                          <p className="text-sm text-gray-600">ESOP Impact</p>
                          <p className="font-semibold">{(scenario.results?.esopImpact || 0) > 0 ? '+' : ''}{scenario.results?.esopImpact || 0}%</p>
                        </div>
                      </div>


                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-blue-500" />
                        <div>
                          <p className="text-sm text-gray-600">Final Founder Equity</p>
                          <p className="font-semibold">
                            {scenario.results?.totalEquityDistribution.find(d => d.type === 'founder')?.equity.toFixed(1)}%
                          </p>
                        </div>
                      </div>
                    </div>

                    {scenario.results && (
                      <div className="mt-4 p-3 bg-gray-50 rounded">
                        <h5 className="font-medium mb-2">Changes Applied:</h5>
                        <div className="flex flex-wrap gap-2 text-sm">
                          {scenario.changes.esopPoolSize !== baseScenario.initialESOP?.poolSize && (
                            <span className="bg-purple-100 text-purple-800 px-2 py-1 rounded">
                              ESOP: {scenario.changes.esopPoolSize}%
                            </span>
                          )}
                          {scenario.changes.newFundingAmount && (
                            <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded">
                              Funding: ${scenario.changes.newFundingAmount.toLocaleString()}
                            </span>
                          )}
                          {scenario.changes.newValuation && (
                            <span className="bg-green-100 text-green-800 px-2 py-1 rounded">
                              Valuation: ${scenario.changes.newValuation.toLocaleString()}
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {whatIfScenarios.length === 0 && (
            <div className="text-center py-12">
              <AlertTriangle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No What-If Scenarios Created</h3>
              <p className="text-gray-600">Create your first scenario above to start analyzing different outcomes.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};