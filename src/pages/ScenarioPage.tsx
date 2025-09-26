import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, TrendingUp, BarChart3, Calculator, FileText, DollarSign, Share2, Copy, Download, ChevronDown } from 'lucide-react';
import { useAppStore } from '@/store';
import { useState, useEffect } from 'react';
import { WhatIfAnalysis } from '@/components/WhatIfAnalysis';
import { ExitDistribution } from '@/components/ExitDistribution';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/Card';
import { CapTable } from '@/components/CapTable';
import { Scenario } from '@/types';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  BarChart,
  Bar
} from 'recharts';

type TabType = 'overview' | 'captable' | 'whatif' | 'exit' | 'charts';

export const ScenarioPage = () => {
  const { id } = useParams<{ id: string }>();
  const { scenarios, setCurrentScenario } = useAppStore();
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);

  useEffect(() => {
    const foundScenario = scenarios.find(s => s.id === id);
    if (foundScenario) {
      setScenario(foundScenario);
      setCurrentScenario(foundScenario);
    } else {
      // Mock scenario if not found
      const mockScenario: Scenario = {
        id: id || '1',
        name: `Demo Scenario ${id}`,
        description: 'A sample startup valuation scenario',
        founders: [
          { id: '1', name: 'John Doe', role: 'CEO', initialEquity: 40, currentShares: 4000000, currentEquity: 35 },
          { id: '2', name: 'Jane Smith', role: 'CTO', initialEquity: 30, currentShares: 3000000, currentEquity: 25 }
        ],
        initialESOP: { poolSize: 15, isPreMoney: true, allocatedShares: 1500000, availableShares: 1500000 },
        fundingRounds: [
          {
            id: '1',
            name: 'Seed Round',
            roundType: 'PRICED',
            capitalRaised: 2000000,
            valuation: 10000000,
            isPreMoney: true,
            date: '2023-06-01',
            investorName: 'Acme Ventures'
          }
        ],
        capTable: [
          {
            roundId: 'initial',
            roundName: 'Initial',
            preMoneyValuation: 0,
            postMoneyValuation: 0,
            totalShares: 10000000,
            entries: [
              { stakeholder: 'John Doe', stakeholderType: 'founder', shares: 4000000, equity: 40 },
              { stakeholder: 'Jane Smith', stakeholderType: 'founder', shares: 3000000, equity: 30 },
              { stakeholder: 'ESOP Pool', stakeholderType: 'esop', shares: 1500000, equity: 15 }
            ]
          }
        ],
        exitScenarios: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      setScenario(mockScenario);
    }
  }, [id, scenarios, setCurrentScenario]);

  const handleShareScenario = async () => {
    const shareableLink = `${window.location.origin}/scenarios/${id}`;
    try {
      await navigator.clipboard.writeText(shareableLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy link:', err);
    }
  };

  const generateShareableJSON = () => {
    if (!scenario) return '';

    const shareableData = {
      scenario: {
        name: scenario.name,
        description: scenario.description,
        founders: scenario.founders,
        initialESOP: scenario.initialESOP,
        fundingRounds: scenario.fundingRounds,
      },
      createdAt: new Date().toISOString(),
      sharedFrom: window.location.origin,
    };

    return JSON.stringify(shareableData, null, 2);
  };

  const downloadShareableScenario = () => {
    const jsonData = generateShareableJSON();
    const blob = new Blob([jsonData], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${scenario?.name.replace(/\s+/g, '_').toLowerCase()}_scenario.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const generateCapTableCSV = () => {
    if (!scenario || scenario.capTable.length === 0) return '';

    const latestCapTable = scenario.capTable[scenario.capTable.length - 1];
    const headers = ['Stakeholder', 'Type', 'Shares', 'Equity %'];
    const rows = latestCapTable.entries.map(entry => [
      entry.stakeholder,
      entry.stakeholderType,
      entry.shares.toString(),
      entry.equity.toFixed(2) + '%'
    ]);

    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');

    return csvContent;
  };

  const generateDilutionAnalysisCSV = () => {
    if (!scenario) return '';

    const headers = ['Round', 'Founder', 'Equity Before %', 'Equity After %', 'Dilution %'];
    const rows: string[][] = [];

    scenario.founders.forEach(founder => {
      scenario.capTable.forEach((snapshot, index) => {
        if (index === 0) return; // Skip initial

        const founderEntry = snapshot.entries.find(
          entry => entry.stakeholderType === 'founder' && entry.stakeholder === founder.name
        );

        const previousSnapshot = scenario.capTable[index - 1];
        const previousEntry = previousSnapshot.entries.find(
          entry => entry.stakeholderType === 'founder' && entry.stakeholder === founder.name
        );

        const equityBefore = previousEntry?.equity || 0;
        const equityAfter = founderEntry?.equity || 0;
        const dilution = equityBefore - equityAfter;

        rows.push([
          snapshot.roundName,
          founder.name,
          equityBefore.toFixed(2) + '%',
          equityAfter.toFixed(2) + '%',
          dilution.toFixed(2) + '%'
        ]);
      });
    });

    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');

    return csvContent;
  };

  const generateComprehensiveReport = () => {
    if (!scenario) return '';

    const report = `
STARTUP VALUATION SCENARIO REPORT
Generated on: ${new Date().toLocaleDateString()}

SCENARIO OVERVIEW
=================
Name: ${scenario.name}
Description: ${scenario.description}

FOUNDERS
========
${scenario.founders.map(founder => `
- ${founder.name} (${founder.role}): ${founder.initialEquity}% initial equity
`).join('')}

FUNDING ROUNDS
==============
${scenario.fundingRounds.map(round => `
${round.name}:
  - Type: ${round.roundType}
  - Capital Raised: $${round.capitalRaised.toLocaleString()}
  - Valuation: $${round.valuation?.toLocaleString() || 'N/A'} (${round.isPreMoney ? 'Pre-money' : 'Post-money'})
  - Date: ${round.date}
  - Investor: ${round.investorName}
`).join('')}

FINAL CAP TABLE
===============
${scenario.capTable.length > 0 ? scenario.capTable[scenario.capTable.length - 1].entries.map(entry => `
- ${entry.stakeholder} (${entry.stakeholderType}): ${entry.shares.toLocaleString()} shares (${entry.equity.toFixed(2)}%)
`).join('') : 'No cap table data available'}

TOTAL SHARES: ${scenario.capTable.length > 0 ? scenario.capTable[scenario.capTable.length - 1].totalShares.toLocaleString() : 'N/A'}
POST-MONEY VALUATION: $${scenario.capTable.length > 0 ? scenario.capTable[scenario.capTable.length - 1].postMoneyValuation.toLocaleString() : 'N/A'}
    `.trim();

    return report;
  };

  const downloadReport = (type: 'csv-captable' | 'csv-dilution' | 'txt-report' | 'json-full') => {
    if (!scenario) return;

    let content = '';
    let filename = '';
    let mimeType = '';

    const baseFilename = scenario.name.replace(/\s+/g, '_').toLowerCase();

    switch (type) {
      case 'csv-captable':
        content = generateCapTableCSV();
        filename = `${baseFilename}_cap_table.csv`;
        mimeType = 'text/csv';
        break;
      case 'csv-dilution':
        content = generateDilutionAnalysisCSV();
        filename = `${baseFilename}_dilution_analysis.csv`;
        mimeType = 'text/csv';
        break;
      case 'txt-report':
        content = generateComprehensiveReport();
        filename = `${baseFilename}_comprehensive_report.txt`;
        mimeType = 'text/plain';
        break;
      case 'json-full':
        content = JSON.stringify(scenario, null, 2);
        filename = `${baseFilename}_full_data.json`;
        mimeType = 'application/json';
        break;
    }

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setShowDownloadMenu(false);
  };

  const tabs = [
    { id: 'overview', name: 'Overview', icon: FileText },
    { id: 'captable', name: 'Cap Table', icon: BarChart3 },
    { id: 'whatif', name: 'What-If Analysis', icon: TrendingUp },
    { id: 'exit', name: 'Exit Distribution', icon: DollarSign },
    { id: 'charts', name: 'Charts', icon: Calculator }
  ];

  if (!scenario) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="h-12 bg-gray-200 rounded w-1/2 mb-8"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <Link
          to="/"
          className="inline-flex items-center space-x-2 text-sm text-gray-600 hover:text-gray-900 mb-4 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Scenarios</span>
        </Link>

        <div className="flex flex-col md:flex-row justify-between items-start md:items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 gradient-text">{scenario.name}</h1>
            <p className="text-lg text-gray-600 mt-2">
              {scenario.description || 'Startup valuation scenario analysis'}
            </p>
          </div>
          <div className="flex gap-2 mt-4 md:mt-0">
            <div className="relative">
              <button
                onClick={() => setShowDownloadMenu(!showDownloadMenu)}
                className="btn-secondary px-4 py-2 flex items-center gap-2"
              >
                <Download className="h-4 w-4" />
                Download
                <ChevronDown className="h-4 w-4" />
              </button>
              {showDownloadMenu && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-md shadow-lg border border-gray-200 z-10">
                  <div className="py-1">
                    <button
                      onClick={() => downloadReport('csv-captable')}
                      className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      Cap Table (CSV)
                    </button>
                    <button
                      onClick={() => downloadReport('csv-dilution')}
                      className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      Dilution Analysis (CSV)
                    </button>
                    <button
                      onClick={() => downloadReport('txt-report')}
                      className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      Comprehensive Report (TXT)
                    </button>
                    <button
                      onClick={() => downloadReport('json-full')}
                      className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      Full Data (JSON)
                    </button>
                  </div>
                </div>
              )}
            </div>
            <button
              onClick={() => setShowShareModal(true)}
              className="btn-secondary px-4 py-2 flex items-center gap-2"
            >
              <Share2 className="h-4 w-4" />
              Share
            </button>
            <Link
              to={`/scenarios/${id}/results`}
              className="btn-primary px-4 py-2"
            >
              View Results
            </Link>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 mb-8">
        <nav className="flex space-x-8">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as TabType)}
                className={`flex items-center gap-2 py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.name}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="fade-in">
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <FileText className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Total Founders</p>
                      <p className="text-2xl font-bold">{scenario.founders.length}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-green-100 rounded-lg">
                      <BarChart3 className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Funding Rounds</p>
                      <p className="text-2xl font-bold">{scenario.fundingRounds.length}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-purple-100 rounded-lg">
                      <Calculator className="h-5 w-5 text-purple-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">ESOP Pool</p>
                      <p className="text-2xl font-bold">{scenario.initialESOP?.poolSize || 0}%</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Founders</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {scenario.founders.map((founder) => (
                    <div key={founder.id} className="flex justify-between items-center p-4 bg-gray-50 rounded-lg">
                      <div>
                        <h3 className="font-medium">{founder.name}</h3>
                        <p className="text-sm text-gray-600">{founder.role}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold">{founder.currentEquity}%</p>
                        <p className="text-sm text-gray-600">Current Equity</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'captable' && (
          <div>
            <Card>
              <CardHeader>
                <CardTitle>Cap Table</CardTitle>
              </CardHeader>
              <CardContent>
                {scenario.capTable.length > 0 ? (
                  <CapTable snapshots={scenario.capTable} />
                ) : (
                  <p className="text-gray-600 text-center py-8">
                    No cap table data available. Run calculations to generate cap table snapshots.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'whatif' && (
          <WhatIfAnalysis
            baseScenario={scenario}
            onScenarioChange={setScenario}
          />
        )}

        {activeTab === 'exit' && (
          <ExitDistribution scenario={scenario} />
        )}

        {activeTab === 'charts' && (
          <div className="space-y-8">
            {/* Equity Evolution Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Equity Evolution Over Rounds</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={scenario.capTable.map((snapshot, index) => ({
                      round: snapshot.roundName,
                      roundIndex: index,
                      ...scenario.founders.reduce((acc, founder) => {
                        const entry = snapshot.entries.find(e =>
                          e.stakeholderType === 'founder' && e.stakeholder === founder.name
                        );
                        acc[founder.name] = entry?.equity || 0;
                        return acc;
                      }, {} as Record<string, number>),
                      esop: snapshot.entries.find(e => e.stakeholderType === 'esop')?.equity || 0
                    }))}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="round" />
                      <YAxis label={{ value: 'Equity %', angle: -90, position: 'insideLeft' }} />
                      <Tooltip formatter={(value) => [`${Number(value).toFixed(2)}%`, 'Equity']} />
                      {scenario.founders.map((founder, index) => (
                        <Line
                          key={founder.id}
                          type="monotone"
                          dataKey={founder.name}
                          stroke={`hsl(${index * 360 / scenario.founders.length}, 70%, 50%)`}
                          strokeWidth={2}
                        />
                      ))}
                      <Line type="monotone" dataKey="esop" stroke="#8B5CF6" strokeDasharray="5 5" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Current Ownership Distribution */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <Card>
                <CardHeader>
                  <CardTitle>Current Ownership Distribution</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={scenario.capTable.length > 0 ?
                            scenario.capTable[scenario.capTable.length - 1].entries.map(entry => ({
                              name: entry.stakeholder,
                              value: entry.equity,
                              type: entry.stakeholderType
                            })) : []
                          }
                          cx="50%"
                          cy="50%"
                          outerRadius={100}
                          fill="#8884d8"
                          dataKey="value"
                          label={({ name, value }) => `${name}: ${Number(value).toFixed(1)}%`}
                        >
                          {scenario.capTable.length > 0 && scenario.capTable[scenario.capTable.length - 1].entries.map((entry, index) => (
                            <Cell
                              key={`cell-${index}`}
                              fill={entry.stakeholderType === 'founder' ? `hsl(${120}, 70%, 50%)` :
                                    entry.stakeholderType === 'esop' ? '#8B5CF6' :
                                    `hsl(${index * 60}, 70%, 50%)`}
                            />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value) => [`${Number(value).toFixed(2)}%`, 'Equity']} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Funding Progression */}
              <Card>
                <CardHeader>
                  <CardTitle>Valuation & Capital Progression</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={scenario.fundingRounds.map((round, index) => ({
                        round: round.name,
                        preMoneyValuation: round.valuation ? (round.isPreMoney ? round.valuation : round.valuation - round.capitalRaised) : 0,
                        postMoneyValuation: round.valuation ? (round.isPreMoney ? round.valuation + round.capitalRaised : round.valuation) : round.capitalRaised,
                        capitalRaised: round.capitalRaised,
                        cumulativeCapital: scenario.fundingRounds.slice(0, index + 1).reduce((sum, r) => sum + r.capitalRaised, 0)
                      }))}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="round" />
                        <YAxis tickFormatter={(value) => `$${(value / 1000000).toFixed(1)}M`} />
                        <Tooltip formatter={(value) => [`$${(Number(value) / 1000000).toFixed(1)}M`, '']} />
                        <Area type="monotone" dataKey="postMoneyValuation" stackId="1" stroke="#3B82F6" fill="#3B82F680" />
                        <Area type="monotone" dataKey="capitalRaised" stackId="2" stroke="#10B981" fill="#10B98180" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Dilution Analysis */}
            <Card>
              <CardHeader>
                <CardTitle>Founder Dilution Analysis</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={scenario.founders.map(founder => {
                      const initialEquity = founder.initialEquity;
                      const currentEquity = scenario.capTable.length > 0 ?
                        scenario.capTable[scenario.capTable.length - 1].entries.find(e =>
                          e.stakeholderType === 'founder' && e.stakeholder === founder.name
                        )?.equity || 0 : initialEquity;
                      const totalDilution = initialEquity - currentEquity;

                      return {
                        founder: founder.name,
                        initialEquity,
                        currentEquity,
                        dilution: totalDilution
                      };
                    })}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="founder" />
                      <YAxis label={{ value: 'Equity %', angle: -90, position: 'insideLeft' }} />
                      <Tooltip formatter={(value) => [`${Number(value).toFixed(2)}%`, '']} />
                      <Bar dataKey="initialEquity" fill="#3B82F6" name="Initial Equity" />
                      <Bar dataKey="currentEquity" fill="#10B981" name="Current Equity" />
                      <Bar dataKey="dilution" fill="#EF4444" name="Total Dilution" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* Share Modal */}
      {showShareModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg max-w-md w-full mx-4">
            <div className="flex justify-between items-center p-6 border-b">
              <h3 className="text-lg font-semibold">Share Scenario</h3>
              <button
                onClick={() => setShowShareModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                ×
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Shareable Link
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={`${window.location.origin}/scenarios/${id}`}
                    readOnly
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm"
                  />
                  <button
                    onClick={handleShareScenario}
                    className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 flex items-center gap-2"
                  >
                    <Copy className="h-4 w-4" />
                    {copied ? 'Copied!' : 'Copy'}
                  </button>
                </div>
              </div>
              <div className="flex justify-between items-center pt-4 border-t">
                <span className="text-sm text-gray-600">Export as JSON file</span>
                <button
                  onClick={downloadShareableScenario}
                  className="px-4 py-2 bg-gray-600 text-white text-sm font-medium rounded-md hover:bg-gray-700"
                >
                  Download
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};