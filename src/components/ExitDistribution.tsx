import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/Card';
import { ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Scenario } from '@/types';
import { Users, Percent, TrendingUp } from 'lucide-react';

interface ExitDistributionProps {
  scenario: Scenario;
}

export const ExitDistribution: React.FC<ExitDistributionProps> = ({ scenario }) => {
  // Calculate current equity distribution without exit calculations
  const currentEquityData = [
    {
      name: 'Founders',
      value: scenario.founders.reduce((sum, f) => sum + f.currentEquity, 0),
      color: '#3B82F6'
    },
    {
      name: 'ESOP Pool',
      value: scenario.initialESOP?.poolSize || 0,
      color: '#10B981'
    },
    {
      name: 'Investors',
      value: Math.max(0, 100 - scenario.founders.reduce((sum, f) => sum + f.currentEquity, 0) - (scenario.initialESOP?.poolSize || 0)),
      color: '#EF4444'
    }
  ].filter(item => item.value > 0);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Percent className="h-5 w-5 text-blue-600" />
            Current Equity Distribution
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-600 mb-6">
            Current ownership breakdown of your scenario based on funding rounds and founder equity.
          </p>

          {/* Summary Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6 mb-6">
            <Card>
              <CardContent className="p-4 text-center">
                <Users className="h-6 w-6 text-green-600 mx-auto mb-2" />
                <p className="text-sm text-gray-600">Founders</p>
                <p className="text-xl font-bold">{scenario.founders.length}</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4 text-center">
                <TrendingUp className="h-6 w-6 text-purple-600 mx-auto mb-2" />
                <p className="text-sm text-gray-600">Total Funding</p>
                <p className="text-xl font-bold">${(scenario.fundingRounds.reduce((sum, r) => sum + r.capitalRaised, 0) / 1000000).toFixed(1)}M</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4 text-center">
                <Percent className="h-6 w-6 text-orange-600 mx-auto mb-2" />
                <p className="text-sm text-gray-600">ESOP Pool</p>
                <p className="text-xl font-bold">{scenario.initialESOP?.poolSize || 0}%</p>
              </CardContent>
            </Card>
          </div>

          {/* Current Equity Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Current Ownership Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={currentEquityData}
                      cx="50%"
                      cy="50%"
                      outerRadius={100}
                      dataKey="value"
                      label={({ name, value }) => `${name}: ${value.toFixed(1)}%`}
                    >
                      {currentEquityData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>

                <div className="space-y-4">
                  <h4 className="font-medium text-gray-900">Stakeholder Breakdown</h4>
                  {currentEquityData.map((item) => (
                    <div key={item.name} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-4 h-4 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="text-gray-700">{item.name}</span>
                      </div>
                      <span className="font-semibold text-gray-900">{item.value.toFixed(1)}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Founder Details */}
          {scenario.founders.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Founder Equity Details</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="table-container">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="text-left p-3">Founder</th>
                        <th className="text-right p-3">Current Equity %</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {scenario.founders.map((founder, index) => (
                        <tr key={founder.id || index} className="hover:bg-gray-50">
                          <td className="p-3 font-medium">
                            <div className="flex items-center gap-2">
                              <div className="w-3 h-3 rounded-full bg-blue-500" />
                              {founder.name}
                            </div>
                          </td>
                          <td className="p-3 text-right font-semibold">
                            {founder.currentEquity.toFixed(2)}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>
    </div>
  );
};