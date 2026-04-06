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

    return String(val);
  };

  // Process data (Filtering, Sorting & Grouping)
  const processedData = useMemo(() => {
    if (!data) return [];
    let result = [...data];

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
             
             const val = filter.field.split('.').reduce((obj: any, i: string) => obj?.[i], row);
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
          const valA = safeOptions.orderBy.split('.').reduce((obj: any, i: string) => obj?.[i], a);
          const valB = safeOptions.orderBy.split('.').reduce((obj: any, i: string) => obj?.[i], b);
          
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
        processedData.forEach(item => {
           const key = safeOptions.groupBy.split('.').reduce((obj: any, i: string) => obj?.[i], item) || "None";
           groups[key] = (groups[key] || 0) + 1;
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
           <div className="h-[500px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                {type.includes("pie") ? (
                  <PieChart>
                    <Pie
                      data={chartData as any}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name}: ${((percent || 0) * 100).toFixed(0)}%`}
                      outerRadius={160}
                      fill="#8884d8"
                      dataKey={isIndicator ? "Progress" : "value"}
                    >
                      {chartData.map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend verticalAlign="top" align="right" iconType="rect" />
                  </PieChart>
                ) : (
                  <BarChart data={chartData as any} layout={type.includes("horizontal") ? "vertical" : "horizontal"} barGap={0}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
                    {type.includes("horizontal") ? (
                      <>
                        <XAxis type="number" hide />
                        <YAxis dataKey="name" type="category" width={150} tick={{fontSize: 12, fill: '#666'}} axisLine={false} tickLine={false} />
                      </>
                    ) : (
                      <>
                        <XAxis dataKey="name" tick={{fontSize: 12, fill: '#666'}} axisLine={false} tickLine={false} />
                        <YAxis tick={{fontSize: 12, fill: '#666'}} axisLine={false} tickLine={false} />
                      </>
                    )}
                    <Tooltip cursor={{fill: '#f5f5f5'}} />
                    <Legend verticalAlign="top" align="right" iconType="rect" wrapperStyle={{paddingBottom: '20px'}} />
                    <Bar dataKey={isIndicator ? "Progress" : "value"} fill="#3b82f6" radius={0} barSize={40} />
                    {isIndicator && <Bar dataKey="Target" fill="#84cc16" radius={0} barSize={40} />}
                  </BarChart>
                )}
              </ResponsiveContainer>
           </div>
        </div>
      );
    }

    // Table Rendering
    const headers = safeOptions.groupBy ? [safeOptions.groupBy, "count"] : Object.keys(processedData[0]).filter(k => 
      !['id', 'metadata', 'data', 'submittedBy', 'form', 'node'].includes(k) && typeof processedData[0][k] !== 'object'
    ).slice(0, 8);

    const displayData = safeOptions.groupBy ? (() => {
        const groups: Record<string, any[]> = {};
        processedData.forEach(item => {
           const key = safeOptions.groupBy.split('.').reduce((obj: any, i: string) => obj?.[i], item) || "None";
           if (!groups[key]) groups[key] = [];
           groups[key].push(item);
        });
        return Object.entries(groups).map(([key, items]) => ({ [safeOptions.groupBy]: key, count: items.length }));
    })() : processedData;

    return (
      <div className="border border-gray-200 rounded-sm overflow-hidden mt-4 shadow-sm">
        <Table>
          <TableHeader className="bg-gray-50/50">
            <TableRow className="hover:bg-transparent">
              {headers.map((header) => (
                <TableHead key={header} className="text-[12px] font-bold text-black uppercase tracking-tight h-10">
                   {header.split('.').pop()?.replace(/([A-Z])/g, ' $1')}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {displayData.map((row, i) => (
              <TableRow key={i} className="hover:bg-gray-50/30">
                {headers.map((header) => {
                  const val = header.split('.').reduce((obj: any, i: string) => obj?.[i], row);
                  return (
                    <TableCell key={header} className="text-[13px] text-gray-700 py-3">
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
