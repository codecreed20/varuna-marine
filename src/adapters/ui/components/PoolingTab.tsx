import { useState } from 'react';
import { Users, Plus, Trash2, AlertCircle, CheckCircle } from 'lucide-react';
import { ComplianceApiRepository } from '../../infrastructure/api/ComplianceApiRepository';
import { PoolingApiRepository } from '../../infrastructure/api/PoolingApiRepository';

const complianceRepo = new ComplianceApiRepository();
const poolingRepo = new PoolingApiRepository();

interface PoolMemberInput {
  shipId: string;
  cbBefore: number;
  cbAfter?: number;
}

export function PoolingTab() {
  const [year, setYear] = useState(2025);
  const [members, setMembers] = useState<PoolMemberInput[]>([
    { shipId: '', cbBefore: 0 },
  ]);
  const [validation, setValidation] = useState<{
    valid: boolean;
    errors: string[];
    allocations?: Array<{ shipId: string; cbBefore: number; cbAfter: number }>;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function addMember() {
    setMembers([...members, { shipId: '', cbBefore: 0 }]);
    setValidation(null);
  }

  function removeMember(index: number) {
    setMembers(members.filter((_, i) => i !== index));
    setValidation(null);
  }

  function updateMember(index: number, field: keyof PoolMemberInput, value: string | number) {
    const updated = [...members];
    updated[index] = { ...updated[index], [field]: value };
    setMembers(updated);
    setValidation(null);
  }

  async function loadCB(shipId: string, index: number) {
    try {
      const data = await complianceRepo.getAdjustedComplianceBalance(shipId, year);
      if (data) {
        updateMember(index, 'cbBefore', data.adjustedCB);
      } else {
        setError(`Compliance balance not found for ${shipId}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load CB');
    }
  }

  async function validatePool() {
    try {
      setLoading(true);
      setError(null);
      setSuccess(null);

      const validMembers = members.filter(m => m.shipId && m.cbBefore !== 0);
      if (validMembers.length < 2) {
        setError('At least 2 members required for a pool');
        return;
      }

      const result = await poolingRepo.validatePool({
        year,
        members: validMembers.map(m => ({ shipId: m.shipId, cbBefore: m.cbBefore })),
      });

      setValidation(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to validate pool');
    } finally {
      setLoading(false);
    }
  }

  async function createPool() {
    if (!validation || !validation.valid) {
      setError('Please validate the pool first');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      setSuccess(null);

      const validMembers = members.filter(m => m.shipId && m.cbBefore !== 0);
      await poolingRepo.createPool({
        year,
        members: validMembers.map(m => ({ shipId: m.shipId, cbBefore: m.cbBefore })),
      });

      setSuccess('Pool created successfully!');
      setMembers([{ shipId: '', cbBefore: 0 }]);
      setValidation(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create pool');
    } finally {
      setLoading(false);
    }
  }

  const totalCB = members.reduce((sum, m) => sum + (m.cbBefore || 0), 0);
  const hasValidMembers = members.filter(m => m.shipId && m.cbBefore !== 0).length >= 2;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Pooling</h2>
        <p className="text-gray-600">
          Create pooling arrangements per FuelEU Maritime Article 21
        </p>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Pool Configuration</h3>
          <div className="flex items-center gap-4">
            <label className="text-sm font-medium text-gray-700">Year:</label>
            <select
              value={year}
              onChange={(e) => setYear(parseInt(e.target.value))}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="2024">2024</option>
              <option value="2025">2025</option>
            </select>
          </div>
        </div>

        <div className="space-y-4">
          {members.map((member, index) => (
            <div key={index} className="flex gap-4 items-start p-4 bg-gray-50 rounded-lg">
              <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Ship ID
                  </label>
                  <select
                    value={member.shipId}
                    onChange={(e) => updateMember(index, 'shipId', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Select...</option>
                    <option value="R001">R001</option>
                    <option value="R002">R002</option>
                    <option value="R003">R003</option>
                    <option value="R004">R004</option>
                    <option value="R005">R005</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    CB Before (gCO₂eq)
                  </label>
                  <input
                    type="number"
                    value={member.cbBefore}
                    onChange={(e) => updateMember(index, 'cbBefore', parseFloat(e.target.value) || 0)}
                    step="0.01"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div className="flex items-end gap-2">
                  <button
                    onClick={() => member.shipId && loadCB(member.shipId, index)}
                    disabled={!member.shipId}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-400 text-sm"
                  >
                    Load CB
                  </button>
                  {members.length > 1 && (
                    <button
                      onClick={() => removeMember(index)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 size={20} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}

          <button
            onClick={addMember}
            className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors text-gray-700"
          >
            <Plus size={18} />
            Add Member
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Pool Summary</h3>
          <Users size={24} className="text-blue-600" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div>
            <div className="text-sm text-gray-500">Members</div>
            <div className="text-2xl font-bold">{members.length}</div>
          </div>
          <div>
            <div className="text-sm text-gray-500">Total CB Before</div>
            <div className="text-2xl font-bold">
              <span className={totalCB >= 0 ? 'text-green-600' : 'text-red-600'}>
                {totalCB.toFixed(2)}
              </span>
              <span className="text-base text-gray-500 ml-2">gCO₂eq</span>
            </div>
          </div>
          <div>
            <div className="text-sm text-gray-500">Status</div>
            <div className="text-2xl font-bold">
              {totalCB >= 0 ? (
                <span className="text-green-600">Valid</span>
              ) : (
                <span className="text-red-600">Invalid</span>
              )}
            </div>
          </div>
        </div>

        <div className="flex gap-4">
          <button
            onClick={validatePool}
            disabled={loading || !hasValidMembers}
            className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed font-medium"
          >
            {loading ? 'Validating...' : 'Validate Pool'}
          </button>

          <button
            onClick={createPool}
            disabled={loading || !validation || !validation.valid}
            className="flex-1 px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed font-medium"
          >
            {loading ? 'Creating...' : 'Create Pool'}
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded flex items-start gap-2">
          <AlertCircle size={20} className="flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded flex items-start gap-2">
          <CheckCircle size={20} className="flex-shrink-0 mt-0.5" />
          <span>{success}</span>
        </div>
      )}

      {validation && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Validation Results</h3>

          {validation.valid ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-green-600">
                <CheckCircle size={20} />
                <span className="font-medium">Pool is valid and ready to create</span>
              </div>

              {validation.allocations && (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                          Ship ID
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                          CB Before
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                          CB After
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                          Change
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {validation.allocations.map((alloc, idx) => {
                        const change = alloc.cbAfter - alloc.cbBefore;
                        return (
                          <tr key={idx}>
                            <td className="px-4 py-3 text-sm font-medium">{alloc.shipId}</td>
                            <td className="px-4 py-3 text-sm">
                              <span className={alloc.cbBefore >= 0 ? 'text-green-600' : 'text-red-600'}>
                                {alloc.cbBefore.toFixed(2)}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-sm">
                              <span className={alloc.cbAfter >= 0 ? 'text-green-600' : 'text-red-600'}>
                                {alloc.cbAfter.toFixed(2)}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-sm">
                              <span className={change >= 0 ? 'text-green-600' : 'text-red-600'}>
                                {change > 0 ? '+' : ''}{change.toFixed(2)}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-red-600 mb-3">
                <AlertCircle size={20} />
                <span className="font-medium">Pool validation failed</span>
              </div>
              <ul className="list-disc list-inside space-y-1 text-red-700">
                {validation.errors.map((err, idx) => (
                  <li key={idx}>{err}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <div className="bg-blue-50 border border-blue-200 text-blue-800 px-4 py-3 rounded text-sm">
        <p className="font-medium mb-2">Pooling Rules:</p>
        <ul className="list-disc list-inside space-y-1">
          <li>Total CB of all pool members must be non-negative</li>
          <li>Deficit ships cannot exit with a worse CB</li>
          <li>Surplus ships cannot exit with a negative CB</li>
          <li>Surplus is allocated using a greedy algorithm to cover deficits</li>
        </ul>
      </div>
    </div>
  );
}
