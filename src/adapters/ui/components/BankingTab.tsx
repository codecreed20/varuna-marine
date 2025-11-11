import { useState } from 'react';
import { Banknote, TrendingUp, TrendingDown, AlertCircle } from 'lucide-react';
import { ComplianceApiRepository } from '../../infrastructure/api/ComplianceApiRepository';
import { BankingApiRepository } from '../../infrastructure/api/BankingApiRepository';

const complianceRepo = new ComplianceApiRepository();
const bankingRepo = new BankingApiRepository();

export function BankingTab() {
  const [shipId, setShipId] = useState('R001');
  const [year, setYear] = useState(2024);
  const [cb, setCb] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [amount, setAmount] = useState('');

  async function loadCB() {
    try {
      setLoading(true);
      setError(null);
      setSuccess(null);
      const data = await complianceRepo.getComplianceBalance(shipId, year);
      if (data) {
        setCb(data.cbGco2eq);
      } else {
        setError('Compliance balance not found for this ship and year');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load compliance balance');
    } finally {
      setLoading(false);
    }
  }

  async function handleBank() {
    if (!amount || parseFloat(amount) <= 0) {
      setError('Please enter a valid positive amount');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      setSuccess(null);
      const result = await bankingRepo.bankSurplus({
        shipId,
        year,
        amount: parseFloat(amount),
      });

      if (result.success) {
        setCb(result.cbAfter);
        setSuccess(
          `Successfully banked ${result.bankedAmount?.toFixed(2)} gCO₂eq. CB updated from ${result.cbBefore.toFixed(2)} to ${result.cbAfter.toFixed(2)}`
        );
        setAmount('');
      } else {
        setError(result.error || 'Failed to bank surplus');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to bank surplus');
    } finally {
      setLoading(false);
    }
  }

  async function handleApply() {
    if (!amount || parseFloat(amount) <= 0) {
      setError('Please enter a valid positive amount');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      setSuccess(null);
      const result = await bankingRepo.applyBanked({
        shipId,
        year,
        amount: parseFloat(amount),
      });

      if (result.success) {
        setCb(result.cbAfter);
        setSuccess(
          `Successfully applied ${result.appliedAmount?.toFixed(2)} gCO₂eq. CB updated from ${result.cbBefore.toFixed(2)} to ${result.cbAfter.toFixed(2)}`
        );
        setAmount('');
      } else {
        setError(result.error || 'Failed to apply banked surplus');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to apply banked surplus');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Banking</h2>
        <p className="text-gray-600">
          Manage compliance balance banking per FuelEU Maritime Article 20
        </p>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Select Ship & Year</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Ship ID
            </label>
            <select
              value={shipId}
              onChange={(e) => setShipId(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="R001">R001</option>
              <option value="R002">R002</option>
              <option value="R003">R003</option>
              <option value="R004">R004</option>
              <option value="R005">R005</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Year
            </label>
            <select
              value={year}
              onChange={(e) => setYear(parseInt(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="2024">2024</option>
              <option value="2025">2025</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              onClick={loadCB}
              disabled={loading}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-400"
            >
              {loading ? 'Loading...' : 'Load CB'}
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded flex items-start gap-2">
          <AlertCircle size={20} className="flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded">
          {success}
        </div>
      )}

      {cb !== null && (
        <>
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Current Compliance Balance</h3>
              <Banknote size={24} className="text-blue-600" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold text-gray-900">
                {cb.toFixed(2)}
              </span>
              <span className="text-xl text-gray-500">gCO₂eq</span>
            </div>
            <div className="mt-2 flex items-center gap-2">
              {cb > 0 ? (
                <>
                  <TrendingUp size={18} className="text-green-600" />
                  <span className="text-green-600 font-medium">Surplus</span>
                </>
              ) : cb < 0 ? (
                <>
                  <TrendingDown size={18} className="text-red-600" />
                  <span className="text-red-600 font-medium">Deficit</span>
                </>
              ) : (
                <span className="text-gray-600 font-medium">Neutral</span>
              )}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Banking Operations</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Amount (gCO₂eq)
                </label>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  step="0.01"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter amount"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button
                  onClick={handleBank}
                  disabled={loading || cb <= 0}
                  className="px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed font-medium"
                >
                  Bank Surplus
                </button>

                <button
                  onClick={handleApply}
                  disabled={loading || cb >= 0}
                  className="px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed font-medium"
                >
                  Apply Banked
                </button>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg text-sm text-gray-600 space-y-2">
                <p className="font-medium">Rules:</p>
                <ul className="list-disc list-inside space-y-1">
                  <li>Bank Surplus: Only available when CB is positive</li>
                  <li>Apply Banked: Only available when CB is negative</li>
                  <li>Amount cannot exceed available balance</li>
                  <li>Banked surplus can be used to offset future deficits</li>
                </ul>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
