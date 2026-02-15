import React, { useState, useCallback, useEffect } from 'react';
import ReactFlow, { Background, Controls, applyNodeChanges, applyEdgeChanges, type Edge, type Node } from 'reactflow';
import 'reactflow/dist/style.css';
import { ShieldAlert, RefreshCw } from 'lucide-react';

export default function SidePanel() {
  const [mode, setMode] = useState<"AWS" | "SF">("AWS");
  const [nodes, setNodes] = useState<Node[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [jsonInput, setJsonInput] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const detectSF = async () => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab?.url?.includes("force.com")) setMode("SF");
    };
    detectSF();
    chrome.tabs.onActivated.addListener(detectSF);
    chrome.tabs.onUpdated.addListener(detectSF);
    return () => {
      chrome.tabs.onActivated.removeListener(detectSF);
      chrome.tabs.onUpdated.removeListener(detectSF);
    };
  }, []);

  const onNodesChange = useCallback((changes: any) => setNodes((nds) => applyNodeChanges(changes, nds)), []);
  const onEdgesChange = useCallback((changes: any) => setEdges((eds) => applyEdgeChanges(changes, eds)), []);

  const analyzePolicy = (input: string, currentMode: "AWS" | "SF") => {
    const newNodes: Node[] = [];
    const newEdges: Edge[] = [];
    let yPos = 50;
    
    const dangerGlow = '0 0 18px rgba(239, 68, 68, 0.8)';
    const warningGlow = '0 0 15px rgba(245, 158, 11, 0.6)';
    const safeGlow = '0 0 10px rgba(16, 185, 129, 0.3)';

    if (currentMode === "AWS") {
      try {
        const policy = JSON.parse(input);
        const statements = Array.isArray(policy.Statement) ? policy.Statement : [policy.Statement];
        statements.forEach((stmt: any, i: number) => {
          newNodes.push({
            id: `aws-${i}`,
            data: { label: `🔐 ${stmt.Sid || 'IAM Policy'}\n${stmt.Effect}: ${stmt.Action}` },
            position: { x: 50, y: i * 120 },
            style: { background: '#064e3b', color: 'white', fontSize: '10px', borderRadius: '8px' }
          });
          if (i > 0) newEdges.push({ id: `e-aws-${i}`, source: `aws-${i-1}`, target: `aws-${i}` });
        });
      } catch (e) { throw new Error("JSON_INVALID"); }
    } else {
      const parser = new DOMParser();
      const xmlDoc = parser.parseFromString(input, "text/xml");
      const flowElement = xmlDoc.getElementsByTagName("Flow")[0];
      if (!flowElement) throw new Error("FORMAT");

      const flowLabel = xmlDoc.getElementsByTagName("label")[0]?.textContent || "Active Flow";
      const startNode: Node = {
        id: 'start',
        data: { label: `🚀 Flow: ${flowLabel.trim()}` },
        position: { x: 50, y: yPos },
        style: { background: '#1e1b4b', color: '#a78bfa', border: '1px solid #7c3aed', width: 240, fontWeight: 'bold', borderRadius: '8px' }
      };
      newNodes.push(startNode);

      const iconMap: Record<string, string> = {
        screens: '💻', actionCalls: '⚡', recordLookups: '🔍', loops: '🔄',
        recordCreate: '📥', recordUpdate: '📝', subflows: '📦', decisions: '⚖️'
      };

      const loopExistsGlobal = input.includes('<loops>');

      Array.from(flowElement.children).forEach((child, index) => {
        const labelText = child.getElementsByTagName("label")[0]?.textContent || child.getAttribute("label");
        
        if (labelText && labelText.trim() !== flowLabel.trim()) {
          yPos += 120;
          const tagName = child.tagName;
          const nodeId = `node-${index}`;
          const icon = iconMap[tagName] || '⚙️';
          
          const nodeXml = child.outerHTML;
          // RADAR HÍBRIDO: Prioridad al atributo del Sync para que el color naranja funcione 
          const hasHardcodedId = child.getAttribute("hardcoded") === "true" || /00[135Q][a-zA-Z0-9]{12,15}/.test(nodeXml);
          const isDml = tagName.toLowerCase().includes('create') || tagName.toLowerCase().includes('update') || tagName.toLowerCase().includes('record');
          
          let auditMsg = "";
          let glow = safeGlow;
          let bgColor = '#064e3b';
          let borderColor = 'transparent';

          // JERARQUÍA: Hardcoded ID (Naranja) manda sobre DML in Loop (Rojo) 
          if (hasHardcodedId) {
            auditMsg = "\n⚠️ HARDCODED ID";
            glow = warningGlow;
            bgColor = '#451a03';
            borderColor = '#f59e0b';
          } 
          else if (isDml && loopExistsGlobal) {
            auditMsg = "\n🚨 DML IN LOOP!";
            glow = dangerGlow;
            bgColor = '#7f1d1d';
            borderColor = '#ef4444';
          }

          newNodes.push({
            id: nodeId,
            data: { label: `${icon} ${labelText.trim()}${auditMsg}` },
            position: { x: 50, y: yPos },
            style: { 
              background: bgColor, color: 'white', boxShadow: glow, 
              border: `1px solid ${borderColor}`, width: 250, 
              fontSize: '11px', borderRadius: '8px', textAlign: 'center' 
            }
          });

          const prevNode = newNodes[newNodes.length - 2];
          if (prevNode) {
            newEdges.push({ 
              id: `edge-${index}`, source: prevNode.id, target: nodeId, 
              animated: bgColor !== '#064e3b',
              style: { 
                stroke: bgColor === '#7f1d1d' ? '#ef4444' : bgColor === '#451a03' ? '#f59e0b' : '#10b981', 
                strokeWidth: 2 
              }
            });
          }
        }
      });
    }
    return { nodes: newNodes, edges: newEdges };
  };

  const handleAction = () => {
    setError(null);
    try {
      const result = analyzePolicy(jsonInput, mode);
      setNodes(result.nodes);
      setEdges(result.edges);
    } catch (e: any) { setError("⚠️ Error de formato"); }
  };

  const handleSync = async () => {
    setError(null);
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.id) {
      chrome.tabs.sendMessage(tab.id, { action: "requestFlowData" }, (response) => {
        if (!response) setError("⚠️ No se encontró contexto.");
        else {
          setMode("SF");
          setJsonInput(response.content);
          const result = analyzePolicy(response.content, "SF");
          setNodes(result.nodes);
          setEdges(result.edges);
        }
      });
    }
  };

  return (
    <div style={{ width: '100%', height: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: '#020617', color: 'white', fontFamily: 'Inter, sans-serif' }}>
      <div style={{ padding: '20px', borderBottom: '1px solid #1e293b', background: '#0f172a' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px' }}>
          <h2 style={{ color: '#8b5cf6', margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>IAM Graph Master</h2>
          <div style={{ display: 'flex', background: '#1e293b', borderRadius: '8px', padding: '3px' }}>
            <button onClick={() => setMode("AWS")} style={{ padding: '4px 12px', fontSize: '10px', border: 'none', borderRadius: '6px', background: mode === "AWS" ? "#8b5cf6" : "transparent", color: 'white' }}>AWS</button>
            <button onClick={() => setMode("SF")} style={{ padding: '4px 12px', fontSize: '10px', border: 'none', borderRadius: '6px', background: mode === "SF" ? "#8b5cf6" : "transparent", color: 'white' }}>Salesforce</button>
          </div>
        </div>
        <button onClick={handleSync} style={{ width: '100%', marginBottom: '12px', padding: '10px', background: '#1e1b4b', color: '#c4b5fd', border: '1px solid #4c1d95', borderRadius: '8px', fontSize: '11px', fontWeight: 600 }}><RefreshCw size={14} style={{ marginRight: '8px' }} /> Sync Metadata with Page</button>
        <textarea value={jsonInput} onChange={(e) => setJsonInput(e.target.value)} placeholder="Paste Metadata..." style={{ width: '100%', height: '70px', background: '#020617', color: '#94a3b8', border: '1px solid #1e293b', borderRadius: '8px', padding: '10px', fontSize: '11px', outline: 'none', resize: 'none' }} />
        <button onClick={handleAction} style={{ width: '100%', marginTop: '12px', padding: '12px', background: '#8b5cf6', border: 'none', borderRadius: '8px', color: 'white', fontWeight: 800 }}>Run Security Audit</button>
        {error && <div style={{ marginTop: '10px', color: '#fca5a5', fontSize: '11px', textAlign: 'center' }}>{error}</div>}
      </div>
      <div style={{ flex: 1 }}><ReactFlow nodes={nodes} edges={edges} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} fitView><Background color="#1e293b" gap={20} /><Controls /></ReactFlow></div>
    </div>
  );
}