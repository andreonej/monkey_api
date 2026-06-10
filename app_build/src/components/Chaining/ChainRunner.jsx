import React, { useState, useEffect } from 'react';
import useWorkspaceStore from '../../store/workspaceStore';
import useResponseStore from '../../store/responseStore';
import useEnvironmentStore from '../../store/environmentStore';
import { Play, ArrowUp, ArrowDown, CheckSquare, Square, RefreshCw, Loader2 } from 'lucide-react';

export default function ChainRunner() {
  const { projectTree } = useWorkspaceStore();
  const { sendRequest } = useResponseStore();
  const { getMergedVariables, setRuntimeVariables, clearRuntimeVariables } = useEnvironmentStore();

  const [requestsList, setRequestsList] = useState([]);
  const [selectedChain, setSelectedChain] = useState([]); // Array of request objects in order
  const [isRunning, setIsRunning] = useState(false);
  const [results, setResults] = useState({}); // { [reqPath]: { status, time, success, error } }

  // Recursively extract all files/requests from the tree
  useEffect(() => {
    const extractRequests = (nodes) => {
      let list = [];
      for (const node of nodes) {
        if (node.type !== 'folder') {
          list.push(node);
        } else if (node.children) {
          list.push(...extractRequests(node.children));
        }
      }
      return list;
    };
    const reqs = extractRequests(projectTree);
    setRequestsList(reqs);
    
    // Auto-select all requests for chain by default
    setSelectedChain(reqs);
  }, [projectTree]);

  const handleToggleSelect = (req) => {
    if (selectedChain.some((r) => r.path === req.path)) {
      setSelectedChain(selectedChain.filter((r) => r.path !== req.path));
    } else {
      setSelectedChain([...selectedChain, req]);
    }
  };

  const handleMove = (index, direction) => {
    const updated = [...selectedChain];
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= updated.length) return;
    
    // Swap
    const temp = updated[index];
    updated[index] = updated[targetIdx];
    updated[targetIdx] = temp;
    setSelectedChain(updated);
  };

  const runChain = async () => {
    if (selectedChain.length === 0) return;
    
    setIsRunning(true);
    setResults({});
    clearRuntimeVariables(); // Start fresh

    const runResults = {};

    for (let i = 0; i < selectedChain.length; i++) {
      const node = selectedChain[i];
      runResults[node.path] = { status: 'running' };
      setResults({ ...runResults });

      try {
        // Read file contents first (since it's a node from tree, we need the request data)
        const fileResult = await window.monkeyApi.fs.readRequest(node.path);
        
        if (!fileResult.success) {
          runResults[node.path] = {
            status: 'failed',
            error: 'Failed to read request file',
            success: false
          };
          setResults({ ...runResults });
          continue;
        }

        const requestData = fileResult.data;
        const variables = getMergedVariables();

        // Send request
        const res = await sendRequest(requestData, variables);

        if (res && res.success) {
          if (res.variables) {
            setRuntimeVariables(res.variables);
          }
          
          // Get the latest response from the store to show status details
          const lastResponse = useResponseStore.getState().response;

          runResults[node.path] = {
            status: 'success',
            statusCode: lastResponse?.status || 200,
            time: lastResponse?.time || 0,
            success: true
          };
        } else {
          const lastError = useResponseStore.getState().error;
          runResults[node.path] = {
            status: 'failed',
            error: lastError?.message || 'Request execution failed',
            success: false
          };
        }
      } catch (err) {
        runResults[node.path] = {
          status: 'failed',
          error: err.message,
          success: false
        };
      }
      setResults({ ...runResults });
    }

    setIsRunning(false);
  };

  return (
    <div className="flex flex-col h-full p-md gap-md">
      {/* Header and Run Controls */}
      <div className="flex items-center justify-between pb-sm" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
        <div>
          <h4 className="text-md font-semibold">Chaining Runner</h4>
          <p className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
            Execute requests in sequence. Variables stored in post-response scripts flow to downstream requests.
          </p>
        </div>

        <button
          className="btn btn-primary flex items-center gap-xs"
          onClick={runChain}
          disabled={isRunning || selectedChain.length === 0}
        >
          {isRunning ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <Play size={15} />
          )}
          Run Chain Sequence
        </button>
      </div>

      {/* Main Runner Area */}
      <div className="flex-1 flex gap-md overflow-hidden">
        {/* Left list: Selection and Ordering */}
        <div className="flex flex-col gap-xs overflow-auto pr-xs" style={{ flex: 1, borderRight: '1px solid var(--border-subtle)' }}>
          <div className="text-xs font-semibold pb-xs" style={{ color: 'var(--text-tertiary)' }}>
            CHAIN WORKFLOW ORDER ({selectedChain.length} items)
          </div>
          
          {requestsList.map((req, idx) => {
            const isIncluded = selectedChain.some((r) => r.path === req.path);
            const chainIdx = selectedChain.findIndex((r) => r.path === req.path);

            return (
              <div
                key={req.path}
                className="flex items-center justify-between p-sm"
                style={{
                  background: isIncluded ? 'var(--bg-surface)' : 'transparent',
                  borderRadius: 'var(--radius-md)',
                  border: `1px solid ${isIncluded ? 'var(--accent-primary-15)' : 'var(--border-subtle)'}`
                }}
              >
                <div className="flex items-center gap-sm pointer flex-1" onClick={() => handleToggleSelect(req)}>
                  {isIncluded ? (
                    <CheckSquare size={16} style={{ color: 'var(--accent-primary)' }} />
                  ) : (
                    <Square size={16} style={{ color: 'var(--text-tertiary)' }} />
                  )}
                  <span className={`method-badge ${req.method?.toLowerCase()}`}>
                    {req.method}
                  </span>
                  <span className="text-sm font-medium truncate" style={{ color: isIncluded ? 'var(--text-primary)' : 'var(--text-tertiary)' }}>
                    {req.name}
                  </span>
                </div>

                {isIncluded && (
                  <div className="flex items-center gap-xs">
                    <button
                      className="btn-icon"
                      disabled={chainIdx === 0}
                      onClick={() => handleMove(chainIdx, -1)}
                      style={{ padding: '4px', opacity: chainIdx === 0 ? 0.3 : 1 }}
                    >
                      <ArrowUp size={13} />
                    </button>
                    <button
                      className="btn-icon"
                      disabled={chainIdx === selectedChain.length - 1}
                      onClick={() => handleMove(chainIdx, 1)}
                      style={{ padding: '4px', opacity: chainIdx === selectedChain.length - 1 ? 0.3 : 1 }}
                    >
                      <ArrowDown size={13} />
                    </button>
                  </div>
                )}
              </div>
            );
          })}

          {requestsList.length === 0 && (
            <div className="text-xs text-center py-xl" style={{ color: 'var(--text-tertiary)' }}>
              No requests in this project. Create some requests first.
            </div>
          )}
        </div>

        {/* Right list: Run results */}
        <div className="flex flex-col gap-xs overflow-auto" style={{ flex: 1.2 }}>
          <div className="text-xs font-semibold pb-xs" style={{ color: 'var(--text-tertiary)' }}>
            EXECUTION PROGRESS & VARIABLES FLOW
          </div>

          <div className="flex flex-col gap-sm">
            {selectedChain.map((node) => {
              const res = results[node.path];
              return (
                <div
                  key={node.path}
                  className="flex flex-col p-sm"
                  style={{
                    background: 'var(--bg-input)',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-subtle)',
                    borderLeft: `4px solid ${
                      !res
                        ? 'var(--text-tertiary)'
                        : res.status === 'running'
                        ? 'var(--accent-secondary)'
                        : res.status === 'success'
                        ? 'var(--status-success)'
                        : 'var(--status-error)'
                    }`
                  }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-xs">
                      <span className={`method-badge ${node.method?.toLowerCase()}`}>
                        {node.method}
                      </span>
                      <span className="text-sm font-semibold">{node.name}</span>
                    </div>

                    <div className="text-xs font-semibold">
                      {!res && <span style={{ color: 'var(--text-tertiary)' }}>Idle</span>}
                      {res?.status === 'running' && (
                        <span className="animate-pulse" style={{ color: 'var(--accent-secondary)' }}>
                          Running...
                        </span>
                      )}
                      {res?.status === 'success' && (
                        <span style={{ color: 'var(--status-success)' }}>
                          HTTP {res.statusCode} ({res.time} ms)
                        </span>
                      )}
                      {res?.status === 'failed' && (
                        <span style={{ color: 'var(--status-error)' }}>Failed</span>
                      )}
                    </div>
                  </div>

                  {res?.status === 'failed' && res.error && (
                    <div className="text-xs mt-xs mono" style={{ color: 'var(--status-error)' }}>
                      Error: {res.error}
                    </div>
                  )}
                </div>
              );
            })}

            {selectedChain.length === 0 && (
              <div className="text-xs text-center py-xl" style={{ color: 'var(--text-tertiary)' }}>
                Select requests from the left column to run.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
