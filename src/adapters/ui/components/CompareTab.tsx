import { useState, useEffect } from 'react';
import { CheckCircle, XCircle, TrendingDown, TrendingUp } from 'lucide-react';
import { RouteComparison } from '../../../core/domain/Route';
import { RouteApiRepository } from '../../infrastructure/api/RouteApiRepository';

const routeRepo = new RouteApiRepository();
const TARGET_INTENSITY = 89.3368;

export function CompareTab() {
  const [comparisons, setComparisons] = useState<RouteComparison[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadComparisons();
  }, []);

  async function loadComparisons() {
    try {
      setLoading(true);
      setError(null);
      const data = await routeRepo.getComparison(TARGET_INTENSITY);
      setComparisons(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load comparisons');
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
        {error}
      </div>
    );
  }

  if (comparisons.length === 0) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded">
        No baseline route set. Please set a baseline in the Routes tab first.
      </div>
    );
  }

  const baseline = comparisons[0].baseline;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Compare Routes</h2>
        <p className="text-gray-600">
          Comparing against baseline: <span className="font-semibold">{baseline.routeId}</span>
          {' '}(Target: {TARGET_INTENSITY.toFixed(4)} gCO₂e/MJ)
        </p>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Baseline Route</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <div className="text-sm text-gray-500">Route ID</div>
            <div className="text-lg font-semibold">{baseline.routeId}</div>
          </div>
          <div>
            <div className="text-sm text-gray-500">GHG Intensity</div>
            <div className="text-lg font-semibold">{baseline.ghgIntensity.toFixed(2)} gCO₂e/MJ</div>
          </div>
          <div>
            <div className="text-sm text-gray-500">Vessel Type</div>
            <div className="text-lg font-semibold">{baseline.vesselType}</div>
          </div>
          <div>
            <div className="text-sm text-gray-500">Year</div>
            <div className="text-lg font-semibold">{baseline.year}</div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Route ID
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Vessel Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Year
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Baseline GHG
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Comparison GHG
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  % Difference
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {comparisons.map((comp, idx) => (
                <tr key={idx} className={comp.compliant ? 'bg-green-50' : 'bg-red-50'}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {comp.comparison.routeId}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {comp.comparison.vesselType}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {comp.comparison.year}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {baseline.ghgIntensity.toFixed(2)} gCO₂e/MJ
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {comp.comparison.ghgIntensity.toFixed(2)} gCO₂e/MJ
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <div className="flex items-center gap-1">
                      {comp.percentDiff > 0 ? (
                        <TrendingUp size={16} className="text-red-600" />
                      ) : (
                        <TrendingDown size={16} className="text-green-600" />
                      )}
                      <span className={comp.percentDiff > 0 ? 'text-red-600' : 'text-green-600'}>
                        {comp.percentDiff > 0 ? '+' : ''}{comp.percentDiff.toFixed(2)}%
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <div className="flex items-center gap-2">
                      {comp.compliant ? (
                        <>
                          <CheckCircle size={18} className="text-green-600" />
                          <span className="text-green-600 font-medium">Compliant</span>
                        </>
                      ) : (
                        <>
                          <XCircle size={18} className="text-red-600" />
                          <span className="text-red-600 font-medium">Non-Compliant</span>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">GHG Intensity Comparison</h3>
        <div className="space-y-3">
          {comparisons.map((comp, idx) => {
            const maxValue = Math.max(
              baseline.ghgIntensity,
              ...comparisons.map(c => c.comparison.ghgIntensity)
            );
            const baselineWidth = (baseline.ghgIntensity / maxValue) * 100;
            const comparisonWidth = (comp.comparison.ghgIntensity / maxValue) * 100;

            return (
              <div key={idx} className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="font-medium">{comp.comparison.routeId}</span>
                  <span className="text-gray-500">{comp.comparison.ghgIntensity.toFixed(2)} gCO₂e/MJ</span>
                </div>
                <div className="relative h-6 bg-gray-100 rounded overflow-hidden">
                  <div
                    className={`absolute h-full ${comp.compliant ? 'bg-green-500' : 'bg-red-500'}`}
                    style={{ width: `${comparisonWidth}%` }}
                  ></div>
                  <div
                    className="absolute h-full border-l-2 border-blue-600"
                    style={{ left: `${baselineWidth}%` }}
                  ></div>
                </div>
              </div>
            );
          })}
          <div className="mt-4 pt-4 border-t border-gray-200 flex items-center gap-4 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 border-l-2 border-blue-600"></div>
              <span>Baseline ({baseline.ghgIntensity.toFixed(2)})</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-green-500 rounded"></div>
              <span>Compliant</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-red-500 rounded"></div>
              <span>Non-Compliant</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
