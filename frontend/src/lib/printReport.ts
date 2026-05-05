/**
 * Opens a new window with a clean, printable A4 report document.
 * No React, no sidebar, no nav — pure HTML/CSS/SVG.
 */

interface ReportStats {
  total: number;
  scope?: string;
  gender: Record<string, number>;
  age: Record<string, number>;
  disability: Record<string, number>;
  organization: Record<string, number>;
}

const PALETTE = ['#2563eb', '#16a34a', '#d97706', '#dc2626', '#7c3aed', '#0891b2'];

function pct(val: number, total: number) {
  return total > 0 ? ((val / total) * 100).toFixed(1) : '0.0';
}

// ── SVG horizontal bar chart ──────────────────────────────────────────────────
function svgBarChart(data: { label: string; value: number }[], color: string): string {
  const max = Math.max(...data.map(d => d.value), 1);
  const rowH = 36;
  const labelW = 140;
  const barAreaW = 320;
  const numW = 50;
  const totalW = labelW + barAreaW + numW + 20;
  const totalH = data.length * rowH + 10;

  const rows = data.map((d, i) => {
    const barW = Math.round((d.value / max) * barAreaW);
    const y = i * rowH + 5;
    return `
      <text x="${labelW - 8}" y="${y + 22}" text-anchor="end" font-size="12" font-family="Arial,sans-serif" fill="#374151" font-weight="600">${d.label}</text>
      <rect x="${labelW}" y="${y + 8}" width="${barW}" height="20" rx="4" fill="${color}" opacity="0.85"/>
      <text x="${labelW + barW + 6}" y="${y + 22}" font-size="12" font-family="Arial,sans-serif" fill="#111827" font-weight="700">${d.value}</text>
    `;
  }).join('');

  return `<svg width="${totalW}" height="${totalH}" xmlns="http://www.w3.org/2000/svg">${rows}</svg>`;
}

// ── SVG donut chart ───────────────────────────────────────────────────────────
function svgDonut(data: { label: string; value: number }[]): string {
  const total = data.reduce((s, d) => s + d.value, 0);
  if (total === 0) return `<svg width="200" height="200" xmlns="http://www.w3.org/2000/svg"><text x="100" y="105" text-anchor="middle" font-size="13" fill="#9ca3af" font-family="Arial,sans-serif">No data</text></svg>`;

  const cx = 100, cy = 100, r = 75, ir = 45;
  let angle = -Math.PI / 2;
  const slices = data.map((d, i) => {
    const sweep = (d.value / total) * 2 * Math.PI;
    const x1 = cx + r * Math.cos(angle);
    const y1 = cy + r * Math.sin(angle);
    angle += sweep;
    const x2 = cx + r * Math.cos(angle);
    const y2 = cy + r * Math.sin(angle);
    const ix1 = cx + ir * Math.cos(angle);
    const iy1 = cy + ir * Math.sin(angle);
    const ix2 = cx + ir * Math.cos(angle - sweep);
    const iy2 = cy + ir * Math.sin(angle - sweep);
    const large = sweep > Math.PI ? 1 : 0;
    const path = `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} L ${ix1} ${iy1} A ${ir} ${ir} 0 ${large} 0 ${ix2} ${iy2} Z`;
    return `<path d="${path}" fill="${PALETTE[i % PALETTE.length]}" stroke="white" stroke-width="2"/>`;
  }).join('');

  return `<svg width="200" height="200" xmlns="http://www.w3.org/2000/svg">
    ${slices}
    <text x="${cx}" y="${cy - 6}" text-anchor="middle" font-size="22" font-weight="700" font-family="Arial,sans-serif" fill="#111827">${total}</text>
    <text x="${cx}" y="${cy + 14}" text-anchor="middle" font-size="11" font-family="Arial,sans-serif" fill="#6b7280">TOTAL</text>
  </svg>`;
}

// ── Legend ────────────────────────────────────────────────────────────────────
function legend(data: { label: string; value: number }[], total: number): string {
  return data.map((d, i) => `
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
      <span style="width:12px;height:12px;border-radius:3px;background:${PALETTE[i % PALETTE.length]};flex-shrink:0;"></span>
      <span style="font-size:12px;color:#374151;flex:1;">${d.label}</span>
      <span style="font-size:13px;font-weight:700;color:#111827;min-width:30px;text-align:right;">${d.value}</span>
      <span style="font-size:11px;color:#9ca3af;min-width:42px;text-align:right;">${pct(d.value, total)}%</span>
    </div>
  `).join('');
}

// ── Full disaggregation table ─────────────────────────────────────────────────
function fullTable(stats: ReportStats): string {
  const sections = [
    { title: 'Gender', data: stats.gender },
    { title: 'Age Group', data: stats.age },
    { title: 'Disability Status', data: stats.disability },
    { title: 'Organization / Partner', data: stats.organization },
  ];

  const rows = sections.flatMap(s =>
    Object.entries(s.data).map(([k, v], i) => `
      <tr style="border-bottom:1px solid #f3f4f6;">
        ${i === 0 ? `<td rowspan="${Object.keys(s.data).length}" style="padding:10px 14px;font-size:11px;font-weight:700;color:#6b7280;text-transform:uppercase;letter-spacing:.05em;vertical-align:top;border-right:2px solid #e5e7eb;">${s.title}</td>` : ''}
        <td style="padding:10px 14px;font-size:13px;color:#111827;">${k}</td>
        <td style="padding:10px 14px;font-size:13px;font-weight:700;color:#111827;text-align:right;">${v}</td>
        <td style="padding:10px 14px;font-size:12px;color:#6b7280;text-align:right;">${pct(v as number, stats.total)}%</td>
      </tr>
    `)
  ).join('');

  return `
    <table style="width:100%;border-collapse:collapse;font-family:Arial,sans-serif;">
      <thead>
        <tr style="background:#f9fafb;border-bottom:2px solid #e5e7eb;">
          <th style="padding:10px 14px;text-align:left;font-size:11px;font-weight:700;color:#6b7280;text-transform:uppercase;letter-spacing:.05em;">Category</th>
          <th style="padding:10px 14px;text-align:left;font-size:11px;font-weight:700;color:#6b7280;text-transform:uppercase;letter-spacing:.05em;">Sub-category</th>
          <th style="padding:10px 14px;text-align:right;font-size:11px;font-weight:700;color:#6b7280;text-transform:uppercase;letter-spacing:.05em;">Count</th>
          <th style="padding:10px 14px;text-align:right;font-size:11px;font-weight:700;color:#6b7280;text-transform:uppercase;letter-spacing:.05em;">% of Total</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
      <tfoot>
        <tr style="background:#eff6ff;border-top:2px solid #bfdbfe;">
          <td colspan="2" style="padding:12px 14px;font-size:13px;font-weight:700;color:#1d4ed8;text-transform:uppercase;letter-spacing:.05em;">Total Reach</td>
          <td style="padding:12px 14px;font-size:16px;font-weight:900;color:#1d4ed8;text-align:right;">${stats.total}</td>
          <td style="padding:12px 14px;font-size:13px;font-weight:700;color:#1d4ed8;text-align:right;">100%</td>
        </tr>
      </tfoot>
    </table>
  `;
}

// ── Main export function ──────────────────────────────────────────────────────
export function openPrintReport(stats: ReportStats, scopeLabel: string, orgName = 'Cond M&E Platform') {
  const disabilityTotal = stats.total - (stats.disability['None'] || 0);
  const disabilityPct = pct(disabilityTotal, stats.total);
  const generatedAt = new Date().toLocaleString('en-US', { dateStyle: 'long', timeStyle: 'short' });

  const genderArr = Object.entries(stats.gender).map(([label, value]) => ({ label, value }));
  const ageArr = Object.entries(stats.age).map(([label, value]) => ({ label, value }));
  const disabilityArr = Object.entries(stats.disability)
    .filter(([k]) => k !== 'None')
    .map(([label, value]) => ({ label, value }));
  const orgArr = Object.entries(stats.organization)
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 10);

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <title>Report — ${scopeLabel}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Arial, Helvetica, sans-serif; color: #111827; background: #fff; }

    @page { size: A4 portrait; margin: 18mm 16mm; }
    @media print {
      .no-print { display: none !important; }
      .page-break { page-break-before: always; }
      body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }

    .page { max-width: 794px; margin: 0 auto; padding: 32px 0; }

    /* Header */
    .report-header { display: flex; justify-content: space-between; align-items: flex-start; padding-bottom: 20px; border-bottom: 3px solid #1d4ed8; margin-bottom: 28px; }
    .report-header-left h1 { font-size: 22px; font-weight: 900; color: #111827; }
    .report-header-left .scope { font-size: 13px; color: #6b7280; margin-top: 4px; }
    .report-header-right { text-align: right; }
    .report-header-right .org { font-size: 13px; font-weight: 700; color: #1d4ed8; }
    .report-header-right .date { font-size: 11px; color: #9ca3af; margin-top: 3px; }

    /* KPI row */
    .kpi-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 28px; }
    .kpi { background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 10px; padding: 14px 16px; }
    .kpi .kpi-label { font-size: 10px; font-weight: 700; color: #9ca3af; text-transform: uppercase; letter-spacing: .06em; }
    .kpi .kpi-value { font-size: 24px; font-weight: 900; color: #111827; margin-top: 4px; }
    .kpi.accent { background: #eff6ff; border-color: #bfdbfe; }
    .kpi.accent .kpi-value { color: #1d4ed8; }

    /* Section */
    .section { margin-bottom: 28px; }
    .section-title { font-size: 14px; font-weight: 800; color: #111827; text-transform: uppercase; letter-spacing: .06em; border-left: 4px solid #1d4ed8; padding-left: 10px; margin-bottom: 16px; }

    /* Chart row */
    .chart-row { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 28px; }
    .chart-box { border: 1px solid #e5e7eb; border-radius: 10px; padding: 18px; }
    .chart-box h4 { font-size: 13px; font-weight: 700; color: #374151; margin-bottom: 14px; }
    .chart-inner { display: flex; align-items: flex-start; gap: 16px; }

    /* Footer */
    .report-footer { margin-top: 32px; padding-top: 14px; border-top: 1px solid #e5e7eb; display: flex; justify-content: space-between; font-size: 10px; color: #9ca3af; }

    /* Print button */
    .print-btn { position: fixed; top: 20px; right: 20px; background: #1d4ed8; color: white; border: none; padding: 10px 22px; border-radius: 8px; font-size: 14px; font-weight: 700; cursor: pointer; box-shadow: 0 4px 12px rgba(29,78,216,.3); }
    .print-btn:hover { background: #1e40af; }
  </style>
</head>
<body>
  <button class="no-print print-btn" onclick="window.print()">🖨 Print / Save PDF</button>

  <div class="page">
    <!-- Header -->
    <div class="report-header">
      <div class="report-header-left">
        <h1>Beneficiary Disaggregation Report</h1>
        <div class="scope">Scope: <strong>${scopeLabel}</strong></div>
      </div>
      <div class="report-header-right">
        <div class="org">${orgName}</div>
        <div class="date">Generated: ${generatedAt}</div>
      </div>
    </div>

    <!-- KPIs -->
    <div class="kpi-row">
      <div class="kpi accent">
        <div class="kpi-label">Total Reach</div>
        <div class="kpi-value">${stats.total}</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Partners</div>
        <div class="kpi-value">${Object.keys(stats.organization).length}</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">With Disability</div>
        <div class="kpi-value">${disabilityPct}%</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Disability Count</div>
        <div class="kpi-value">${disabilityTotal}</div>
      </div>
    </div>

    <!-- Gender & Age charts -->
    <div class="chart-row">
      <div class="chart-box">
        <h4>Gender Distribution</h4>
        <div class="chart-inner">
          ${svgDonut(genderArr)}
          <div style="flex:1;padding-top:8px;">${legend(genderArr, stats.total)}</div>
        </div>
      </div>
      <div class="chart-box">
        <h4>Age Groups</h4>
        <div style="margin-top:8px;">${svgBarChart(ageArr, '#3b82f6')}</div>
        <div style="margin-top:10px;">${legend(ageArr, stats.total)}</div>
      </div>
    </div>

    <!-- Disability -->
    <div class="section">
      <div class="section-title">Disability Breakdown</div>
      <div class="chart-box">
        <div class="chart-inner">
          <div>${svgBarChart(disabilityArr.length ? disabilityArr : [{ label: 'No disability data', value: 0 }], '#7c3aed')}</div>
          <div style="flex:1;padding-top:4px;">
            ${legend(Object.entries(stats.disability).map(([label, value]) => ({ label, value })), stats.total)}
          </div>
        </div>
      </div>
    </div>

    <!-- Page break before table -->
    <div class="page-break"></div>

    <!-- Full disaggregation table -->
    <div class="section">
      <div class="section-title">Full Disaggregation Summary</div>
      ${fullTable(stats)}
    </div>

    ${orgArr.length > 0 ? `
    <!-- Organization breakdown -->
    <div class="section" style="margin-top:28px;">
      <div class="section-title">Top Partners by Reach</div>
      <div class="chart-box">
        ${svgBarChart(orgArr, '#16a34a')}
      </div>
    </div>
    ` : ''}

    <!-- Footer -->
    <div class="report-footer">
      <span>${orgName} — Confidential</span>
      <span>Scope: ${scopeLabel} | ${generatedAt}</span>
    </div>
  </div>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=900,height=700');
  if (!win) { alert('Please allow popups to open the print report.'); return; }
  win.document.write(html);
  win.document.close();
}
