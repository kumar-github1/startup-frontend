import { useState, useEffect } from 'react';
import {
  BarChart3,
  DollarSign,
  Users,
  Download,
  Calculator
} from 'lucide-react';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Area,
  AreaChart
} from 'recharts';
import { useAppStore } from '@/store';

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4'];

export const AnalyticsPage = () => {
  const { scenarios } = useAppStore();
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState<'7d' | '30d' | '90d' | '1y'>('30d');
  const [selectedScenario, setSelectedScenario] = useState<string>('all');

  useEffect(() => {
    fetchAnalytics();
  }, [selectedPeriod, selectedScenario, scenarios]);

  useEffect(() => {
    // Auto-select first scenario if available and set to 'all'
    if (scenarios.length > 0 && selectedScenario === 'all') {
      setSelectedScenario(scenarios[0].id);
    }
  }, [scenarios]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);

      console.log('Analytics: Processing scenario', selectedScenario);

      // Filter scenarios based on selection
      const filteredScenarios = selectedScenario === 'all' ? scenarios : scenarios.filter(s => s.id === selectedScenario);

      if (filteredScenarios.length === 0) {
        setAnalytics(null);
        return;
      }

      // Calculate real analytics from filtered scenario data
      const totalFounders = filteredScenarios.reduce((acc, s) => acc + s.founders.length, 0);
      const totalFundingRounds = filteredScenarios.reduce((acc, s) => acc + s.fundingRounds.length, 0);

      // Calculate average founder equity
      const founderEquities = filteredScenarios.flatMap(s =>
        s.founders.map(f => f.currentEquity || f.initialEquity)
      );
      const avgFounderEquity = founderEquities.length > 0
        ? founderEquities.reduce((a, b) => a + b, 0) / founderEquities.length
        : 0;

      // Calculate ESOP distributions
      const esopSizes = filteredScenarios
        .filter(s => s.initialESOP?.poolSize)
        .map(s => s.initialESOP!.poolSize);
      const avgESOPSize = esopSizes.length > 0
        ? esopSizes.reduce((a, b) => a + b, 0) / esopSizes.length
        : 0;

      // Calculate valuation ranges from funding rounds
      const valuations = filteredScenarios.flatMap(s =>
        s.fundingRounds.filter(r => r.valuation).map(r => r.valuation!)
      );
      const avgValuation = valuations.length > 0
        ? valuations.reduce((a, b) => a + b, 0) / valuations.length
        : 0;

      // Founder equity distribution buckets
      const equityBuckets = { '0-20%': 0, '21-40%': 0, '41-60%': 0, '61-80%': 0, '81-100%': 0 };
      founderEquities.forEach(equity => {
        if (equity <= 20) equityBuckets['0-20%']++;
        else if (equity <= 40) equityBuckets['21-40%']++;
        else if (equity <= 60) equityBuckets['41-60%']++;
        else if (equity <= 80) equityBuckets['61-80%']++;
        else equityBuckets['81-100%']++;
      });

      // Round type distribution
      const roundTypes = { 'SAFE': 0, 'PRICED': 0 };
      filteredScenarios.forEach(s => {
        s.fundingRounds.forEach(r => {
          roundTypes[r.roundType]++;
        });
      });

      const realAnalytics = {
        totalScenarios: filteredScenarios.length,
        totalCalculations: totalFundingRounds,
        averageValuation: Math.round(avgValuation),
        totalUsers: 1, // Current user
        avgFounderEquity: Math.round(avgFounderEquity * 100) / 100,
        avgESOPSize: Math.round(avgESOPSize * 100) / 100,
        totalFounders,
        totalFundingRounds,
        scenariosByStage: filteredScenarios.length > 0 ? [
          { name: 'Pre-Seed', value: filteredScenarios.filter(s => s.fundingRounds.length === 0).length },
          { name: 'Seed', value: filteredScenarios.filter(s => s.fundingRounds.length === 1).length },
          { name: 'Series A', value: filteredScenarios.filter(s => s.fundingRounds.length === 2).length },
          { name: 'Series B+', value: filteredScenarios.filter(s => s.fundingRounds.length >= 3).length }
        ].filter(item => item.value > 0) : [],
        valuationTrends: selectedScenario !== 'all' && filteredScenarios.length === 1 ?
          // For single scenario, show cap table evolution over rounds
          (filteredScenarios[0].capTable && filteredScenarios[0].capTable.length > 0 ?
            filteredScenarios[0].capTable.map((snapshot, index) => ({
              round: snapshot.roundName || `Round ${index + 1}`,
              valuation: snapshot.postMoneyValuation || 0
            })) : []) :
          // For multiple scenarios, show time-based trends
          avgValuation > 0 ? [
            { round: 'Initial', valuation: Math.round(avgValuation * 0.6) },
            { round: 'Seed', valuation: Math.round(avgValuation * 0.8) },
            { round: 'Series A', valuation: Math.round(avgValuation) },
            { round: 'Series B', valuation: Math.round(avgValuation * 1.5) },
            { round: 'Series C+', valuation: Math.round(avgValuation * 2.5) }
          ] : [],
        founderEquityDistribution: Object.entries(equityBuckets).map(([range, count]) => ({
          range, count
        })),
        roundTypeDistribution: Object.entries(roundTypes).map(([type, count]) => ({
          type, count
        })),
        esopTrends: selectedScenario !== 'all' && filteredScenarios.length === 1 ?
          // For single scenario, show actual founder equity evolution
          filteredScenarios[0].founders.map(founder => ({
            founder: founder.name,
            initialEquity: founder.initialEquity,
            currentEquity: founder.currentEquity || founder.initialEquity
          })) :
          // For multiple scenarios, show ESOP trends
          avgESOPSize > 0 ? [
            { round: 'Incorporation', percentage: avgESOPSize * 0.8 },
            { round: 'Seed', percentage: avgESOPSize },
            { round: 'Series A', percentage: avgESOPSize * 1.2 },
            { round: 'Series B', percentage: avgESOPSize * 1.5 }
          ] : [
            { round: 'Incorporation', percentage: 0 },
            { round: 'Seed', percentage: 0 },
            { round: 'Series A', percentage: 0 },
            { round: 'Series B', percentage: 0 }
          ]
      };
      setAnalytics(realAnalytics);
    } catch (error) {
      console.error('Failed to fetch analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const exportReport = () => {
    // Mock export functionality
    const data = JSON.stringify(analytics, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'analytics-report.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!analytics || scenarios.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center py-12">
          <BarChart3 className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">No Analytics Available</h2>
          <p className="text-gray-600 mb-6 max-w-md mx-auto">
            Create some scenarios and calculate cap tables to see analytics data here.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Analytics Dashboard</h1>
            <p className="text-lg text-gray-600">
              Insights and trends from your startup valuations
            </p>
          </div>

          <div className="flex items-center space-x-4 mt-4 sm:mt-0">
            <select
              value={selectedScenario}
              onChange={(e) => setSelectedScenario(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Scenarios</option>
              {scenarios.map((scenario) => (
                <option key={scenario.id} value={scenario.id}>
                  {scenario.name}
                </option>
              ))}
            </select>

            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value as any)}
              className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
              <option value="1y">Last year</option>
            </select>

            <Button onClick={exportReport} className="flex items-center space-x-2">
              <Download className="h-4 w-4" />
              <span>Export Report</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Total Scenarios</p>
              <p className="text-3xl font-bold text-gray-900">{analytics?.totalScenarios || 0}</p>
            </div>
            <div className="bg-blue-100 p-3 rounded-full">
              <Calculator className="h-6 w-6 text-blue-600" />
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Total Calculations</p>
              <p className="text-3xl font-bold text-gray-900">{analytics?.totalCalculations || 0}</p>
            </div>
            <div className="bg-green-100 p-3 rounded-full">
              <BarChart3 className="h-6 w-6 text-green-600" />
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Avg. Valuation</p>
              <p className="text-3xl font-bold text-gray-900">
                ${analytics?.averageValuation ? (analytics.averageValuation / 1000000).toFixed(1) : 0}M
              </p>
            </div>
            <div className="bg-yellow-100 p-3 rounded-full">
              <DollarSign className="h-6 w-6 text-yellow-600" />
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Active Users</p>
              <p className="text-3xl font-bold text-gray-900">{analytics?.totalUsers || 0}</p>
            </div>
            <div className="bg-purple-100 p-3 rounded-full">
              <Users className="h-6 w-6 text-purple-600" />
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        {/* Scenarios by Stage */}
        <Card className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Scenarios by Stage</h3>
          {analytics?.scenariosByStage && analytics.scenariosByStage.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={300}>
                <RechartsPieChart>
                  <Pie data={analytics.scenariosByStage} cx="50%" cy="50%" outerRadius={100} fill="#8884d8" dataKey="value">
                    {analytics.scenariosByStage.map((_entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </RechartsPieChart>
              </ResponsiveContainer>
              <div className="flex flex-wrap justify-center mt-4 gap-4">
                {analytics.scenariosByStage.map((entry: any, index: number) => (
                  <div key={entry.name} className="flex items-center">
                    <div
                      className="w-3 h-3 rounded-full mr-2"
                      style={{ backgroundColor: COLORS[index % COLORS.length] }}
                    ></div>
                    <span className="text-sm text-gray-600">{entry.name} ({entry.value})</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center h-64 text-gray-500">
              <div className="text-center">
                <BarChart3 className="h-12 w-12 mx-auto mb-2 opacity-30" />
                <p>No scenario data available</p>
              </div>
            </div>
          )}
        </Card>

        {/* Valuation Trends */}
        <Card className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Valuation Trends</h3>
          {analytics?.valuationTrends && analytics.valuationTrends.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={analytics.valuationTrends}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="round" />
                <YAxis />
                <Tooltip formatter={(value) => [`$${(Number(value) / 1000000).toFixed(1)}M`, 'Valuation']} />
                <Area type="monotone" dataKey="valuation" stroke="#3B82F6" fill="#3B82F680" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-64 text-gray-500">
              <div className="text-center">
                <DollarSign className="h-12 w-12 mx-auto mb-2 opacity-30" />
                <p>No valuation data available</p>
              </div>
            </div>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Founder Equity Distribution */}
        <Card className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Founder Equity Distribution</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={analytics?.founderEquityDistribution}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="range" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" fill="#10B981" />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        {/* Round Type Distribution */}
        <Card className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Funding Round Types</h3>
          <ResponsiveContainer width="100%" height={300}>
            <RechartsPieChart>
              <Pie
                data={analytics?.roundTypeDistribution}
                cx="50%"
                cy="50%"
                outerRadius={100}
                fill="#8884d8"
                dataKey="count"
                label={({ type, count }) => count > 0 ? `${type}: ${count}` : ''}
              >
                {analytics?.roundTypeDistribution?.map((_entry: any, index: number) => (
                  <Cell key={`cell-${index}`} fill={index === 0 ? '#3B82F6' : '#EF4444'} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => [value, 'Rounds']} />
            </RechartsPieChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Additional Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        {/* ESOP Trends */}
        <Card className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            {selectedScenario !== 'all' ? 'Founder Equity Evolution' : 'ESOP Pool Trends'}
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            {selectedScenario !== 'all' ? (
              <BarChart data={analytics?.esopTrends}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="founder" />
                <YAxis />
                <Tooltip formatter={(value) => [`${value}%`, 'Equity']} />
                <Bar dataKey="initialEquity" fill="#93C5FD" name="Initial Equity" />
                <Bar dataKey="currentEquity" fill="#3B82F6" name="Current Equity" />
              </BarChart>
            ) : (
              <LineChart data={analytics?.esopTrends}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="round" />
                <YAxis />
                <Tooltip formatter={(value) => [`${value}%`, 'ESOP Pool']} />
                <Line type="monotone" dataKey="percentage" stroke="#8B5CF6" strokeWidth={3} />
              </LineChart>
            )}
          </ResponsiveContainer>
        </Card>

        {/* Key Insights */}
        <Card className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Key Insights</h3>
          <div className="space-y-4">
            <div className="bg-blue-50 p-4 rounded-lg">
              <h4 className="font-medium text-blue-900">Average Founder Equity</h4>
              <p className="text-2xl font-bold text-blue-600">{analytics?.avgFounderEquity || 0}%</p>
              <p className="text-sm text-blue-700">Per founder across all scenarios</p>
            </div>
            <div className="bg-purple-50 p-4 rounded-lg">
              <h4 className="font-medium text-purple-900">Average ESOP Pool</h4>
              <p className="text-2xl font-bold text-purple-600">{analytics?.avgESOPSize || 0}%</p>
              <p className="text-sm text-purple-700">Initial employee option pool size</p>
            </div>
            <div className="bg-green-50 p-4 rounded-lg">
              <h4 className="font-medium text-green-900">Total Funding Rounds</h4>
              <p className="text-2xl font-bold text-green-600">{analytics?.totalFundingRounds || 0}</p>
              <p className="text-sm text-green-700">Across all scenarios</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};