import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, Download, DollarSign, Calculator } from 'lucide-react';
import { CapTable } from '@/components/CapTable';
import { OwnershipChart, CurrentOwnershipPieChart } from '@/components/Charts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/Card';
import { Button } from '@/components/Button';
import { CalculationResult } from '@/types';
import toast from 'react-hot-toast';
import html2pdf from 'html2pdf.js';

export const ResultsPage = () => {
  const location = useLocation();
  const [result, _setResult] = useState<CalculationResult | null>(
    location.state?.calculationResult || null
  );


  const exportToPDF = async () => {
    try {
      // Create a printable version of the results page content
      const element = document.createElement('div');
      element.innerHTML = `
        <div style="padding: 20px; font-family: Arial, sans-serif;">
          <h1 style="color: #1f2937; margin-bottom: 10px;">${result?.scenario?.name || 'Scenario Report'}</h1>
          <p style="color: #6b7280; margin-bottom: 30px;">Generated on ${new Date().toLocaleDateString()}</p>

          ${result?.validationErrors && result.validationErrors.length > 0 ? `
            <div style="background: #fef3cd; border: 1px solid #f59e0b; padding: 15px; margin-bottom: 20px; border-radius: 5px;">
              <h3 style="color: #92400e; margin: 0 0 10px 0;">Validation Warnings</h3>
              <ul style="margin: 0; padding-left: 20px;">
                ${result.validationErrors.map(error => `<li style="color: #92400e;">${error}</li>`).join('')}
              </ul>
            </div>
          ` : ''}

          <h2 style="color: #1f2937; margin: 30px 0 15px 0;">Key Metrics</h2>
          <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-bottom: 30px;">
            <div style="border: 1px solid #e5e7eb; padding: 15px; border-radius: 5px;">
              <h4 style="margin: 0 0 5px 0; color: #374151;">Post-Money Valuation</h4>
              <p style="margin: 0; font-size: 20px; font-weight: bold; color: #1f2937;">
                ${latestSnapshot?.postMoneyValuation ? formatCurrency(latestSnapshot.postMoneyValuation) : 'N/A'}
              </p>
            </div>
            <div style="border: 1px solid #e5e7eb; padding: 15px; border-radius: 5px;">
              <h4 style="margin: 0 0 5px 0; color: #374151;">Total Shares</h4>
              <p style="margin: 0; font-size: 20px; font-weight: bold; color: #1f2937;">
                ${latestSnapshot?.totalShares?.toLocaleString() || 'N/A'}
              </p>
            </div>
            <div style="border: 1px solid #e5e7eb; padding: 15px; border-radius: 5px;">
              <h4 style="margin: 0 0 5px 0; color: #374151;">Funding Rounds</h4>
              <p style="margin: 0; font-size: 20px; font-weight: bold; color: #1f2937;">
                ${(result?.capTable?.length || 1) - 1}
              </p>
            </div>
          </div>

          ${result?.dilutionAnalysis && result.dilutionAnalysis.length > 0 ? `
            <h2 style="color: #1f2937; margin: 30px 0 15px 0;">Founder Dilution Analysis</h2>
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 30px;">
              <thead>
                <tr style="background: #f9fafb;">
                  <th style="padding: 12px; text-align: left; border: 1px solid #e5e7eb;">Founder</th>
                  <th style="padding: 12px; text-align: left; border: 1px solid #e5e7eb;">Initial Equity</th>
                  <th style="padding: 12px; text-align: left; border: 1px solid #e5e7eb;">Final Equity</th>
                  <th style="padding: 12px; text-align: left; border: 1px solid #e5e7eb;">Total Dilution</th>
                </tr>
              </thead>
              <tbody>
                ${result.dilutionAnalysis.map(analysis => `
                  <tr>
                    <td style="padding: 12px; border: 1px solid #e5e7eb;">${analysis.founderName}</td>
                    <td style="padding: 12px; border: 1px solid #e5e7eb;">${analysis.initialEquity.toFixed(2)}%</td>
                    <td style="padding: 12px; border: 1px solid #e5e7eb;">${analysis.finalEquity.toFixed(2)}%</td>
                    <td style="padding: 12px; border: 1px solid #e5e7eb; color: #dc2626;">-${analysis.totalDilution.toFixed(2)}%</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          ` : ''}

        </div>
      `;

      const options = {
        margin: 1,
        filename: `${result?.scenario?.name || 'scenario'}-report.pdf`,
        image: { type: 'jpeg' as const, quality: 0.98 },
        html2canvas: { scale: 2 },
        jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' as const }
      };

      await html2pdf().set(options).from(element).save();
      toast.success('PDF report generated successfully!');
    } catch (error) {
      console.error('Error generating PDF:', error);
      toast.error('Failed to generate PDF report');
    }
  };


  if (!result) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center py-12">
          <Calculator className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            No Results Available
          </h3>
          <p className="text-gray-500 mb-6">
            Please calculate a scenario first to view results.
          </p>
          <Link to="/scenarios/new">
            <Button>Create New Scenario</Button>
          </Link>
        </div>
      </div>
    );
  }

  const latestSnapshot = result.capTable[result.capTable.length - 1];
  const formatCurrency = (amount: number) => 
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);

  return (
    <div className="max-w-7xl mx-auto mobile-padding">
      <div className="mb-8">
        <Link
          to="/"
          className="inline-flex items-center space-x-2 text-sm text-gray-600 hover:text-gray-900 mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Scenarios</span>
        </Link>
        
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 truncate">{result.scenario.name}</h1>
            <p className="text-base sm:text-lg text-gray-600 mt-2">
              Cap table analysis and exit scenarios
            </p>
          </div>

          <div className="flex-shrink-0">
            <Button variant="outline" onClick={exportToPDF} className="w-full sm:w-auto">
              <Download className="h-4 w-4 mr-2" />
              Export PDF
            </Button>
          </div>
        </div>
      </div>

      {/* Validation Errors */}
      {result.validationErrors.length > 0 && (
        <Card className="mb-6 border-yellow-200 bg-yellow-50">
          <CardHeader>
            <CardTitle className="text-yellow-800">Validation Warnings</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc list-inside space-y-1 text-yellow-700">
              {result.validationErrors.map((error, index) => (
                <li key={index}>{error}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6 mb-6 sm:mb-8">
        <Card>
          <CardContent className="flex items-center">
            <div className="p-3 rounded-lg bg-blue-100">
              <DollarSign className="h-6 w-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Post-Money Valuation</p>
              <p className="text-2xl font-semibold text-gray-900">
                {latestSnapshot?.postMoneyValuation ? 
                  formatCurrency(latestSnapshot.postMoneyValuation) : 
                  'N/A'
                }
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center">
            <div className="p-3 rounded-lg bg-green-100">
              <Calculator className="h-6 w-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Total Shares</p>
              <p className="text-2xl font-semibold text-gray-900">
                {latestSnapshot?.totalShares.toLocaleString() || 'N/A'}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center">
            <div className="p-3 rounded-lg bg-purple-100">
              <DollarSign className="h-6 w-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Funding Rounds</p>
              <p className="text-2xl font-semibold text-gray-900">
                {result.capTable.length - 1}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 mb-6 sm:mb-8">
        <OwnershipChart snapshots={result.capTable} />
        {latestSnapshot && (
          <CurrentOwnershipPieChart snapshot={latestSnapshot} />
        )}
      </div>

      {/* Cap Table */}
      <div className="mb-8">
        <CapTable snapshots={result.capTable} />
      </div>

      {/* Dilution Analysis */}
      {result.dilutionAnalysis.length > 0 && (
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Founder Dilution Analysis</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Founder
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Initial Equity
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Final Equity
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Total Dilution
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {result.dilutionAnalysis.map((analysis, index) => (
                    <tr key={analysis.founderId} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {analysis.founderName}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {analysis.initialEquity.toFixed(2)}%
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {analysis.finalEquity.toFixed(2)}%
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600">
                        -{analysis.totalDilution.toFixed(2)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

    </div>
  );
};