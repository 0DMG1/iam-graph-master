// src/lib/parser.ts
export const parseIAMPolicy = (jsonString: string) => {
  try {
    const policy = JSON.parse(jsonString);
    const statements = Array.isArray(policy.Statement) ? policy.Statement : [policy.Statement];
    
    // Aquí es donde "dibujamos" la formación táctica del diagrama
    return statements.map((stmt: any, index: number) => ({
      id: `node-${index}`,
      type: 'default',
      data: { label: `${stmt.Effect}: ${stmt.Action}` },
      position: { x: 250, y: index * 100 },
    }));
  } catch (e) {
    return [];
  }
};