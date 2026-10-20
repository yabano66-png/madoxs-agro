import { renderAppShell } from '../components/shell.ts';
import { renderCard } from '../components/cards.ts';
import { renderBadge } from '../components/badges.ts';

export function renderCommodityLotDashboard(data: any, userContext: any): string {
  const { totalLots, totalWeightMt, verifiedLots, byCommodity, recentLots } = data;

  const content = `
    <div style="display: flex; flex-direction: column; gap: 1.5rem;">
      <header>
        <h2 style="margin: 0; font-size: 1.75rem; color: var(--mx-text-heading);">Commodity Lots</h2>
        <p style="margin: 0.25rem 0 0 0; color: var(--mx-text-muted);">
          Authoritative view of harvested physical commodity lots before warehouse transfer.
        </p>
      </header>

      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem;">
        ${renderCard({ title: 'Total Lots', value: totalLots.toString(), icon: 'box' })}
        ${renderCard({ title: 'Total Weight', value: totalWeightMt.toFixed(2) + ' MT', icon: 'package' })}
        ${renderCard({ title: 'Verified Lots', value: verifiedLots.toString(), icon: 'check-circle' })}
      </div>

      <div style="display: grid; grid-template-columns: 1fr 2fr; gap: 1.5rem;">
        ${renderCard({
          title: 'Weight by Commodity (MT)',
          content: `
            <ul style="list-style: none; padding: 0; margin: 0;">
              ${Object.entries(byCommodity).map(([code, kg]: [string, any]) => `
                <li style="display: flex; justify-content: space-between; padding: 0.5rem 0; border-bottom: 1px solid var(--mx-border-light);">
                  <span style="font-weight: 500;">${code}</span>
                  <span>${(kg / 1000).toFixed(2)} MT</span>
                </li>
              `).join('')}
            </ul>
          `
        })}

        ${renderCard({
          title: 'Recent Commodity Lots',
          content: `
            <div style="overflow-x: auto;">
              <table style="width: 100%; border-collapse: collapse; text-align: left;">
                <thead>
                  <tr style="border-bottom: 2px solid var(--mx-border-light);">
                    <th style="padding: 0.75rem; color: var(--mx-text-muted);">Lot Code</th>
                    <th style="padding: 0.75rem; color: var(--mx-text-muted);">Commodity</th>
                    <th style="padding: 0.75rem; color: var(--mx-text-muted);">Weight (Kg)</th>
                    <th style="padding: 0.75rem; color: var(--mx-text-muted);">Grade</th>
                    <th style="padding: 0.75rem; color: var(--mx-text-muted);">Status</th>
                  </tr>
                </thead>
                <tbody>
                  ${recentLots.map((lot: any) => `
                    <tr style="border-bottom: 1px solid var(--mx-border-light);">
                      <td style="padding: 0.75rem; font-family: monospace;">${lot.lotCode}</td>
                      <td style="padding: 0.75rem;">${lot.commodityCode}</td>
                      <td style="padding: 0.75rem;">${lot.currentAvailableWeightKg}</td>
                      <td style="padding: 0.75rem;">
                        ${lot.qualityGrade ? renderBadge({ label: lot.qualityGrade.replace('_', ' '), tone: lot.qualityGrade === 'REJECTED' ? 'danger' : 'success' }) : '-'}
                      </td>
                      <td style="padding: 0.75rem;">
                        ${renderBadge({ label: lot.lotStatus, tone: 'info' })}
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `
        })}
      </div>
    </div>
  `;

  return renderAppShell({
    title: 'Commodity Lots',
    description: 'Harvest & Commodity Lots',
    activeNavId: 'commodity_lots',
    user: userContext,
    content
  });
}
