import { format, isValid, parseISO } from "date-fns";
import { useMemo } from "react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie,
  Legend
} from "recharts";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table";
import type { Report } from "../../types";

interface ReportViewerProps {
  report: Report;
  data: any[];
  options: any;
}

export default function ReportViewer({ report, data, options = {} }: ReportViewerProps) {
  const safeOptions = options || {};
  const isIndicator = report.dataset === "Indicator Values";
  const isProject = report.dataset === "Project List";

  const formatCellValue = (val: any, header: string, row: any) => {
    if (val === null || val === undefined) return "";

    // Handle Objects (Relations)
    if (typeof val === 'object') {
       return val.title || val.name || val.id || JSON.stringify(val);
    }

    // Handle ID columns (look for relation siblings)
    if (header.toLowerCase().endsWith('id')) {
       const relationKey = header.toLowerCase().replace('id', '');
       if (row[relationKey] && typeof row[relationKey] === 'object') {
          return row[relationKey].title || row[relationKey].name || row[relationKey].id;
       }
    }

    // Handle Dates
    if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(val)) {
       const date = parseISO(val);
       if (isValid(date)) {
          return format(date, 'MMM d, yyyy HH:mm');
       }
    }

    // Handle Currencies
    if (header.toLowerCase().includes('budget') || header.toLowerCase().includes('amount')) {
       return `$${Number(val).toLocaleString()}`;
    }

    // Handle Percentages
    if (header.toLowerCase().includes('variance') || header.toLowerCase().includes('percentage')) {
       return `${Number(val).toFixed(1)}%`;
    }

    // Handle Metadata Arrays (like activityTypes)
    if (Array.isArray(val)) {
       return val.join(", ");
    }

    return String(val);
  };

  const getFieldValue = (row: any, field: string) => {
    if (!field) return undefined;
    if (field.startsWith('disaggregations.')) {
      const [_, type] = field.split('.');
      return (row.disaggregations || [])
        .filter((d: any) => d.type.toLowerCase() === type.toLowerCase())
        .reduce((sum: number, d: any) => sum + Number(d.value), 0);
    }
    return field.split('.').reduce((obj: any, i: string) => obj?.[i], row);
  };

  // Process data (Filtering, Sorting & Grouping)
  const processedData = useMemo(() => {
    if (!data) return [];
    let result = [...data];

    // Compute Variance for Activity List
    if (report.dataset === "Activity List") {
      result = result.map(row => {
        const target = parseFloat(row.metadata?.targetValue || "0");
        const actual = parseFloat(row.metadata?.actualPerformance || "0");
        const variance = target > 0 ? (actual / target) * 100 : 0;
        return { ...row, variance };
      });
    }

    // Project Selection Override
    if (safeOptions.selection && safeOptions.selection.length > 0) {
       result = result.filter(row => {
          if (isProject) return safeOptions.selection.includes(row.id);
          if (report.dataset === "Activity List") return safeOptions.selection.includes(row.projectId);
          if (isIndicator) return safeOptions.selection.includes(row.node?.projectId);
          return true;
       });
    }

    // Attribute Filtering
    if (safeOptions.filters && safeOptions.filters.length > 0) {
       result = result.filter(row => {
          return safeOptions.filters.every((filter: any) => {
             if (!filter.field || !filter.operator) return true;
             
             const val = getFieldValue(row, filter.field);
             const stringVal = String(val ?? "").toLowerCase();
             const filterVal = (filter.value ?? "").toLowerCase();

             switch (filter.operator) {
                case 'equal': 
                   return stringVal === filterVal;
                case 'not_equal': 
                   return stringVal !== filterVal;
                case 'contains': 
                   return stringVal.includes(filterVal);
                case 'is_empty': 
                   return val === null || val === undefined || val === "";
                case 'before_equal': 
                   // Robust date/string comparison
                   return val && val <= (filter.value || ""); 
                case 'after_equal': 
                   return val && val >= (filter.value || "");
                case 'between': {
                    const [v1, v2] = (filter.value || "").split(',');
                    return val && val >= (v1 || "") && val <= (v2 || "");
                }
                default: return true;
             }
          });
       });
    }

    // Sorting
    if (safeOptions.orderBy) {
       result.sort((a, b) => {
          const valA = getFieldValue(a, safeOptions.orderBy);
          const valB = getFieldValue(b, safeOptions.orderBy);
          
          if (valA < valB) return safeOptions.orderDirection === 'desc' ? 1 : -1;
          if (valA > valB) return safeOptions.orderDirection === 'desc' ? -1 : 1;
          return 0;
       });
    }

    return result;
  }, [data, safeOptions.orderBy, safeOptions.orderDirection]);

  // Transform for Charts
  const chartData = useMemo(() => {
    if (isIndicator) {
      return processedData.map((indicator: any) => ({
        name: indicator.name,
        Progress: Number(indicator.results?.[0]?.actualValue || 0),
        Target: 100,
      }));
    }
    
    // Grouping for chart
    if (safeOptions.groupBy) {
        const groups: Record<string, number> = {};
        const measureField = report.dataset === "Activity List" ? "metadata.actualPerformance" : null;
        
        processedData.forEach(item => {
           const key = getFieldValue(item, safeOptions.groupBy) || "None";
           
           let valToAdd = 1;
           if (measureField) {
             const measureVal = getFieldValue(item, measureField);
             valToAdd = parseFloat(measureVal || "0");
           }
           
           groups[key] = (groups[key] || 0) + valToAdd;
        });
        return Object.entries(groups).map(([name, value]) => ({ name, value }));
    }

    return processedData.map((item: any) => ({
        name: item.title || item.name || item.id,
        value: 1
    }));
  }, [processedData, isIndicator, safeOptions.groupBy]);

  const COLORS = ["#00bcd4", "#8bc34a", "#ffc107", "#f44336", "#9c27b0", "#3f51b5"];

  const renderContent = () => {
    if (!processedData || processedData.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400">
           <p className="text-lg font-medium">No results found for this dataset.</p>
        </div>
      );
    }

    const type = report.outputType.toLowerCase();

    if (type.includes("chart")) {
      return (
        <div className="space-y-4">
           <div className="h-[400px] w-full bg-white p-6 rounded-2xl border border-gray-100 shadow-sm mt-4">
              <ResponsiveContainer width="100%" height="100%">
                {type.includes("pie") ? (
                  <PieChart>
                    <Pie
                      data={chartData as any}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={140}
                      fill="#8884d8"
                      paddingAngle={2}
                      dataKey={isIndicator ? "Progress" : "value"}
                    >
                      {chartData.map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)' }}
                      itemStyle={{ fontWeight: 600 }}
                    />
                    <Legend verticalAlign="bottom" height={36} iconType="circle" />
                  </PieChart>
                ) : (
                  <BarChart data={chartData as any} layout={type.includes("horizontal") ? "vertical" : "horizontal"} barGap={8}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    {type.includes("horizontal") ? (
                      <>
                        <XAxis type="number" hide />
                        <YAxis dataKey="name" type="category" width={150} tick={{fontSize: 11, fill: '#64748b', fontWeight: 600}} axisLine={false} tickLine={false} />
                      </>
                    ) : (
                      <>
                        <XAxis dataKey="name" tick={{fontSize: 11, fill: '#64748b', fontWeight: 600}} axisLine={false} tickLine={false} dy={10} />
                        <YAxis tick={{fontSize: 11, fill: '#64748b', fontWeight: 600}} axisLine={false} tickLine={false} dx={-10} />
                      </>
                    )}
                    <Tooltip 
                       cursor={{fill: '#f8fafc'}}
                       contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)', padding: '12px 16px' }}
                       labelStyle={{ fontWeight: 800, color: '#1e293b', marginBottom: '4px' }}
                       itemStyle={{ fontWeight: 600, fontSize: '13px' }}
                    />
                    <Legend verticalAlign="top" align="right" iconType="circle" wrapperStyle={{paddingBottom: '20px'}} />
                    <Bar dataKey={isIndicator ? "Progress" : "value"} fill="#00acc1" radius={[4, 4, 0, 0]} barSize={type.includes("horizontal") ? 20 : 32} />
                    {isIndicator && <Bar dataKey="Target" fill="#e2e8f0" radius={[4, 4, 0, 0]} barSize={32} />}
                  </BarChart>
                )}
              </ResponsiveContainer>
           </div>
        </div>
      );
    }

    // Pivot Table Rendering
    if (type === "pivot table" && safeOptions.groupBy && safeOptions.columnsBy) {
      const rowKey = safeOptions.groupBy;
      const colKey = safeOptions.columnsBy;
      
      // Extract unique row headers and column headers
      const rowHeaders = new Set<string>();
      const colHeaders = new Set<string>();
      const matrix: Record<string, Record<string, number>> = {};
      const measureField = report.dataset === "Activity List" ? "metadata.actualPerformance" : null;

      processedData.forEach(item => {
        const rVal = getFieldValue(item, rowKey) || "Undefined";
        const cVal = getFieldValue(item, colKey) || "Undefined";
        
        rowHeaders.add(rVal);
        colHeaders.add(cVal);

        if (!matrix[rVal]) matrix[rVal] = {};
        
        let valToAdd = 1;
        if (measureField) {
          const measureVal = getFieldValue(item, measureField);
          valToAdd = parseFloat(measureVal || "0");
        }
        
        matrix[rVal][cVal] = (matrix[rVal][cVal] || 0) + valToAdd;
      });

      const cols = Array.from(colHeaders).sort();
      const rows = Array.from(rowHeaders).sort();

      return (
        <div className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-sm mt-4">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50/50 hover:bg-transparent">
                <TableHead className="px-6 py-3 text-[10px] uppercase font-bold text-gray-400 sticky left-0 z-10 w-[200px] bg-gray-50/50">
                  {rowKey.split('.').pop()?.replace(/([A-Z])/g, ' $1')}
                </TableHead>
                {cols.map(col => (
                  <TableHead key={col} className="px-6 py-3 text-[10px] uppercase font-bold text-gray-400 text-center">
                    {col}
                  </TableHead>
                ))}
                <TableHead className="px-6 py-3 text-[10px] uppercase font-bold text-primary text-center bg-primary/5">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => {
                let rowTotal = 0;
                return (
                  <TableRow key={row} className="hover:bg-gray-50/30 transition-colors">
                    <TableCell className="px-6 py-4 text-[13px] font-bold text-gray-700 sticky left-0 bg-white z-10">
                      {row}
                    </TableCell>
                    {cols.map(col => {
                      const val = matrix[row][col] || 0;
                      rowTotal += val;
                      return (
                        <TableCell key={col} className="px-6 py-4 text-center text-[13px] text-gray-600 font-medium">
                          {val > 0 ? val : <span className="text-gray-300">-</span>}
                        </TableCell>
                      );
                    })}
                    <TableCell className="px-6 py-4 text-center text-[13px] font-black text-primary bg-primary/5">
                      {rowTotal}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      );
    }

    // Standard Table Rendering
    const headers = safeOptions.groupBy ? [safeOptions.groupBy, "total"] : Object.keys(processedData[0]).filter(k => 
      !['id', 'metadata', 'data', 'submittedBy', 'form', 'node', 'parent', 'project'].includes(k) && typeof processedData[0][k] !== 'object'
    ).slice(0, 8);

    const displayData = safeOptions.groupBy ? (() => {
        const groups: Record<string, number> = {};
        const measureField = report.dataset === "Activity List" ? "metadata.actualPerformance" : null;
        
        processedData.forEach(item => {
           const key = getFieldValue(item, safeOptions.groupBy) || "None";
           
           let valToAdd = 1;
           if (measureField) {
             const measureVal = getFieldValue(item, measureField);
             valToAdd = parseFloat(measureVal || "0");
           }
           
           groups[key] = (groups[key] || 0) + valToAdd;
        });
        return Object.entries(groups).map(([key, val]) => ({ [safeOptions.groupBy]: key, total: val }));
    })() : processedData;

    return (
      <div className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-sm mt-4">
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50/50 hover:bg-transparent">
              {headers.map((header) => (
                <TableHead key={header} className="px-6 py-3 text-[10px] uppercase font-bold text-gray-400">
                   {header.split('.').pop()?.replace(/([A-Z])/g, ' $1')}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {displayData.map((row, i) => (
              <TableRow key={i} className="group hover:bg-gray-50/30 transition-colors">
                {headers.map((header) => {
                  const val = getFieldValue(row, header);
                  return (
                    <TableCell key={header} className="px-6 py-4 text-[13px] text-gray-700 font-medium">
                      {formatCellValue(val, header, row)}
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    );
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-6 mb-8 border-b border-gray-100 pb-2">
        <div className="space-y-0.5">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Dataset</p>
          <p className="text-[13px] text-gray-700 font-medium">{report.dataset}</p>
        </div>
        {safeOptions.groupBy && (
          <div className="space-y-0.5">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Grouped by</p>
            <p className="text-[13px] text-[#00bcd4] font-medium">{safeOptions.groupBy}</p>
          </div>
        )}
      </div>
      
      {renderContent()}
    </div>
  );
}
